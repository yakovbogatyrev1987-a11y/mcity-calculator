/* Сравнение двух пакетов, в каждом из которых есть стенды и экраны. */
function offerPackagePlaces(options) {
  const groups = new Map([["Стенды", new Map()], ["Экраны", new Map()]]);
  function add(group, option, place, price, month = "", notes = []) {
    const rows = groups.get(group);
    const key = JSON.stringify([place.name, place.fmt ?? "", month]);
    if (!rows.has(key)) rows.set(key, {name:place.name, format:place.fmt, month, offers:[null,null]});
    rows.get(key).offers[option] = {price, full:place.full, res:place.res, gift:place.gift, count:place.count, notes};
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
    if (r.posSum) add("Стенды", option, {name:"Выбор места на стенде",full:r.posSum}, extras.position, r.stM ? "Месяц 1" : "");
    if (r.videoCost) add("Экраны", option, {name:"Работа с видеороликом",full:r.videoCost}, extras.video, r.scM ? "Месяц 1" : "",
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
      const metadata = month;
      const sample=offers.find(Boolean);
      const cells = offers.map(entry => {
        if (!entry) return '<td style="padding:6px;border-bottom:1px solid ' + line + ';text-align:right;color:' + muted + '">—</td>';
        const pct=entry.notes.find(n=>/^−[0-9.]+%$/.test(n));
        const description=entry.notes.filter(n=>n!==pct).join(' · ');
        const price = entry.gift ? "В подарок" : singleOfferMoney(entry.price);
        return '<td style="padding:6px;border-bottom:1px solid ' + line + ';text-align:right;width:25%;vertical-align:middle">' +
          (!entry.gift&&entry.full>entry.price?'<div style="font-size:10px;color:'+muted+'"><s>'+singleOfferMoney(entry.full)+'</s></div>':'')+
          '<strong style="font-size:13px;color:' + (entry.gift ? gift : entry.notes.length ? red : ink) + '">' + price + '</strong>' + (pct?' <span style="font-size:10px;color:'+red+'">'+pct+'</span>':'') +
          (description ? '<div style="font-size:9.5px;color:' + muted + '">' + description + '</div>' : "") + '</td>';
      }).join("");
      return '<tr style="break-inside:avoid;page-break-inside:avoid"><td style="padding:6px;border-bottom:1px solid ' + line + ';font-size:12px">' +
        '<strong>' + offerEsc(name) + '</strong>' + (metadata ? '<div style="font-size:9.5px;color:' + muted + '">' + metadata + '</div>' : "") +
        '</td><td style="padding:6px;border-bottom:1px solid '+line+';text-align:right;font-size:11px">'+(format?offerEsc(format):'—')+'</td><td style="padding:6px;border-bottom:1px solid '+line+';text-align:right;font-size:11px">'+(sample?.count?fmt(sample.count):'—')+'</td><td style="padding:6px;border-bottom:1px solid '+line+';text-align:right;font-size:11px">'+(sample?.res?fmt(sample.res):'—')+'</td>' + cells + '</tr>';
    }).join("");
    return '<div data-offer-group-title style="font-size:16px;font-weight:800;margin:12px 0 4px;page-break-after:avoid;break-after:avoid">' +
      title + '</div><table width="100%" style="width:100%;border-collapse:collapse"><thead><tr style="color:' + muted +
      ';font-size:10px"><th style="text-align:left;padding:5px 6px;border-bottom:1px solid ' + line + '">Район или объект</th>' +
      '<th style="text-align:right;padding:5px 6px;border-bottom:1px solid '+line+'">Формат</th><th style="text-align:right;padding:5px 6px;border-bottom:1px solid '+line+'">'+(title==='Стенды'?'Стендов':'Экранов')+'</th><th style="text-align:right;padding:5px 6px;border-bottom:1px solid '+line+'">Жителей</th>'+
      '<th style="text-align:right;padding:5px 6px;border-bottom:1px solid ' + line + '">Вариант 1</th>' +
      '<th style="text-align:right;padding:5px 6px;border-bottom:1px solid ' + line + '">Вариант 2</th></tr></thead><tbody>' +
      body + '</tbody></table>';
  }).join("");
}

