// 모든 내용과 수치는 독립적인 가상 예제이며 경력 사실이 아니다.
#import "components.typ": *
#let person="가상 작성자"
#let role="플랫폼 엔지니어 · 가상 예제"
#let project="종이별 문서 변환 실험실"
#set document(title:project,author:person)
#set text(font:"Noto Sans CJK KR",lang:"ko",size:11.3pt,fill:rgb("202b35"))
#set par(leading:8.5pt,spacing:10pt,linebreaks:"simple")
#set page(paper:"a4",margin:(x:18mm,top:22mm,bottom:21mm),footer:context [#rule #v(3pt) #text(9pt,gray)[#person / #role #h(1fr) #counter(page).display("01 / 01",both:true)]])

// 가상 시스템의 편집용 Mermaid. 질문은 ‘편집기에서 제출한 문서가 어디에 기록되는가?’
// flowchart LR
// A[편집기] -->|변환 요청| B[접수 API]
// B -->|작업 등록| C[작업 처리]
// C -->|결과 기록| D[결과 저장소]
#let architecture="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 680 88'>
<g font-family='Noto Sans CJK KR' font-size='14' text-anchor='middle' fill='#192f47'>
<rect x='1' y='27' width='113' height='48' fill='white' stroke='#516478' rx='5'/>
<rect x='189' y='27' width='113' height='48' fill='#fce7c3' rx='5'/>
<rect x='377' y='27' width='113' height='48' fill='#086960' rx='5'/>
<rect x='565' y='27' width='113' height='48' fill='white' stroke='#516478' rx='5'/>
<text x='57' y='56'>편집기</text><text x='245' y='56'>접수 API</text>
<text x='433' y='56' fill='white'>작업 처리</text><text x='621' y='56'>결과 저장소</text>
<path d='M114 51h70m-8 -6l8 6 -8 6 M302 51h70m-8 -6l8 6 -8 6 M490 51h70m-8 -6l8 6 -8 6' stroke='#192f47' stroke-width='2' fill='none'/>
<text x='151' y='39'>변환 요청</text><text x='339' y='39'>작업 등록</text><text x='527' y='39'>결과 기록</text>
</g></svg>"
#let task-name=[완료 결과 재사용으로 문서 중복 변환 방지]
#chapter(project,person)[
#text(22pt,navy,weight:"bold")[#project]
#v(4pt)
편집자가 문서를 변환하고 처리 상태를 확인하는 가상 서비스입니다.
#meta[기간 · 인원][2032.03–2032.04 / 개발자 4명]
#meta[담당 범위][재시도 상태 모델 직접 설계 · 요청 인터페이스 공동 설계]
#meta[기술][상태 머신 · 작업 큐 · 로컬 테스트]
#rule
#illustration[문서 변환 요청부터 결과 기록까지 · 가상 구조] <system>
#image(bytes(architecture),format:"svg",width:100%,alt:"편집기의 변환 요청을 API가 접수하고 처리기가 결과를 저장")
#meta[설계 범위][직접 — 작업 처리 / 공동 — 접수 API / 기존 — 편집기와 결과 저장소]
#sub[핵심 성과]
- 완료된 문서 재요청 시 저장된 결과 반환
- 가상 시험에서 전체 p95 #hi[24초 → 18초] #see(<comparison>)[표 1]
#task(task-name)
#sub[문제 상황]
- 변환 도중 연결이 끊기면 편집기에서 기존 작업의 처리 상태를 확인하기 어려움
- 재요청마다 같은 문서를 다시 변환해 처리 슬롯 점유 #see(<system>)[그림 1]
#sub[설계 및 구현]
- *접수와 완료 상태 분리*
  - 연결을 유지한 채 변환 완료를 기다리는 대신 요청 접수 시 작업 ID 반환
  - 편집기가 해당 ID로 작업 상태를 조회하도록 인터페이스 공동 설계
- *재시도 대상 제한*
  - 성공한 작업에는 저장된 결과 반환
  - 실패한 작업은 사용자가 재시도를 요청한 경우에만 재개
#pagebreak()
#task(repeat:true, task-name)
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
#sub[적용 결과]
- 가상 로컬 시험에서 완료 작업 재요청 시 처리 슬롯 추가 점유 방지
- 변경 전후 접수부터 결과 확인까지의 전체 p95가 24초에서 18초로 감소
#comparison[문서 변환 요청의 전체 p95 · 가상 시험] <comparison>
#tab((34%,22%,22%,22%),[지표],[Before],[After],[변화],[전체 p95],[24초],[18초],[25% 감소])
#note[3월 8일 매번 변환 · 3월 9일 결과 재사용. 각 10분간 같은 문서 요청 40건을 재생했다.]
#fig[그래프 1][1분 구간별 p95 · 기준 구성은 변경 전, 비교 구성은 변경 후] <trend>
#chart((8,12,16,20,24,28,26,22,20,18),(7,10,14,16,18,20,18,16,14,12))
#note[그래프는 합성한 구간값이다. 표의 전체 p95는 구간 p95의 평균으로 계산하지 않는다.]
#sub[설계상 고려사항]
- 결과 재사용 기간이 늘어날수록 저장 공간과 만료 처리 부담 증가
- 순차 요청만 시험해 동시 재시도 시 중복 실행 가능성은 추가 검증 필요
]
