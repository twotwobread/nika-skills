# Paseo 작업 공간 관리

## 작업 단위와 기존 상태

프로젝트의 변경 단위와 브랜치 정책을 먼저 확인한다. 기본 단위는 독립적으로 검증·병합 가능한 변경 하나에 전용 worktree, 브랜치, PR 각 하나다. 단순 조회에는 새 공간을 만들지 않는다. 같은 작업의 수정·재검증은 기존 공간과 열린 PR에서 이어가고 별도 기능은 새로 분리한다. PR은 승인된 시점에 연다.

원본 저장소에서 다음 명령으로 현재 브랜치, 미추적 파일을 포함한 변경, worktree와 백그라운드 작업을 확인한다. 호스트와 프로젝트가 맞는지, 이미 같은 경로나 브랜치를 쓰는 세션이 있는지 대조한다.

```sh
git status -sb -uall
git worktree list --porcelain
paseo workspace ls --background --json
paseo ls --global --background --json
```

소유권이 불분명하면 그 경로에서 수정하지 않는다. 다른 세션의 파일을 임의로 복사하거나 stash, reset, clean으로 치우지 않는다. 선행 변경이 필요하면 먼저 해당 PR의 반영 여부와 작업 순서를 확인한다.

## 생성과 연결

원본 저장소 루트에서 프로젝트가 지정한 원격 이름과 기준 브랜치를 REMOTE와 BASE에 설정한다. BRANCH와 SLUG는 충돌하지 않는 작업 브랜치와 디렉터리 이름, TITLE은 작업명이다. 새 작업은 원격 기준을 갱신하고 해당 참조에서 분기한다. 기본 브랜치에서 직접 작업하지 않는다.

```sh
git fetch "$REMOTE" "refs/heads/$BASE:refs/remotes/$REMOTE/$BASE" &&
paseo workspace create --path "$PWD" --isolation worktree \
  --mode branch-off --base "$REMOTE/$BASE" \
  --new-branch "$BRANCH" --worktree-slug "$SLUG" --title "$TITLE" --json
```

이미 브랜치나 PR이 있고 연결된 공간만 없다면 CLI 도움말에서 checkout-branch 또는 checkout-pr 옵션을 확인해 연결한다. 생성에 실패하면 원인을 확인하고 원본에서 대신 수정하지 않는다.

응답의 workspaceId, cwd와 격리 방식을 기록한다. 셸과 에이전트의 현재 위치는 그대로다. 반환된 경로를 CWD로 지정하고 `git -C "$CWD" status -sb -uall` 및 `git -C "$CWD" rev-parse HEAD`로 브랜치와 기준 커밋을 대조한다. 새 경로의 지침을 적용하고 편집·테스트·위임에 해당 경로를 사용한다. 시작 위치와 다르면 사용자에게 브랜치와 경로를 알린다.

## 변경과 병합

- 작업 공간에서 자신의 변경만 경로를 지정해 스테이징한다. 브랜치와 `git diff --cached --check`, `git diff --cached` 결과를 확인한다. 다른 작업이 섞여 있으면 분리하기 전까지 커밋하지 않는다.
- 원격 반영 전 기준을 다시 가져오고 `git log --oneline "HEAD..$REMOTE/$BASE"`와 `git diff --stat "$REMOTE/$BASE...HEAD"`로 선행 변경과 PR 범위를 비교한다. 필요하면 프로젝트 방식으로 통합하고 바뀐 후보를 재검증한다. 임의 강제 푸시는 하지 않는다.
- 커밋·푸시·PR·병합·배포는 각각 허용된 범위에서만 한다. 저장소, base와 head를 명시하고 이미 열린 PR을 우선 갱신한다. 필수 리뷰·CI·독립 검증이 동일 후보에서 통과했는지 확인한다. 병합으로 자동 배포가 시작된다면 그 영향과 승인도 먼저 확인한다.

## 병합 후 정리

사용자 요청이나 프로젝트 정책에 자동 정리 권한이 있고 보존 요청이 없을 때만 방금 병합한 PR의 전용 작업 공간을 정리한다. PR 개설만 했거나 현재 실행자가 대상 공간 소속이면 보류한다. 원본 저장소에서 다음 조건을 확인한다.

1. PR의 저장소, 병합 상태, base, head, head SHA와 병합 커밋을 조회한다. 최신 원격 기준에 병합 커밋이 포함됐는지 확인한다. 원본 동기화가 필요하면 기본 브랜치에서 변경·로컬 전용 커밋·다른 세션 사용이 없을 때만 fast-forward로 갱신한다.
2. 배포와 필수 검증 결과를 대조한다. 장기 검증이나 복구에 필요한 파일, 무시된 파일과 증거가 남아 있으면 보존한다. worktree 정리로 운영 자원을 삭제하지 않는다.
3. 처음의 상태 조회를 반복하고 `paseo terminal ls --workspace "$WORKSPACE_ID" --json`으로 터미널도 확인한다. 대상 경로·브랜치·ID가 모두 일치해야 한다. 공유 경로, 남은 세션·터미널, 미커밋·미추적 변경이 있으면 중단한다.
4. 로컬 HEAD는 PR head SHA와 일치해야 한다. `git ls-remote --heads "$REMOTE" "refs/heads/$BRANCH"`로 원격도 같은 SHA이거나 이미 삭제됐는지 확인한다. 조회 실패는 부재로 해석하지 않는다. 기본·공유 브랜치와 다른 열린 PR이 head 또는 base로 쓰는 브랜치는 보호한다.
5. [정리 전 검사](cleanup-check.md)에 최신 조회 결과를 넣는다. 불명확한 값, 검사 실패, 대상 상태 변경이 있으면 보류한다. 검사 통과는 새로운 권한을 부여하지 않는다.

대상 밖에서 `paseo workspace archive "$WORKSPACE_ID"`로 그 공간만 보관한다. 소속 세션과 터미널도 영향을 받는다. Paseo와 Git 목록에서 해당 공간과 worktree 제거를 확인한다. 남아 있으면 수동 강제 제거하지 않는다. 브랜치 삭제까지 허용된 경우 새 커밋과 참조 여부를 다시 확인하고 전용 브랜치만 정리한다. 로컬은 `git branch -d -- "$BRANCH"`를 쓰고 거부되면 보존한다. 원격과 로컬을 재조회해 처리 결과와 보류 사유를 보고한다.
