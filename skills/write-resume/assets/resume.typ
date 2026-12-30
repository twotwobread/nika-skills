// 독립 가상 예시. 모든 내용은 작성법 시연용이며 실제 경력이 아닙니다.
#let person = "가상 지원자"
#let position = "AI Platform Engineer"
// 공개 승인된 제출용 주소로 교체. 없는 링크는 none으로 설정
#let email = "sample@example.invalid"
#let github = "https://example.invalid/github"
#let blog = "https://example.invalid/blog"
#let portfolio = "https://example.invalid/portfolio"
#let compact = false
#let language = "ko"
// Noto Sans CJK KR Regular / Bold 설치 후 typst compile 명령으로 출력
#set document(title:person+" | "+position,author:person)
#let ink = rgb("#192f47")
#let teal = rgb("#086960")
#let gray = rgb("#516478")
#set text(font: ("Noto Sans CJK KR", "Noto Sans KR"), lang: language, size: 11pt, fill: rgb("#29394b"))
#set par(leading: 8pt, spacing: 0pt, linebreaks: "simple")
#set block(spacing: 0pt)
#let rule = line(length: 100%, stroke: 0.65pt + rgb("#9cbab8"))
#set page(paper: "a4", margin: (x: 17mm, top: 16mm, bottom: 19mm), footer-descent: 12%, footer: context [
  #rule
  #v(6pt)
  #text(9pt, gray)[#person　/　#position #h(1fr) #counter(page).display("01 / 01", both: true)]
])

// 모든 페이지에 공통으로 적용하는 제목과 프로젝트 서식
#let title(body, gap: 20pt) = block(above: gap, below: 13pt, sticky: true,
  grid(columns: (auto, 1fr), column-gutter: 10pt, align: horizon,
    text(16pt, teal, weight: "bold", body), rule))
#let dated(body, period) = grid(
  columns: (1fr, auto), align: (left + horizon, right + horizon),
  body, text(9.5pt, gray, period))
#let entry(name, period, stack, overview, role, first: false) = [
  #if not first [
    #v(14pt)
    #line(length: 100%, stroke: 0.55pt + rgb("#ccd5dd"))
    #v(14pt)
  ]
  #dated(text(15pt, ink, weight: "bold", name), period)
  #v(10pt)
  #text(10pt, gray, stack)
  #v(10pt)
  #overview
  #v(8pt)
  #text(10.5pt, gray, role)
]
#let result(body) = block(above: 17pt, sticky: true, inset: (left: 5pt),
  grid(columns: (14pt, 1fr), text(teal, 12pt)[•], text(12pt, ink, weight: "bold", body)))
#let point(body) = block(above: 8pt, inset: (left: 19pt),
  grid(columns: (12pt, 1fr), text(gray)[–], body))
#let info(label, body, period) = block(above: 12pt,
  dated([#box(width: 41pt, text(10pt, ink, weight: "bold", label))#body], period))
#let article(url, name, summary) = block(above: 10pt, breakable: false)[
  #text(11pt, teal, weight: "bold", link(url)[#name ↗])
  #v(6pt)
  #text(10.5pt, ink, summary)
]
#let projects() = [
  #pagebreak()
  #title[주요 프로젝트]
]
#let strength(label, example) = block(above: 10pt, breakable: false,
  grid(columns: (103pt, 1fr), text(11pt, ink, weight: "bold", label), example))
#let portfolio-link(label) = link(portfolio, text(10.5pt, teal, weight: "bold")[#label ↗])
#let contacts() = text(10.5pt, gray, (
  if email != none { link("mailto:" + email, email) },
  if github != none { link(github)[GitHub] },
  if blog != none { link(blog)[개인 기술 블로그] },
  if portfolio != none { portfolio-link[기술 포트폴리오] },
).filter(item => item != none).join(h(16pt)))
#let featured() = if portfolio == none {
  title[대표 프로젝트]
} else {
  block(above: 20pt, below: 13pt, sticky: true,
    grid(columns: (auto, 1fr, auto), column-gutter: 10pt, align: horizon,
      text(16pt, teal, weight: "bold")[대표 프로젝트], rule,
      portfolio-link[기술 포트폴리오 보기]))
}
#let detail(url, label) = block(above: 8pt, inset: (left: 19pt),
  text(10pt, teal, link(url)[#label ↗]))

#text(25pt, ink, weight: "bold", person)#h(18pt)#text(15pt, teal, weight: "bold", position)
#v(16pt)
#contacts()
#title[소개]
#if compact [
가상 도서 분류 실험의 입력 검증을 구현했습니다.
잘못된 입력의 처리 범위를 명시하고 합성 자료로 확인했습니다.
] else [
도서 분류 실험과 예약 도구를 개발하며 입력 오류와 요청 재전송에 대응했습니다.
#strength([입력 오류 격리], [도서 정보가 누락된 행을 분리해 나머지 도서의 분류를 계속합니다.])
#strength([중복 기록 방지], [예약 요청을 다시 받으면 식별자로 기존 기록을 확인합니다.])
]
#title[경력]
#dated([#text(12pt, ink, weight: "bold")[가상 종이별 연구소] · 실습 개발자], [2041.02 – 2042.05])
#featured()
#entry([가상 도서 분류 실험], [2042.01 – 2042.04], [Python · CSV],
  [사서가 도서 목록을 일괄 분류하고 입력 오류가 있는 도서만 따로 검토할 수 있는 교육용 도구입니다.],
  [가상 학습 팀 · 입력 검증 담당], first: true)
#result[입력 오류가 있는 행을 분리해 도서 분류 중단 방지]
#point[필수 항목이 누락된 행 하나로 전체 파일 처리가 중단되는 현상 확인]
#point[정상 행의 재처리를 피하기 위해 필수 항목을 먼저 검사하고 오류 행을 검토 목록에 저장]
#point[합성 데이터 100건 중 누락 5건을 분리하고 *정상 95건 모두 분류* 확인]
#projects()
#entry([가상 예약 연습 도구], [2041.04 – 2041.08], [JavaScript · SQLite],
  [학생이 실습실을 예약하고 재시도한 신청의 처리 결과를 확인하는 가상 도구입니다.],
  [개인 학습 · 저장 로직 담당], first: true)
#result[예약 요청 식별자로 재전송 시 중복 기록 방지]
#point[요청 식별자가 같으면 기존 예약을 조회해 결과를 반환하도록 저장 로직 변경]
#point[동일한 요청을 순차적으로 3회 전송해 *예약 1건 유지* 확인]
#title[기술 블로그 기고]
#article("https://example.invalid/article")[도서 목록의 잘못된 행만 분리하기][누락 필드를 먼저 검사하고 오류 행을 별도로 돌려주는 입력 검증 방식 소개]
#title[학력 · 자격 · 교육 · 활동]
#info([학력], [가상대학교 소프트웨어학과 학사], [2040.02 졸업])
#info([자격], [가상 자료처리 자격], [2041.09 취득])
#info([교육], [가상 소프트웨어 설계 과정], [2040.09 수료])
#info([활동], [가상 도서관 데이터 실습 멘토], [2041.05 – 2041.08])