function offerPackageVisuals(options, parts) {
  const items = [];
  for (const [kind,title,source] of [["std","Стенд в лифте","assets/board_stend.jpg"],["south","Стенд у входа в лифт","assets/board_south.jpg"]]) {
    const samples=new Map(),rows=[];
    options.forEach(({r,state},index)=>{
      const selected=r.st.filter(row=>(isSouth(row.i)?'south':'std')===kind);
      rows.push(...selected);
      for(const fi of [...new Set(selected.map(row=>row.fi))]){
        const formatRows=selected.filter(row=>row.fi===fi);
        const slots=offerVisualSlots({r:{...r,st:formatRows},state},kind);
        const key=CFG.formats[fi].id+'|'+[...slots].sort((a,b)=>a-b).join(',');
        if(!samples.has(key))samples.set(key,{format:CFG.formats[fi],slots,variants:[]});
        samples.get(key).variants.push(index+1);
      }
    });
    if(!rows.length)continue;
    const list=[...samples.values()];
    for(let start=0;start<list.length;start+=2){
      const batch=list.slice(start,start+2);
      const matrix=batch.map(({format,slots,variants})=>
        '<div style="font-size:11px;font-weight:700;margin:7px 0 3px">'+format.id+
        (options.length>1?' · вариант '+variants.join(' / '):'')+'</div>'+
        matrixSVG(kind,slots,false).replace('<svg ','<svg data-offer-matrix data-offer-fit-matrix-height="110" style="height:110px;max-width:100%" ')
      ).join('');
      const formatRows=rows.filter(row=>batch.some(sample=>sample.format.id===row.fmt));
      items.push({title,source,matrix,maxWidth:batch.length>1?270:undefined,
        details:'<b>Формат: '+offerEsc(offerStandFormats(formatRows))+'</b><br>Расположение: '+(kind==='std'?'в кабине лифта':'у входа в лифт')});
    }
  }
  items.push(...screenPlacementPhotos(options.flatMap(o=>o.r.sc)).map(photo=>{
    const selected=options.map((option,index)=>({option,index})).filter(({option})=>screenPlacementPhotos(option.r.sc).some(value=>value.kind===photo.kind));
    const same=new Set(selected.map(({option})=>option.state.intensity)).size===1;
    const frequency=same?[offerScreenFrequency(selected[0].option.state)]:selected.map(({option,index})=>'Вариант '+(index+1)+': '+offerScreenFrequency(option.state));
    return {title:photo.label,source:photo.src,matrix:'',illustration:photo.illustration,
      details:'<b>Экран 21,5″ Full HD · ролик до 10 секунд</b><br>'+frequency.map(offerEsc).join('<br>')};
  }));
  return offerVisualPhotoPages(items,parts);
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
    const terms = (sameMonth ? "" : '<div style="font-size:10px;color:#e3edf2;margin-top:4px">Стенды: ' +
      singleOfferMonths(r.twoM ? 2 : state.standsPeriods) + ' · экраны: ' +
      singleOfferMonths(r.twoScr ? 2 : state.screensMonths) + '</div>')+
      '<div data-offer-option-specs style="font-size:10px;color:#e3edf2;line-height:1.45;margin-top:6px">Формат стендов: '+offerEsc(offerStandFormats(r.st))+
      '<br>Экраны: '+screenPlacementLabel(r.sc)+'<br>'+offerEsc(offerScreenFrequency(state))+'</div>';
    return '<td width="50%" style="background:' + ink + ';color:white;padding:11px 14px;vertical-align:top;' +
      (i ? "border-left:1px solid #50636f" : "") + '"><div style="font-size:10px;color:#e3edf2">ВАРИАНТ ' + (i+1) +
      '</div><div style="font-size:17px;font-weight:800;margin-top:4px">' + wStend(r.standsUnits) + ' · ' +
      wScreen(r.scUnits) + '</div>' + giftLine + terms + '</td>';
  }).join("");
  const optionCosts = values.map(({r,state},i) =>
    '<td width="50%" style="background:' + pale + ';padding:11px 14px;vertical-align:top;' + (i ? "border-left:1px solid " + line : "") +
    '"><div style="font-size:11px;font-weight:800;color:' + muted + '">ВАРИАНТ ' + (i+1) + '</div>' +
    '<div data-compare-price style="font-size:29px;font-weight:800;margin:4px 0">' + singleOfferMoney(r.total) + '</div>' +
    (r.benefit>0?'<div style="font-size:10px;color:'+muted+';margin:3px 0 7px">Вместо <s>'+singleOfferMoney(r.fullNoPromo)+'</s></div>':'')+
    (r.benefit>0&&offerDiscountSummary(r).text?'<div data-offer-discount-badge style="display:inline-block;background:#fbe8eb;color:'+red+';padding:6px 9px;border-radius:6px;font-size:20px;font-weight:700;margin-bottom:7px">'+offerDiscountSummary(r).text+(offerDiscountSummary(r).label?'<div style="font-size:9px">'+offerDiscountSummary(r).label+'</div>':'')+'</div>':'')+
    (r.benefit > 0 ? '<div style="font-size:18px;font-weight:700;color:' + red + '">' + singleOfferMoney(r.benefit) +
      ' экономии</div>' : "") + '<div style="font-size:10px;color:'+muted+';margin-top:7px">'+offerEsc(offerPriceScope(r,state))+'</div></td>').join("");
  const eachIntensity = [...new Set(values.map(o => CFG.intensity[o.state.intensity].label))];
  const sub = [sameMonth ? "1 месяц размещения" : "", eachIntensity.length===1 ? eachIntensity[0] + " в сутки" : "",
    "ролик до 10 секунд"].filter(Boolean).join(" · ");
  const differentIntensity = eachIntensity.length > 1 ? '<div style="font-size:10px;color:' + muted + ';margin-top:6px">' +
    values.map((o,i) => "Вариант " + (i+1) + ": " + CFG.intensity[o.state.intensity].label + " в сутки").join(" · ") + '</div>' : "";
  const intro = offerPrintIntro("Стенды и экраны · два варианта размещения", sub, new Date().toLocaleDateString("ru-RU")) + differentIntensity +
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
