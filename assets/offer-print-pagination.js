/* Измеряем условия в размерах страницы, а не только по количеству строк. */
function offerMeasuredHeight(content) {
  const box = document.createElement("div");
  box.style.cssText = "position:absolute;left:-10000px;top:0;width:184mm;visibility:hidden;" +
    "display:flow-root;padding:0;margin:0;font:13px Arial,sans-serif;line-height:normal;";
  box.innerHTML = content;
  document.body.append(box);
  try {
    return box.getBoundingClientRect().height;
  } finally {
    box.remove();
  }
}

function offerFitsOnCover(content) {
  // Полезная высота A4 с запасом на поля и оформление Word.
  return offerMeasuredHeight(content) <= 250 * 96 / 25.4;
}

function spaceOfferTermsRows(html, rowCount) {
  const height = offerMeasuredHeight(html);
  const addedPadding = Math.floor(Math.min(9, (825 - height) / (rowCount * 2)));
  if (addedPadding < 2) return html;
  const page = document.createElement("div");
  page.innerHTML = html;
  for (const cell of page.querySelectorAll("thead + tbody > tr > td")) {
    cell.style.paddingTop = (parseFloat(cell.style.paddingTop) + addedPadding) + "px";
    cell.style.paddingBottom = (parseFloat(cell.style.paddingBottom) + addedPadding) + "px";
  }
  return offerFitsOnCover(page.innerHTML) ? page.innerHTML : html;
}

function longOfferSummary(result) {
  const unique = rows => new Set(rows.map(row => row.name)).size;
  const amount = (n, labels) => fmt(n) + " " + plural(n, ...labels);
  const geography = [
    result.st.length ? amount(unique(result.st), ["район", "района", "районов"]) + " со стендами" : "",
    result.sc.length ? amount(unique(result.sc), ["объект", "объекта", "объектов"]) + " с экранами" : ""
  ].filter(Boolean).join(" · ");
  const {muted, pale, line} = offerPrintStyle;
  const months = result.stM && !result.sc.length ? result.stM.map(m => [m.label, unique(m.st), m.total, "район"]) :
    result.scM && !result.st.length ? result.scM.map(m => [m.label, unique(m.sc), m.base - m.discSum, "объект"]) : [];
  const summaryRows = months.filter(([, count, total]) => count || total).map(([label, count, total, kind]) =>
    '<tr><td style="padding:6px;border-top:1px solid ' + line + '">' + label + '</td>' +
    '<td style="padding:6px;text-align:right;border-top:1px solid ' + line + '">' +
    (kind === "район" ? amount(count, ["район","района","районов"]) : amount(count, ["объект","объекта","объектов"])) +
    '</td><td style="padding:6px;text-align:right;border-top:1px solid ' + line + ';font-weight:700">' +
    singleOfferMoney(total) + '</td></tr>').join("");
  return '<div style="margin-top:16px;padding:12px 14px;background:' + pale +
    ';border:1px solid ' + line + ';border-radius:8px;break-inside:avoid;page-break-inside:avoid">' +
    '<div style="font-size:15px;font-weight:800">Состав размещения</div>' +
    '<div style="margin-top:5px;font-size:12px">' + geography + '</div>' +
    (summaryRows ? '<table width="100%" style="margin-top:7px;width:100%;border-collapse:collapse;font-size:12px">' + summaryRows + '</table>' : "") +
    '<div style="margin-top:6px;color:' + muted + ';font-size:10.5px">Подробные условия по районам и объектам приведены после фото.</div></div>';
}

function offerTermsPage(detail) {
  const sectionOpen = '<div data-offer-terms-page style="page-break-before:always;break-before:page">';
  const heading = index => '<div style="font-size:24px;font-weight:800;margin-bottom:8px;page-break-after:avoid;break-after:avoid">Условия размещения' +
    (index ? ' · продолжение' : '') + '</div>';
  const content = document.createElement("div");
  content.innerHTML = detail;
  const tables = [...content.children].filter(node => node.tagName === "TABLE" && node.tHead && node.tBodies.length);
  if (!tables.length) return sectionOpen + heading(0) + detail + '</div>';

  const prefix = [];
  for (const child of content.children) {
    if (child === tables[0]) break;
    if (!child.hasAttribute("data-offer-group-title")) prefix.push(child.outerHTML);
  }
  const suffix = [];
  for (let child = tables.at(-1).nextElementSibling; child; child = child.nextElementSibling) {
    if (!child.hasAttribute("data-offer-group-total")) suffix.push(child.outerHTML);
  }
  let offset = 0;
  const groups = tables.map(table => {
    const rows = [...table.tBodies].flatMap(body => [...body.rows]);
    const start = offset;
    offset += rows.length;
    return {
      table, rows, start, end:offset,
      title:table.previousElementSibling?.hasAttribute("data-offer-group-title") ? table.previousElementSibling : null,
      subtotal:table.nextElementSibling?.hasAttribute("data-offer-group-total") ? table.nextElementSibling : null
    };
  });

  function sectionBody(first, last, index) {
    let html = heading(index) + prefix.join("");
    for (const group of groups) {
      const start = Math.max(group.start, first);
      const end = Math.min(group.end, last);
      if (start >= end) continue;
      if (group.title) {
        const label = group.title.cloneNode(true);
        if (start > group.start) label.append(" · продолжение");
        html += label.outerHTML;
      }
      const table = group.table.cloneNode(false);
      table.append(group.table.tHead.cloneNode(true));
      const body = table.createTBody();
      for (const row of group.rows.slice(start - group.start, end - group.start)) body.append(row.cloneNode(true));
      html += table.outerHTML;
      if (end === group.end && group.subtotal) html += group.subtotal.outerHTML;
    }
    if (last === offset) html += suffix.join("");
    return html;
  }

  // Два листа с сопоставимым числом строк читаются лучше, чем лист с одной строкой.
  // После равномерного деления проверяем фактическую высоту, учитывая длинные имена.
  for (let count = Math.max(1, Math.ceil(offset / 19)); count <= offset; count++) {
    const pages = Array.from({length:count}, (_, index) =>
      sectionBody(Math.floor(index * offset / count), Math.floor((index + 1) * offset / count), index));
    if (pages.every(offerFitsOnCover)) return pages.map((page, index) => {
      const rowCount = Math.floor((index + 1) * offset / count) - Math.floor(index * offset / count);
      return sectionOpen + spaceOfferTermsRows(page, rowCount) + '</div>';
    }).join("");
  }
  return sectionOpen + heading(0) + detail + '</div>';
}

function singleOfferAddressPages(parts) {
  if (!parts.addressBlocks.length) return "";
  const doc = document.createElement("div");
  doc.innerHTML = parts.addressHeading + parts.addressBlocks.map(item => item.html).join("");
  // В старых адресных таблицах шапка была обычной строкой.
  // В печатном приложении на продолжении страницы повторяется настоящий thead.
  for (const table of doc.querySelectorAll("table")) {
    const row = table.rows[0];
    if (!table.tHead && row && row.querySelector("th")) table.createTHead().append(row);
    for (const entry of table.rows) {
      entry.style.breakInside = "avoid";
      entry.style.pageBreakInside = "avoid";
    }
    if (table.tHead) {
      table.tHead.style.display = "table-header-group";
      table.tHead.style.breakInside = "avoid";
      table.tHead.style.pageBreakInside = "avoid";
    }
  }
  return '<div data-offer-addresses style="page-break-before:always;break-before:page">' + doc.innerHTML + '</div>';
}
