"use strict";

const byId = id => document.getElementById(id);
const type = byId("school-type");
const owner = byId("owner");
const region = byId("region");
const search = byId("search");
const sort = byId("sort");
const number = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 0 });
const detailNumber = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 });
const korean = new Intl.Collator("ko");
const publicOwners = new Set(["공립", "국립", "국립대법인", "특별법국립"]);
const pageSize = 15;
const unifyingRegion = new Set(["광주", "전남", "전남광주"]);
const years = tuitionYears.map(rows => rows.map(([name, schoolType, setup, area, status, fee]) => ({
  name, schoolType, setup, area: unifyingRegion.has(area) ? "광주·전남" : area, status, fee
})));

function addOptions(select, key) {
  const options = [...new Set(years.flat().map(row => row[key]))].sort(korean.compare);
  for (const text of options) select.add(new Option(text, text));
}

addOptions(type, "schoolType");
addOptions(owner, "setup");
addOptions(region, "area");
type.value = "대학교";

let page = 1;
let reportPage = 1;
let viewRows = [];

function element(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

function fits(row) {
  const selectedOwner = owner.value;
  const matchOwner = selectedOwner === "공립·국립 묶음"
    ? publicOwners.has(row.setup) : !selectedOwner || row.setup === selectedOwner;
  return matchOwner && (!type.value || type.value === row.schoolType)
    && (!region.value || region.value === row.area);
}

function annual(rows) {
  const usable = rows.filter(row => row.fee > 0);
  return {
    count: usable.length,
    average: usable.length ? usable.reduce((sum, row) => sum + row.fee, 0) / usable.length : null,
  };
}

function combine(filtered) {
  const paired = new Map();
  filtered.forEach((rows, year) => {
    for (const row of rows) {
      const key = row.schoolType + "|" + row.name;
      if (!paired.has(key)) paired.set(key, [null, null]);
      paired.get(key)[year] = row;
    }
  });
  return [...paired.values()].map(([a, b]) => {
    const row = b || a;
    const comparable = a?.status === "기존" && b?.status === "기존" && a.fee > 0 && b.fee > 0;
    return {
      ...row, previous: a?.fee ?? null, current: b?.fee ?? null,
      delta: comparable ? b.fee - a.fee : null,
      rate: comparable ? (b.fee - a.fee) * 100 / a.fee : null,
    };
  });
}

function money(value, format = number) {
  return value === null ? "—" : format.format(value / 10);
}

function signed(value, label) {
  return value > 0 ? "+" + label : label;
}

function buildBars(a, b) {
  const container = byId("year-bars");
  container.replaceChildren();
  const maximum = Math.max(a.average ?? 0, b.average ?? 0, 1);
  for (const [label, info, color] of [["2025년", a, "bar25"], ["2026년", b, "bar26"]]) {
    const bar = element("div", "", "track");
    const fill = element("b", "", color);
    fill.style.width = 100 * (info.average ?? 0) / maximum + "%";
    bar.setAttribute("aria-hidden", "true");
    bar.append(fill);
    const row = element("div", "", "year-row");
    row.append(element("span", label), bar,
      element("strong", info.average === null ? "—" : detailNumber.format(info.average / 100000) + "만 원"));
    container.append(row);
  }
}

function buildMovement(pairs) {
  const movement = byId("movement");
  const legend = byId("legend");
  movement.replaceChildren();
  legend.replaceChildren();
  const up = pairs.filter(row => row.delta > 0).length;
  const flat = pairs.filter(row => row.delta === 0).length;
  const down = pairs.length - up - flat;
  for (const [label, count, css, color] of [
    ["인상", up, "rise", "#3b6846"], ["동결", flat, "flat", "#8a9b88"], ["하락", down, "fall", "#9a5142"]
  ]) {
    const segment = element("span", "", css);
    segment.style.width = (pairs.length ? 100 * count / pairs.length : 0) + "%";
    segment.title = label + " " + count + "곳";
    movement.append(segment);
    const item = element("span", label + " " + count + "곳");
    item.style.setProperty("--legend", color);
    legend.append(item);
  }
}

function render() {
  const [aRows, bRows] = years.map(items => items.filter(fits));
  const previous = annual(aRows);
  const current = annual(bRows);
  viewRows = combine([aRows, bRows]);
  const pairs = viewRows.filter(item => item.delta !== null);
  const oldTotal = pairs.reduce((sum, item) => sum + item.previous, 0);
  const change = oldTotal ? 100 * pairs.reduce((sum, item) => sum + item.delta, 0) / oldTotal : null;
  const active = [type, owner, region].map(select => select.selectedOptions[0].textContent);
  byId("selection").textContent = active.join(" · ") + " / 2025년 " + aRows.length + "행, 2026년 " + bRows.length + "행";
  byId("avg25").textContent = previous.average == null ? "—" : money(previous.average) + "원";
  byId("avg26").textContent = current.average == null ? "—" : money(current.average) + "원";
  byId("n25").textContent = "등록금 확인 " + previous.count + "곳";
  byId("n26").textContent = "등록금 확인 " + current.count + "곳";
  byId("change").textContent = change === null ? "—" : signed(change, change.toFixed(2) + "%");
  byId("pairs").textContent = "공통 비교 " + pairs.length + "곳";
  buildBars(previous, current);
  buildMovement(pairs);
  renderTable();
}

function renderTable() {
  const keyword = search.value.trim().toLowerCase().replace(/\s/g, "");
  const rows = viewRows.filter(row => row.name.toLowerCase().replace(/\s/g, "").includes(keyword));
  const key = sort.value.replace(/-asc$/, "");
  const ascending = sort.value.endsWith("-asc");
  rows.sort((a, b) => {
    const alphabetical = korean.compare(a.name, b.name);
    if (key === "name") return alphabetical;
    if (a[key] === null || b[key] === null) {
      return (a[key] === null) - (b[key] === null) || alphabetical;
    }
    return (ascending ? a[key] - b[key] : b[key] - a[key]) || alphabetical;
  });
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  page = Math.min(pageCount, Math.max(1, page));
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, rows.length);
  const tbody = byId("results");
  tbody.replaceChildren();
  for (const row of rows.slice(start, end)) {
    const tr = document.createElement("tr");
    const direction = row.delta > 0 ? "positive" : row.delta < 0 ? "negative" : "";
    tr.append(element("td", row.name), element("td", row.schoolType), element("td", row.setup),
      element("td", row.area), element("td", row.previous === 0 ? "0*" : money(row.previous, detailNumber)),
      element("td", row.current === 0 ? "0*" : money(row.current, detailNumber)),
      element("td", signed(row.delta, money(row.delta, detailNumber)), direction),
      element("td", row.rate === null ? "—" : signed(row.rate, row.rate.toFixed(4) + "%"), direction));
    tbody.append(tr);
  }
  if (!rows.length) {
    const tr = document.createElement("tr");
    const td = element("td", "조건에 맞는 학교·캠퍼스가 없습니다.", "empty");
    td.colSpan = 8;
    tr.append(td);
    tbody.append(tr);
  }
  byId("results-status").textContent = rows.length
    ? "검색 결과 " + rows.length + "곳 · " + (start + 1) + "–" + end + "번째" : "검색 결과 0곳";
  byId("pages").textContent = page + " / " + pageCount + "페이지";
  byId("prev").disabled = page === 1;
  byId("next").disabled = page >= pageCount;
}

