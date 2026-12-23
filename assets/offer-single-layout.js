/* Общие блоки печатного КП. Все суммы берутся из штатного calc(). */
const offerPrintStyle = {
  ink: "#172e3e",
  muted: "#627480",
  red: "#e12638",
  gift: "#078760",
  pale: "#f4f6f7",
  line: "#dde4e8"
};

function offerPrintIntro(title, terms, date) {
  const {muted, line, red} = offerPrintStyle;
  const client = S.client.trim();
  return '<table width="100%" style="width:100%;border-collapse:collapse;border-bottom:1px solid ' + line +
    ';margin-bottom:14px"><tr><td style="padding:0 0 10px;font-size:24px;font-weight:800">M<span style="color:' + red + '">·</span>CITY</td>' +
    '<td style="padding:0 0 10px;text-align:right;font-size:9.5px;color:' + muted + '">Реклама в лифтах · Красноярск<br>' +
    date + '</td></tr></table><div style="font-size:27px;font-weight:800">Коммерческое предложение</div>' +
    '<div style="margin-top:4px;color:' + muted + ';font-size:15px">' + title + '</div>' +
    (client ? '<div style="margin-top:5px;font-size:11px;color:' + muted + '">Для: ' + offerEsc(client) + '</div>' : '') +
    (terms ? '<div style="margin-top:5px;color:' + muted + ';font-size:10.5px">' + terms + '</div>' : '');
}

function offerPrintMetrics(stats) {
  const {ink} = offerPrintStyle;
  return '<div style="margin-top:12px;border-radius:10px;background:' + ink + ';padding:10px 4px">' +
    '<table width="100%" style="width:100%;border-collapse:collapse"><tr>' + stats.map(([value, name], i) =>
      '<td width="' + Math.floor(100 / stats.length) + '%" bgcolor="' + ink + '" style="padding:4px 13px;color:white;' +
      (i ? "border-left:1px solid #50636f;" : "") +
      '"><strong style="font-size:23px">' + value + '</strong><div style="font-size:9.5px;color:#e3edf2;margin-top:4px">' +
      name + "</div></td>").join("") + "</tr></table></div>";
}

const singleOfferMoney = value => fmt(value) + " ₽";
const singleOfferMonths = n => n + " " + plural(n, "месяц", "месяца", "месяцев");
const singleOfferFormat = value => "А" + value.slice(1) + " (" + value + ")";

function singleOfferDiscountBadge(row, beforeMonthDiscount = false) {
  return !beforeMonthDiscount && !row.gift && !row.combo && row.disc > 0
    ? ' <span data-offer-row-discount style="white-space:nowrap;font-size:10px;font-weight:700;color:' +
      offerPrintStyle.red + '">−' + row.disc + '%</span>' : "";
}

function singleOfferOptionPrices(result) {
  // calc() уже включает скидки на позиционирование и видео в сумму по носителю.
  const rowDiscount = rows => rows.reduce(
    (total, row) => total + (row.gift ? 0 : row.line - row.lineDisc),
    0
  );
  return {
    position: result.twoM ? result.posSum
      : result.posSum - (result.standsDiscSum - rowDiscount(result.st)),
    video: result.twoScr ? result.videoCost
      : result.videoCost - (result.scDiscSum - rowDiscount(result.sc))
  };
}

function singleOfferRow(row, kind, beforeMonthDiscount, showFormat) {
  const {muted, gift} = offerPrintStyle;
  const price = beforeMonthDiscount ? row.line : row.lineDisc;
  const previous = row.full > price && !row.gift
    ? '<span style="color:' + muted + ';font-weight:400;text-decoration:line-through;margin-right:6px">' + singleOfferMoney(row.full) + '</span>'
    : "";
  const discount = row.gift ? "Подарок" : row.combo ? "КОМБО" : !beforeMonthDiscount && row.disc ? "−" + row.disc + "%" : "—";
  const format = kind === "stand" && showFormat ? singleOfferFormat(row.fmt) : "";
  return [
    offerEsc(row.name) + (format ? '<span style="display:block;color:' + muted + ';font-size:11px">' + format + '</span>' : ""),
    fmt(row.count),
    '<span style="color:' + (row.gift ? gift : muted) + '">' + discount + '</span>',
    row.gift ? '<span style="color:' + gift + ';font-weight:700">В подарок</span>' :
      previous + "<strong>" + singleOfferMoney(price) + "</strong>"
  ];
}

