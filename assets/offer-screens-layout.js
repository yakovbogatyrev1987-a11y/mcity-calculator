/* Первый и второй листы для экранов по согласованному шаблону «Тайги». */
function offerScreensTable(rows, video, month = null) {
  const {ink, muted, red, gift, line} = offerPrintStyle;
  const showFull = rows.some(row => row.gift || (!month && row.full > row.lineDisc)) ||
    Boolean(!month && video && video.full > video.price);
  const headings = ["Объект", "Экранов",
    ...(showFull ? ["По прайсу"] : []), month && month.disc ? "До скидки месяца" : "Ваша цена"];
  const cells = (values, tag, css) => '<tr style="break-inside:avoid;page-break-inside:avoid">' + values.map((value, i) =>
    "<" + tag + ' style="' + css + ";text-align:" + (i ? "right;white-space:nowrap" : "left") + '">' + value + "</" + tag + ">"
  ).join("") + "</tr>";
  const head = cells(headings, "th", "padding:9px 5px;border-bottom:1px solid " + line + ";font-size:10px;font-weight:400;color:" + muted);
  const rowStyle = "padding:10px 5px;border-bottom:1px solid " + line + ";font-size:12px;vertical-align:middle";
  const formatPrice = (full, price, isGift, row = {}) => [
    ...(showFull ? [full > price ? '<s style="color:' + muted + '">' + singleOfferMoney(full) + "</s>" : "—"] : []),
    '<strong style="font-size:15px;color:' + (isGift ? gift : full > price ? red : ink) + '">' +
      (isGift ? "В подарок" : singleOfferMoney(price)) + "</strong>" + singleOfferDiscountBadge(row, Boolean(month))
  ];
  const body = rows.map(row => cells([
    "<strong>" + offerEsc(row.name) + "</strong>", fmt(row.count),
    ...formatPrice(row.full, month ? row.line : row.lineDisc, row.gift, row)
  ], "td", rowStyle)).join("");
  const extra = video ? cells(["Работа с видеороликом", "—",
    ...formatPrice(video.full, video.price, false)], "td", rowStyle) : "";
  return '<table width="100%" style="width:100%;border-collapse:collapse"><thead>' + head + '</thead><tbody>' +
    body + extra + "</tbody></table>";
}

function offerScreenVisualPage(parts, intensity, duration, rows) {
  const items=screenPlacementPhotos(rows).map(photo=>({title:photo.label,source:photo.src,matrix:"",illustration:photo.illustration}));
  return offerVisualPhotoPages(items,parts,'Экран 21,5″ Full HD · ролик до 10 секунд · '+intensity+' в сутки · '+duration);
}

function buildScreenOffer(result, parts, date) {
  const {ink, muted, gift} = offerPrintStyle;
  const intensity = CFG.intensity[S.intensity].label;
  const duration = singleOfferMonths(result.twoScr ? 2 : S.screensMonths);
  const stats = [[fmt(result.scUnits), "экранов"], [fmt(result.totalRes), "расчётный охват, жителей"],
    [fmt(result.contacts), "контактов за " + (result.twoScr || S.screensMonths > 1 ? "период" : "месяц")]];
  const video = result.videoCost ? {full:result.videoCost,price:singleOfferOptionPrices(result).video} : null;
  let locations = '<table width="100%" style="width:100%;margin:16px 0 3px;border-collapse:collapse;page-break-after:avoid;break-after:avoid"><tr>' +
    '<td style="font-size:16px;font-weight:800">Экраны: объекты размещения</td>' +
    '<td style="text-align:right;font-size:10px;color:' + muted + '">' + intensity + ' в сутки · ролик до 10 сек</td></tr></table>';
  if (result.scM) {
    for (const [i, month] of result.scM.entries()) {
      if (!month.sc.length && !month.base) continue;
      locations += '<div data-offer-group-title style="font-size:13px;font-weight:700;margin:11px 0 2px;page-break-after:avoid;break-after:avoid">' + month.label + '</div>' +
        offerScreensTable(month.sc, i === 0 ? video : null, month) +
        '<div data-offer-group-total style="text-align:right;font-size:12px;margin:6px 0">' +
        (month.disc > 0 ? "Скидка " + month.disc + "% · " : "") + "Итого: <strong>" +
        singleOfferMoney(month.base - month.discSum) + '</strong></div>';
    }
  } else {
    const paid = result.sc.filter(row => !row.gift);
    const gifts = result.sc.filter(row => row.gift);
    if (paid.length || video) locations += offerScreensTable(paid, video);
    if (gifts.length) locations += '<div data-offer-group-title style="font-size:15px;font-weight:800;color:' + gift +
      ';margin:12px 0 4px;page-break-after:avoid;break-after:avoid">Экраны в подарок</div>' + offerScreensTable(gifts, null);
  }
  const discountValues = result.scM ? result.scM.filter(m => m.discSum > 0).map(m => m.disc) :
    result.sc.filter(row => !row.gift && row.disc > 0).map(row => row.disc);
  if (!result.scM && result.videoCost > video?.price && result.screensDisc) discountValues.push(result.screensDisc);
  const discounts = [...new Set(discountValues)].sort((a,b) => a-b).map(n => n+"%").join(" / ");
  const giftValue = result.sc.filter(row => row.gift).reduce((total, row) => total + row.full, 0);
  const split = giftValue && result.scDiscSum ? "Скидки на экраны " + singleOfferMoney(result.scDiscSum) +
    " · размещение в подарок " + singleOfferMoney(giftValue) : "";
  const badgeLabel = result.scM ? "Акция на 2 месяца" :
    result.sc.some(row => !row.gift && !row.disc) ? "На выбранные позиции" : "Скидка на экраны";
  const intro = offerPrintIntro("Реклама на экранах " + screenPlacementLabel(result.sc), duration + " размещения", date) +
    offerPrintMetrics(stats);
  const price = offerPrintPrice(result, discounts, badgeLabel, split);
  const separate = !offerFitsOnCover(intro + locations + price);
  return '<div data-new-single-offer style="max-width:760px;margin:0 auto;font-family:Arial,sans-serif;color:' + ink + '">' +
    intro + (separate ? longOfferSummary(result) : locations) + price + offerScreenVisualPage(parts, intensity, duration, result.sc) +
    (separate ? offerTermsPage(locations) : "") + singleOfferAddressPages(parts) + parts.end + "</div>";
}
