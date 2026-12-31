// 모든 내용과 수치는 독립적인 가상 예제이며 경력 사실이 아니다.
#import "components.typ": *
#let person="가상 작성자"
#let role="플랫폼 엔지니어 · 가상 예제"
#let project="비동기 문서 변환 서비스"
#set document(title:project,author:person)
#set text(font:"Noto Sans CJK KR",lang:"ko",size:11.3pt,fill:rgb("202b35"))
#set par(leading:8.5pt,spacing:10pt,linebreaks:"simple")
#set page(paper:"a4",margin:(x:18mm,top:22mm,bottom:21mm),footer:context [#rule #v(3pt) #text(9pt,gray)[#person / #role #h(1fr) #page-numbers()]])

// conversion.drawio 편집 후 conversion.svg를 내보내고 아래 문자열을 함께 갱신한다.
#let architecture="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 840 400\" font-family=\"Noto Sans CJK KR\">\n  <defs>\n    <marker id=\"a0\" viewBox=\"0 0 10 10\" refX=\"10\" refY=\"5\" markerWidth=\"5\" markerHeight=\"5\" orient=\"auto\">\n      <path d=\"M0 0 L10 5 L0 10 Z\" fill=\"#275b9b\" />\n    </marker>\n    <marker id=\"a1\" viewBox=\"0 0 10 10\" refX=\"10\" refY=\"5\" markerWidth=\"5\" markerHeight=\"5\" orient=\"auto\">\n      <path d=\"M0 0 L10 5 L0 10 Z\" fill=\"#086960\" />\n    </marker>\n    <marker id=\"a2\" viewBox=\"0 0 10 10\" refX=\"10\" refY=\"5\" markerWidth=\"5\" markerHeight=\"5\" orient=\"auto\">\n      <path d=\"M0 0 L10 5 L0 10 Z\" fill=\"#694f94\" />\n    </marker>\n  </defs>\n  <g id=\"front\">\n    <rect x=\"190\" y=\"8\" width=\"307\" height=\"146\" rx=\"9\" fill=\"#edf4ff\" stroke=\"none\" />\n    <text x=\"204\" y=\"34\" text-anchor=\"start\" font-weight=\"700\" font-size=\"18\" fill=\"#275b9b\">01    요청 처리</text>\n    <g id=\"api\">\n      <rect x=\"213\" y=\"64\" width=\"184\" height=\"58\" rx=\"9\" fill=\"#275b9b\" stroke=\"#275b9b\" />\n      <text x=\"305.0\" y=\"99.0\" text-anchor=\"middle\" font-weight=\"700\" font-size=\"18\" fill=\"#ffffff\">작업 접수 및 조회</text>\n    </g>\n  </g>\n  <g id=\"back\">\n    <rect x=\"190\" y=\"172\" width=\"307\" height=\"222\" rx=\"9\" fill=\"#e2f6ef\" stroke=\"none\" />\n    <text x=\"204\" y=\"198\" text-anchor=\"start\" font-weight=\"700\" font-size=\"18\" fill=\"#086960\">02    비동기 변환</text>\n    <g id=\"queue\">\n      <rect x=\"213\" y=\"221\" width=\"184\" height=\"52\" rx=\"9\" fill=\"#ffffff\" stroke=\"#086960\" />\n      <text x=\"305.0\" y=\"253.0\" text-anchor=\"middle\" font-weight=\"700\" font-size=\"18\" fill=\"#086960\">변환 대기열</text>\n    </g>\n    <g id=\"worker\">\n      <rect x=\"213\" y=\"320\" width=\"184\" height=\"52\" rx=\"9\" fill=\"#086960\" stroke=\"#086960\" />\n      <text x=\"305.0\" y=\"352.0\" text-anchor=\"middle\" font-weight=\"700\" font-size=\"18\" fill=\"#ffffff\">문서 변환 처리기</text>\n    </g>\n  </g>\n  <g id=\"storage\">\n    <rect x=\"519\" y=\"8\" width=\"313\" height=\"386\" rx=\"9\" fill=\"#f4effc\" stroke=\"none\" />\n    <text x=\"533\" y=\"34\" text-anchor=\"start\" font-weight=\"700\" font-size=\"18\" fill=\"#694f94\">03    상태와 결과 보관</text>\n    <g id=\"state\">\n      <rect x=\"549\" y=\"64\" width=\"176\" height=\"58\" rx=\"9\" fill=\"#ffffff\" stroke=\"#694f94\" />\n      <text x=\"637.0\" y=\"99.0\" text-anchor=\"middle\" font-weight=\"700\" font-size=\"18\" fill=\"#694f94\">작업 상태 저장소</text>\n    </g>\n    <g id=\"result\">\n      <rect x=\"549\" y=\"320\" width=\"176\" height=\"52\" rx=\"9\" fill=\"#ffffff\" stroke=\"#694f94\" />\n      <text x=\"637.0\" y=\"352.0\" text-anchor=\"middle\" font-weight=\"700\" font-size=\"18\" fill=\"#694f94\">결과 파일 저장소</text>\n    </g>\n  </g>\n  <g id=\"editor\">\n    <rect x=\"5\" y=\"64\" width=\"114\" height=\"58\" rx=\"9\" fill=\"#ffffff\" stroke=\"#275b9b\" />\n    <text x=\"62.0\" y=\"99.0\" text-anchor=\"middle\" font-weight=\"700\" font-size=\"18\" fill=\"#275b9b\">문서 편집기</text>\n  </g>\n  <g id=\"editor-api\" data-source=\"editor\" data-target=\"api\">\n    <path d=\"M119 93.0 L213 93.0\" stroke=\"#275b9b\" fill=\"none\" stroke-width=\"2.2\" marker-end=\"url(#a0)\" />\n    <text x=\"166\" y=\"81\" text-anchor=\"middle\" font-weight=\"500\" font-size=\"16\" fill=\"#275b9b\">제출·조회</text>\n  </g>\n  <g id=\"api-state\" data-source=\"api\" data-target=\"state\">\n    <path d=\"M397 93.0 L549 93.0\" stroke=\"#275b9b\" fill=\"none\" stroke-width=\"2.2\" marker-end=\"url(#a0)\" />\n    <text x=\"474\" y=\"81\" text-anchor=\"middle\" font-weight=\"500\" font-size=\"16\" fill=\"#275b9b\">ID로 상태 확인</text>\n  </g>\n  <g id=\"api-queue\" data-source=\"api\" data-target=\"queue\">\n    <path d=\"M351.0 122 L351.0 221\" stroke=\"#275b9b\" fill=\"none\" stroke-width=\"2.2\" marker-end=\"url(#a0)\" />\n    <text x=\"411\" y=\"146\" text-anchor=\"middle\" font-weight=\"500\" font-size=\"16\" fill=\"#275b9b\">신규 작업 등록</text>\n  </g>\n  <g id=\"queue-worker\" data-source=\"queue\" data-target=\"worker\">\n    <path d=\"M305.0 273 L305.0 320\" stroke=\"#086960\" fill=\"none\" stroke-width=\"2.2\" marker-end=\"url(#a1)\" />\n    <text x=\"338\" y=\"301\" text-anchor=\"middle\" font-weight=\"500\" font-size=\"16\" fill=\"#086960\">전달</text>\n  </g>\n  <g id=\"worker-result\" data-source=\"worker\" data-target=\"result\">\n    <path d=\"M397 346.0 L549 346.0\" stroke=\"#086960\" fill=\"none\" stroke-width=\"2.2\" marker-end=\"url(#a1)\" />\n    <text x=\"474\" y=\"335\" text-anchor=\"middle\" font-weight=\"500\" font-size=\"16\" fill=\"#086960\">결과 기록</text>\n  </g>\n  <g id=\"api-result\" data-source=\"api\" data-target=\"result\">\n    <path d=\"M397 113.3 L461 113.3 L461 248 L637 248 L637.0 320\" stroke=\"#694f94\" fill=\"none\" stroke-width=\"2.2\" marker-end=\"url(#a2)\" stroke-dasharray=\"6 4\" />\n    <text x=\"551\" y=\"236\" text-anchor=\"middle\" font-weight=\"500\" font-size=\"16\" fill=\"#694f94\">완료 파일 조회</text>\n  </g>\n  <g id=\"worker-state\" data-source=\"worker\" data-target=\"state\">\n    <path d=\"M305.0 372 L305 385 L798 385 L798 93 L725 93.0\" stroke=\"#086960\" fill=\"none\" stroke-width=\"2.2\" marker-end=\"url(#a1)\" />\n    <text x=\"755\" y=\"300\" text-anchor=\"middle\" font-weight=\"500\" font-size=\"16\" fill=\"#086960\">완료 처리</text>\n  </g>\n</svg>\n"
#let task-name=[완료 결과 재사용으로 문서 중복 변환 방지]
#chapter(project,person)[
#text(22pt,navy,weight:"bold")[#project]
#v(4pt)
편집자가 문서를 제출하고, 편집기를 닫은 뒤에도 변환 결과를 찾을 수 있는 가상 서비스입니다.
#meta[기간 · 인원][2032.03 #text("~") 2032.04 / 개발자 4명]
#meta[담당 범위][재시도 상태 모델 직접 설계 · 요청 인터페이스 공동 설계]
#meta[기술][상태 머신 · 작업 큐 · 로컬 테스트]
#rule
#sub[시스템 구성]
#illustration[문서 변환 요청부터 결과 기록까지 · 가상 구조] <system>
#image(bytes(architecture),format:"svg",width:100%,alt:"편집기의 변환 요청을 API가 접수하고 처리기가 결과를 저장")
#note[점선은 작업이 이미 완료됐을 때 새 변환을 거치지 않고 파일을 조회하는 경로입니다.]
- 접수 API에서 작업 ID를 발급해 편집기 연결이 끊겨도 처리 상태 조회 가능
- 작업 처리기가 결과를 저장하면 편집기는 같은 ID로 완료 문서 조회
#work-index()
#pagebreak()
#task(task-name)
#sub[문제 상황]
- 변환 도중 연결이 끊기면 편집기에서 기존 작업의 처리 상태를 확인하기 어려움
- 재요청마다 같은 문서를 다시 변환해 처리 슬롯 점유 #see(<system>)[그림 1]
#sub[설계 판단]
- *접수 시점에 작업 ID 발급*
  - 완료 응답에만 식별자를 담으면 연결이 끊긴 편집기가 같은 작업을 다시 찾기 어려움
  - 접수 직후 ID를 돌려주고 편집기가 보관하도록 결정
