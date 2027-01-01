# Nika Skills

여러 프로젝트의 pi·Codex 세션에서 사용하는 개인 공통 스킬을 설치·업데이트하는 패키지.
기존 Learning Wiki의 Go CLI, npm 플랫폼 패키지, CI/CD를 재사용합니다.

Nika Skills `0.9.0`은 **learning-capture**, **knowledge-lookup**, **build-learning-materials**, **architecture-diagram**, **verify**, **project-coordinator**, **project-collaboration**, **technical-explainer**, **apply-job**, **analyze-job-description**, **write-resume**, **write-portfolio**, **career**를 포함합니다. npm `0.4.0`에는 learning-capture만 있습니다. 지식 조회·사전 허용된 자발적 수집은 스킬과 사용자 지침으로 연결하며, DB·서버·세션 훅·자동 ingest는 추가하지 않습니다. [가벼운 지식 활용·수집 흐름](docs/knowledge-workflow.md)과 [시각적 학습 자료 제작](docs/learning-materials.md)을 참고하세요.

## 실제 실행 검증과 프로젝트 총괄

- `$verify 이번 업데이트를 임시 홈에 설치하고, 로컬에서 수정한 파일이 두 번째 업데이트 후에도 남는지 확인해 줘.`
- `$project-coordinator 오답 복습을 구현하고 Paseo의 독립 세션에서 기존 점수 보존과 새로고침 후 진도를 검증해 줘. 배포는 제외해.`

일반 세션에서 호출합니다. [총괄 스킬](skills/project-coordinator/SKILL.md)이 완료 조건과 검증 대상을 정하고 [검증 스킬](skills/verify/SKILL.md)이 실행 증거를 대조합니다. Paseo는 선택 사항입니다. 기본 설치는 프로필을 생성하지 않습니다. 예약 작업과 하위 세션도 자동으로 시작하지 않습니다. 검증 결과 검사기는 Node.js 22 이상에서 실행합니다.

0.9.0에서 [project-collaboration](skills/project-collaboration/SKILL.md)을 추가했습니다. 예를 들어 `$project-collaboration 기존 편집 총괄에게 기획을 요청하고 결정 배경 질문은 이 대화에서 받아 줘`처럼 사용합니다. 같은 사용자·기본 로컬 Paseo의 기존 대화끼리 비공개 기록을 공유하며 설치만으로 메시지를 보내지 않습니다.

현재 소스의 총괄 스킬은 [작업 공간 관리](skills/project-coordinator/references/workspace-lifecycle.md)와 [정리 전 검사](skills/project-coordinator/references/cleanup-check.md)를 지원합니다. 검사기는 작업 공간이나 브랜치를 삭제하지 않습니다. [프로젝트 문서 양식](skills/project-coordinator/assets/project/)은 필요한 항목만 선택해 적용하세요. 설치할 때 프로젝트 파일을 자동 수정하지 않습니다.

총괄 세션은 작업 단계에 맞춰 [진행 보고](skills/project-coordinator/assets/progress-report.md), [의사결정 요청](skills/project-coordinator/assets/decision-report.md), [완료·인계 보고](skills/project-coordinator/assets/completion-report.md)를 작성합니다. [보고 기준](skills/project-coordinator/references/reporting.md)과 [시각화 예시](skills/project-coordinator/references/visualization.md)에 따라 단순 변경은 짧게, 복잡한 흐름은 그림과 검증 근거로 설명합니다.

- `$project-coordinator 현재 기록만 보고 복습 기능의 변경 전후를 그려 줘. 실패·미검증 항목과 내가 결정할 일을 알려 줘.`

