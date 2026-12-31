# 검증 인계 형식

작업별로 새 기록 디렉터리를 사용한다. 설치된 스킬 폴더나 정리할 worktree 안에 결과를 두지 않는다. 기존 기록은 덮어쓰지 않는다.

총괄 담당이 실행 전에 필수 ID와 기대값을 정하고 실제 후보가 나오면 target을 확정한다. 아래 파일은 가상의 예시다.

**plan.json**

```json
{"target":"artifact-B","required":["retry"],"expected":{"retry":"두 번 실행해도 문서가 한 개만 남는다"}}
```

**results.json**

```json
[
  {"target":"artifact-B","id":"retry","status":"PASS","observed":"두 번 저장 후 파일 1개, 내용 동일","evidence":"files.log"},
  {"target":"artifact-B","id":"reload","status":"BLOCKED","observed":"브라우저 실행 환경 없음"}
]
```

PASS와 FAIL의 evidence에는 results.json 디렉터리 안에 보존한 비어 있지 않은 일반 파일의 상대 경로를 쓴다. 외부 링크와 로그 발췌도 민감 정보를 지우고 근거 파일로 남긴다.

스킬 루트를 VERIFY_DIR로 지정하고 기록 디렉터리에서 실행한다.

```sh
node "$VERIFY_DIR/scripts/check.mjs" plan.json results.json
```

- Node.js 22 이상. 입력 파일과 증거 파일의 메타데이터를 확인하며 파일을 변경하지 않는다. ID와 대상은 앞뒤에 공백이 없는 비어 있지 않은 문자열이다. 한 대상의 한 번의 검증에서 ID는 중복할 수 없다.
- 종료 0은 필수 ID가 모두 있고 추가 관찰까지 전부 PASS인 경우다. 종료 1은 누락 또는 미통과다. 누락은 NOT RUN으로 표시한다. 위 예시의 출력은 `{"ready":false,"pending":[{"id":"reload","status":"BLOCKED"}]}`이다.
- 종료 2는 입력 오류다. 대상 불일치, 빈 계획, 중복 ID, 알 수 없는 상태, 빈 관찰값, PASS·FAIL 근거 누락 등을 수정하고 다시 검사한다.
- 검사기는 ID와 상태, 근거 파일의 존재와 크기만 검사한다. 실제 증거를 열어 기대값과 대조하고 현재 대상인지 확인하는 책임은 검증자와 총괄 담당에게 있다. 검사 결과만으로 배포하지 않는다.
