const test = require("node:test");
const assert = require("node:assert");
const data = require("../data.js");
const { groupFromPremium, calc } = require("../calc.js");

test("보험료 경계값은 아래 분위에 포함", () => {
  for (const type of ["work", "local"]) {
    data.premiumLimits[type].forEach((limit, i) => {
      assert.strictEqual(groupFromPremium(type, limit), i);
      assert.strictEqual(groupFromPremium(type, limit + 1), i + 1);
    });
    assert.strictEqual(groupFromPremium(type, 1), 0);
    assert.strictEqual(groupFromPremium(type, 9999999), 6);
  }
});

test("환급액 = 본인부담금 - 상한액, 음수는 0", () => {
  assert.deepStrictEqual(calc(2025, 2, 500, false), { cap: 170, refund: 330, remain: 0 });
  assert.deepStrictEqual(calc(2025, 0, 50, false), { cap: 89, refund: 0, remain: 39 });
  assert.deepStrictEqual(calc(2025, 6, 826, false), { cap: 826, refund: 0, remain: 0 });
  assert.strictEqual(calc(2025, 6, 1100, true).refund, 26);
  assert.strictEqual(calc(2026, 6, 1000, false).refund, 157);
});

test("표: 7개 구간, 오름차순, 120일 초과가 더 높음", () => {
  for (const year of Object.values(data.caps)) {
    for (const list of Object.values(year)) {
      assert.strictEqual(list.length, data.groups.length);
      list.slice(1).forEach((v, i) => assert.ok(v > list[i]));
    }
    year.normal.forEach((v, i) => assert.ok(year.longStay[i] > v));
  }
});
