# Nika Skills 검증

새 세션에서 설치 전 소스를 시험할 때는 `skills/verify/SKILL.md` 또는 `skills/project-coordinator/SKILL.md`를 경로로 지정한다. 설치 후에는 각각 `$verify`, `$project-coordinator`로 호출한다. Paseo를 쓰는 경우 일반 세션에서 시작한다.

## 변경 범위별 실행

저장소 루트에서 시작한다. 일반 확인은 아래에서 바뀐 흐름을 직접 실행하고 결과와 한계를 간단히 보고한다. 배포 전에는 다음 절의 전체 검사를 적용한다.

| 대상 | 실행 | 직접 관찰할 항목 |
|---|---|---|
| CLI·설치·업데이트 | `mise exec -- npm run pack:local` 후 `mise exec -- npm run test:package` | 빌드한 파일을 임시 프로젝트에 설치하고 설치본으로 init·status·update를 실행한다. 로컬 수정 시 충돌 종료 코드와 파일 보존을 함께 본다. |
| 기존 총괄 간 협업 | `mise exec -- node --test tests/collaboration.test.mjs` | 임시 Git 원본과 대역 CLI에서 질문·답변·재개, 잘못된 대상 차단, 큐 중복과 본문 유출 여부를 확인한다. |
| 학습 자료 화면 | Playwright와 Chromium이 준비된 환경에서 `mise exec -- node tests/learning-materials.browser.cjs` | 생성한 교재에서 입력·채점·저장 후 이동과 새로고침을 확인한다. 레이아웃 변경은 해당 화면도 열어 본다. |
| 검증 검사기 | 아래 인계 명령으로 정상·실패·판정 보류 기록을 각각 입력한다. | 모두 통과하면 0, 미통과 또는 INCONCLUSIVE가 있으면 1, 대상 불일치나 증거 누락은 2다. |

pack:local은 dist/npm을 다시 만들므로 이전 결과가 필요하면 별도의 작업 복사본에서 빌드한다. 브라우저 도구의 별도 설치 경로는 PLAYWRIGHT_MODULE로 지정할 수 있다. 재현에 필요한 기록을 보관하고 직접 만든 임시 환경만 정리한다.

## 배포 후보 확인

패키지 테스트는 임시 홈과 Vault를 사용한다.

```sh
mise exec -- go test ./...
mise exec -- go test -race ./...
mise exec -- npm test
mise exec -- npm run pack:local
mise exec -- npm run test:package
```

- 설치 계약을 변경했다면 실제 설치 명령과 status 목록, 이전 번들에서 업데이트, 로컬 수정 보호를 대조한다. 버전이 같은 로컬 빌드는 배포 파일의 해시로 구분한다.
- 추가 탐색 예시로 임시 홈에 설치한 뒤 사용자 템플릿과 스킬을 함께 수정하고 업데이트를 두 번 실행한다. 충돌 종료 코드 1과 함께 수정 파일, binding.json, 기존 학습 노트의 바이트가 그대로인지 비교한다.
- 학습 화면 변경은 위 브라우저 검사도 실행한다.

## 검증 인계

[인계 형식](../skills/verify/references/report.md)에 따라 기록 디렉터리에 계획과 관찰, 근거 파일을 모은다. 저장소 루트에서 다음과 같이 검사한다.

```sh
mise exec -- node skills/verify/scripts/check.mjs --handoff "$RUN_DIR/plan.json" "$RUN_DIR/results.json"
```

별도 세션이 있으면 최초 요구사항과 동일한 빌드를 전달해 검증하고, 없으면 직접 실행한 범위만 보고한다. 로컬 설치, 실제 에이전트의 스킬 선택, Paseo의 위임, 외부 앱 연동은 각각 별개의 검증 항목이다.

## 설계 근거

- [보리스 체르니의 4번 글](https://x.com/bcherny/status/2135821789733499201)과 [CLI 스킬 예시 화면](https://pbs.twimg.com/media/HaPovSVawAA5PHR.jpg)에서 실행 위치, 빌드, 실패하기 쉬운 조작, 관찰 결과 보고라는 구성을 참고했다. 이 저장소의 npm 설치·업데이트와 학습 자료 흐름에 맞춰 절차를 작성했다.
- [Claude Code Desktop 미리보기와 자동 검증](https://code.claude.com/docs/en/desktop#auto-verify-changes)을 참고해 총괄 스킬이 사용자 동작 변경 후 완료 보고 전에 검증하도록 했다. 스킬을 설치해도 파일 감시나 자동 실행 훅은 생기지 않는다. 실제 실행은 호스트가 제공하는 브라우저와 셸에 의존한다.
- [Claude Code 내장 스킬](https://code.claude.com/docs/en/skills)에서 프로젝트별 실행법을 재사용하는 방식을 참고했다. Nika는 공통 스킬과 패키지별 실행 안내를 분리한다. Claude의 내장 명령과 이름이 겹칠 수 있으므로 경로로 호출할 때는 설치된 `~/.agents/skills/verify/SKILL.md`를 지정한다. 기존 Claude 설정이나 프로젝트 스킬은 수정하지 않는다.


## 로컬 Paseo 프로필

Paseo CLI가 설치된 환경에서 `mise exec -- npm run pack:local` 후 `NIKA_TEST_PASEO=1 mise exec -- npm run test:package`를 실행한다. 패키지 테스트에서 만든 임시 HOME과 PASEO_HOME으로 기존 항목 보존, 등록 내용, 사용자가 편집한 시작 지시의 재설치·업데이트 후 보존을 비교한다. 실제 계정·프로젝트 설정을 테스트 데이터로 사용하지 않는다. 프로필 생성, 실행 중 데몬 반영, UI에서의 세션 시작과 스킬 호출은 구분해서 보고한다.
