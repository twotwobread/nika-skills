# 경력 근거 변경 감지

## 책임과 실행 조건

`../scripts/evidence.mjs`는 Node 22 ESM·표준 라이브러리만 사용하는 비교 CLI다. 승인된 어댑터의 JSON 배열을 stdin으로 읽고, 선택적 이전 스냅샷·author 목록 파일을 읽어 결과 JSON을 stdout으로 반환한다. 수집·네트워크 호출·파일 저장·스케줄 등록·지원·외부 쓰기는 하지 않는다. 경력 사실 승인이나 author 본인 확인을 자동화하지 않는다.

기준은 개인 Obsidian career wiki의 검토된 사실이다. Notion의 기존 수집기와 공고·지원 상태 원장을 대체하지 않는다. Drive 원본·Typst 규칙과 모든 생성 이력서·포트폴리오를 변경하지 않는다. 생성 문서의 기준 저장 위치는 `career/{resume,portfolio}/{master,roles/<role>,applications/<job>}/<version>/`이며 초안·Master·직무별·JD별·제출본, Typst 원본·의존 파일·PDF 모두 포함한다. Vault에는 경력 지식·근거·검토 기록과 검증한 버전별 Drive 링크만 둔다. 기반 `SKILL.md`의 경로·승인 계약을 따른다.

## 로컬 원본 어댑터

승인된 원본 전용 폴더와 로컬 Git 저장소는 `scripts/observe.mjs`로 조사할 수 있다. 다음은 저장소 밖 비공개 파일 `sources.json` 예시다. 경로는 절대 경로, scope는 영문·숫자·밑줄·하이픈으로 구성한 고유 이름이다. 한 번 지정한 scope를 다른 폴더에 재사용하지 않는다.

```json
[
  {"type":"files","scope":"posts","source":"blog","path":"/private/blog/_posts","extensions":[".md"],"originalsOnly":true},
  {"type":"files","scope":"notes","source":"drive","path":"/private/drive/originals","extensions":[".pdf",".md"],"originalsOnly":true},
  {"type":"git","scope":"serving","path":"/private/code/serving","authors":["Example <user@example.invalid>"]}
]
```

- `files`는 지정한 폴더 바로 아래의 일반 파일만 읽는다. 확장자 대소문자를 구분하고 숨김 파일, 하위 폴더, 심볼릭 링크를 건너뛴다. 파일 내용의 SHA-256을 revision으로 쓰고 원문은 내보내지 않는다. 이름 변경은 신규 항목으로 잡히며 삭제를 추정하지 않는다. 동기화된 Drive 사본은 클라우드 최신성을 별도로 확인한다.
- `originalsOnly`는 호출자가 직접 확인한 선언이다. 산출물이 섞인 폴더에서는 사용하지 않는다. 생성 파일이 섞여 있거나 Drive 고유 ID가 필요하면 개별 항목을 구별하는 다른 어댑터를 사용한다.
- `git`은 로컬 저장소 루트에서 모든 ref의 비병합 커밋 중 저장소별로 허용한 원본 author와 정확히 일치하는 것만 내보낸다. 커밋 본문은 수집하지 않는다. 확인한 author 문자열을 아래 비교 단계의 비공개 JSON 배열에도 포함한다. 이중 검사로 다른 저장소에만 승인된 별칭을 분리한다. 이력 출력이 32 MiB를 넘으면 실패하므로 대형 저장소에는 범위가 제한된 어댑터를 쓴다.
- 두 방식 모두 locator가 `scope/파일명` 또는 `scope/커밋해시`다. 비공개 설정에서 scope를 찾아 원본을 대조한다. 다른 소스는 아래 입력 계약을 구현하면 된다.

저장소 루트에서 다음처럼 실행한다. 설치본은 스킬 디렉터리에 맞게 실행 경로를 바꾼다. 첫 실행은 `--previous`와 그 값을 생략한다.

```bash
set -o pipefail
node skills/career/scripts/observe.mjs "$SOURCES_JSON" |
  node skills/career/scripts/evidence.mjs --authors "$AUTHORS_JSON" --previous "$PREVIOUS_JSON"
```

