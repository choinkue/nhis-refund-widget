(function () {
  const data = window.NHIS_DATA;
  const { groupFromPremium, calc } = window.NHIS_CALC;
  const $ = (id) => document.getElementById(id);
  const form = $("form");
  const STORE_KEY = "nhis-refund-widget:v2";
  let mode = "premium";
  let activeScene = null;
  let hydrated = false;
  let last = null;

  /* 생활 예시 — 처음 보는 분도 한 번에 눌러 결과를 볼 수 있게 */
  const SCENES = {
    parents60: {
      type: "local", premium: 70000, paid: 500, long: "0",
      note: "60대 부모님이 지역가입자로 한 달 7만원, 1년 동안 급여 본인부담금 500만원을 냈다고 가정했어요.",
    },
    worker40: {
      type: "work", premium: 90000, paid: 300, long: "0",
      note: "40대 직장인이 한 달 건강보험료 9만원, 1년 병원비 300만원을 냈다고 가정했어요.",
    },
    nh70: {
      type: "local", premium: 30000, paid: 900, long: "1",
      note: "70대 부모님이 요양병원에 120일 넘게 입원해 1년 병원비가 900만원이라고 가정했어요.",
    },
  };

  data.groups.forEach((name, i) => $("group").add(new Option(name, i)));
  $("group").insertBefore(new Option("눌러서 고르세요", ""), $("group").firstChild);
  $("group").value = "";

  const digits = (s) => String(s || "").replace(/\D/g, "");
  const num = (input) => (digits(input.value) === "" ? null : Number(digits(input.value)));
  const man = (v) => v.toLocaleString("ko-KR", { maximumFractionDigits: 1 }) + "만원";
  const fmtInput = (v) => (v === "" || v === null ? "" : Number(v).toLocaleString("ko-KR"));

  function setRadio(name, value) {
    const el = form.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (el) el.checked = true;
  }
  function setMode(next) {
    mode = next === "group" ? "group" : "premium";
    $("by-premium").hidden = mode !== "premium";
    $("by-group").hidden = mode !== "group";
  }
  function clearScene() {
    if (activeScene === null) return;
    activeScene = null;
    $("scene-note").hidden = true;
    document.querySelectorAll("[data-scene]").forEach((b) => b.setAttribute("aria-pressed", "false"));
  }

  /* ---------- 저장/복원 (이 기기 브라우저에만) ---------- */
  function persist() {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        type: form.elements.type.value,
        mode,
        premium: digits($("premium").value),
        group: $("group").value,
        paid: digits($("paid").value),
        long: form.elements.long.value,
        scene: activeScene,
      }));
    } catch (e) { /* 저장이 막힌 브라우저는 그냥 넘어감 */ }
  }

  function restore() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null"); } catch (e) { saved = null; }
    if (!saved || typeof saved !== "object") return;
    setRadio("type", saved.type === "local" ? "local" : "work");
    setRadio("long", saved.long === "1" ? "1" : "0");
    setMode(saved.mode === "group" ? "group" : "premium");
    $("premium").value = fmtInput(digits(saved.premium));
    $("paid").value = fmtInput(digits(saved.paid));
    if (saved.group !== undefined && saved.group !== null && saved.group !== "") {
      $("group").value = String(saved.group);
    }
    if (saved.scene && SCENES[saved.scene]) {
      activeScene = saved.scene;
      $("scene-note").hidden = false;
      $("scene-note").textContent = SCENES[saved.scene].note;
      document.querySelectorAll("[data-scene]").forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.scene === activeScene)));
    }
  }

  /* ---------- 공유용 3줄 요약 ---------- */
  function summaryText() {
    if (!last) return "";
    const { group, paid, r } = last;
    const line2 = r.refund
      ? `2025년 병원비 ${man(paid)} → 예상 환급 약 ${man(r.refund)}`
      : r.remain
        ? `2025년 병원비 ${man(paid)} → 환급 없음 (상한액까지 ${man(r.remain)} 남음)`
        : `2025년 병원비 ${man(paid)} → 상한액과 같아 환급 없음`;
    return [
      "건강보험 본인부담상한제 간이 조회 결과",
      line2,
      `(${data.groups[group]} · 상한액 ${man(r.cap)} · 2025년 기준)`,
    ].join("\n");
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copySummary() {
    const text = summaryText();
    if (!text) return;
    const fb = $("copy-feedback");
    const done = (ok) => {
      fb.textContent = ok
        ? "복사됐어요! 카카오톡·문자에 붙여넣어 가족에게 보내세요."
        : "복사가 안 됐어요. 화면의 결과를 길게 눌러 직접 복사해 주세요.";
      clearTimeout(copySummary.t);
      copySummary.t = setTimeout(() => { fb.textContent = ""; }, 3500);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => done(true)).catch(() => done(fallbackCopy(text)));
    } else {
      done(fallbackCopy(text));
    }
  }

  /* ---------- 계산 + 화면 ---------- */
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
      last = null;
      $("missing").textContent = [
        group === null && (mode === "premium" ? "건강보험료" : "소득분위"),
        paid === null && "병원비",
      ].filter(Boolean).join("와 ");
      persist();
      return;
    }

    const r = calc(2025, group, paid, longStay);
    last = { group, paid, r };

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

    /* 시각 게이지: 낸 병원비 중 상한액까지 vs 돌려받을 돈 */
    const scale = Math.max(r.cap, paid) || r.cap;
    const used = Math.min(paid, r.cap);
    $("g-used").style.width = (used / scale * 100).toFixed(2) + "%";
    $("g-refund").style.width = (r.refund / scale * 100).toFixed(2) + "%";
    $("g-cap").style.left = (r.cap / scale * 100).toFixed(2) + "%";
    if (r.refund > 0) {
      $("g-used-label").textContent = `상한액 ${man(r.cap)}`;
      $("g-refund-label").textContent = `돌려받을 돈 ${man(r.refund)}`;
    } else {
      $("g-used-label").textContent = `낸 병원비 ${man(paid)}`;
      $("g-refund-label").textContent = r.remain
        ? `상한액까지 ${man(r.remain)} 남음`
        : "상한액과 같음";
    }

    /* 그래서 지금 뭐 하면 되나요? */
    $("action").textContent = r.refund > 0
      ? "The건강보험 앱에서 ‘본인부담상한액 초과금’을 조회하고 신청하세요. 2026년 8월 31일부터 신청을 받고, 지급동의계좌를 등록했다면 자동 입금돼요."
      : r.remain > 0
        ? `아직 상한액까지 ${man(r.remain)} 남았어요. 12월까지 낸 영수증의 ‘급여 – 본인부담금’을 모아 두고, 다음 해 8월 공단 안내문을 기다리세요.`
        : "상한액과 딱 맞아 돌려받을 금액은 없어요. 다음 해 8월 공단 안내문이 오면 다시 확인해 보세요.";

    const n = calc(2026, group, paid, longStay);
    $("big26").textContent = n.refund ? `약 ${man(n.refund)} 환급` : "환급 없음";
    $("note26").textContent =
      `상한액 ${man(n.cap)} · 2027년 8월 말경부터 지급 예상.` +
      (mode === "premium" ? " 2026년 보험료 구간은 아직 발표 전이라 2025년 구간으로 추정했어요." : "");

    persist();
  }

  /* ---------- 이벤트 ---------- */
  [$("premium"), $("paid")].forEach((input) => {
    input.addEventListener("input", () => {
      const v = digits(input.value);
      input.value = v ? Number(v).toLocaleString("ko-KR") : "";
    });
  });

  form.addEventListener("input", () => { clearScene(); render(); });
  form.addEventListener("change", () => { clearScene(); render(); });
  form.addEventListener("submit", (e) => e.preventDefault());
  form.addEventListener("click", (e) => {
    const preset = e.target.closest("[data-paid]");
    if (preset) $("paid").value = Number(preset.dataset.paid).toLocaleString("ko-KR");
    const add = e.target.closest("[data-add]");
    if (add) {
      const delta = Number(add.dataset.add);
      if (delta === 0) {
        $("paid").value = "";
      } else {
        const current = num($("paid")) || 0;
        $("paid").value = Number(current + delta).toLocaleString("ko-KR");
      }
    }
    const sw = e.target.closest("[data-mode]");
    if (sw) setMode(sw.dataset.mode);
    if (preset || add || sw) { clearScene(); render(); }
  });

  document.querySelectorAll("[data-scene]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.scene;
      const s = SCENES[key];
      if (!s) return;
      setRadio("type", s.type);
      setRadio("long", s.long);
      setMode("premium");
      $("premium").value = fmtInput(s.premium);
      $("paid").value = fmtInput(s.paid);
      activeScene = key;
      $("scene-note").hidden = false;
      $("scene-note").textContent = s.note;
      document.querySelectorAll("[data-scene]").forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.scene === key)));
      render();
    });
  });

  $("reset-all").addEventListener("click", () => {
    setRadio("type", "work");
    setRadio("long", "0");
    setMode("premium");
    $("premium").value = "";
    $("paid").value = "";
    $("group").value = "";
    clearScene();
    try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
    $("copy-feedback").textContent = "";
    render();
  });

  $("copy-btn").addEventListener("click", copySummary);

  restore();
  render();
  hydrated = true;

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
