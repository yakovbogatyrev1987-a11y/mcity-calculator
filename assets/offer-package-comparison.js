/* Сравнение двух пакетов, в каждом из которых есть стенды и экраны. */
function offerPackagePlaces(options) {
  const groups = new Map([["Стенды", new Map()], ["Экраны", new Map()]]);
  function add(group, option, place, price, month = "", notes = []) {
    const rows = groups.get(group);
    const key = JSON.stringify([place.name, place.fmt ?? "", month]);
    if (!rows.has(key)) rows.set(key, {name:place.name, format:place.fmt, month, offers:[null,null]});
    rows.get(key).offers[option] = {price, gift:place.gift, count:place.count, notes};
  }
  options.forEach(({r}, option) => {
    const stands = r.stM ?? [{st:r.st, label:""}];
    const screens = r.scM ?? [{sc:r.sc, label:"", disc:0}];
    for (const month of stands) {
      for (const row of month.st) add("Стенды", option, row, row.lineDisc, month.label,
        row.disc && !row.gift ? ["−" + row.disc + "%"] : []);
    }
    for (const month of screens) {
      for (const row of month.sc) {
        const notes = r.scM && month.discSum && !row.gift
          ? ["до скидки месяца " + month.disc + "%"]
          : row.combo ? ["КОМБО"] : row.disc && !row.gift ? ["−" + row.disc + "%"] : [];
        add("Экраны", option, row, r.scM ? row.line : row.lineDisc, month.label, notes);
      }
    }
    const extras = singleOfferOptionPrices(r);
    if (r.posSum) add("Стенды", option, {name:"Выбор места на стенде"}, extras.position, r.stM ? "Месяц 1" : "");
    if (r.videoCost) add("Экраны", option, {name:"Работа с видеороликом"}, extras.video, r.scM ? "Месяц 1" : "",
      r.scM?.[0].discSum ? ["до скидки месяца " + r.scM[0].disc + "%"] : []);
    for (const month of r.scM ?? []) {
      if (month.discSum) add("Экраны", option, {name:"Скидка за месяц"}, -month.discSum, month.label, [month.disc + "%"]);
    }
  });
  return groups;
}

function offerPackageTables(groups) {
  const {muted, line, gift, red, ink} = offerPrintStyle;
  return [...groups].map(([title, rows]) => {
    const body = [...rows.values()].map(({name, format, month, offers}) => {
      const metadata = [format ? singleOfferFormat(format) : "", month].filter(Boolean).join(" · ");
      const cells = offers.map(entry => {
        if (!entry) return '<td style="padding:6px;border-bottom:1px solid ' + line + ';text-align:right;color:' + muted + '">—</td>';
        const description = [entry.count ? fmt(entry.count) + " шт." : "", ...entry.notes].filter(Boolean).join(" · ");
        const price = entry.gift ? "В подарок" : singleOfferMoney(entry.price);
        return '<td style="padding:6px;border-bottom:1px solid ' + line + ';text-align:right;width:25%;vertical-align:middle">' +
          '<strong style="font-size:13px;color:' + (entry.gift ? gift : entry.notes.length ? red : ink) + '">' + price + '</strong>' +
          (description ? '<div style="font-size:9.5px;color:' + muted + '">' + description + '</div>' : "") + '</td>';
      }).join("");
      return '<tr style="break-inside:avoid;page-break-inside:avoid"><td style="padding:6px;border-bottom:1px solid ' + line + ';font-size:12px">' +
        '<strong>' + offerEsc(name) + '</strong>' + (metadata ? '<div style="font-size:9.5px;color:' + muted + '">' + metadata + '</div>' : "") +
        '</td>' + cells + '</tr>';
    }).join("");
    return '<div data-offer-group-title style="font-size:16px;font-weight:800;margin:12px 0 4px;page-break-after:avoid;break-after:avoid">' +
      title + '</div><table width="100%" style="width:100%;border-collapse:collapse"><thead><tr style="color:' + muted +
      ';font-size:10px"><th style="text-align:left;padding:5px 6px;border-bottom:1px solid ' + line + '">Район или объект</th>' +
      '<th style="text-align:right;padding:5px 6px;border-bottom:1px solid ' + line + '">Вариант 1</th>' +
      '<th style="text-align:right;padding:5px 6px;border-bottom:1px solid ' + line + '">Вариант 2</th></tr></thead><tbody>' +
      body + '</tbody></table>';
  }).join("");
}

function offerPackageVisuals(options, parts) {
  const {ink, line, muted} = offerPrintStyle;
  const catalog = [
    {label:"Стенд в лифте", src:"assets/board_stend.jpg", kind:"std"},
    {label:"Стенд у входа в лифт", src:"assets/board_south.jpg", kind:"south"},
    {label:"Экран в лифте", src:"assets/screen.jpg", kind:"screen"}
  ];
  const photos = catalog.filter(({kind}) => kind === "screen" ||
    options.some(({r}) => r.st.some(row => (isSouth(row.i) ? "south" : "std") === kind)));
  const cards = photos.map(({label, src}) =>
    '<td width="' + Math.floor(100 / photos.length) + '%" style="text-align:center;vertical-align:top;padding:6px">' +
    '<div style="border:1px solid ' + line + ';border-radius:8px;overflow:hidden;background:#f4f6f7">' +
    '<img data-offer-photo alt="' + label + '" src="' + src +
    '" style="width:100%;height:auto;max-height:450px;object-fit:contain;display:block;margin:auto">' +
    '<div style="background:' + ink + ';color:white;text-align:left;font-size:12px;font-weight:700;padding:8px 10px">' +
    label + '</div></div></td>').join("");
  const format = new Set(options.flatMap(({r}) => r.st.map(row => row.fmt)));
  const intensity = new Set(options.map(o => CFG.intensity[o.state.intensity].label));
  const labels = [
    format.size === 1 ? "Объявление на стенде: " + singleOfferFormat([...format][0]) : "",
    intensity.size === 1 ? "Ролик до 10 секунд · " + [...intensity][0] + " в сутки" : ""
  ].filter(Boolean);
  return '<div data-offer-visuals-page style="page-break-before:always;break-before:page">' +
    '<div style="font-size:26px;font-weight:800;margin:0 6px 12px">Как будет выглядеть реклама</div>' +
    '<table width="100%" style="width:100%;border-collapse:collapse;page-break-inside:avoid;break-inside:avoid"><tr>' +
    cards + '</tr></table>' + (labels.length ? '<div style="margin:10px 6px;font-size:11px;color:' + muted + '">' +
      labels.join(" · ") + '</div>' : "") + parts.pics + '</div>';
}

