const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

test("widget.html은 쿼리를 유지해 index.html로 넘기고 배포에 포함", () => {
  assert.match(read("widget.html"), /location\.replace\("index\.html" \+ location\.search \+ location\.hash\)/);
  assert.match(read(".github/workflows/deploy.yml"), /cp index\.html widget\.html /);
});

test("README 임베드 스니펫의 주소·메시지가 구현과 일치", () => {
  const readme = read("README.md");
  const app = read("app.js");
  assert.ok(readme.includes('src="https://choinkue.github.io/nhis-refund-widget/?embed=1"'));
  for (const type of ["nhis-widget:height", "nhis-widget:request-height"]) {
    assert.ok(readme.includes(type) && app.includes(type));
  }
});