for (const control of [type, owner, region]) control.addEventListener("change", () => { page = 1; render(); });
for (const [control, event] of [[search, "input"], [sort, "change"]]) {
  control.addEventListener(event, () => { page = 1; renderTable(); });
}
byId("reset").addEventListener("click", () => {
  type.value = "대학교";
  owner.value = "";
  region.value = "";
  search.value = "";
  sort.value = "current";
  page = 1;
  render();
});
for (const [id, delta] of [["prev", -1], ["next", 1]]) byId(id).addEventListener("click", () => {
  page += delta;
  renderTable();
});
for (const [id, delta] of [["pdf-prev", -1], ["pdf-next", 1]]) byId(id).addEventListener("click", () => {
  reportPage = Math.min(4, Math.max(1, reportPage + delta));
  const img = byId("pdf-preview");
  img.src = "media/report-" + reportPage + ".png";
  img.alt = "등록금 보고서 " + reportPage + "쪽";
  byId("pdf-gallery").scrollTop = 0;
  byId("pdf-page").textContent = reportPage + " / 4쪽";
  byId("pdf-prev").disabled = reportPage === 1;
  byId("pdf-next").disabled = reportPage === 4;
});
byId("show-pdf").addEventListener("click", event => {
  const button = event.currentTarget;
  const native = byId("pdf-native");
  const show = native.hidden;
  native.hidden = !show;
  if (show && !native.hasAttribute("src")) native.src = "media/report.pdf#view=FitH";
  byId("pdf-gallery").hidden = show;
  byId("pdf-pagination").hidden = show;
  button.setAttribute("aria-pressed", String(show));
  button.textContent = show ? "PDF 미리보기로 전환" : "PDF 뷰어 켜기";
});

render();