일반 검증은 변경된 동작과 관련 경계를 직접 확인하고 짧게 보고합니다. 다른 프로젝트에는 [실행 안내 양식](skills/verify/assets/VERIFY.md)을 참고해 패키지별 `docs/VERIFY.md`에 재현한 방법을 남길 수 있습니다. 독립 검증에서는 [총괄의 요청문](skills/project-coordinator/references/paseo.md#독립-검증-요청문)으로 필수 ID와 기대값을 지정합니다. 양쪽에서 JSON 검사기를 `--handoff`로 실행하며, 같은 조건의 결과가 엇갈리면 `INCONCLUSIVE`로 보류합니다.

[이 저장소에서 실행하기](docs/VERIFY.md) · [계획과 결과의 JSON 형식](skills/verify/references/report.md)

## 아키텍처 다이어그램

`architecture-diagram`은 설계의 독자와 질문을 먼저 정하고, 구조·호출 순서·상태 변화 등 질문에 맞는 그림을 그린 뒤 실제 시나리오로 검토합니다. 기본 출력은 편집 가능한 Mermaid입니다. 강의나 Vault에 접속하지 않고 사용할 수 있습니다.

- `$architecture-diagram 이 저장소의 init과 update가 사용자 파일을 다루는 차이를 시퀀스 다이어그램으로 그려줘. 근거 파일도 알려줘.`
- `$architecture-diagram 결제 응답이 유실될 때 운영자가 확인할 상태와 복구 조건을 그려줘. 현재 구현과 제안을 구분해 줘.`

[작성 절차](skills/architecture-diagram/SKILL.md) · [같은 시스템을 네 가지 질문으로 그린 예시](skills/architecture-diagram/references/examples.md)

## 기술 설명

`technical-explainer`는 이미 아는 기술과 비교하거나 작은 사례를 따라가며 조건이 바뀌면 결과가 어떻게 달라지는지 설명합니다. Vault 없이 사용할 수 있습니다.

- `$technical-explainer Kubernetes는 아는데 Terraform은 처음이야. 둘 다 선언형인데 콘솔에서 직접 바꾼 설정은 언제 되돌려?`

[설명 지침](skills/technical-explainer/SKILL.md) · [대화 예시](skills/technical-explainer/references/examples.md) · [설계 근거와 한계](docs/technical-explainer.md)

## 경력 문서 작성

[analyze-job-description](skills/analyze-job-description/SKILL.md)은 지정된 URL·Notion 공고·파일에서 요구사항과 해석을 구분하고 원문과 분석 버전을 독립적으로 추적합니다. 공고만 분석할 때는 개인 경력이 필요 없습니다. 맞춤 요청에는 전체 프로젝트의 기여와 근거를 검토해 문서별 작성 전략을 제안합니다.

[apply-job](skills/apply-job/SKILL.md)은 개인 Google Drive의 `career/job-briefings/YYYY/MM/YYYY-MM-DD.md`를 읽습니다. 예를 들어 `$apply-job 최근 7일 Dot 브리핑에서 미지원 직무와 공식 지원 경로를 확인해 줘`라고 요청하세요. 에이전트의 Drive 읽기와 공개 웹 조회 도구를 사용합니다. 로그인·양식 입력·제출은 하지 않습니다.

`career`는 명시적으로 요청할 때만 개인 Obsidian career wiki의 검토된 사실과 출처를 바탕으로 MLOps·Kubernetes·AI Platform 직무별 또는 JD 맞춤 이력서·포트폴리오 초안을 작성하는 지침입니다. 개인 Dot 지원 흐름은 Drive에서 브리핑·지원 이력·제출 문서를 관리합니다. 공유 공고 관리 요청에는 기존 Notion 절차를 사용합니다. 작성 시 [write-resume](skills/write-resume/SKILL.md)·[write-portfolio](skills/write-portfolio/SKILL.md)를 작업별로 실제 읽고 사용하며, 작성 규칙과 Typst 템플릿은 해당 번들만 기준으로 삼습니다. Drive의 종전 규칙 경로는 폐기합니다. 한국어 기본·요청 언어, 이력서·포트폴리오 A4 세로만 사용하며 다이어그램 신규·수정은 [Nika Skills architecture-diagram](skills/architecture-diagram/SKILL.md) 사용이 필수입니다.

지정한 Drive의 `career/references/{resume,portfolio,architecture-diagrams}/`에서 작업별 참고 자료를 열고 [디자인 적용 내역을 검토](skills/career/references/design-sources.md)합니다. 접근할 수 없으면 동봉한 가상 사례와 [편집 가능한 도식 7종](skills/architecture-diagram/references/layout-selection.md)을 사용합니다. 개인 자료는 배포본에 포함하지 않습니다.

지원 문서는 지정 Drive의 공통 프로필과 위키의 [전체 프로젝트·경험](skills/career/references/inventory.md)을 대조해 직접 구성합니다. 기존 범용 문서는 선택 자료입니다. JD 맞춤 요청에는 [analyze-job-description](skills/analyze-job-description/SKILL.md)을 적용하며 승인된 원문 스냅샷과 분석은 지원 건별 비공개 폴더에서 별도 Markdown 버전으로 관리합니다.

사용자가 career 루트와 읽기·쓰기 범위 및 본인 author를 확인해야 합니다. 직무별 문서와 별도 요청한 Master는 Google Drive `career/documents/{resume,portfolio,cover-letter}/`, JD 맞춤 이력서·포트폴리오와 기업별 요청 서식은 같은 `career/job-applications/<연도>/<기업_직무>/`에 저장합니다. 버전 폴더나 별도 경력기술서 분류 없이 `AI-Platform_resume_v1.0.typ`·`.pdf`처럼 버전 파일명만 사용합니다. 공통 Typst 코드를 인라인한 독립 `.typ`·`.pdf` 한 쌍을 저장하고 이력서·포트폴리오 Markdown 초안은 로컬 임시 용도로만 사용합니다. Vault에는 경력 지식, 근거·검토 기록과 검증한 버전별 Drive 링크만 남깁니다. 기존 파일 수정·공유·이전 파일 자동삭제는 하지 않습니다. Notion에는 실제 제출이 확인된 버전만 연결합니다.

생성 요청 범위의 지정 Drive 신규 저장은 공유·제출·Notion 변경 동의와 다릅니다. 로컬 생성과 원격 동기화를 구분하고 파일·버전 링크 검증 후 완료로 기록하며, 재시도 전 실제 반영 여부를 확인합니다. 설치는 자동 수집이나 지원 동의가 아니며 출처·충돌·공개 범위의 수동 검토가 필요합니다. [원본 변경 감지](skills/career/references/evidence.md)와 [직무별 작성·저장·재시도 절차](skills/career/references/author.md)를 제공합니다. [공고 중복 판별](skills/career/references/jobs.md)은 로컬 JSON만 읽습니다. 저장 실행 도구와 실제 지원은 별도 책임이며 문서 정책만으로 외부 작업을 수행하지 않습니다.

- `$career 내가 지정할 career 루트의 검토된 근거로 MLOps 이력서 초안을 만들어 줘. 먼저 입력 범위와 저장 위치를 확인해 줘.`

[경력 워크플로와 경로 계약](skills/career/SKILL.md)

## 설치

Node.js 22 이상. Linux/WSL x64와 macOS arm64 지원. 최종 사용자에게 Go·mise는 불필요합니다.

npm에서 다음과 같이 실행합니다.

```bash
npx @suyoung9137/nika-skills@0.9.0 init
# 비대화형
npx @suyoung9137/nika-skills@0.9.0 wiki init --vault "$HOME/Documents/LearningWiki" --create
```

수집·조회 스킬을 위한 init의 기존 Vault 연결 마법사를 유지합니다. 학습 자료 제작과 다이어그램 작성에는 Vault나 binding이 필요하지 않지만, 이번 변경에서 별도의 Vault 없는 번들 설치 명령을 추가하지는 않습니다.
`wiki init`은 동일 기능의 명시적 진입점입니다. `--plugin`은 별도 설치 동의이며 기본값은 꺼짐입니다.

### Paseo Coordinator 등록 (선택)

대화형 `init`에서 공통 스킬을 선택하고 로컬 Paseo CLI가 있으면 Coordinator 추가에 동의할 수 있습니다. 기본 선택은 건너뛰기입니다. 비대화형 설치에서는 다음 옵션으로 동의합니다. 이미 연결한 Vault에는 같은 절대 경로를 사용하세요.

```sh
nika-skills init --vault "/absolute/path/to/vault" --paseo-profile
```

- 공통 스킬 설치 후 로컬 Paseo에 [Coordinator 한 개](templates/coordinator-profile.json)를 추가하고 다시 읽어 확인합니다. `--no-skill`이나 빈 `--agents`와 함께 쓸 수 없습니다. `wiki init`도 동일합니다.
- Paseo에서 해당 프로젝트의 새 세션을 열고 모델 선택기의 **Profiles → Coordinator**를 선택하세요. 기본값은 Codex GPT-6.3 Astra, Medium, Auto-review입니다. 시작 지시는 `project-coordinator` 스킬을 읽고 한국어로 응답하도록 합니다. 기존 대화로 돌아가려면 해당 세션을 다시 여세요. 모델 접근 권한과 로그인은 별도로 필요합니다.
- 구현·검증 프로필은 만들지 않습니다. 기존 프로필의 ID 또는 이름이 Coordinator와 일치하면 대소문자와 양끝 공백을 무시하고 그대로 둡니다. `update`는 Paseo 설정을 변경하지 않습니다.
- 로컬 CLI가 없으면 건너뜁니다. CLI가 사용하는 로컬 데몬 홈을 대상으로 하며 원격 호스트에는 등록하지 않습니다. 설정은 배열 단위로 저장하므로 실행 중 다른 곳에서 프로필을 편집하지 마세요. 값이 가려진 경우에는 자동 병합하지 않습니다.
- 등록이나 재조회가 실패하면 이미 설치된 스킬과 Vault는 유지됩니다. `paseo daemon config get daemon.agentProfiles`로 저장 상태를 확인하고, 필요하면 Paseo **Settings → Host → Agent profiles**에서 직접 등록하세요. 프로필 저장 확인은 실제 모델 실행이나 로그인 확인을 포함하지 않습니다.

발행 여부: `npm view @suyoung9137/nika-skills version`.
발행 전에는 [로컬 패키징](docs/npm.md)으로 검증합니다.

## 업데이트

```bash
npx @suyoung9137/nika-skills@latest status
npx @suyoung9137/nika-skills@latest update
```

- npm 최신 버전 실행과 설치된 스킬 파일 갱신은 별개입니다. `update`를 실행해야 설치본이 갱신됩니다.
- 설치 시 스킬별 `.nika-skills.json`에 배포 파일의 SHA-256을 기록합니다.
- 이전 설치본을 수정하지 않았다면 새 패키지의 파일로 갱신합니다.
- 로컬 수정·삭제·심볼릭 링크·손상된 설치 기록은 충돌로 중단합니다. 강제 덮어쓰기는 제공하지 않습니다.
- `binding.json`, Vault 설정·템플릿·학습 노트·Obsidian 파일은 업데이트하지 않습니다.
- 기존 learning-wiki 설치는 현재 배포본과 같은 스킬 파일만 안전하게 관리 대상으로 편입합니다. 다른 내용이면 보존하고 중단합니다.
- 현재 소스의 update는 기존 스킬 묶음이 있으면 새 번들 스킬도 설치합니다. 모든 스킬이 없는 새 환경은 init이 필요합니다. 사용자 세션 지침·자동 저장 허용은 활성화하지 않습니다.
- status는 실행 중인 패키지에 포함된 스킬과 비교한 JSON을 출력합니다. 레지스트리를 직접 조회하지 않습니다.
- 갱신 후 pi는 `/reload`, Codex는 필요하면 재시작합니다.

자세한 충돌 처리·이전 방법: [마이그레이션](docs/migration.md).

## 구조

```text
skills/verify/              # 사용자 흐름 검증 및 결과 검사기
skills/project-coordinator/ # 업무 위임·검증·재작업 조율
skills/project-collaboration/ # 기존 총괄 간 요청·회신 관리
skills/apply-job/           # Drive의 Dot 브리핑 검토와 지원 준비
skills/career/              # 옵트인 경력 근거 검토·이력서·포폴 작성 지침
skills/architecture-diagram/ # 설계 다이어그램 작성·검토 지침과 예시
skills/technical-explainer/  # 기술 설명과 실습 지침, 대화 예시
skills/learning-capture/    # 저장 스킬·스크립트·선택적 세션 지침 예시
skills/knowledge-lookup/    # 기존 파일 도구로 Vault를 읽는 스킬
skills/build-learning-materials/ # 학습 설계 지침·독립형 교재 제작 도구
templates/                 # 기본 학습 노트 및 선택형 Paseo 프로필
cmd/nika-skills/           # Go CLI 진입점
internal/                  # 설치·업데이트·Vault·Obsidian 지원
npm/nika-skills/           # 얇은 Node 런처
npm/nika-skills-*/         # 플랫폼별 Go 바이너리 메타데이터
scripts/                   # 패키징·배포·종단 간 검증
.github/workflows/         # Linux/macOS CI 및 태그 배포
```

스킬과 템플릿은 각 디렉터리의 Go embed로 바이너리에 직접 포함합니다. 배포용 사본을 수동 관리하지 않습니다.
수정 원본은 이 저장소이며 `~/.agents/skills/`는 설치본입니다.

학습 자료 제작 도구는 새 프로젝트로 복사해서 사용합니다. 주제 원고·시뮬레이션·영상·피드백은 프로젝트 소유이며 스킬 업데이트로 덮어쓰지 않습니다. HTML 빌드에는 작성 환경의 Python 3.10 이상이 필요합니다. 완성 HTML 열람에는 Python이 필요하지 않습니다.

## Learning Wiki의 책임 경계

- 수집 스킬: 명시적 요청 또는 사전 허용된 프로젝트/세션에서 새 학습을 근거·예시·불확실성과 함께 정제해 저장
- 조회 스킬: sessions/와 wiki/의 관련 Markdown을 기존 파일 도구로 읽어 활용. 생성 위키는 원본·적용 조건과 대조
- 공통 세션 지침: 설치된 `learning-capture/references/session-guidance.md`를 검토한 뒤 사용자가 실제 적용 지침에 추가. 기존 AGENTS.md 등을 자동 수정하지 않음. 모델의 호출·중복 판단·민감정보 검토는 코드로 보증하지 않음
- Vault `sessions/`: 원본 학습 Markdown
- Obsidian LLM Wiki: 수동 ingest 후 `wiki/` 생성·통합·연결
- 동기화: 사용자가 선택한 도구 담당

원문 전체 로그·시크릿을 수집하지 않습니다. 위키의 정확성, 클라우드 동기화, Obsidian ingest 성공을 로컬 저장만으로 보증하지 않습니다.

## 개발·배포

```bash
mise trust
mise install
mise exec -- go test ./...
mise exec -- go vet ./...
mise exec -- npm ci --ignore-scripts --no-audit --no-fund
mise exec -- npm test
mise exec -- npm run pack:local
mise exec -- npm run test:package
```

CI는 Linux x64·macOS arm64에서 검사합니다. 안정 버전 `vX.Y.Z` 태그는 검증된 동일 tarball을 Environment 승인 후 npm OIDC로 배포합니다.
저장소 이름과 npm 패키지 이름 변경에 필요한 **Trusted Publisher 재설정·최초 패키지 발행**은 별도 운영 작업입니다.

- [학습 노트 수집](docs/capture.md)
- [npm 패키지·배포 설정](docs/npm.md)
- [기존 설치 마이그레이션](docs/migration.md)
- [개발 환경](docs/development.md)
- [Obsidian 연결](docs/obsidian.md)

npm scope: `@suyoung9137` · Go module: `github.com/twotwobread/nika-skills` · [MIT](LICENSE)
