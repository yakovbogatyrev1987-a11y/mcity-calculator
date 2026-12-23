/* Согласованный 17.12.2026 стиль сравнительного КП. Только представление данных. */
function offerLayout(c,layout={}){
  const ink='#172c3c',muted='#627480',red='#d92434',line='#dfe4e7';
  const esc=offerEsc,table='width:100%;border-collapse:collapse';
  const keep='page-break-inside:avoid;break-inside:avoid';
  const compact=c.options.length>=3||c.places.length>=3||!c.sharedMedia||c.results.some(r=>r.sc.length)||!!S.client;
  const tight=!!layout.tight,dense=!!layout.dense||tight;
  const splitTerms=!!layout.splitTerms&&(c.common.some(t=>!/^Стенды:|^Экраны:/.test(t))||c.options.some(o=>o.specific.length));
  const displayTerms=(terms,o)=>terms.map(t=>{
    const m=t.match(/^Скидки на (стенды|экраны):/);
    if(!m)return t;
    const rows=m[1]==='стенды'?o.r.st:o.r.sc,discounts=[...new Set(rows.map(x=>x.disc||0))];
    return rows.length&&!rows.some(x=>x.gift)&&discounts.length===1&&discounts[0]>0?
      'Скидка на '+m[1]+' — '+discounts[0]+'% '+(m[1]==='стенды'?'по выбранным районам':'по выбранным объектам'):t;
  });
  const today=new Date().toLocaleDateString('ru-RU');
  const date=new Date().toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
  const hasStands=c.results.some(r=>r.st.length),hasScreens=c.results.some(r=>r.sc.length);
  const screenLocation=screenPlacementLabel(c.results.flatMap(r=>r.sc));
  const heading=hasStands&&hasScreens?'Реклама на стендах<br>и экранах '+screenLocation:
    'Размещение рекламы<br>на '+(hasStands?'стендах в лифтах':'экранах '+screenLocation);
  const title=(text,sub='')=>`<table width="100%" style="${table};margin:${tight?12:dense?14:compact?18:25}px 0 ${dense?9:12}px;page-break-after:avoid;break-after:avoid"><tr>`+
    `<td style="padding:0;font-size:18px;font-weight:700;color:${ink}">${text}</td>`+
    `<td style="padding:0;text-align:right;font-size:11px;color:${muted}">${sub}</td></tr></table>`;
  const places=[...new Set(c.places.map(p=>p.name))];
  const shortPlaces=places.slice(0,2).map(esc).join(' и ')+(places.length>2?' и ещё '+(places.length-2):'');
  const period=c.common.filter(t=>/^Стенды:|^Экраны:/.test(t));
  const intro=shortPlaces+(period.length?' <span style="color:#b4bdc4;margin:0 8px">/</span> '+period.map(esc).join(' · '):'');

  let media='';
  if(c.sharedMedia){
    const m=c.options[0].media;
    const units=m.stands&&m.screens?fmt(m.stands)+' <span style="font-size:13px;font-weight:400">стендов</span><br>'+fmt(m.screens)+' <span style="font-size:13px;font-weight:400">экранов</span>':fmt(m.stands||m.screens);
    const unitLabel=m.stands&&m.screens?'':m.stands?'стендов':'экранов';
    const metric=(value,label,sub='',first=false)=>`<td style="vertical-align:top;padding:${first?'0 20px 0 0':'0 0 0 20px'};${first?'':'border-left:1px solid #405461;'}color:#fff">`+
      `<div style="font-size:${dense?25:28}px;font-weight:700;line-height:1.15;letter-spacing:-.6px;white-space:nowrap;color:#fff">${value}</div>`+
      (label?`<div style="font-size:11px;color:#e0e7eb;margin-top:8px">${label}</div>`:'')+
      (sub?`<div style="font-size:11px;color:#a8bac6;margin-top:6px">${sub}</div>`:'')+'</td>';
    media=`<table data-offer-media width="100%" bgcolor="#172e3e" style="${table};background:#172e3e;border-radius:12px;${keep}"><tr><td style="padding:${tight?14:dense?16:compact?20:23}px">`+
      `<table width="100%" style="${table};table-layout:fixed"><colgroup><col width="25%"><col width="29%"><col width="46%"></colgroup><tr>`+metric(units,unitLabel,'',true)+metric(fmt(m.res),'жителей · охват')+
      metric(fmt(m.month),'контактов за месяц',fmt(m.day)+' контактов в день')+'</tr></table></td></tr></table>';
  }else{
    media=`<div style="padding:18px 20px;border-radius:10px;background:#f2f5f7;font-size:12px;line-height:1.6;${keep}"><b>Охват отличается по форматам.</b><br>Районы указаны ниже, показатели охвата — в карточках стоимости.</div>`;
  }

  const countTitle=hasStands&&hasScreens?'Носителей':hasStands?'Стендов':'Экранов';
  const geoCell=`padding:${tight?6:dense?7:compact?10:13}px 0;border-bottom:1px solid #e8ecef;font-size:${dense?11:12}px;line-height:1.4;text-align:right;vertical-align:top`;
  const geoWidths=c.differentScope?[32,14,16,24,14]:[40,14,18,28];
  const geographyHeading=title('Где разместим рекламу',c.differentScope?'Районы привязаны к форматам':'Общие районы для всех форматов');
  const geographyTable=
    `<table data-offer-geography width="100%" style="${table};table-layout:fixed"><colgroup>`+geoWidths.map(w=>`<col width="${w}%">`).join('')+'</colgroup><thead style="display:table-header-group"><tr>'+
    ['Район / объект',countTitle,'Жителей','Контактов / мес.',...(c.differentScope?['Форматы']:[])].map((t,i)=>
      `<th style="padding:0 0 10px ${i?8:0}px;border-bottom:1px solid ${line};font-size:10px;font-weight:400;color:${muted};text-align:${i?'right':'left'}">${t}</th>`).join('')+'</tr></thead><tbody>'+
    c.places.map(p=>'<tr style="'+keep+'">'+
      `<td style="${geoCell};text-align:left;font-weight:700;padding-right:10px;overflow-wrap:anywhere">${esc(p.name)}</td>`+
      `<td style="${geoCell};white-space:nowrap">${hasStands&&hasScreens?(p.kind==='stand'?wStend(p.count):wScreen(p.count)):fmt(p.count)}</td>`+
      `<td style="${geoCell};white-space:nowrap;padding-left:8px">${fmt(p.res)}</td>`+
      `<td style="${geoCell};white-space:nowrap;padding-left:8px">${fmt(p.contacts)}</td>`+
      (c.differentScope?`<td style="${geoCell};padding-left:12px">${c.options.filter(o=>p.members.has(o.sourceIndex)).map(o=>esc(o.label)).join(', ')}</td>`:'')+'</tr>').join('')+'</tbody></table>';
  const geography=geographyHeading+geographyTable;

  function badge(o){
    if(o.r.benefit<=0)return '<span style="color:'+muted+'">Базовая стоимость</span>';
    const paid=[...o.r.st,...o.r.sc].filter(x=>!x.gift),discounts=[...new Set(paid.map(x=>x.disc||0))];
    const text=discounts.length===1&&discounts[0]>0&&!o.r.comboActive&&!(o.r.giftStands+o.r.giftScreens)?'Скидка '+discounts[0]+'%':'Акции и скидки';
    return `<span style="background:#fff0f1;color:#c22637;padding:5px 7px;border-radius:5px;font-weight:700">${text}</span>`;
  }
  function card(o,cols){
    const f=CFG.formats.find(f=>f.id===o.label),priceSize=cols===3?24:dense?27:30;
    return `<table data-offer-price-card width="100%" style="width:100%;border-collapse:separate;border-spacing:0;border:1px solid #dbe1e6;border-radius:12px;${keep}"><tr><td style="padding:${tight?12:dense?14:18}px;vertical-align:top;color:${ink}">`+
      `<div style="font-size:${cols===3?21:24}px;font-weight:800;line-height:1.2">${esc(o.label)}</div>`+
      `<div style="font-size:11px;color:${muted};margin-top:5px;min-height:13px">${f?esc(f.size):o.r.sc.length?esc(CFG.intensity[o.state.intensity].label)+' / сутки · до 10 сек':'Размещение на стендах'}</div>`+
      `<div data-offer-old-price style="margin:${tight?8:dense?10:17}px 0 4px;font-size:11px;height:13px;color:#788892">${o.r.benefit>0?'<span style="text-decoration:line-through">'+fmt(o.r.fullNoPromo)+' ₽</span>':'&#160;'}</div>`+
      `<div data-offer-price-value style="font-size:${priceSize}px;font-weight:800;line-height:1.1;letter-spacing:-.5px;white-space:nowrap;color:${o.r.benefit>0?red:ink}">${fmt(o.r.total)} <span style="font-size:20px;font-weight:400">₽</span></div>`+
      `<table width="100%" style="${table};margin-top:${tight?11:dense?13:20}px;border-top:1px solid #e8ecef"><tr>`+
      `<td style="padding:14px 0 0;font-size:10px;vertical-align:top">${badge(o)}</td>`+
      `<td style="padding:14px 0 0;font-size:10px;text-align:right;color:${muted};vertical-align:top;white-space:nowrap">${fmtCpc(o.r.cpc)} / контакт</td></tr></table>`+
      (!c.sharedMedia?`<div style="font-size:11px;line-height:1.6;color:${muted};margin-top:15px">${esc(offerMediaText(o.media))}</div>`:'')+
      '</td></tr></table>';
  }
  let prices=title('Выберите формат','Стоимость за весь срок размещения');
  const cols=c.options.length===4?2:Math.min(3,c.options.length);
  for(let i=0;i<c.options.length;i+=cols){
    const row=c.options.slice(i,i+cols);
    prices+=`<table data-offer-price-row width="100%" style="${table};table-layout:fixed;margin-bottom:12px;${keep}"><tr>`+
      Array.from({length:cols},(_,j)=>(j?'<td width="14" style="width:14px;padding:0"></td>':'')+`<td style="padding:0;vertical-align:top">${row[j]?card(row[j],cols):''}</td>`).join('')+'</tr></table>';
  }
  const specifics=c.options.filter(o=>o.specific.length);
  const specificHtml=specifics.length?'<div data-offer-specifics style="font-size:11px;line-height:1.6;color:#536975;margin-top:3px">'+
    specifics.map(o=>`<div style="margin:4px 0;${keep}"><b>${esc(o.label)}:</b> ${displayTerms(o.specific,o).map(esc).join('; ')}.</div>`).join('')+'</div>':'';
  if(!splitTerms)prices+=specificHtml;
  prices+=`<p style="font-size:11px;color:#536975;margin:9px 0 0;line-height:1.6">${c.sharedMedia?'Районы и охват одинаковые. ':''}Цены форматов не складываются.</p>`;

  const commonTerms=displayTerms(c.common,c.options[0]);
  const mainTerms=splitTerms?commonTerms.filter(t=>/^Стенды:|^Экраны:/.test(t)):commonTerms;
  const terms=`<table width="100%" bgcolor="#f5f6f7" style="${table};background:#f5f6f7;border-radius:10px;margin-top:${dense?14:22}px;${keep}"><tr>`+
    `<td width="55%" style="width:55%;padding:${dense?14:17}px 20px;vertical-align:top"><b style="font-size:11px">Условия размещения</b>`+
    `<div style="font-size:11px;line-height:1.6;color:#526875;margin-top:7px">${mainTerms.length?mainTerms.map(esc).join('<br>'):'Условия каждого формата указаны '+(splitTerms?'далее.':'выше.')}${splitTerms?'<br>Подробные условия — далее в предложении.':''}</div></td>`+
    `<td style="padding:${dense?14:17}px 20px;vertical-align:top"><b style="font-size:11px">Примеры размещения</b><div style="font-size:11px;line-height:1.6;color:#526875;margin-top:7px">${hasStands?'Схемы форматов и фото стенда':'Фото экрана'} — ${layout.splitGeography||splitTerms?'далее в предложении.':'на следующем листе предложения.'}</div></td></tr></table>`;
  const footer=`<table width="100%" style="${table};border-top:1px solid ${line};margin-top:${tight?14:dense?18:28}px;${keep}"><tr>`+
    `<td style="padding:13px 0 0;font-size:9px;line-height:1.5;color:#788792">Предложение носит информационный характер и не является публичной офертой.<br>Цены действительны на ${today}.</td>`+
    `<td style="padding:13px 0 0;font-size:10px;text-align:right;color:#9aa7ae;vertical-align:top;white-space:nowrap">M-CITY</td></tr></table>`;
  let geographySummary=geography;
  if(layout.splitGeography){
    const names=places.length<=12?places:places.slice(0,6);let rows='';
    for(let i=0;i<names.length;i+=2)rows+='<tr>'+[0,1].map(j=>`<td style="padding:5px 12px 5px 0;font-size:11px;width:50%;vertical-align:top">${esc(names[i+j]||'')}</td>`).join('')+'</tr>';
    geographySummary=title('Районы и объекты размещения',places.length+' '+plural(places.length,'локация','локации','локаций'))+
      `<table width="100%" style="${table};table-layout:fixed">${rows}</table><div style="font-size:11px;line-height:1.5;color:${muted};margin-top:6px">${names.length<places.length?'И ещё '+(places.length-names.length)+' — ':''}Полный список с охватом и привязкой к форматам — на следующем листе.</div>`;
  }
  const geographyPage=layout.splitGeography?`<div data-offer-geography-page style="page-break-before:always;break-before:page">${title('Размещение и охват по районам',c.differentScope?'Районы привязаны к форматам':'Общие районы для всех форматов')}`+geographyTable+'</div>':'';
  const termsPage=splitTerms?`<div data-offer-terms-page style="page-break-before:always;break-before:page">${title('Подробные условия размещения')}<div style="font-size:12px;line-height:1.6">${commonTerms.map(esc).join('<br>')}</div>${specificHtml}</div>`:'';
  return `<div data-offer-layout data-offer-density="${dense?'dense':'regular'}" style="font-family:Arial,sans-serif;color:${ink};max-width:760px;margin:0 auto;padding:10px;-webkit-print-color-adjust:exact;print-color-adjust:exact">`+
    `<div data-offer-conditions><table width="100%" style="${table};border-bottom:1px solid ${line};margin-bottom:${dense?15:compact?22:28}px"><tr>`+
    `<td style="padding:0 0 ${dense?17:21}px;font-size:25px;letter-spacing:-1.3px;font-weight:900;color:${ink}">M<span style="color:${red}">·</span>CITY</td>`+
    `<td style="padding:0 0 ${dense?17:21}px;text-align:right;font-size:11px;color:${muted};line-height:1.6">Реклама в лифтах · Красноярск<br>${esc(date)}</td></tr></table>`+
    '<div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:1.8px;color:'+red+';margin:0 0 11px">Коммерческое предложение</div>'+
    `<div style="font-size:${tight?26:dense?27:compact?32:36}px;font-weight:800;line-height:1.1;letter-spacing:-1px;color:${ink}">${heading}</div>`+
    (S.client?`<div style="margin-top:13px;font-size:13px;color:#526773">Для: <b>${esc(S.client)}</b></div>`:'')+
    `<div style="font-size:13px;line-height:1.6;color:#526773;margin:${dense?'10px 0 16px':compact?'12px 0 20px':'15px 0 24px'}">${intro}</div>`+
    media+geographySummary+prices+`<table width="100%" style="${table};${keep}"><tr><td style="padding:0">`+terms+footer+'</td></tr></table></div>'+geographyPage+termsPage;
}