function singleOfferTable(rows, type, beforeMonthDiscount, addOn, forceFormat = false) {
  const {muted, pale, line} = offerPrintStyle;
  const allGifts = rows.length > 0 && rows.every(row => row.gift) && !addOn;
  const hasTerms = !allGifts;
  const showFormat = type === "stand";
  const cols = [type === "stand" ? "Район" : "Объект", ...(showFormat ? ["Формат"] : []), type === "stand" ? "Стендов" : "Экранов"];
  if (allGifts) cols.push("По прайсу");
  else if (hasTerms) cols.push("Условия");
  cols.push(allGifts ? "Для вас" : beforeMonthDiscount ? "До скидки месяца" : "Стоимость");
  const cells = (values, tag, css) => "<tr>" + values.map((value, i) =>
    "<" + tag + ' style="' + css + ";text-align:" + (i === 0 ? "left" : "right") + '">' + value + "</" + tag + ">"
  ).join("") + "</tr>";
  const head = cells(cols, "th", "padding:7px 9px;background:" + pale + ";font-size:11px;color:" + muted);
  const rowStyle = "padding:7px 9px;border-bottom:1px solid " + line + ";font-size:12.5px;line-height:1.26;vertical-align:middle";
  const content = rows.map(row => {
    const [label, count, condition, amount] = singleOfferRow(row, type, beforeMonthDiscount, false);
    const middle = allGifts ? [singleOfferMoney(row.full)] : hasTerms ? [condition] : [];
    return cells([label, ...(showFormat ? [singleOfferFormat(row.fmt)] : []), count, ...middle, amount], "td", rowStyle);
  }).join("");
  const extra = addOn ? cells([addOn.name, ...(showFormat ? ["—"] : []), "—", ...(hasTerms ? ["—"] : []), singleOfferMoney(addOn.price)], "td", rowStyle) : "";
  return '<table width="100%" cellspacing="0" style="width:100%;border-collapse:collapse"><thead>' + head +
    "</thead><tbody>" + content + extra + "</tbody></table>";
}

function singleOfferTerms(result) {
  const {gift, muted} = offerPrintStyle;
  const prices = singleOfferOptionPrices(result);
  const heading = (title, text = "", green = false) =>
    '<div data-offer-group-title style="font-size:16px;font-weight:800;margin:16px 0 6px;page-break-after:avoid;' +
    (green ? "color:" + gift : "") + '">' + title +
    (text ? '<div style="font-size:11px;font-weight:400;color:' + muted + ';margin:3px 0 7px">' + text + '</div>' : "") + '</div>';
  const subtotal = (value, label) => '<div data-offer-group-total style="text-align:right;font-size:12px;margin:6px 0 11px">' +
    label + ' <strong>' + singleOfferMoney(value) + '</strong></div>';
  const position = result.posSum ? {name: "Выбор места на стенде", price: prices.position} : null;
  const video = result.videoCost ? {name: "Работа с видеороликом", price: prices.video} : null;
  const intensity = CFG.intensity[S.intensity].label + " в сутки · ролик до 10 секунд";
  let detail = "";
  if (result.st.length) {
    if (result.stM) {
      result.stM.forEach((month, i) => {
        if (!month.st.length && !month.total) return;
        detail += heading("Стенды · " + month.label, "Акция на 2 месяца · скидки по районам") + singleOfferTable(month.st, "stand", false, i === 0 ? position : null, true) +
          subtotal(month.total, "Итого за " + month.label.toLowerCase());
      });
    } else {
      detail += heading("Реклама на стендах", S.standsPeriods > 1
        ? "Размещение на " + singleOfferMonths(S.standsPeriods) + " · 7 дней размещения в подарок на период" : "") +
        singleOfferTable(result.st, "stand", false, position, true);
    }
  }
  if (result.sc.length) {
    if (result.scM) {
      result.scM.forEach((month, i) => {
        if (!month.sc.length && !month.base) return;
        detail += heading("Экраны · " + month.label, "Акция на 2 месяца · " + intensity) + singleOfferTable(month.sc, "screen", true, i === 0 ? video : null) +
          subtotal(month.base - month.discSum, month.disc
            ? "Со скидкой " + month.disc + "% · экономия " + singleOfferMoney(month.discSum) + " · итог"
            : "Итого за " + month.label.toLowerCase());
      });
    } else {
      const paid = result.sc.filter(row => !row.gift);
      const gifts = result.sc.filter(row => row.gift);
      if (paid.length || video) {
        const combo = result.comboActive ? " · КОМБО на отмеченных объектах" : "";
        detail += heading("Реклама на экранах", intensity + combo) + singleOfferTable(paid, "screen", false, video);
      }
      if (gifts.length) detail += heading("Экраны в подарок", intensity, true) + singleOfferTable(gifts, "screen", false, null);
    }
  }
  return detail;
}

