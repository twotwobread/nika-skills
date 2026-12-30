# Typst 제작과 배포

1. 기존 원본·PDF의 버전을 맞추고 변경 범위를 확인한다. 신규 작업은 `portrait.typ`와 `components.typ`를 승인된 임시 폴더에 둔다. 원본 파일은 보존한다.
2. 예제의 가상 작성자·프로젝트·기간·역할·기술·본문·수치·배열·메타데이터를 확인된 자료로 교체한다. 링크가 필요하면 공개 승인을 확인한다. 개인 Drive나 추가 npm 패키지는 필요 없다.
3. `#import "components.typ": *`를 유지한다. Noto Sans CJK KR Regular·Bold 설치를 확인한다. 대체 한국어 폰트를 사용하면 이름을 지정하고 다시 렌더링한다. 요청 언어에 맞게 `lang`도 변경한다.
4. `typst compile portrait.typ portrait.pdf`로 **실제 PDF**를 만든다. Python Typst가 있으면 `typst.compile("portrait.typ", output="portrait.pdf")`도 가능하다. 컴파일 실패를 제출 성공으로 처리하지 않는다.
5. PDF의 모든 페이지를 로컬 도구로 이미지화해 실제로 연다. 예상 페이지 수·빈 페이지·한글 글리프·잘림·한 글자 줄바꿈·표·각주·꼬리말·화살표·링크 목적지를 확인한다. 축소/실제 크기 양쪽에서 보고 수정 후 다시 렌더링한다. 공통 함수를 바꾸면 세로 문서를 재검수한다.
6. 작업 중에는 의존 파일을 함께 보관한다. **배포본은 import 한 줄을 components.typ 본문으로 치환한 인라인 .typ**를 권장한다. 별도 빈 임시 폴더에서 다시 컴파일해 독립성을 확인한다. career에 버전 파일명 .typ와 PDF를 전달한다. 버전 폴더는 사용하지 않는다.

## 함수 계약

| 기능 | 함수 |
|---|---|
| 프로젝트 | `chapter(name,person,body)` 블록마다 새 페이지·검은 불릿 및 작업·그림·표 카운터 초기화. 제목과 같은 name을 넘기면 두 번째 장부터 머리말에 표시 |
| 주요 작업 | 독립 소개 끝에 `#work-index()`와 `#pagebreak()` 사용. 다음 프로젝트 전까지 작업 시작 위치를 자동 수집해 링크 생성. 시작 쪽은 `2p`·`10p` 형식. 반복 제목은 제외 |
| 쪽 번호 | 꼬리말에서 `#page-numbers()` 사용. 첫 아홉 쪽만 0으로 채움 |
| 자동 번호 | `task(t)`, 같은 작업 다음 장은 `task(repeat:true,t)`, `illustration(t)`, `comparison(t)` |
| 세로 제목·본문 | `title(n,t)`, `sub(t)`, `meta(a,b)`, `note(t)` |
| 강조·표·코드 | `hi(t)`, `tab(cols,..cells)`, `code(tag,caption,body)` |
| 내부 참조 | `fig(a,b)` 뒤 유일한 라벨, `see(dest,t)` |
| 구조·상태 | `panel`, `lane`, `tag`, `own`, `shared`, `transition(a,b,c,d)` |
| 그래프 | `chart(fixed,auto-series)`: 각 배열 10개, 1분 구간, 0–50초. 다른 데이터는 길이 검사·좌표·눈금·단위·범례를 함께 변경 |

문서 설정·프로젝트 데이터는 진입 파일, 스타일은 components에 둔다. 본문은 grid·block·list로 흐르게 하고 place는 고정 그림 내부에 한정한다. 제목·캡션은 sticky, 짧은 코드·그림은 필요할 때만 breakable:false를 사용한다. 긴 블록은 나눈다. 페이지 번호는 counter(page), 작업·그림·표 번호는 프로젝트 안에서 자동으로 갱신한다. 기존 수동 함수 title·fig와 섞어 번호가 어긋나지 않게 한다. 내부 링크의 라벨은 문서 전체에서 유일하게 지정하고 표시 번호를 PDF와 대조한다. 코드와 특수문자는 raw 또는 문자열로 처리한다.

최종 점검은 문제 상황과 적용 결과를 연달아 읽고, 각 불릿이 선택 이유·직접 변경·검증 중 하나를 설명하는지 확인한다. 컴파일 성공과 시각 검수 완료는 별도로 보고한다.
