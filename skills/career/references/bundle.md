# Drive 전송 파일 대조

렌더링과 시각 검수를 마친 뒤 이번 버전에 포함할 파일을 직접 지정한다. 아래 예시는 저장소 루트에서 실행한다. 설치본에서는 스킬의 scripts 디렉터리에 맞게 경로를 바꾼다.

```bash
node skills/career/scripts/bundle.mjs "$RESUME_DIR" AI-Platform_resume_v1.0.pdf AI-Platform_resume_v1.0.typ
node skills/career/scripts/bundle.mjs "$PORTFOLIO_DIR" AI-Platform_portfolio_v1.0.pdf AI-Platform_portfolio_v1.0.typ
```

- 디렉터리는 링크를 거치지 않는 실제 경로로 지정한다. 공통 Typst 의존 코드를 인라인한 뒤 같은 버전 파일명의 PDF와 독립 Typst 원본 한 쌍을 순서대로 지정한다. 다른 형식의 이미지나 폰트는 도구가 수집하지 않으므로 필요하면 별도로 대조한다.
- 출력은 파일마다 name, size(바이트), md5Checksum을 담은 JSON 배열이다. 오류 시 종료 코드 1과 INVALID_BUNDLE을 반환한다. PDF 헤더만 검사하므로 실제 렌더링 결과와 원본 일치는 별도로 확인한다.
- 저장 전에 저장 대상의 상위 폴더와 상속된 공유 범위를 확인한다. 승인된 범위보다 넓게 공개되는 위치에는 업로드하지 않는다. 기존 파일을 덮어쓰지 않는다.
- 업로드 후 Drive에서 파일 ID로 조회한 이름·크기·MD5와 계약에 맞는 대상 폴더를 대조한다. MD5는 전송 오류를 찾는 용도로만 쓴다. 독립 Typst 원본과 PDF의 검증된 버전 파일 링크를 검토 기록에 남긴다. 원격 확인이 불가능하면 검증 대기로 남긴다.
- 이 명령은 로컬 파일만 읽는다. 공유 설정·업로드·지원 상태를 변경하지 않는다.
