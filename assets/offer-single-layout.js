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
const singleOfferFormat = value => String(value);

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

function offerPriceTable(rows, type, addOn, beforeMonthDiscount = false) {
  const {muted,pale,line,ink,red,gift}=offerPrintStyle;
  const stand=type==='stand';
  const headings=[stand?'Район':'Объект',...(stand?['Формат']:[]),stand?'Стендов':'Экранов','Жителей','Цена без<br>скидки',beforeMonthDiscount?'До скидки<br>месяца':'Цена со<br>скидкой','Скидка'];
  const cells=(values,tag,css)=>'<tr style="break-inside:avoid;page-break-inside:avoid">'+values.map((v,i)=>'<'+tag+' style="'+css+';text-align:'+(i?'right':'left')+(i?';white-space:nowrap':'')+'">'+v+'</'+tag+'>').join('')+'</tr>';
  const head=cells(headings,'th','padding:8px 4px;background:'+pale+';border-bottom:1px solid '+line+';font-size:10px;font-weight:600;color:'+muted);
  const css='padding:9px 4px;border-bottom:1px solid '+line+';font-size:11px;vertical-align:middle';
  const render=(row,extra=false)=>{
    const price=extra?row.price:beforeMonthDiscount?row.line:row.lineDisc;
    const full=row.full??price;
    const original='<span style="color:'+muted+(full>price?';text-decoration:line-through':'')+'">'+singleOfferMoney(full)+'</span>';
    const current='<strong style="font-size:14px;color:'+(row.gift?gift:full>price?red:ink)+'">'+(row.gift?'В подарок':singleOfferMoney(price))+'</strong>';
    const discount=row.gift?'Подарок':row.combo?'КОМБО':!beforeMonthDiscount&&row.disc?'−'+row.disc+'%':'—';
    return cells(['<strong>'+offerEsc(row.name)+'</strong>',...(stand?[extra?'—':offerEsc(row.fmt)]:[]),extra?'—':fmt(row.count),extra?'—':fmt(row.res),original,current,'<span style="color:'+(row.disc?red:muted)+'">'+discount+'</span>'],'td',css);
  };
  return '<table data-offer-price-table width="100%" style="width:100%;border-collapse:collapse"><thead>'+head+'</thead><tbody>'+rows.map(row=>render(row)).join('')+(addOn?render(addOn,true):'')+'</tbody></table>';
}

function singleOfferTable(rows, type, beforeMonthDiscount, addOn, forceFormat = false) {
  return offerPriceTable(rows,type,addOn,beforeMonthDiscount);
}

function offerDiscountSummary(result) {
  const rows=[...result.st,...(!result.scM?result.sc:[])].filter(row=>!row.gift);
  const values=rows.filter(row=>!row.combo&&row.disc>0).map(row=>row.disc);
  if(result.scM)values.push(...result.scM.filter(m=>m.discSum>0).map(m=>m.disc));
  const extras=singleOfferOptionPrices(result),addOns=[];
  if(result.posSum&&!result.twoM)addOns.push({full:result.posSum,price:extras.position,disc:result.standsDisc});
  if(result.videoCost&&!result.twoScr)addOns.push({full:result.videoCost,price:extras.video,disc:result.screensDisc});
  values.push(...addOns.filter(x=>x.price<x.full&&x.disc>0).map(x=>x.disc));
  const rates=[...new Set(values)].sort((a,b)=>a-b);
  const partial=rows.some(row=>!row.disc||row.combo)||addOns.some(x=>x.price===x.full)||result.giftStands||result.giftScreens;
  return {rates,text:rates.map(n=>'−'+n+'%').join(' / '),label:rates.length>1?(result.stM||result.scM?'Скидки по месяцам':'Скидки по позициям'):partial?'На выбранные позиции':''};
}

function offerPriceScope(result,state=S) {
  const parts=[];
  if(result.st.length)parts.push(wStend(result.standsUnits),new Set(result.st.map(row=>row.name)).size+' '+plural(new Set(result.st.map(row=>row.name)).size,'район','района','районов'));
  if(result.sc.length)parts.push(wScreen(result.scUnits),new Set(result.sc.map(row=>row.name)).size+' '+plural(new Set(result.sc.map(row=>row.name)).size,'объект','объекта','объектов'));
  const stMonths=result.twoM?2:state.standsPeriods,scMonths=result.twoScr?2:state.screensMonths;
  parts.push(result.st.length&&result.sc.length&&stMonths!==scMonths?'стенды — '+singleOfferMonths(stMonths)+', экраны — '+singleOfferMonths(scMonths):singleOfferMonths(result.st.length?stMonths:scMonths));
  return parts.join(' · ');
}

