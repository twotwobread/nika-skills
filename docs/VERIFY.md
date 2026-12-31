# Nika Skills 검증

새 세션에서 설치 전 소스를 시험할 때는 `skills/verify/SKILL.md` 또는 `skills/project-coordinator/SKILL.md`를 경로로 지정한다. 설치 후에는 각각 `$verify`, `$project-coordinator`로 호출한다. Paseo를 쓰는 경우 일반 세션에서 시작한다.

## 배포 후보 확인

저장소 루트에서 다음 명령을 실행한다. pack:local은 dist/npm을 다시 만들므로 이전 결과가 필요하면 별도의 작업 복사본에서 빌드한다. 패키지 테스트는 임시 홈과 Vault를 사용한다.

```sh
mise exec -- go test ./...
mise exec -- go test -race ./...
mise exec -- npm test
mise exec -- npm run pack:local
mise exec -- npm run test:package
```

- 설치 계약을 변경했다면 실제 설치 명령과 status 목록, 이전 번들에서 업데이트, 로컬 수정 보호를 대조한다. 버전이 같은 로컬 빌드는 배포 파일의 해시로 구분한다.
- 추가 탐색 예시로 임시 홈에 설치한 뒤 사용자 템플릿과 스킬을 함께 수정하고 업데이트를 두 번 실행한다. 충돌 종료 코드 1과 함께 수정 파일, binding.json, 기존 학습 노트의 바이트가 그대로인지 비교한다.
- 학습 화면을 변경했다면 Playwright와 Chromium이 준비된 환경에서 `mise exec -- node tests/learning-materials.browser.cjs`를 실행한다. 별도 설치 경로는 PLAYWRIGHT_MODULE로 지정할 수 있다. 화면 품질은 실제 생성한 페이지를 열어 확인한다.

## 검증 인계

[인계 형식](../skills/verify/references/report.md)에 따라 기록 디렉터리에 계획과 관찰, 근거 파일을 모은다. 저장소 루트에서 다음과 같이 검사한다.

```sh
mise exec -- node skills/verify/scripts/check.mjs "$RUN_DIR/plan.json" "$RUN_DIR/results.json"
```

별도 세션이 있으면 최초 요구사항과 동일한 빌드를 전달해 검증하고, 없으면 직접 실행한 범위만 보고한다. 로컬 설치, 실제 에이전트의 스킬 선택, Paseo의 위임, 외부 앱 연동은 각각 별개의 검증 항목이다.