승인된 비공개 환경에서만 실행하고 표준 출력을 공개 로그에 남기지 않는다. 일부 출처가 실패하면 이전 스냅샷을 유지한다.

## 입력 계약

각 관측은 객체이며 `source`, `id`, `revision`, `locator`는 공백만이 아닌 문자열로 필수다. 문자열을 잘라내거나 대소문자를 바꾸지 않는다.

| 필드 | 의미 |
| --- | --- |
| `source` | 어댑터가 유지하는 출처 네임스페이스. Git은 예약값 `git` 사용 |
| `id` | 출처 내 불변 식별자. 여러 저장소·계정이 같은 source를 쓰면 저장소/계정 범위를 포함 |
| `revision` | 불투명한 버전 문자열. 증가 순서나 시간 순서를 추측하지 않음 |
| `locator` | 원본을 다시 확인할 수 있는 위치. CLI가 접근하거나 경로로 해석하지 않음 |
| `generated` | 원본이면 명시적 `false`, 생성본이면 `true`. 생략은 확인 불가로 보류. 다른 타입은 오류 |
| `kind` | 선택적 종류. 모든 커밋은 `commit` 사용. 사용자 정의 source의 커밋도 author 확인 대상 |
| `author` | Git/커밋의 author 식별자. 사용자 확인 목록과 완전 일치해야 새 관측에 포함 |

`source + id`의 **문자열 쌍**이 안정 키다. 구분 문자가 들어간 식별자도 서로 혼동하지 않는다. 같은 배열 안의 중복 키는 내용이 같아도 전체 오류이며 생성본 필터보다 먼저 검사한다. 입력과 이전 스냅샷 사이 동일 키는 정상 비교 대상이다.

추가 JSON 메타데이터는 Node JSON 파싱 결과를 기준으로 비교한다. 큰 정수 식별자와 정밀도가 중요한 수치는 문자열로 전달한다. 객체 속성 순서는 무시하고 배열 순서는 보존한다. revision뿐 아니라 locator·author 등 어느 필드든 달라지면 변경이다. 조회 시각처럼 매번 달라지는 필드는 변경 잡음을 만들므로 비교 입력에 넣지 않는다. 원문·비밀·불필요한 개인정보를 입력에 넣지 않는다. 이 도구는 입력을 익명화하지 않으며 stdout과 스냅샷에도 비공개 식별자가 포함될 수 있다. 공개 로그·저장소·작업 보고로 전달하지 않는다.

### 생성본 재수집 차단

어댑터는 출처의 생성 메타데이터와 승인된 원본 범위를 확인해야 한다. 생성 위키·요약·이력서·포폴·Typst 렌더 결과·제출본은 `generated: true`로 전달하거나 수집 전에 제외한다. Drive의 `career/resume/`, `career/portfolio/` 전체와 Vault의 검토 기록 `drafts/`, `applications/`, 생성 `wiki/`를 원본 수집 범위에 섞지 않는다. 이전 Vault 산출물이 남아 있어도 자동 이전·삭제하지 않는다. Drive에 있다는 이유만으로 원본이 되는 것은 아니다. 판단할 수 없으면 `generated`를 생략해 보류한다. CLI는 내용을 분석하거나 URL만으로 원본 여부를 추정하지 않는다. 잘못 표시된 `false`를 탐지하는 도구가 아니므로 어댑터 검토가 필수다.

### Git author

`--authors`는 사용자가 해당 실행의 Git 범위에 대해 본인임을 확인한 식별자 문자열 배열 파일이다. 생략하면 빈 목록이다. 이름 유사성·대소문자 무시·이메일 정규화·committer·공동 author 추측은 하지 않는다. `source: "git"` 또는 `kind: "commit"`이면 `author`가 목록에 정확히 있어야 한다. 어댑터는 Git을 다른 source나 kind로 위장하지 않는다. 서로 다른 저장소에 다른 승인 범위가 필요하면 실행과 스냅샷을 분리한다. Git 이외 자료의 본인 기여 확인은 어댑터와 사용자 검토 책임이며, 수집 허용은 경력 사실 승인이 아니다.

## CLI 및 출력

