// 독립 가상 예시. 모든 내용은 작성법 시연용이며 실제 경력이 아닙니다.
#let person = "가상 지원자"
#let position = "백엔드 개발자"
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
#let title(body, gap: 24pt) = block(above: gap, below: 14pt, sticky: true,
  grid(columns: (auto, 1fr), column-gutter: 10pt, align: horizon,
    text(16pt, teal, weight: "bold", body), rule))
#let dated(body, period) = grid(
  columns: (1fr, auto), align: (left + horizon, right + horizon),
  body, text(9.5pt, gray, period))
#let entry(name, period, stack, overview, role, first: false) = [
  #if not first [
    #v(19pt)
    #line(length: 100%, stroke: 0.55pt + rgb("#ccd5dd"))
    #v(19pt)
  ]
  #dated(text(15pt, ink, weight: "bold", name), period)
  #v(10pt)
  #text(10pt, gray, stack)
  #v(10pt)
  #overview
  #v(8pt)
  #text(10.5pt, gray, role)
]
#let metric(body) = box(fill: rgb("#def4ed"), radius: 1.5pt, inset: (x: 2pt), outset: (y: 1pt),
  text(teal, weight: "bold", body))
#let result(body, first: false) = block(above: if first { 13pt } else { 17pt }, sticky: true, inset: (left: 5pt),
  grid(columns: (14pt, 1fr), text(black, 12pt)[•], text(12pt, ink, weight: "bold", body)))
#let point(body) = block(above: 8pt, inset: (left: 19pt),
  grid(columns: (12pt, 1fr), text(gray)[–], body))
#let info(label, body, period) = block(above: 12pt,
  dated([#box(width: 41pt, text(10pt, ink, weight: "bold", label))#body], period))
#let article(url, name, summary) = block(above: 10pt, breakable: false)[
  #result(first: true, link(url)[#name~↗])
  #point(summary)
]
#let projects() = [
  #pagebreak()
  #title[프로젝트]
]
#let strength(label, example) = block(above: 11pt, breakable: false,
  grid(columns: (103pt, 1fr), text(11pt, ink, weight: "bold", label), example))
#let web-link(url, label) = link(url, text(teal, weight: "bold", underline(label)))
#let portfolio-link(label) = link(portfolio,
  box(fill: rgb("#e6f5f2"), stroke: 0.5pt + rgb("#65ada2"), radius: 3pt,
    inset: (x: 9pt, y: 3pt), text(10.5pt, teal, weight: "bold")[#label　↗]))
#let contacts() = text(10.5pt, gray, (
  if email != none { link("mailto:" + email, email) },
  if github != none { web-link(github)[GitHub] },
  if blog != none { web-link(blog)[개인 기술 블로그] },
  if portfolio != none { web-link(portfolio)[기술 포트폴리오 ↗] },
).filter(item => item != none).join(h(16pt)))
#let featured() = if portfolio == none {
  title[프로젝트]
} else {
  block(above: 24pt, below: 14pt, sticky: true,
    grid(columns: (auto, 1fr, auto), column-gutter: 10pt, align: horizon,
      text(16pt, teal, weight: "bold")[프로젝트], rule,
      portfolio-link[기술 포트폴리오 보기]))
}
#let detail(url, label) = block(above: 8pt, inset: (left: 19pt),
  text(10pt, teal, link(url)[#label ↗]))

#text(25pt, ink, weight: "bold", person)#h(18pt)#text(15pt, ink, weight: "bold", position)
#v(16pt)
#contacts()
#title[소개]
#if compact [
가상 도서 분류 도구의 입력 검증을 구현했습니다.
잘못된 입력의 처리 범위를 명시하고 합성 자료로 확인했습니다.
] else [
*도서관 실습 도구의 입력 검증과 예약 저장을 구현했습니다.*
#strength([입력 오류 격리], [필수 항목이 빠진 행만 골라 분류를 계속합니다.])
#strength([중복 기록 방지], [한 예약을 여러 번 전송해도 기존 기록을 사용합니다.])
]
#title[경력]
#dated([#text(12pt, ink, weight: "bold")[가상 종이별 연구소] · 실습 개발자], [2041.02 \~ 2042.05])
#featured()
#entry([도서 목록 일괄 분류 도구], [개발 2042.01 \~ 2042.02#linebreak()시험 2042.04 \~ 2042.05], [Python · CSV],
  [사서가 CSV 목록을 올려 도서를 주제별로 분류하는 실습 도구입니다.],
  [개발자 2명 / 입력 검증 및 오류 처리 구현], first: true)
#result(first: true)[입력 오류가 있는 행을 분리해 도서 분류 중단 방지]
#point[필수 항목이 누락된 행 하나로 전체 파일 처리가 중단되는 현상 확인]
#point[정상 행의 재처리를 피하기 위해 오류 행을 별도 검토 목록으로 분리]
#point[합성 데이터 100건 중 누락 5건을 제외한 #metric[정상 95건 모두 분류] 확인]
#result[오류 위치 표시로 원본 대조 절차 간소화]
#point[검토 목록에 원본 행 번호와 누락 항목을 함께 기록]
#point[검토자가 *원본 전체를 검색하지 않고 수정할 행을 식별*할 수 있도록 지원]
#projects()
#entry([실습실 예약 서비스], [2041.04 \~ 2041.08], [JavaScript · SQLite],
  [학생이 실습실 이용 시간을 신청하고 예약 내역을 조회하는 서비스입니다.],
  [개발자 1명 / 예약 저장 로직 구현], first: true)
#result(first: true)[예약 요청 식별자로 재전송 시 중복 기록 방지]
#point[저장은 끝났지만 응답이 끊긴 경우, 재전송으로 같은 예약이 두 번 기록되는 문제 재현]
#point[요청 식별자가 같으면 기존 예약을 조회해 결과를 반환하도록 저장 로직 변경]
#point[동일한 요청을 순차적으로 3회 전송해 #metric[예약 1건 유지] 확인]
#title[기술 블로그 기고]
#article("https://example.invalid/article")[도서 목록의 잘못된 행만 분리하기][누락 필드를 먼저 검사하고 오류 행을 별도로 돌려주는 입력 검증 방식 소개]
#title[학력 · 자격 · 교육 · 활동]
#info([학력], [가상대학교 소프트웨어학과 학사], [2040.02 졸업])
#info([자격], [가상 자료처리 자격], [2041.09 취득])
#info([교육], [가상 소프트웨어 설계 과정], [2040.09 수료])
#info([활동], [가상 도서관 데이터 실습 멘토], [2041.05 \~ 2041.08])
