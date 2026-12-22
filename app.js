(function () {
  const data = window.NHIS_DATA;
  const { groupFromPremium, calc } = window.NHIS_CALC;
  const $ = (id) => document.getElementById(id);
  const form = $("form");
  let mode = "premium";

  data.groups.forEach((name, i) => $("group").add(new Option(name, i)));
  $("group").insertBefore(new Option("눌러서 고르세요", ""), $("group").firstChild);
  $("group").value = "";

  const digits = (s) => s.replace(/\D/g, "");
  const num = (input) => (digits(input.value) === "" ? null : Number(digits(input.value)));
  const man = (v) => v.toLocaleString("ko-KR", { maximumFractionDigits: 1 }) + "만원";

  function render() {
    const type = form.elements.type.value;
    const longStay = form.elements.long.value === "1";
    const premium = num($("premium"));
    const paid = num($("paid"));
    const group = mode === "premium"
      ? (premium ? groupFromPremium(type, premium) : null)
      : ($("group").value === "" ? null : Number($("group").value));

    $("premium-hint").textContent = premium
      ? `→ ${data.groups[group]}에 해당해요`
      : type === "work"
        ? "월급명세서의 ‘건강보험료’ (장기요양보험료 제외)"
        : "고지서의 ‘건강보험료’ (장기요양보험료 제외)";

    document.querySelectorAll("[data-paid]").forEach((b) =>
      b.setAttribute("aria-pressed", String(Number(b.dataset.paid) === paid)));

    const ready = group !== null && paid !== null;
    $("empty").hidden = ready;
    $("filled").hidden = !ready;
    if (!ready) {
      $("missing").textContent = [
        group === null && (mode === "premium" ? "건강보험료" : "소득분위"),
        paid === null && "병원비",
      ].filter(Boolean).join("와 ");
      return;
    }

    const r = calc(2025, group, paid, longStay);
    const big = $("big");
    big.textContent = r.refund ? `약 ${man(r.refund)}` : "0원";
    big.classList.toggle("none", !r.refund);
    $("conclusion").textContent = r.refund
      ? "상한액을 넘었어요. 돌려받을 수 있습니다!"
      : r.remain
        ? `아직 상한액까지 ${man(r.remain)} 남아서 환급 대상이 아니에요.`
        : "상한액과 같아서 돌려받을 금액은 없어요.";
    $("r-group").textContent = data.groups[group];
    $("r-cap").textContent = man(r.cap);

    const n = calc(2026, group, paid, longStay);
    $("big26").textContent = n.refund ? `약 ${man(n.refund)} 환급` : "환급 없음";
    $("note26").textContent =
      `상한액 ${man(n.cap)} · 2027년 8월 말경부터 지급 예상.` +
      (mode === "premium" ? " 2026년 보험료 구간은 아직 발표 전이라 2025년 구간으로 추정했어요." : "");
  }

  // 숫자만 남기고 천 단위 콤마 표시
  [$("premium"), $("paid")].forEach((input) =>
    input.addEventListener("input", () => {
      const v = digits(input.value);
      input.value = v ? Number(v).toLocaleString("ko-KR") : "";
    }));

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("click", (e) => {
    const preset = e.target.closest("[data-paid]");
    if (preset) $("paid").value = Number(preset.dataset.paid).toLocaleString("ko-KR");
    const sw = e.target.closest("[data-mode]");
    if (sw) {
      mode = sw.dataset.mode;
      $("by-premium").hidden = mode !== "premium";
      $("by-group").hidden = mode !== "group";
    }
    if (preset || sw) render();
  });

  render();

  // 임베드: 부모 창(티스토리)에 콘텐츠 높이 전달
  if (document.documentElement.classList.contains("embed") && window.parent !== window) {
    const app = $("app");
    const send = () => window.parent.postMessage(
      { type: "nhis-widget:height", height: Math.ceil(app.getBoundingClientRect().height) }, "*");
    new ResizeObserver(send).observe(app);
    window.addEventListener("load", send);
    // 부모의 수신 스크립트가 늦게 붙은 경우 다시 요청할 수 있게 함
    window.addEventListener("message", (e) => {
      if (e.source === window.parent && e.data === "nhis-widget:request-height") send();
    });
  }
})();
