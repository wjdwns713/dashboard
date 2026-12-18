"use strict";

const byId = id => document.getElementById(id);
const type = byId("type");
const region = byId("region");
const query = byId("query");
const sort = byId("sort");
const coin = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 });
const integer = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 0 });
const korean = new Intl.Collator("ko");
const pageSize = 12;
const reportPages = 4;

function category(original) {
  if (original === "사립") return "private";
  if (original === "특별법법인") return "other";
  return "public";
}

const campuses = tuitionData.map(([name, original, area, previous, current]) => ({
  name, original, area, previous, current, group: category(original),
  delta: current - previous, rate: (current - previous) * 100 / previous
}));
const regions = [...new Set(campuses.map(row => row.area))].sort(korean.compare);
for (const area of regions) region.add(new Option(area, area));

let page = 1;
let rankMetric = "rate";
let pdfPage = 1;

function signed(value, formatted) {
  return value > 0 ? "+" + formatted : formatted;
}

function textNode(tag, value, className) {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
}

function numeric(value, format = coin) {
  return format.format(value / 10) + "원";
}

function rateLabel(value) {
  return value.toFixed(4) + "%";
}

function changeClass(delta) {
  if (delta > 0) return "positive";
  if (delta < 0) return "negative";
  return "";
}

function renderSummary(rows) {
  const count = rows.length;
  const total = key => rows.reduce((sum, row) => sum + row[key], 0);
  byId("count").textContent = integer.format(count) + "곳";
  byId("avg25").textContent = count ? numeric(total("previous") / count, integer) : "—";
  byId("avg26").textContent = count ? numeric(total("current") / count, integer) : "—";
  const change = count ? total("delta") / count : 0;
  byId("difference").textContent = count ? signed(change, numeric(change, integer)) : "—";

  const rise = rows.filter(row => row.delta > 0).length;
  const flat = rows.filter(row => row.delta === 0).length;
  const fall = count - rise - flat;
  const labels = byId("dist-labels");
  const chart = byId("distribution");
  chart.replaceChildren();
  labels.replaceChildren();
  byId("trend-head").textContent = count ? count + "곳 중 " + rise + "곳 인상" : "일치하는 캠퍼스가 없습니다";
  for (const [label, value, style, color] of [
    ["인상", rise, "rise", "#3d6946"], ["동결", flat, "flat", "#899686"], ["하락", fall, "fall", "#985f50"]
  ]) {
    const share = count ? value * 100 / count : 0;
    const segment = textNode("div", "", style);
    segment.style.width = share + "%";
    segment.title = label + " " + value + "곳";
    chart.append(segment);
    const item = textNode("div", "", "legend");
    item.style.setProperty("--legend", color);
    item.append(textNode("span", label), textNode("strong", value + "곳"),
      textNode("small", count ? share.toFixed(1) + "%" : "—"));
    labels.append(item);
  }
}

function renderRank(rows) {
  const list = byId("rankings");
  list.replaceChildren();
  byId("rank-rate").setAttribute("aria-pressed", String(rankMetric === "rate"));
  byId("rank-delta").setAttribute("aria-pressed", String(rankMetric === "delta"));
  const top = rows.filter(row => row.delta > 0)
    .sort((a, b) => b[rankMetric] - a[rankMetric] || korean.compare(a.name, b.name))
    .slice(0, 5);
  if (!top.length) {
    list.append(textNode("li", "등록금이 오른 캠퍼스가 없습니다.", "empty"));
    return;
  }
  const maximum = top[0][rankMetric];
  top.forEach((row, index) => {
    const item = document.createElement("li");
    const bar = textNode("span", "", "bar");
    bar.setAttribute("aria-hidden", "true");
    const fill = textNode("i", "");
    fill.style.width = (100 * row[rankMetric] / maximum) + "%";
    bar.append(fill);
    item.append(textNode("span", (index + 1) + ". " + row.name), bar,
      textNode("b", rankMetric === "rate" ? rateLabel(row.rate) : numeric(row.delta)));
    list.append(item);
  });
}

function renderTable(rows) {
  const found = query.value.trim().toLowerCase();
  const sorted = rows.filter(row => row.name.toLowerCase().includes(found));
  const sortKey = sort.value;
  sorted.sort((a, b) => {
    const alphabetical = korean.compare(a.name, b.name);
    return sortKey === "name" ? alphabetical : b[sortKey] - a[sortKey] || alphabetical;
  });
  const total = sorted.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  page = Math.min(pages, Math.max(1, page));
  const start = (page - 1) * pageSize;
  const body = byId("results");
  body.replaceChildren();
  for (const row of sorted.slice(start, start + pageSize)) {
    const tr = document.createElement("tr");
    const tone = changeClass(row.delta);
    tr.append(textNode("td", row.name), textNode("td", row.original), textNode("td", row.area),
      textNode("td", numeric(row.previous)), textNode("td", numeric(row.current)),
      textNode("td", signed(row.delta, numeric(row.delta)), tone),
      textNode("td", signed(row.rate, rateLabel(row.rate)), tone));
    body.append(tr);
  }
  if (!total) {
    const row = document.createElement("tr");
    const cell = textNode("td", "조건에 맞는 캠퍼스가 없습니다.", "empty");
    cell.colSpan = 7;
    row.append(cell);
    body.append(row);
  }
  byId("page-status").textContent = total ? total + "곳 중 " + (start + 1) + "–" +
    Math.min(start + pageSize, total) + "곳 · " + page + " / " + pages + "페이지" : "검색 결과 0곳";
  byId("prev").disabled = page <= 1;
  byId("next").disabled = page >= pages;
}

function filteredRows() {
  return campuses.filter(row => (!type.value || row.group === type.value)
    && (!region.value || row.area === region.value));
}

function render() {
  const rows = filteredRows();
  const areaLabel = region.value || "전국";
  const groupLabel = type.options[type.selectedIndex].textContent;
  byId("selection").textContent = areaLabel + " · " + groupLabel + " · " + rows.length + "곳";
  renderSummary(rows);
  renderRank(rows);
  renderTable(rows);
}

for (const control of [type, region]) control.addEventListener("change", () => {
  page = 1;
  render();
});

byId("reset").addEventListener("click", () => {
  type.value = "";
  region.value = "";
  query.value = "";
  page = 1;
  render();
});

for (const [control, event] of [[query, "input"], [sort, "change"]]) control.addEventListener(event, () => {
  page = 1;
  renderTable(filteredRows());
});

for (const [id, step] of [["prev", -1], ["next", 1]]) byId(id).addEventListener("click", () => {
  page += step;
  renderTable(filteredRows());
});

for (const [id, metric] of [["rank-rate", "rate"], ["rank-delta", "delta"]]) byId(id).addEventListener("click", () => {
  rankMetric = metric;
  renderRank(filteredRows());
});

for (const [id, step] of [["pdf-prev", -1], ["pdf-next", 1]]) byId(id).addEventListener("click", () => {
  pdfPage = Math.min(reportPages, Math.max(1, pdfPage + step));
  const image = byId("pdf-preview");
  image.alt = "등록금 시각화 보고서 " + pdfPage + "쪽";
  image.src = "media/report-" + pdfPage + ".png";
  image.parentElement.scrollTop = 0;
  byId("pdf-page").textContent = pdfPage + " / " + reportPages + "쪽";
  byId("pdf-prev").disabled = pdfPage === 1;
  byId("pdf-next").disabled = pdfPage === reportPages;
});

render();