- *완료 작업의 결과 보관*
  - 매번 다시 변환하는 비용을 줄이는 대신 보관 기간 동안 저장 공간 사용
#sub[구현]
- *접수와 완료 상태 분리*
  - 작업 처리기가 결과를 기록한 뒤 해당 작업을 완료 상태로 전환
  - 접수 API가 ID로 완료 상태를 확인하면 저장된 결과를 반환하도록 공동 설계
- *재시도 대상 제한*
  - 처리 중인 작업은 현재 상태만 반환하고 새 변환은 등록하지 않음
  - 실패한 작업은 사용자가 재시도를 요청한 경우에만 재개
#code[의사 코드][작업 상태에 따른 재시도 판단][
```text
if status == completed:
    return stored_result
if status == failed and retry_requested:
    return resume_job()
else:
    return current_status
```
]
#pagebreak()
#task(repeat:true, task-name)
#sub[적용 결과]
- 가상 로컬 시험에서 완료 작업 재요청 시 처리 슬롯 추가 점유 방지
- 변경 전후 접수부터 결과 확인까지의 전체 p95가 24초에서 18초로 감소
#comparison[문서 변환 요청의 전체 p95 · 가상 시험] <comparison>
#tab((34%,22%,22%,22%),[지표],[Before],[After],[변화],[전체 p95],[24초],[18초],[25% 감소])
#note[같은 처리 슬롯 1개에서 신규 요청 30건과 완료 ID 재요청 10건을 같은 순서로 재생했다. 각 구성의 관측 구간은 10분이다.]
#fig[그래프 1][1분 구간별 p95 · 기준 구성은 변경 전, 비교 구성은 변경 후] <trend>
#chart((8,12,16,20,24,28,26,22,20,18),(7,10,14,16,18,20,18,16,14,12))
#note[그래프는 합성한 구간값이다. 표의 전체 p95는 구간 p95의 평균으로 계산하지 않는다.]
#sub[설계상 고려사항]
- 결과 재사용 기간이 늘어날수록 저장 공간과 만료 처리 부담 증가
- 순차 요청만 시험해 동시 재시도 시 중복 실행 가능성은 추가 검증 필요
]