- stdin: 관측 JSON 배열. 빈 관측은 `[]`이며 빈 문자열은 잘못된 JSON이다.
- `--previous <파일>`: 이전에 **사용자 검토를 거친** 스냅샷 배열. 생략하면 `[]`.
- `--authors <파일>`: 사용자 확인 author 배열. 생략하면 `[]`.
- 알 수 없는 옵션·중복 옵션·값 누락은 오류.
- 성공: 종료 0, stdout에 JSON 객체 하나, stderr 없음.
- 실패: 종료 1, stdout 없음, stderr에 `{"error":{"code":"…"}}`만 출력. 경로·입력·오류 스택은 출력하지 않음.

결과 필드:

| 필드 | 내용 |
| --- | --- |
| `new` | 이전에 없는 승인 조건 충족 관측 객체 배열 |
| `changed` | `{previous, current}` 배열. 이전/현재 근거를 모두 검토 가능 |
| `unchanged` | 이전과 같은 관측 객체 배열 |
| `excluded` | `{source, id, reason: "GENERATED"}` 배열 |
| `held` | `{source, id, reason}` 배열. `PROVENANCE_UNCONFIRMED` 또는 `AUTHOR_UNCONFIRMED` |
| `snapshot` | 다음 스냅샷 **후보 배열**. 현재 허용 관측 반영, 미관측 이전 항목 유지 |

분류는 입력 순서다. 스냅샷은 이전 순서를 유지하고 신규를 입력 순서로 추가한다. 제외·보류된 관측이 같은 키의 이전 기록을 삭제하거나 덮어쓰지 않는다. 이전 스냅샷은 검토된 기록으로 신뢰하므로 이번 author 목록으로 과거 기록을 소급 승인 취소하지 않는다. 승인 철회·생성본 오분류 발견 시 이전 기록을 검토해 새 기준 스냅샷을 만드는 것은 사용자/상위 워크플로 책임이다. 임의 외부 배열을 검토된 이전 스냅샷으로 사용하지 않는다.

주요 오류 코드는 `INVALID_JSON`, `INVALID_INPUT`, `INVALID_AUTHORS`, `INVALID_ARGUMENTS`, `DUPLICATE_KEY`다. 읽기 오류는 `ENOENT`, `EACCES`, `EPERM`, `EISDIR` 또는 `IO_ERROR`다. 오류 시 부분 결과를 제공하지 않는다.

## 소스 매핑

| 어댑터 | source / id | revision / locator | 주의 |
| --- | --- | --- | --- |
| Drive | `drive` / 원본 파일의 안정 ID | 제공되는 revision 또는 검증된 변경 토큰 / 원본 링크와 필요한 절·페이지 | 생성 문서와 원본을 구분. 접근 불가를 삭제로 처리하지 않음 |
| Git | `git`, `kind: commit` / 저장소 범위 + 전체 커밋 ID | 전체 커밋 ID / 커밋·파일 위치 | author를 확인 목록과 정확 비교. 새 커밋은 일반적으로 신규 키이며 재작성된 커밋도 신규 |
| Blog | `blog` / 제공자 글 ID 또는 유지되는 정규 URL | 제공자 버전·ETag 또는 어댑터가 계산한 내용 digest / 원본 글 위치 | URL 변경에도 ID 유지 가능하면 유지. 수정 시각만으로 충분한지는 어댑터가 검증 |
| 새 소스 | 충돌하지 않는 고정 네임스페이스 / 소스 내 안정 ID | 변경을 반영하는 안정 버전 / 되짚을 수 있는 위치 | 승인 범위·원본 여부·본인 기여·버전 정책을 먼저 정의. CLI 수정 불필요 |

ETag나 버전이 없다는 이유로 임의 `revision`을 만들지 않는다. 어댑터가 신뢰 가능한 변경 토큰을 제공할 수 없다면 수집 후보를 보류하고 확인한다. 내용 digest 사용은 변경 감지일 뿐 진위 증명은 아니다.

## 합성 예시와 실행

아래 값은 합성 예시다. 실제 자료를 터미널 로그에 출력하지 않는다.