/* Не более двух фото в ряд. Размеры заданы и для PDF, и для HTML Word. */
function offerVisualPhotoPages(items, parts = {pics:""}, note = "", newPage = true) {
  if (!items.length) return parts.pics || "";
  const {ink,line,muted} = offerPrintStyle;
  const dimensions={"assets/board_stend.jpg":[666,1000],"assets/screen.jpg":[666,1000],"assets/board_south.jpg":[1000,698],"assets/screen-hall.jpg":[1672,941],"assets/screen-business.jpg":[1672,941]};
  const one=items.length===1;
  const ordered=[...items].sort((a,b)=>{
    const portrait=item=>{const [w,h]=dimensions[item.source]||[1,1];return h>w;};
    return Number(portrait(b))-Number(portrait(a));
  });
  const heading='<div style="font-size:25px;font-weight:800;margin:0 8px 8px">Как выглядит размещение</div>'+
    (note?'<div style="font-size:11px;color:'+muted+';margin:0 8px 12px">'+offerEsc(note)+'</div>':"");
  const row=group=>'<table data-offer-photo-row width="100%" style="width:100%;table-layout:fixed;border-collapse:separate;border-spacing:8px;page-break-inside:avoid;break-inside:avoid"><tr>'+group.map(item=>{
    const [w,h]=dimensions[item.source]||[1672,941],portrait=h>w;
    const maxWidth=group.length===1?(portrait?360:one?668:520):320;
    return '<td width="'+Math.floor(100/group.length)+'%" style="vertical-align:top;padding:0;text-align:center">'+
      '<table data-offer-photo-card width="100%" cellspacing="0" cellpadding="0" style="width:100%;max-width:'+maxWidth+'px;margin:0 auto;border:1px solid '+line+';border-collapse:separate;border-spacing:0;border-radius:9px;overflow:hidden"><tr><td style="padding:0">'+
      '<img data-offer-photo data-offer-fit-width="'+(group.length===1?Math.min(maxWidth,520):270)+'" data-offer-fit-height="800" width="'+w+'" height="'+h+'" alt="'+offerEsc(item.title)+'" src="'+item.source+'" style="display:block;width:100%;height:auto;border-radius:8px 8px 0 0">'+
      '</td></tr><tr><td bgcolor="'+ink+'" style="padding:9px 12px;background:'+ink+';color:white;text-align:left;font-size:12px;font-weight:700;border-radius:0 0 8px 8px">'+offerEsc(item.title)+
      (item.illustration?'<div style="font-size:9px;font-weight:400;color:#dbe5ed;margin-top:3px">Визуализация размещения</div>':"")+'</td></tr></table>'+
      (item.matrix?'<div style="font-size:10px;color:'+muted+';margin-top:10px">Пример места на стенде</div>'+item.matrix:"")+'</td>';
  }).join("")+'</tr></table>';
  const groups = [];
  for(let i=0;i<ordered.length;i+=2) groups.push(row(ordered.slice(i,i+2)));
  const pages = []; let current = [];
  for(const group of groups){
    if(current.length && !offerFitsOnCover(heading+current.join("")+group)){pages.push(current);current=[];}
    current.push(group);
  }
  if(current.length)pages.push(current);
  return pages.map((groups,i)=>'<div data-offer-photo-sheet' + (newPage?' data-offer-visuals-page':'') +
    ' style="' + (newPage || i?'page-break-before:always;break-before:page;':'') + 'color:' + ink + '">' + heading + groups.join("") + '</div>').join("") + (parts.pics || "");
}

function singleOfferVisualPage(result, parts) {
  const items = [];
  for (const [kind,title,source] of [["std","Стенд в лифте","assets/board_stend.jpg"],["south","Стенд у входа в лифт","assets/board_south.jpg"]]) {
    if(!result.st.some(row=>(isSouth(row.i)?"south":"std")===kind))continue;
    const slots=offerVisualSlots({r:result,state:S},kind);
    items.push({title,source,matrix:slots.size?matrixSVG(kind,slots,false).replace("<svg ",'<svg data-offer-matrix style="height:95px;max-width:100%" '):""});
  }
  items.push(...screenPlacementPhotos(result.sc).map(photo=>({title:photo.label,source:photo.src,matrix:"",illustration:photo.illustration})));
  const note=result.sc.length?CFG.intensity[S.intensity].label+' в сутки · ролик до 10 секунд':"";
  return offerVisualPhotoPages(items,parts,note);
}

function buildSingleOfferLayout(result, parts, date) {
  if (result.st.length && !result.sc.length) return buildStandOffer(result, parts, date);
  if (result.sc.length && !result.st.length) return buildScreenOffer(result, parts, date);
  const {ink} = offerPrintStyle;
  const state = {intensity:S.intensity};
  const intro = offerPrintIntro("Реклама на стендах и экранах",
    "Стенды · " + singleOfferMonths(result.twoM ? 2 : S.standsPeriods) +
    "   /   Экраны · " + singleOfferMonths(result.twoScr ? 2 : S.screensMonths), date) +
    offerPrintMetrics([[fmt(result.standsUnits), "стендов"], [fmt(result.scUnits), "экранов"],
      [fmt(result.totalRes), "расчётный охват, жителей"]]);
  const detail = singleOfferTerms(result);
  const price = offerPrintPrice(result);
  const separate = !offerFitsOnCover(intro + detail + price);
  return '<div data-new-single-offer style="max-width:760px;margin:0 auto;font-family:Arial,sans-serif;color:' + ink + '">' +
    intro + (separate ? longOfferSummary(result) : detail) + price +
    offerPackageVisuals([{r:result,state}],parts) + (separate ? offerTermsPage(detail) : "") +
    singleOfferAddressPages(parts) + parts.end + "</div>";
}
