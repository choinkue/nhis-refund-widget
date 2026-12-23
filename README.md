# 건강보험 본인부담상한액 환급 간이 조회

> **2026-12-22 · 친근·실용·재방문 UX 리뉴얼**: 생활 예시 칩(60대 부모님 병원비·40대 직장인 병원비·70대 요양병원 장기입원), 병원비 `+10만/+50만/+100만/초기화` 칩, 결과 영역 상한액·환급액 게이지, "그래서 지금 뭐 하면 되나요?" 행동 가이드, 직전 입력 `localStorage` 자동 저장 + "새로 입력", 가족 공유용 3줄 요약 복사 버튼, 관련 건강 위젯 2개 연결을 넣었습니다. 2025·2026 상한액 정적 데이터(`data.js`)와 계산(`calc.js`)·postMessage(`nhis-widget:height`) 계약은 그대로입니다.

4060 독자를 위한 정적 웹툴입니다. 서버 없이 브라우저에서 바로 계산하며 입력값은 이 기기 브라우저에만 저장되고 서버로 전송되지 않습니다.

## GitHub Pages 배포

1. 저장소 **Settings → Pages → Build and deployment → Source** 를 **GitHub Actions** 로 설정합니다. (최초 1회)
2. `main` 브랜치에 머지하면 `.github/workflows/deploy.yml`이 테스트 후 배포합니다.
3. 주소: `https://choinkue.github.io/nhis-refund-widget/`

`/widget.html`(예: `…/nhis-refund-widget/widget.html?embed=1`)로 들어와도 쿼리를 유지한 채 `index.html`로 넘어갑니다.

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
| 2025·2026년 분위별 상한액 | 일반 / 요양병원 120일 초과 | 2026-12-23 대한병원협회 공지(공단 안내 인용)와 일치 확인 |
| 2025년 월 보험료 구간 | 직장·지역 | **공식 원문 미대조** (2차 자료. 고시 제2026-126호라는 소개도 확인하지 못함) |
| 2026년 월 보험료 구간 | 2027년 고시 예정 | 2025년 구간으로 추정 |

**게시 전에 보험료 구간은 공단 원문과 한 번 대조해 주세요.** 상한액은 공단 누리집·고시 원문이 아니라 병원협회가 옮긴 공단 안내로 확인했습니다.

- [대한병원협회: 2025년도 본인부담상한액 변경 안내](https://www.kha.or.kr/kha_home/notice_list.do?mode=view&articleNo=43830)
- [대한병원협회: 2026년도 본인부담상한액 변경 안내](https://www.kha.or.kr/kha_home/notice_list.do?mode=view&articleNo=46119)

보험료 구간 대조에 쓸 곳(2026-12-23에 본문·첨부를 받지 못함):

- [국민건강보험공단 본인부담상한제](https://www.nhis.or.kr/nhis/minwon/wbhapa01000m01.do?mode=view&articleNo=10946900)
- [공공데이터포털: 상한제 본인부담상한액 (첨부파일)](https://www.data.go.kr/data/15122295/fileData.do)
- [국가법령정보센터: 상한액 기준보험료 고시](https://www.law.go.kr/행정규칙/본인부담상한액기준보험료의산정기준등에관한고시)

## 로컬 실행·테스트

```bash
python3 -m http.server 8000
```

```bash
node --test tests/*.test.js
```