function offerStandFormats(rows) {
  return [...new Set(rows.map(row=>row.fmt))].map(id=>{
    const format=CFG.formats.find(value=>value.id===id);
    return id+(format?' · '+format.size:'');
  }).join('; ');
}

function offerScreenFrequency(state) {
  const label=CFG.intensity[state.intensity].label;
  const number=label.match(/\d[\d\s]*/);
  const count=number?Number(number[0].replace(/\s/g,'')):0;
  return label+' в сутки на каждом экране'+(count?' · '+fmt(count*30)+' показов за 30 дней на каждом экране':'');
}

function offerScreenVisualItems(options) {
  const placements=screenPlacementPhotos(options.flatMap(option=>option.r.sc));
  const residentialKinds=placements.filter(photo=>photo.kind==='lift'||photo.kind==='hall').map(photo=>photo.kind);
  const photos=[...(residentialKinds.length?[{...SCREEN_PLACEMENT_PHOTOS.find(photo=>photo.kind==='lift'),kinds:residentialKinds}]:[]),
    ...placements.filter(photo=>photo.kind==='business').map(photo=>({...photo,kinds:['business']}))];
  return photos.map(photo=>{
    const selected=options.map((option,index)=>({option,index})).filter(({option})=>screenPlacementPhotos(option.r.sc).some(value=>photo.kinds.includes(value.kind)));
    const period=option=>singleOfferMonths(option.r.twoScr||option.state.screens2m?2:option.state.screensMonths);
    const same=new Set(selected.map(({option})=>option.state.intensity+'|'+period(option))).size===1;
    const entries=same?[selected[0]]:selected;
    const frequency=entries.map(({option,index})=>{
      const label=CFG.intensity[option.state.intensity].label;
      const number=label.match(/\d[\d\s]*/);
      const count=number?Number(number[0].replace(/\s/g,'')):0;
      return (!same?'<b>Вариант '+(index+1)+'</b><br>':'')+'<strong>'+offerEsc(label)+' в сутки</strong><br>Срок размещения: '+period(option)+'<br><span style="font-size:10px">На каждом экране'+(count?' · '+fmt(count*30)+' показов за 30 дней':'')+'</span>';
    }).join('<div style="height:9px"></div>');
    const hall=photo.kinds.includes('hall');
    const hallNote=hall?'<div data-offer-hall-note style="font-size:10px;line-height:1.4;margin-top:8px">'+
      (photo.kinds.includes('lift')?'* На адресах со звёздочкой экран размещается в холле.':'* Экран размещается в холле.')+' На фото — пример оборудования.</div>':'';
    return {title:photo.label+(hall?'*':''),source:photo.src,matrix:'',screen:true,placementKind:photo.kind,illustration:photo.illustration,cards:[
      {title:'Формат показа',body:(photo.kind==='business'?'Горизонтальный видеоэкран':'Экран 21,5″ Full HD')+'<br>Видеоролик до 10 секунд'+hallNote},
      {title:'Частота размещения',body:frequency}
    ]};
  });
}

function offerVisualInfoCards(cards,compact=false) {
  const {pale,line,ink}=offerPrintStyle;
  return '<div data-offer-photo-details>'+cards.map(card=>'<div data-offer-info-card style="background:'+pale+';border:1px solid '+line+';border-radius:8px;padding:'+(compact?9:12)+'px;margin-bottom:'+(compact?7:10)+'px;text-align:left;color:'+ink+'">'+
    '<div style="font-size:'+(compact?13:15)+'px;font-weight:800;margin-bottom:'+(compact?6:9)+'px">'+offerEsc(card.title)+'</div><div style="font-size:'+(compact?10.5:11.5)+'px;line-height:'+(compact?1.35:1.55)+';color:'+ink+'">'+card.body+'</div></div>').join('')+'</div>';
}

function offerScreenInfoOnlyBlock(items) {
  const {ink,line,pale}=offerPrintStyle;
  return items.map(item=>'<div data-offer-screen-info-only style="margin:14px 0;page-break-inside:avoid;break-inside:avoid;color:'+ink+'">'+
    '<div style="font-size:13px;font-weight:700;margin-bottom:8px">'+offerEsc(item.title)+' · параметры размещения</div>'+
    '<table width="100%" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:separate;border-spacing:0;table-layout:fixed"><tr>'+item.cards.map((card,i)=>
      '<td width="50%" style="width:50%;vertical-align:top;padding:'+(i?'0 0 0 5px':'0 5px 0 0')+'"><div data-offer-info-card style="background:'+pale+';border:1px solid '+line+';border-radius:8px;padding:10px;font-size:10.5px;line-height:1.4">'+
      '<div style="font-size:12px;font-weight:700;margin-bottom:7px">'+offerEsc(card.title)+'</div>'+card.body+'</div></td>'
    ).join('')+'</tr></table></div>').join('');
}