// Измеряем лист с реальной шириной и полями печати; не уменьшаем шрифт до нечитаемого.
function offerBalancedLayout(c,word=false){
  const probe=document.createElement('div');
  probe.style.cssText='position:absolute;left:-10000px;top:0;width:200mm;visibility:hidden;pointer-events:none';
  document.body.appendChild(probe);
  try{
    let html='';
    const layouts=word&&c.places.length>4?
      [{dense:true,splitGeography:true},{dense:true,splitGeography:true,splitTerms:true}]:
      [{},{dense:true},{dense:true,tight:true},{dense:true,splitGeography:true},{dense:true,splitGeography:true,splitTerms:true}];
    for(const layout of layouts){
      html=offerLayout(c,layout);probe.innerHTML=html+'</div>';
      const root=probe.firstElementChild;root.style.setProperty('padding','5mm 8mm','important');
      root.querySelectorAll('[data-offer-price-row]').forEach(row=>{
        const cards=[...row.querySelectorAll('[data-offer-price-card]')];
        const height=Math.ceil(Math.max(...cards.map(card=>card.getBoundingClientRect().height)));
        cards.forEach(card=>card.style.height=height+'px');
      });
      const fits=root.querySelector('[data-offer-conditions]').getBoundingClientRect().height<=(word?920:1020);
      root.style.padding='10px';
      html=root.outerHTML.slice(0,-6); // корневой div закрывается после фото и адресов
      if(fits)return html;
    }
    return html;
  }finally{probe.remove();}
}
