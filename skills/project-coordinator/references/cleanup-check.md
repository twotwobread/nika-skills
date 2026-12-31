# 정리 전 검사

원본 저장소에서 Node.js 22 이상으로 실행한다. 두 도구는 읽기 전용이며 저장소, 브랜치, Paseo 상태를 변경하지 않는다. 아래 SKILL은 설치된 project-coordinator 디렉터리를 뜻한다.

```bash
node "$SKILL/scripts/inspect-workspace.mjs" "$WORKSPACE_ID"
node "$SKILL/scripts/check-cleanup.mjs" "$SNAPSHOT"
```

첫 명령은 현재 Paseo 호스트의 전경·배경 공간과 Git을 조회한다. 로컬에서 경로에 접근 가능한 호스트만 지원한다. 실패하면 종료 코드 2로 중단한다. 두 번째 명령은 [병합 후 정리](workspace-lifecycle.md#병합-후-정리) 직전에 모은 JSON 파일 하나를 비교한다. 저장소 밖에 보관한다.

- `target`은 작업 시작 시 고정한 `workspaceId`, 절대 경로 `cwd`, `branch`, `repo`(소유자/저장소), `base`(대상 브랜치)다.
- `workspace`는 첫 명령의 출력에 실제 원격 저장소와 작업 기준을 확인한 `repo`, `base`를 추가한다. 다른 세션, 무시된 파일, 연결된 하위 경로와 장기 검증 의존성은 직접 확인한다.
- `pr`은 GitHub PR에서 조회한 `state`, `headRefName`, `baseRefName`, `headRefOid`, `isCrossRepository`와 조회한 대상 `repo`다. `remoteHead`는 원격 브랜치의 전체 SHA이며 정상 조회에서 이미 사라졌을 때만 null이다. `otherOpenPRs`는 이 브랜치를 head 또는 base로 사용하는 다른 열린 PR 수다.
- `mergeInBase`는 병합 커밋이 최신 대상 브랜치에 포함됐는지, `checksPassed`는 모든 필수 배포·검증이 끝났는지 나타낸다. `evidencePreserved`는 필요한 파일과 증거가 보존됐는지, `privateBranch`는 기본·공유 브랜치가 아닌 전용 브랜치인지 확인한다. `outsideTarget`은 실행 세션과 작업 위치 모두 대상 밖인지, `cleanupAuthorized`는 정리 권한이 있고 유지 요청이 없는지 나타낸다. 각 값은 직접 확인한 불리언이다.

종료 0과 ready=true는 입력 조건 일치를 의미한다. 1은 보류, 2는 입력 오류다. 검사기는 제공한 관찰값의 진위와 최신성을 보증하지 않는다. 조회 실패 시 통과 값을 채우지 말고 중단한다. 보관 직전과 브랜치 정리 직전에 상태가 바뀌면 다시 확인한다.