```json
[
  {"source":"drive","id":"synthetic-document","revision":"r2","locator":"https://example.invalid/original","generated":false},
  {"source":"git","kind":"commit","id":"synthetic-repository:synthetic-commit","revision":"synthetic-commit","locator":"https://example.invalid/commit","author":"synthetic-author","generated":false}
]
```

확인 목록의 합성 형식은 `["synthetic-author"]`다. 승인된 로컬 입력 파일을 사용하며 CLI 경로는 설치 위치에 맞게 지정한다.

```sh
# stdout은 비공개 검토 파이프로 연결하거나, 아래처럼 승인된 새 파일에만 저장한다.
# CAREER_ROOT와 RUN_NAME은 사용자가 지정. 자동 추정하거나 기존 디렉터리를 만들지 않는다.
# 대상 inbox 하위 디렉터리는 이미 존재하고 승인되어 있어야 한다.
(umask 077; set -C
 node skills/career/scripts/evidence.mjs \
   --previous "$PREVIOUS_JSON" --authors "$AUTHORS_JSON" \
   < "$OBSERVED_JSON" > "$CAREER_ROOT/inbox/$RUN_NAME.json")
```

최초 실행은 `--previous`를 생략한다. 전체 결과 객체를 다음 `--previous`로 주지 말고, 검토 후 승인한 `snapshot` 배열을 **별도 새 버전 파일**로 보관한다. 예시 리다이렉션은 셸의 쓰기이며 CLI 자체의 기능이 아니다. 호출자가 루트 이탈·심볼릭 링크를 거부하고 대상 경로·생성 범위를 먼저 확인해야 한다. 실패 시 셸이 만든 빈 출력 파일을 승인된 상태로 취급하지 않는다. CLI는 파일을 정리하거나 덮어쓰지 않는다.

## 충돌·보류·재시도와 주기 실행

1. 신규·변경은 `inbox/`의 검토 후보이지 확정 경력 사실이 아니다. revision이 달라도 최신이라는 보장은 없다. 서로 다른 출처의 날짜·역할·수치 충돌은 자동 병합하지 않고 양쪽 locator와 버전을 사용자에게 확인한다. 이 CLI는 의미 충돌을 판정하지 않는다.
2. 실측/추정, 당시 판단/사후 해석, 본인의 구현/팀 성과를 구분하고 구현·대안·트레이드오프를 원문에서 보존한다. 비교 결과만으로 이력서 문장을 만들거나 지원 완료를 기록하지 않는다.
3. 보류는 확인된 author 목록 또는 원본 메타데이터를 받은 뒤 재시도한다. 중복 오류는 어댑터에서 키 충돌을 해결하되 상충 기록을 임의로 하나만 고르지 않는다.
4. 접근 실패·부분 수집·빈 관측은 삭제 신호가 아니다. 미관측 이전 항목은 계속 유지한다. 실제 삭제/철회는 별도 사용자 검토 대상이다.
5. 검토 전에는 기존 승인 스냅샷으로 재실행한다. 동일 입력이면 동일 결과다. 승인한 새 스냅샷을 기준으로 반복하면 이미 반영된 관측은 동일로 분류된다. 검토되지 않은 변경까지 snapshot 후보 전체를 자동 승인하지 않는다.
6. 사용자가 수집 범위와 주기에 명시적으로 동의하면 외부 cron·사용자 타이머·수동 주간 작업이 승인된 어댑터 → 이 CLI → **새 비공개 검토 파일** 순으로 실행하도록 구성할 수 있다. 겹치는 실행은 호출자가 잠금으로 막고, 매번 마지막 **승인** 스냅샷을 사용한다. 타이머는 스냅샷 자동 승격·wiki 수정·Notion/Drive 쓰기·실제 지원을 수행하지 않는다. 여기서는 스케줄을 등록하지 않는다.

## 검증

```sh
mise exec -- node --test tests/career-evidence.test.mjs
```

실제 CLI를 격리된 임시 디렉터리에서 합성 데이터로 실행한다. 분류·멱등성·키 충돌·미관측 유지·생성본/author 보류·오류 코드·기존 파일 및 디렉터리 상태 보존을 검증한다. 실제 Drive·Git·Blog 접근, 개인 Vault, 스케줄러 연동은 이 테스트 범위가 아니다.
