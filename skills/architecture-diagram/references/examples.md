# 질문에 따라 그림을 바꾸는 예시

아래는 가상의 보고서 내보내기 서비스다. 실제 시스템을 그릴 때는 확인한 경계와 처리 방식에 맞춰 바꾼다.

## 구조 — 오래 걸리는 파일 생성은 누가 담당하는가?

```mermaid
flowchart LR
    U["사용자"] -->|생성 요청| A["내보내기 API"]
    subgraph Jobs["비동기 작업 처리"]
        Q["작업 큐"] -->|작업 전달| W["파일 생성 워커"]
    end
    A -->|작업 등록| Q
    W -->|결과 저장| S[("파일 저장소")]
    U -->|완료 후 다운로드| S
```

화살표는 행위의 방향이다. API는 접수를 담당하고 워커가 파일을 만든다. 다운로드 권한 발급과 완료 알림은 이 그림에서 생략했다.

## 순서 — 언제 사용자에게 접수를 알리는가?

같은 구성요소 이름을 유지하고 접수 시점에 관여하는 대상만 남긴다. 이 예시에서는 큐가 등록 여부를 명시적으로 응답한다고 가정한다.

```mermaid
sequenceDiagram
    actor U as 사용자
    participant A as 내보내기 API
    participant Q as 작업 큐
    U->>A: 생성 요청
    A->>Q: 작업 등록
    alt 등록 확인
        Q-->>A: 작업 ID
        A-->>U: 202 Accepted 및 작업 ID
    else 등록 거절
        Q-->>A: 용량 부족
        A-->>U: 503 Service Unavailable
    end
```

접수 응답만으로 파일 생성을 보장할 수 없다. 응답이 유실되는 경우는 별도의 상태 문제로 다룬다.

## 상태 — 응답이 끊겼을 때 접수 여부를 어떻게 판단하는가?

아래는 요청 키로 등록 결과를 조회할 수 있도록 확장한 **제안**이다. API가 인식하는 접수 상태만 표현한다.

```mermaid
stateDiagram-v2
    [*] --> Pending
    Pending --> Accepted: 등록 확인
    Pending --> Rejected: 명시적 거절
    Pending --> Unknown: 응답 유실
    Unknown --> Accepted: 요청 키로 등록 확인
    Unknown --> Rejected: 미등록 최종 확정
    Unknown --> Unknown: 조회 결과 불확실
```

일시적인 조회 실패만으로 미등록을 확정하면 작업이 중복될 수 있다. 결과를 확정할 근거가 없다면 그 전이를 제거하고 미해결 조건을 기록한다.

## 비교 — 파일 생성 대기 시간이 요청 경로에서 빠졌는가?

```mermaid
flowchart TB
    subgraph Before["변경 전 · 동기 처리"]
        direction LR
        A1["내보내기 API<br/>저장 완료 후 응답"] -->|직접 생성 후 저장| S1[("파일 저장소")]
    end
    subgraph After["변경 후 · 비동기 처리"]
        direction LR
        A2["내보내기 API<br/>큐 등록 확인 후 응답"] -->|등록| Q["작업 큐"]
        Q -->|전달| W["파일 생성 워커"]
        W -->|저장| S2[("파일 저장소")]
    end
    Before ~~~ After
    classDef added fill:#def7ec,stroke:#047857,color:#12372a
    class Q,W added
```

녹색으로 강조한 작업 큐와 워커를 추가했다. 응답 기준은 파일 생성 완료에서 작업 접수로 바뀐다. 전체 처리 시간의 단축 여부는 별도 측정이 필요하며, 사용자가 완료 여부를 확인할 수단도 필요하다.
