(function (root) {
  const data = typeof module !== "undefined" ? require("./data.js") : root.NHIS_DATA;

  /** 월 건강보험료(원) → 분위 구간 index(0~6). 경계값은 아래 구간에 포함. */
  function groupFromPremium(type, premium) {
    const limits = data.premiumLimits[type];
    const i = limits.findIndex((limit) => premium <= limit);
    return i === -1 ? limits.length : i;
  }

  /** paid: 연간 급여 본인부담금(만원) */
  function calc(year, group, paid, longStay) {
    const cap = data.caps[year][longStay ? "longStay" : "normal"][group];
    // 소수 첫째 자리(천원) 단위까지만 계산해 부동소수점 오차 제거
    const diff = Math.round((paid - cap) * 10) / 10;
    return { cap, refund: Math.max(0, diff), remain: Math.max(0, -diff) };
  }

  const api = { groupFromPremium, calc };
  if (typeof module !== "undefined") module.exports = api;
  else root.NHIS_CALC = api;
})(this);
