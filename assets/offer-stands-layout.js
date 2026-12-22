/* Первый лист для стендов в стиле присланного КП «Тайга». Цены из calc(). */
function offerStandsDiscounts(rows) {
  return [...new Set(rows.filter(row => !row.gift && row.disc > 0).map(row => row.disc))]
    .sort((a, b) => a - b).map(value => value + "%").join(" / ");
}

function offerStandsTable(rows, showFormat, position) {
  const {muted, red, gift, line} = offerPrintStyle;
  const titles = ["Район", ...(showFormat ? ["Формат"] : []), "Стендов", "Скидка", "По прайсу", "Ваша цена"];
  const cell = (tag, value, style, span = 1) =>
    "<" + tag + ' style="' + style + '"' + (span > 1 ? ' colspan="' + span + '"' : "") + ">" + value + "</" + tag + ">";
  const header = titles.map((title, i) => cell("th", title,
    "padding:9px 5px;border-bottom:1px solid " + line + ";font-size:10px;font-weight:400;color:" + muted +
    ";text-align:" + (i === 0 ? "left" : "right") + (i > 0 ? ";white-space:nowrap" : ""))).join("");
  const money = (old, value, isGift) => [
    old === value ? "—" : '<s style="color:' + muted + '">' + singleOfferMoney(old) + "</s>",
    '<strong style="font-size:15px;color:' + (isGift ? gift : old > value ? red : offerPrintStyle.ink) + '">' +
      (isGift ? "В подарок" : singleOfferMoney(value)) + "</strong>"
  ];
  const cols = items => items.map((value, i) => cell("td", value,
    "padding:10px 5px;border-bottom:1px solid " + line + ";font-size:12px;vertical-align:middle;text-align:" +
    (i === 0 ? "left" : "right") + (i > 0 ? ";white-space:nowrap" : ""))).join("");
  const items = rows.map(row => {
    const format = showFormat ? [singleOfferFormat(row.fmt)] : [];
    return '<tr style="break-inside:avoid;page-break-inside:avoid">' + cols(["<strong>" + offerEsc(row.name) + "</strong>", ...format, fmt(row.count),
      row.disc && !row.gift ? row.disc + "%" : "—", ...money(row.full, row.lineDisc, row.gift)]) + "</tr>";
  });
  const positionRow = position ? '<tr style="break-inside:avoid;page-break-inside:avoid">' + cols(["Выбор места на стенде", ...(showFormat ? ["—"] : []), "—", "—",
    ...money(position.full, position.price, false)]) + "</tr>" : "";
  return '<table width="100%" style="width:100%;border-collapse:collapse"><thead><tr>' + header +
    "</tr></thead><tbody>" + items.join("") + positionRow + "</tbody></table>";
}

function offerStandsPrice(result) {
  const discounts = offerStandsDiscounts(result.st);
  const hasUndiscountedRows = result.st.some(row => !row.gift && !row.disc);
  const giftValue = result.st.filter(row => row.gift).reduce((sum, row) => sum + row.full, 0);
  const split = giftValue && result.standsDiscSum ? "Скидки на стенды " + singleOfferMoney(result.standsDiscSum) +
    " · размещение в подарок " + singleOfferMoney(giftValue) : "";
  const badgeLabel = result.stM ? "Акция на 2 месяца" :
    hasUndiscountedRows ? "На выбранные районы" : "Скидка на стенды";
  return offerPrintPrice(result, discounts, badgeLabel, split);
}

function offerPrintPrice(result, discounts = "", badgeLabel = "", split = "") {
  const {ink, muted, pale, red, line} = offerPrintStyle;
  const badge = discounts
    ? '<div style="background:#fbe8eb;color:' + red + ';border-radius:8px;padding:12px;text-align:center;white-space:nowrap"><strong style="font-size:19px">' +
      discounts + '</strong><div style="font-size:10px;font-weight:700;margin-top:3px">' + badgeLabel + '</div></div>' : "";
  return '<div data-single-price style="border:1px solid ' + line + ';background:' + pale +
    ';border-radius:11px;padding:14px 17px;margin-top:20px;page-break-inside:avoid;break-inside:avoid">' +
    '<table width="100%" style="width:100%;border-collapse:collapse"><tr><td style="vertical-align:middle">' +
    '<div style="font-size:10px;color:' + muted + ';font-weight:800">ВАША ОБЩАЯ СТОИМОСТЬ РАЗМЕЩЕНИЯ</div>' +
    '<div style="font-size:39px;font-weight:800;color:' + ink + ';margin:4px 0">' + singleOfferMoney(result.total) + '</div>' +
    (result.benefit > 0 ? '<div style="font-size:11px;color:' + muted + '">По прайсу <s>' + singleOfferMoney(result.fullNoPromo) + '</s></div>' : "") +
    '</td>' + (badge ? '<td width="28%" style="padding-left:12px;vertical-align:middle">' + badge + '</td>' : "") +
    '</tr></table>' +
    (result.benefit > 0 ? '<div style="border-top:1px solid ' + line + ';padding-top:10px;margin-top:10px">' +
      '<strong style="font-size:20px;color:' + red + '">' + singleOfferMoney(result.benefit) + ' экономии</strong>' +
      (split ? '<div style="margin-top:5px;font-size:10px;color:' + muted + '">' + split + '</div>' : "") + '</div>' : "") + '</div>';
}