function buildPackageComparison(comparison, parts) {
  const {ink, line, pale, red, muted} = offerPrintStyle;
  const values = comparison.options;
  const sameMonth = values.every(o => !o.r.twoM && !o.r.twoScr && o.state.screensMonths === 1 && o.state.standsPeriods === 1);
  const scope = values.map(({r,state},i) => {
    const screenGifts = [...new Map(r.sc.filter(x=>x.gift).map(x=>[x.key,x])).values()];
    const giftCount = screenGifts.reduce((n,x)=>n+x.count,0);
    const allGift = r.sc.every(x=>x.gift);
    const giftLine = giftCount ? '<div style="font-size:10px;color:' + "#ade4cd" + ';margin-top:4px">' +
      (allGift ? "Все экраны в подарок" : wScreen(giftCount) + " в подарок по перечню") + '</div>' : "";
    const terms = sameMonth ? "" : '<div style="font-size:10px;color:#e3edf2;margin-top:4px">Стенды: ' +
      singleOfferMonths(r.twoM ? 2 : state.standsPeriods) + ' · экраны: ' +
      singleOfferMonths(r.twoScr ? 2 : state.screensMonths) + '</div>';
    return '<td width="50%" style="background:' + ink + ';color:white;padding:11px 14px;vertical-align:top;' +
      (i ? "border-left:1px solid #50636f" : "") + '"><div style="font-size:10px;color:#e3edf2">ВАРИАНТ ' + (i+1) +
      '</div><div style="font-size:17px;font-weight:800;margin-top:4px">' + wStend(r.standsUnits) + ' · ' +
      wScreen(r.scUnits) + '</div>' + giftLine + terms + '</td>';
  }).join("");
  const optionCosts = values.map(({r},i) =>
    '<td width="50%" style="background:' + pale + ';padding:11px 14px;vertical-align:top;' + (i ? "border-left:1px solid " + line : "") +
    '"><div style="font-size:11px;font-weight:800;color:' + muted + '">ВАРИАНТ ' + (i+1) + '</div>' +
    '<div data-compare-price style="font-size:29px;font-weight:800;margin:4px 0">' + singleOfferMoney(r.total) + '</div>' +
    (r.benefit > 0 ? '<div style="font-size:12px;font-weight:700;color:' + red + '">' + singleOfferMoney(r.benefit) +
      ' экономии</div>' : "") + '</td>').join("");
  const eachIntensity = [...new Set(values.map(o => CFG.intensity[o.state.intensity].label))];
  const sub = [sameMonth ? "1 месяц размещения" : "", eachIntensity.length===1 ? eachIntensity[0] + " в сутки" : "",
    "ролик до 10 секунд"].filter(Boolean).join(" · ");
  const differentIntensity = eachIntensity.length > 1 ? '<div style="font-size:10px;color:' + muted + ';margin-top:6px">' +
    values.map((o,i) => "Вариант " + (i+1) + ": " + CFG.intensity[o.state.intensity].label + " в сутки").join(" · ") + '</div>' : "";
  const intro = offerPrintIntro("Стенды и экраны в лифтах · два варианта размещения", sub, new Date().toLocaleDateString("ru-RU")) + differentIntensity +
    '<table width="100%" style="width:100%;border-collapse:separate;border-spacing:0;border-radius:8px;background:' + ink +
    ';margin-top:12px"><tr>' + scope + '</tr></table>';
  const cost = '<div style="font-size:15px;font-weight:800;margin:13px 0 5px">Стоимость каждого варианта</div>' +
    '<table width="100%" data-single-price cellspacing="0" style="width:100%;background:' + pale +
    ';border:1px solid ' + line + ';border-radius:8px;page-break-inside:avoid"><tr>' + optionCosts + '</tr></table>' +
    '<div style="font-size:10px;color:' + muted + ';margin:6px 0 0">Выберите один вариант размещения.</div>';
  const detail = offerPackageTables(offerPackagePlaces(values));
  const separate = !offerFitsOnCover(intro + detail + cost);
  const listNote = '<div style="font-size:11px;color:' + muted + ';margin-top:13px">Подробный состав обоих вариантов приведён после фото.</div>';
  return '<div data-offer-package-comparison style="max-width:760px;margin:0 auto;font-family:Arial,sans-serif;color:' + ink + '">' +
    intro + (separate ? listNote : detail) + cost + offerPackageVisuals(values,parts) +
    (separate ? offerTermsPage(detail) : "") + singleOfferAddressPages(parts) + parts.end + '</div>';
}
