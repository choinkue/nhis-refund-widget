# 건강보험 본인부담상한액 환급 간이 조회

4060 독자를 위한 정적 웹툴입니다. 서버 없이 브라우저에서 바로 계산하며 입력값은 전송되지 않습니다.

## GitHub Pages 배포

1. 저장소 **Settings → Pages → Build and deployment → Source** 를 **GitHub Actions** 로 설정합니다. (최초 1회)
2. `main` 브랜치에 머지하면 `.github/workflows/deploy.yml`이 테스트 후 배포합니다.
3. 주소: `https://choinkue.github.io/nhis-refund-widget/`

## 티스토리에 넣기

글쓰기 화면을 **HTML 모드**로 바꾸고 붙여 넣습니다.

```html
<iframe id="nhis-widget" src="https://choinkue.github.io/nhis-refund-widget/?embed=1"
  title="건강보험 본인부담상한액 환급 간이 조회"
  style="width:100%;border:0;height:1900px"></iframe>
<script>
(function () {
  var frame = document.getElementById("nhis-widget");
  window.addEventListener("message", function (e) {
    if (e.origin !== "https://choinkue.github.io" || e.source !== frame.contentWindow) return;
    if (e.data && e.data.type === "nhis-widget:height") frame.style.height = e.data.height + "px";
  });
  frame.contentWindow.postMessage("nhis-widget:request-height", "https://choinkue.github.io");
})();
</script>
```

에디터가 `<script>`를 지우면 **스킨 편집 → HTML**의 `</body>` 앞에 스크립트를 넣으세요.
스크립트가 없어도 위젯은 `height` 값 크기 안에서 스크롤하며 동작합니다.

## 기준 데이터 (`data.js`)

| 항목 | 내용 | 상태 |
|---|---|---|
| 2025·2026년 분위별 상한액 | 일반 / 요양병원 120일 초과 | 2차 자료 교차 확인 |
| 2025년 월 보험료 구간 | 직장·지역 | 2차 자료 교차 확인 (고시 제2026-126호로 소개됨) |
| 2026년 월 보험료 구간 | 2027년 고시 예정 | 2025년 구간으로 추정 |

**게시 전에 공단 원문과 한 번 대조해 주세요.** 작성 환경에서는 nhis.or.kr, mohw.go.kr 접속이 차단돼 원문을 직접 확인하지 못했습니다.

- [국민건강보험공단 본인부담상한제](https://www.nhis.or.kr/nhis/minwon/wbhapa01000m01.do?mode=view&articleNo=10946900)
- [공공데이터포털: 상한제 본인부담상한액](https://www.data.go.kr/data/15122295/fileData.do)
- [대한병원협회: 2026년도 본인부담상한액 변경 안내](https://www.kha.or.kr/kha_home/notice_list.do?mode=view&articleNo=46119)

## 로컬 실행·테스트

```bash
python3 -m http.server 8000
```

```bash
node --test tests/*.test.js
```