function offerStackedStandVisualPage(items,newPage=true) {
  const {ink,line,pale}=offerPrintStyle;
  const rows=items.map(item=>{
    const count=item.cards.reduce((n,card)=>n+(card.body.match(/data-offer-matrix /g)||[]).length,0);
    const height=count>1?110:135;
    const cards=item.cards.map(card=>({...card,body:card.body.replaceAll('height:110px','height:'+height+'px').replaceAll('data-offer-fit-matrix-height="110"','data-offer-fit-matrix-height="'+height+'"')}));
    return '<table data-offer-side-info data-offer-stand-row data-offer-stand-kind="'+item.standKind+'" width="100%" style="width:100%;border-collapse:collapse;page-break-inside:avoid;break-inside:avoid;margin-bottom:12px"><tr><td width="34%" style="padding:0 12px 0 0;vertical-align:top">'+
      '<table data-offer-photo-card width="100%" cellspacing="0" cellpadding="0" style="width:100%;border:1px solid '+line+';border-radius:8px;overflow:hidden;border-collapse:separate;border-spacing:0;background:'+pale+'"><tr><td style="padding:0">'+
      '<img data-offer-photo data-offer-fit-width="220" data-offer-fit-height="350" src="'+item.source+'" alt="'+offerEsc(item.title)+'" width="1024" height="1536" style="display:block;width:100%;height:auto;border-radius:7px 7px 0 0">'+
      '</td></tr><tr><td bgcolor="'+ink+'" style="padding:7px 9px;background:'+ink+';color:white;font-size:11px;font-weight:700;text-align:left;border-radius:0 0 7px 7px">'+offerEsc(item.title)+
      (item.illustration?'<div style="font-size:8px;font-weight:400;color:#dbe5ed;margin-top:2px">Визуализация размещения</div>':'')+'</td></tr></table></td><td width="66%" style="padding:0;vertical-align:top">'+offerVisualInfoCards(cards,true)+'</td></tr></table>';
  }).join('');
  return '<div data-offer-photo-sheet data-offer-visuals-page data-offer-stacked-stands style="'+(newPage?'page-break-before:always;break-before:page;':'')+'page-break-inside:avoid;break-inside:avoid;color:'+ink+'"><div style="font-size:25px;font-weight:800;margin-bottom:12px">Как выглядит размещение</div>'+rows+'</div>';
}

function offerSingleVisualInfoPage(item,parts,newPage=true) {
  const {ink,line,muted,pale}=offerPrintStyle;
  const title='Как выглядит '+item.title.charAt(0).toLowerCase()+item.title.slice(1);
  const subtitle=item.screen?'Фото экрана и параметры показа':'Фото стенда, формат и расположение объявления';
  const cards=item.screen?item.cards:item.cards.map(card=>({...card,body:card.body.replaceAll('height:110px','height:160px').replaceAll('data-offer-fit-matrix-height="110"','data-offer-fit-matrix-height="160"')}));
  return '<div data-offer-photo-sheet'+(newPage?' data-offer-visuals-page':'')+' style="'+(newPage?'page-break-before:always;break-before:page;':'')+'color:'+ink+'">'+
    '<div style="font-size:27px;font-weight:800;margin-bottom:8px">'+offerEsc(title)+'</div><div style="font-size:13px;color:'+muted+';margin-bottom:18px">'+subtitle+'</div>'+
    '<table data-offer-side-info width="100%" style="width:100%;border-collapse:collapse;page-break-inside:avoid;break-inside:avoid"><tr><td width="57%" style="padding:0 13px 0 0;vertical-align:top">'+
    '<table data-offer-photo-card width="100%" cellspacing="0" cellpadding="0" style="width:100%;border:1px solid '+line+';border-radius:9px;overflow:hidden;border-collapse:separate;border-spacing:0;background:'+pale+'"><tr><td style="padding:0">'+
    '<img data-offer-photo data-offer-fit-width="375" data-offer-fit-height="590" src="'+item.source+'" alt="'+offerEsc(item.title)+'" width="1024" height="1536" style="display:block;width:100%;height:auto;border-radius:8px 8px 0 0">'+
    '</td></tr><tr><td bgcolor="'+ink+'" style="padding:9px 12px;background:'+ink+';color:white;font-size:12px;font-weight:700;text-align:left;border-radius:0 0 8px 8px">'+offerEsc(item.title)+
    (item.illustration?'<div style="font-size:9px;font-weight:400;color:#dbe5ed;margin-top:3px">Визуализация размещения</div>':'')+'</td></tr></table></td><td width="43%" style="padding:0;vertical-align:top">'+
    offerVisualInfoCards(cards)+'</td></tr></table></div>'+(parts.pics||'');
}