function offerStandVisualPage(result, parts) {
  const layouts = [
    {kind:"std", label:"Стенд в лифте", photo:"assets/board_stend.jpg"},
    {kind:"south", label:"Стенд у входа в лифт", photo:"assets/board_south.jpg"}
  ].filter(item => result.st.some(row => (isSouth(row.i) ? "south" : "std") === item.kind));
  if (layouts.length !== 1) return singleOfferVisualPage(result, parts);
  const {kind, label, photo} = layouts[0];
  const {ink, muted, pale, line, red} = offerPrintStyle;
  const slots = offerVisualSlots({r:result, state:S}, kind);
  const matrix = slots.size ? matrixSVG(kind, slots, false)
    .replace("<svg ", '<svg data-offer-matrix style="width:100%;height:auto;display:block;margin:auto" ') : "";
  const formats = [...new Set(result.st.map(row => row.fmt))];
  const formatCaption = formats.map(format => {
    const size = CFG.formats.find(item => item.id === format)?.size;
    return singleOfferFormat(format) + (size ? " · " + size.replace("×", " × ") : "");
  }).join("<br>");
  return '<div data-offer-visuals-page style="page-break-before:always;break-before:page">' +
    '<div style="border-bottom:1px solid ' + line + ';padding:0 0 11px;margin:0 0 17px;font-size:23px;font-weight:800">M<span style="color:' + red + '">·</span>CITY</div>' +
    '<div style="font-size:28px;font-weight:800;line-height:1.12">Как выглядит ' +
    (kind === "south" ? "стенд у входа в лифт" : "стенд в лифте") + '</div>' +
    '<div style="color:' + muted + ';font-size:13px;margin:5px 0 17px">Фото стенда и пример места для объявления</div>' +
    '<table width="100%" style="width:100%;border-collapse:collapse;page-break-inside:avoid;break-inside:avoid"><tr>' +
    '<td width="59%" style="vertical-align:top;padding:0 13px 0 0">' +
    '<div style="border:1px solid ' + line + ';border-radius:8px;overflow:hidden;text-align:center;background:' + pale + '">' +
    '<img data-offer-photo data-offer-large-photo src="' + photo + '" alt="' + label +
    '" style="width:100%;height:auto;max-height:590px;object-fit:contain;display:block;margin:0 auto">' +
    '<div style="padding:9px 10px;background:' + ink + ';color:white;font-size:11px;font-weight:700;text-align:left">' + label + '</div></div></td>' +
    '<td width="41%" style="vertical-align:top;padding:0">' +
    '<div style="background:' + pale + ';border:1px solid ' + line + ';border-radius:8px;padding:13px">' +
    '<div style="font-size:16px;font-weight:800;margin-bottom:8px">Формат объявления</div>' +
    '<div style="font-size:12px;line-height:1.45">' + formatCaption + '</div></div>' +
    (matrix ? '<div style="border:1px solid ' + line + ';border-radius:8px;padding:13px;margin-top:12px">' +
      '<div style="font-size:16px;font-weight:800;margin-bottom:10px">Пример места на стенде</div>' +
      matrix + '<div style="font-size:10px;line-height:1.35;color:' + muted + ';margin-top:9px">' +
      '<span style="color:' + red + ';font-weight:800">■</span> Красным выделено примерное место объявления.</div></div>' : "") +
    '</td></tr></table>' + parts.pics + '</div>';
}

function buildStandOffer(result, parts, date) {
  const {ink, muted} = offerPrintStyle;
  const formats = [...new Set(result.st.map(row => row.fmt))];
  const formatHint = formats.length === 1 ?
    singleOfferFormat(formats[0]) + " · " + (CFG.formats.find(value => value.id === formats[0])?.size ?? "") : "Формат указан по каждому району";
  const stats = [[fmt(result.standsUnits), "стендов"],
    [fmt(result.totalRes), "расчётный охват, жителей"],
    [fmt(result.contacts), "контактов за " + (result.twoM || S.standsPeriods > 1 ? "период" : "месяц")]];
  const position = result.posSum ? {full:result.posSum, price:singleOfferOptionPrices(result).position} : null;
  let districtsTable = "";
  if (result.stM) {
    for (const [i, month] of result.stM.entries()) {
      if (!month.st.length && !month.total) continue;
      districtsTable += '<div data-offer-group-title style="font-size:13px;font-weight:700;margin:11px 0 2px;page-break-after:avoid;break-after:avoid">' + "Стенды · " + month.label + '</div>' +
        offerStandsTable(month.st, formats.length > 1, i === 0 ? position : null) +
        '<div data-offer-group-total style="text-align:right;font-size:12px;margin:6px 0">Итого за ' + month.label.toLowerCase() +
        ': <strong>' + singleOfferMoney(month.total) + '</strong></div>';
    }
  } else districtsTable = offerStandsTable(result.st, formats.length > 1, position);
  const places = '<table width="100%" style="width:100%;margin:16px 0 3px;border-collapse:collapse;page-break-after:avoid;break-after:avoid"><tr>' +
    '<td style="font-size:16px;font-weight:800">Стенды: районы размещения</td>' +
    '<td style="text-align:right;font-size:10px;color:' + muted + '">' + formatHint + '</td></tr></table>' + districtsTable +
    (!result.stM && S.standsPeriods > 1 ? '<div style="margin-top:6px;color:' + muted +
      ';font-size:10px">Срок: ' + S.standsPeriods + ' × 30 дней (−7 дней в подарок на период).</div>' : "");
  const intro = offerPrintIntro("Реклама на стендах в лифтах", singleOfferMonths(result.twoM ? 2 : S.standsPeriods) + " размещения", date) +
    offerPrintMetrics(stats);
  const price = offerStandsPrice(result);
  const large = !offerFitsOnCover(intro + places + price);
  return '<div data-new-single-offer style="max-width:760px;margin:0 auto;font-family:Arial,sans-serif;color:' + ink + '">' +
    intro + (large ? longOfferSummary(result) : places) + price + offerStandVisualPage(result, parts) +
    (large ? offerTermsPage(places) : "") + singleOfferAddressPages(parts) + parts.end + "</div>";
}
