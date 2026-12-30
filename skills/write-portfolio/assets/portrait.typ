// 모든 내용과 수치는 독립적인 가상 예제이며 경력 사실이 아니다.
#import "components.typ": *
#let person="가상 작성자"
#let role="플랫폼 엔지니어 · 가상 예제"
#let project="종이별 문서 변환 실험실"
#set document(title:project,author:person)
#set text(font:"Noto Sans CJK KR",lang:"ko",size:11.3pt,fill:rgb("202b35"))
#set par(leading:8.5pt,spacing:10pt,linebreaks:"simple")
#set list(marker:text(black)[•],body-indent:9pt,spacing:8pt)
#set page(paper:"a4",margin:(x:18mm,top:22mm,bottom:21mm),header:[#text(9pt,green,weight:"bold")[기술 포트폴리오 · 합성 예제] #h(1fr) #text(9pt,gray)[#person]],footer:context [#rule #v(3pt) #text(9pt,gray)[#person / #role #h(1fr) #counter(page).display("01 / 01",both:true)]])
#text(22pt,navy,weight:"bold")[#project]

가상의 편집자가 문서를 변환하고 처리 상태를 확인하는 연습용 서비스
#meta[기간 · 인원][가상 일정 2032.03–2032.04 / 가상 팀 4명]
#meta[담당 범위][재시도 상태 모델 직접 설계, 요청 인터페이스 공동 설계]
#meta[기술][상태 머신 · 작업 큐 · 로컬 테스트]
#rule
#let task=[중복 요청의 처리 상태를 분리하는 설계]
#title([01],task)
#sub[문제 상황]
- 같은 문서를 다시 요청하면 처리 중인지 실패했는지 구별하기 어려운 가상 상황
#sub[문제 해결 과정]
- *접수와 완료 상태를 분리*
  - 접수 응답에 작업 식별자를 반환하고 완료 여부는 별도 조회
  - 동기 대기 대안보다 연결 점유가 적지만 상태 보관과 정리 비용이 추가됨
- *재시도 범위를 명시*
  - 성공한 작업은 결과를 재사용하고 실패한 작업만 명시적 요청으로 재개
#code[의사 코드][가상 동작 명세][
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
- #hi[접수와 처리 완료를 구별하는 인터페이스]를 예제로 구성 #see(<state>)[그림 1]
- 가상 로컬 시험에서 완료 결과 재사용, 실패 작업은 재시도 요청 시에만 재개
- 동시 재시도에 따른 중복 실행과 작업 상태 보관 비용은 미검증
#pagebreak()
#title([01],task)
#fig[그림 1][가상 요청의 접수와 결과 기록 · 제안 구조] <state>
#panel[
#text(9.6pt,navy,weight:"bold")[편집기가 제출한 요청이 어디에 기록되는가?]
#v(8pt)
#lane(tag[편집기],shared[접수 API],own[작업 처리],tag[결과 저장])
#v(7pt)
#text(9pt,gray)[상태 조회 시 편집기는 접수 API에 작업 ID를 보내며, API는 저장된 처리 상태를 반환한다.]
#v(9pt)
#text(9pt,gray)[직접 설계: 작업 처리 / 공동 설계: 접수 API / 외부 구성: 편집기·저장]
]
#fig[표 1][합성 비교 · 동일한 가상 입력, 각 구성 40건] <comparison>
#tab((40%,30%,30%),[항목],[기준 구성],[비교 구성],[전체 p95],[24초],[18초],[변화],[기준],[25% 감소])
#note[측정 자료가 아닌 디자인 예제. 실제 작성 시 측정 주체·기간·자원·방법과 출처로 교체한다.]
#fig[그래프 1][가상 구간별 응답시간 · 전체 p95와 별개] <trend>
#chart((8,12,16,20,24,28,26,22,20,18),(7,10,14,16,18,20,18,16,14,12))
#note[각 점은 합성된 1분 구간 값이다. 구간 p95의 평균을 전체 p95로 해석하지 않는다.]