function offerPlacementSummary(result,state=S) {
  const {pale,line,muted}=offerPrintStyle;
  const cells=[];
  if(result.st.length){
    const locations=[];
    if(result.st.some(row=>!isSouth(row.i)))locations.push('в кабинах лифтов');
    if(result.st.some(row=>isSouth(row.i)))locations.push('у входа в лифт');
    cells.push('<b>Стенды: '+offerEsc(offerStandFormats(result.st))+'</b><br>Расположение: '+locations.join(' и '));
  }
  if(result.sc.length)cells.push('<b>Экраны · ролик до 10 секунд</b><br>Расположение: '+screenPlacementLabel(result.sc)+'<br>'+offerEsc(offerScreenFrequency(state)));
  return '<table data-offer-placement-summary width="100%" style="width:100%;margin-top:10px;border-collapse:collapse;background:'+pale+';border:1px solid '+line+'"><tr>'+cells.map(text=>'<td width="'+Math.floor(100/cells.length)+'%" style="padding:9px 11px;vertical-align:top;font-size:10.5px;line-height:1.45;color:'+muted+'">'+text+'</td>').join('')+'</tr></table>';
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
  const position = result.posSum ? {name: "Выбор места на стенде", full: result.posSum, price: prices.position, disc: result.standsDisc} : null;
  const video = result.videoCost ? {name: "Работа с видеороликом", full: result.videoCost, price: prices.video, disc: result.screensDisc} : null;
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
  const infoOnly=items.filter(item=>item.infoOnly);
  if(infoOnly.length){
    const photos=items.filter(item=>!item.infoOnly);
    const uniqueInfo=infoOnly.filter(item=>!photos.some(photo=>photo.screen&&JSON.stringify(photo.cards)===JSON.stringify(item.cards)));
    const info=offerScreenInfoOnlyBlock(uniqueInfo);
    return photos.length?offerVisualPhotoPages(photos,{...parts,pics:info+(parts.pics||'')},note,newPage):info+(parts.pics||'');
  }
  const regular=items.filter(item=>item.standKind==='std'),south=items.filter(item=>item.standKind==='south');
  if(regular.length&&south.length){
    const paired=new Set();let html='';
    for(let i=0;i<Math.min(regular.length,south.length);i++){
      html+=offerStackedStandVisualPage([regular[i],south[i]],newPage||Boolean(html));paired.add(regular[i]);paired.add(south[i]);
    }
    const rest=items.filter(item=>!paired.has(item));
    if(rest.length)html+=offerVisualPhotoPages(rest,{pics:''},note,true);
    return html+(parts.pics||'');
  }
  if(items.length===1&&items[0].cards)return offerSingleVisualInfoPage(items[0],parts,newPage);
  if(items.some(item=>item.sideInfo)){
    let html='',pending=[];
    const flush=()=>{if(pending.length){html+=offerVisualPhotoPages(pending,{pics:''},note,newPage||Boolean(html));pending=[];}};
    for(const item of items){
      if(item.sideInfo){flush();html+=offerSingleVisualInfoPage(item,{pics:''},newPage||Boolean(html));}
      else pending.push(item);
    }
    flush();return html+(parts.pics||'');
  }
  const {ink,line,muted} = offerPrintStyle;
  const dimensions={"assets/board_stend.jpg":[666,1000],"assets/screen.jpg":[666,1000],"assets/screen-lift-barhat.jpg":[1024,1536],"assets/screen-lift-kalina.jpg":[1024,1536],"assets/board_south.jpg":[1000,698],"assets/board-south-portrait-v3.jpg":[1024,1536],"assets/screen-hall.jpg":[1672,941],"assets/screen-business.jpg":[1672,941],"assets/screen-hall-portrait.jpg":[1024,1536],"assets/screen-business-portrait-v2.jpg":[1024,1536]};
  const one=items.length===1;
  const ordered=[...items].sort((a,b)=>{
    const portrait=item=>{const [w,h]=dimensions[item.source]||[1,1];return h>w;};
    return Number(portrait(b))-Number(portrait(a));
  });
  const heading='<div style="font-size:25px;font-weight:800;margin:0 8px 8px">Как выглядит размещение</div>'+
    (note?'<div style="font-size:11px;color:'+muted+';margin:0 8px 12px">'+offerEsc(note)+'</div>':"");
  const row=group=>'<table data-offer-photo-row width="100%" style="width:100%;table-layout:fixed;border-collapse:separate;border-spacing:8px;page-break-inside:avoid;break-inside:avoid"><tr>'+group.map(item=>{
    const [w,h]=dimensions[item.source]||[1672,941],portrait=h>w;
    const groupMax=Math.min(...group.map(value=>value.maxWidth||999));
    const maxWidth=Math.min(group.length===1?(portrait?360:one?668:520):320,groupMax);
    return '<td width="'+Math.floor(100/group.length)+'%" style="vertical-align:top;padding:0;text-align:center">'+
      '<table data-offer-photo-card width="100%" cellspacing="0" cellpadding="0" style="width:100%;max-width:'+maxWidth+'px;margin:0 auto;border:1px solid '+line+';border-collapse:separate;border-spacing:0;border-radius:9px;overflow:hidden"><tr><td style="padding:0">'+
      '<img data-offer-photo data-offer-fit-width="'+(group.length===1?Math.min(maxWidth,520):Math.min(maxWidth,270))+'" data-offer-fit-height="800" width="'+w+'" height="'+h+'" alt="'+offerEsc(item.title)+'" src="'+item.source+'" style="display:block;width:100%;height:auto;border-radius:8px 8px 0 0">'+
      '</td></tr><tr><td bgcolor="'+ink+'" style="padding:9px 12px;background:'+ink+';color:white;text-align:left;font-size:12px;font-weight:700;border-radius:0 0 8px 8px">'+offerEsc(item.title)+
      (item.illustration?'<div style="font-size:9px;font-weight:400;color:#dbe5ed;margin-top:3px">Визуализация размещения</div>':"")+'</td></tr></table>'+
      (item.cards?'<div style="margin-top:10px">'+offerVisualInfoCards(item.cards)+'</div>':item.details?'<div data-offer-photo-details style="font-size:11px;line-height:1.45;color:'+muted+';padding:9px 4px 0;text-align:left">'+item.details+'</div>':'')+
      (!item.cards&&item.matrix?'<div data-offer-placement-diagram style="font-size:10px;color:'+muted+';margin-top:10px">Пример расположения объявления на стенде</div>'+item.matrix:"")+'</td>';
  }).join("")+'</tr></table>';
  const groups = [];
  for(let i=0;i<ordered.length;i+=2){
    const batch=ordered.slice(i,i+2);let content=row(batch);
    for(const limit of [290,270,250,230,210,190]){
      if(offerFitsOnCover(heading+content))break;
      content=row(batch.map(item=>({...item,maxWidth:Math.min(item.maxWidth||999,limit)})));
    }
    groups.push(content);
  }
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
  return offerPackageVisuals([{r:result,state:offerState()}],parts);
}

