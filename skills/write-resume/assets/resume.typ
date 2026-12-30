// 독립 가상 예시. 모든 내용은 작성법 시연용이며 실제 경력이 아닙니다.
#let person = "가상 지원자"
#let position = "AI Platform Engineer"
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
#let projects() = [
  #pagebreak()
  #title[주요 프로젝트]
]
#let strength(label, example) = block(above: 11pt, breakable: false)[
  #grid(columns: (14pt, 1fr), text(teal)[•], [
    #text(11pt, ink, weight: "bold", label)
    #v(8pt)
    #set par(leading: 7pt)
    #example
  ])
]

#text(25pt, ink, weight: "bold", person)#h(18pt)#text(15pt, teal, weight: "bold", position)
#v(16pt)
#text(10.5pt, gray)[#link("mailto:sample@example.invalid")[가상 연락처] #h(20pt) #link("https://example.invalid/portfolio")[가상 포트폴리오]]
#title[소개]
#if compact [
가상 도서 분류 실험의 입력 검증을 구현했습니다.
잘못된 입력의 처리 범위를 명시하고 합성 자료로 확인했습니다.
] else [
#strength([입력 조건을 명시합니다.], [가상 도서 분류 실험에서 누락 필드의 처리 규칙을 정의했습니다.])
#strength([변경의 한계를 함께 기록합니다.], [가상 예약 도구의 재전송 검증 결과와 미검증 동시성 조건을 분리했습니다.])
]
#title[경력]
#dated([#text(12pt, ink, weight: "bold")[가상 종이별 연구소] · 실습 개발자], [2041.02 – 2042.05])
#title[주요 프로젝트]
#entry([가상 도서 분류 실험], [2042.01 – 2042.04], [Python · CSV],
  [합성 도서 목록을 분류하는 교육용 실험입니다.],
  [가상 학습 팀 · 입력 검증 담당], first: true)
#result[입력 검증과 오류 격리]
#point[누락 필드를 먼저 검사하고 오류 행을 별도 결과로 분리]
#point[전체 중단 방식과 비교하여 정상 행 처리 지속을 선택하되 오류 검토 부담을 기록]
#point[합성 입력으로 정상·누락·빈 파일 동작 확인. 운영 효과는 미측정]
#v(14pt)
#entry([가상 예약 연습 도구], [2041.04 – 2041.08], [JavaScript · SQLite],
  [요청 재전송 동작을 학습하는 가상 도구입니다.],
  [개인 학습 · 저장 로직 담당], first: true)
#result[동일 요청 식별]
#point[요청 식별자를 저장해 순차 재전송 시 중복 기록 방지]
#point[동시 요청은 검증하지 않아 운영 안정성 성과에서 제외]
#title[학력 · 교육]
#info([교육], [가상 소프트웨어 설계 과정], [2040.09 수료])
