# technical-explainer 설계 근거와 한계

[스킬](../skills/technical-explainer/SKILL.md)의 목표는 독자가 조건 하나가 바뀌었을 때 결과와 이유를 예측할 수 있도록 돕는 것이다. 용어만 묻는 질문에는 정의로 충분하다. [대화 예시](../skills/technical-explainer/references/examples.md)는 짧은 조회, 오해 교정, 실습을 구분한다.

## 설명을 구성하는 기준

- **아는 것에서 출발한다.** [Google Technical Writing](https://developers.google.com/tech-writing/one/audience)과 [CMU의 학습 목표 지침](https://www.cmu.edu/teaching/designteach/design/learningobjectives.html)을 참고했다. 예를 들어 Kubernetes 경험자에게 Terraform을 설명할 때는 선언형 구성의 공통점에서 출발하되, 변경을 관찰하는 시점과 실제로 적용하는 시점은 분리한다.
- **목적과 길이를 구분한다.** [Diátaxis](https://diataxis.fr/compass/)의 설명·튜토리얼·작업 방법·조회에 진단과 의사결정을 더했다. 같은 기술이라도 장애 진단에는 원인을 구분하는 관찰이, 설계 선택에는 권고가 바뀌는 조건이 필요하다.
- **사례를 실제 동작과 연결한다.** [IES 학습 지침](https://ies.ed.gov/ncee/wwc/PracticeGuide/1)의 구체적 사례와 추상적 원리 연결을 참고했다. 비유를 쓰면 어떤 부분에서 실제 시스템과 달라지는지도 밝힌다. 그림이 필요하면 [architecture-diagram](../skills/architecture-diagram/SKILL.md)을 사용한다.
- **실습은 요청에 맞춰 진행한다.** [PRIMM](https://www.raspberrypi.org/blog/primm-talk-in-programming-lessons/)에서 예측하고 실행 결과를 조사한 뒤 조건을 바꾸는 방식을 가져왔다. 일반 질문에 퀴즈를 강제하지 않으며 실습 설명은 실행 승인과 구분한다.

## 검증 범위

[실험 이력과 버전 선택 근거](experiments/technical-explainer/README.md)에서 실험별 조건, 점수, 실패 사례와 채택 여부를 확인할 수 있다.

설치·업데이트 테스트는 지침과 예시가 전달되고 사용자 파일이 보존되는지 확인한다. 설명 품질은 별도다. 예를 들어 일반적인 Terraform CLI에서 `plan`만 주기적으로 실행해도 실제 인프라가 복구된다고 읽히면, 본문이 정확해도 해당 비교표는 수정해야 한다.

개발 단계에서 24개 질문으로 모델 답변을 비교했다. 짧은 답변에서 핵심 조건이 빠지는 사례가 있었고, 학습자 모델의 답안 형식 오류가 여러 문항의 점수에 함께 영향을 미쳤다. 이 비교로 스킬의 전반적 우월성이나 사람의 이해도·장기 기억 향상을 입증하지 않았다.