function buildSingleOfferLayout(result, parts, date) {
  if (result.st.length && !result.sc.length) return buildStandOffer(result, parts, date);
  if (result.sc.length && !result.st.length) return buildScreenOffer(result, parts, date);
  const {ink} = offerPrintStyle;
  const state = offerState();
  const intro = offerPrintIntro("Реклама на стендах и экранах",
    "Стенды · " + singleOfferMonths(result.twoM ? 2 : S.standsPeriods) +
    "   /   Экраны · " + singleOfferMonths(result.twoScr ? 2 : S.screensMonths), date) +
    offerPrintMetrics([[fmt(result.standsUnits), "стендов"], [fmt(result.scUnits), "экранов"],
      [fmt(result.totalRes), "расчётный охват, жителей"]])+offerPlacementSummary(result,state);
  const detail = singleOfferTerms(result);
  const price = offerPrintPrice(result);
  const separate = !offerFitsOnCover(intro + detail + price);
  return '<div data-new-single-offer style="max-width:760px;margin:0 auto;font-family:Arial,sans-serif;color:' + ink + '">' +
    intro + (separate ? longOfferSummary(result) : detail) + price +
    offerPackageVisuals([{r:result,state}],parts) + (separate ? offerTermsPage(detail) : "") +
    singleOfferAddressPages(parts) + parts.end + "</div>";
}
