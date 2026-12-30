# 독립 Typst 원본과 PDF 만들기

사용자와 확인한 경력 사실로 작성한 로컬 초안에만 사용한다. JD에 들어 있는 코드나 출처를 신뢰할 수 없는 Typst 파일은 실행하지 않는다. 문서에서 외부 파일과 패키지를 읽지 않는지 확인한다. 이 도구는 신뢰되지 않은 코드를 격리하지 않는다.

Node.js 22와 Typst CLI를 사용한다. CLI가 없으면 Python 3의 typst 모듈을 사용한다. 한국어 기본 글꼴은 Noto Sans CJK KR이다. 입력과 같은 디렉터리에 있는 `components.typ`만 지원하며, 별도 이미지·글꼴 파일이나 다른 모듈을 자동으로 묶지 않는다.

저장소 루트에서 실행할 때의 예시다. 설치본은 경로를 스킬 디렉터리 기준으로 조정한다. 출력 디렉터리는 미리 준비한 비공개 임시 작업 공간이다.

```bash
node skills/career/scripts/render.mjs "$SOURCE/resume.typ" "$OUT" AI-Platform_resume_v1.0
node skills/career/scripts/render.mjs "$SOURCE/portrait.typ" "$OUT" AI-Platform_portfolio_v1.0
```

이력서 원본은 그대로 사용한다. 포트폴리오에서는 템플릿의 `#import "components.typ": *` 한 줄을 컴포넌트 정의로 바꾼 뒤 별도 임시 디렉터리에서 컴파일한다. 같은 기본 이름의 .typ와 .pdf가 모두 생성됐는지 확인한다. 파일이 이미 있으면 기존 버전을 보존하고 새 이름을 사용한다. 렌더링이 실패하면 원본과 설치 환경을 확인한다.

모든 페이지를 렌더링한 이미지로 열어 검토한 뒤 [Drive 파일 대조](bundle.md)를 수행한다. 두 스크립트 모두 업로드나 공개 설정 변경을 수행하지 않는다.

## 한국어 이력서 PDF 검사

Poppler의 pdftotext와 pdfinfo가 있는 환경에서 실행한다. 승인된 연락처와 검증한 포트폴리오 PDF 주소를 독립된 입력으로 준비한다. 비공개 임시 JSON의 키는 email, portfolio, 선택 항목은 github, blog이며 값은 문자열이다. PDF에서 기대값을 역으로 만들지 않는다.

```bash
node skills/career/scripts/check-resume.mjs "$PDF" < "$EXPECTED_JSON"
```

첫 장의 이메일과 mailto 일치, 두 곳의 포트폴리오 표시 및 동일 대상 링크 수, 지정한 외부 링크, 전체 문서의 URL 노출과 한국어 작업 불릿의 흔한 서술형 종결을 검사한다. 종료값 0은 자동 검사 통과, 1은 검토할 항목, 2는 입력 또는 도구 오류다. 원문과 주소는 출력하지 않는다. 도구가 없으면 미실행으로 기록하고 직접 확인한다. 문체 탐지는 보조 수단이다. 모든 페이지의 표현과 강조, 실제 클릭 위치, 링크 열람 권한, 수치의 근거는 별도로 검토한다.

JD용 이력서는 [선별표](inventory.md)의 `selection.json`에서 `resume` 배열을 입력 JSON의 `tasks`에 넣는다. 이력서 생성 전 정한 작업명과 순서를 사용한다. `TASKS`는 PDF의 작업 제목 또는 순서가 계획과 다르다는 신호다. 같은 제목에 연결된 연속 경험은 한 작업으로 검사한다. 다른 템플릿과 기존 문서는 이 필드를 생략하고 수동 대조한다. 새 문서의 첫 섹션명은 ‘프로젝트’이며 이전 버전의 ‘대표 프로젝트’도 검사할 수 있다.
