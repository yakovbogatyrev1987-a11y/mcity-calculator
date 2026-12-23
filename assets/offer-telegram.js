/* Согласованный текст Telegram: HTML и обычный текст из одного набора строк. */
function offerTelegramMessage(c){
  if(!c.places.length)return {text:'Сначала выберите размещение.',html:'Сначала выберите размещение.'};
  const lines=[],b=text=>({text:String(text),bold:true}),s=text=>({text:String(text),strike:true});
  const link=(text,href)=>({text:String(text),href});
  const add=(...parts)=>lines.push(parts.flat().map(p=>typeof p==='string'?{text:p}:p));
  const blank=()=>add(''),months=n=>n+' '+plural(n,'месяц','месяца','месяцев');
  const formats=text=>String(text).replace(/F([3456])/g,'А$1');
  const base=location.protocol==='file:'?'https://kp.m-city24.ru/':new URL('.',location.href).href;
  const safeUrl=url=>{try{const u=new URL(url,base);return /^https?:$/.test(u.protocol)?u.href:'';}catch(_){return '';}};
  const address=p=>{
    if(typeof ADDR==='undefined'||typeof ASLUG==='undefined')return '';
    const type=p.kind==='stand'?'stands':'screens',slug=ASLUG[type][p.name];
    return ADDR[type][p.name]&&slug?safeUrl('a.html?'+(p.kind==='stand'?'s':'e')+'='+encodeURIComponent(slug)):'';
  };
  const collator=new Intl.Collator('ru',{numeric:true});
  const rank=name=>/^Северный/.test(name)?0:/^Взл[её]тка/.test(name)?1:2;
  const places=[...c.places].sort((a,z)=>rank(a.name)-rank(z.name)||collator.compare(a.name,z.name));
  const isA4=o=>o.r.st.length>0&&o.r.st.every(x=>x.fi===2);
  const options=[...c.options].sort((a,z)=>Number(isA4(z))-Number(isA4(a))||a.r.total-z.r.total);
  const recommended=options.find(isA4);
  const onlyStands=c.results.every(r=>!r.sc.length),hasStands=c.results.some(r=>r.st.length),hasScreens=c.results.some(r=>r.sc.length);
  const monthCounts=o=>[...(o.r.st.length?[o.state.stands2m?2:o.state.standsPeriods]:[]),...(o.r.sc.length?[o.state.screens2m?2:o.state.screensMonths]:[])];
  const period=o=>{
    const counts=monthCounts(o);
    return new Set(counts).size===1?months(counts[0]):
      'стенды — '+months(counts[0])+', экраны — '+months(counts[1]);
  };
  const samePeriod=new Set(options.map(period)).size===1;
  const countNames=[...new Set(places.map(p=>p.name))].length;
  const one=places.length===1&&c.sharedMedia;
  const label=o=>formats(o.label);
  const audience=o=>fmt(o.media.res)+' '+plural(o.media.res,'житель','жителя','жителей');

  // Не называем дома бизнес-центрами и не рекомендуем отсутствующий в расчёте формат.
  let where='в выбранных жилых домах';
  if(onlyStands&&places.every(p=>/^Северный \d+$|^Взл[её]тка \d+$/.test(p.name))){
    const areas=one?[places[0].name.replace(/^Северный/,'Северного').replace(/^Взл[её]тка/,'Взлётки')]:
      [...new Set(places.map(p=>/^Северный/.test(p.name)?'Северного':'Взлётки'))];
    where='в жилых домах '+areas.join(' и ');
  }else if(hasScreens){where=hasStands?'на стендах и экранах в выбранных объектах':'на экранах в выбранных объектах';}
  add('Добрый день! Предлагаю разместить рекламу вашей компании ',b(where),' — рядом с потенциальными клиентами.');
  if(S.client)add('Для: ',b(S.client));
  blank();
  if(one){add('📍 ',b(places[0].name));}
  else{
    add('📍 ',b(onlyStands?'Районы размещения':'Объекты размещения'));
    blank();
    places.forEach(p=>{
      const href=address(p),members=c.differentScope?' · '+options.filter(o=>p.members.has(o.sourceIndex)).map(label).join(', '):'';
      add('• ',href?link(p.name,href):p.name,' — ',b(p.kind==='stand'?wStend(p.count):wScreen(p.count)),members);
    });
    if(places.some(address)){blank();add(onlyStands?'Нажмите на название района, чтобы посмотреть адреса домов.':'Нажмите на название объекта, чтобы посмотреть адреса размещения.');}
    blank();add('📊 ',b('Размещение и охват'));
  }
  blank();
  if(c.sharedMedia){
    const m=options[0].media;
    if(m.stands)add('• ',one?b(wStend(m.stands)+' в лифтах'):'Стендов — ',one?'':b(fmt(m.stands)));
    if(m.screens)add('• ',one?b(wScreen(m.screens)):'Экранов — ',one?'':b(fmt(m.screens)));
    add('• Охват — ',b(audience(options[0])));
  }else add('Охват отличается по вариантам — указан ниже у каждой цены.');
  if(samePeriod)add('• Срок — ',b(period(options[0])));

  function rate(o){
    const r=o.r;
    if(r.stM||r.scM||r.comboActive||r.giftStands||r.giftScreens)return null;
    const all=[...new Set([...r.st,...r.sc].map(x=>x.disc||0))];
    if(all.length!==1||all[0]<=0)return null;
    if(r.posSum&&(Math.min(50,Math.max(0,o.state.standsDiscount||0))!==all[0]))return null;
    if(r.videoCost&&(Math.min(50,Math.max(0,o.state.screensDiscount||0))!==all[0]))return null;
    return all[0];
  }
  function notes(o){
    const r=o.r;
    if(!samePeriod)add('Срок — ',b(period(o)));
    if(!c.sharedMedia){
      if(o.media.stands)add('• Стендов — ',b(fmt(o.media.stands)));
      if(o.media.screens)add('• Экранов — ',b(fmt(o.media.screens)));
      add('• Охват — ',b(audience(o)));
    }
    if(r.sc.length)add('Экраны ',screenPlacementLabel(r.sc),' — ',CFG.intensity[o.state.intensity].label,' в сутки, ролик до 10 секунд.');
    if(r.comboActive)add('КОМБО: экраны-участники по 490 ₽/экран.');
    const rowPrice=(row,kind,beforeMonth=false)=>{
      const price=beforeMonth?row.line:row.lineDisc;
      const mixedFormats=kind==='stand'&&new Set(r.st.map(x=>x.fi)).size>1;
      const name=row.name+(mixedFormats?' · '+formats(row.fmt):'');
      if(row.gift){add('• ',name,' — ',b('в подарок'));return;}
      const discount=!beforeMonth&&!row.combo&&row.disc>0?' · −'+row.disc+'%':'';
      add('• ',name,' — ',...(!beforeMonth&&row.full>price?[s(fmt(row.full)+' ₽'),' → ']:[]),
        b(fmt(price)+' ₽'),discount,row.combo?' · КОМБО':'');
    };
    if(r.st.length){
      blank();add(b(hasScreens?'Стенды · стоимость по районам:':'Стоимость по районам:'));
      if(r.stM){
        r.stM.forEach(m=>{
          add(m.label+':');m.st.forEach(x=>rowPrice(x,'stand'));
          add('Итого за '+m.label.toLowerCase()+' — ',b(fmt(m.total)+' ₽'));
        });
      }else r.st.forEach(x=>rowPrice(x,'stand'));
    }
    if(r.sc.length){
      blank();add(b('Экраны · стоимость по объектам:'));
      if(r.scM){
        r.scM.forEach(m=>{
          add(m.label+(m.disc?' · цены до скидки месяца '+m.disc+'%':'')+':');
          m.sc.forEach(x=>rowPrice(x,'screen',true));
          if(m.video)add('Видеоролик — ',fmt(m.video),' ₽ до скидки месяца.');
          if(m.discSum)add('Скидка за месяц — ',b(fmt(m.discSum)+' ₽'));
          add('Итого за '+m.label.toLowerCase()+' — ',b(fmt(m.base-m.discSum)+' ₽'));
        });
      }else r.sc.forEach(x=>rowPrice(x,'screen'));
    }
    const extras=singleOfferOptionPrices(r);
    if(r.posSum)add('Выбор места на стенде — ',b(fmt(extras.position)+' ₽'),' (включено в итог).');
    if(r.videoCost&&!r.scM)add('Видеоролик'+(o.state.videoFix?' и дополнительные корректировки':'')+' — ',b(fmt(extras.video)+' ₽'),' (включено в итог).');
  }
  options.forEach(o=>{
    blank();
    if(o===recommended){
      add('⭐ ',b('Рекомендую А4 — наш самый популярный формат'));
      blank();
      add('На А4 можно крупно показать товар или услугу, выделить выгоду. Клиенту сразу ясно: ',b('что вы предлагаете, почему это ему нужно и как сделать заказ'),'.');
      if(o.r.sc.length)add(b(label(o)),': стоимость включает размещение на экранах.');
    }else if(o.label==='F5'){
      add(b('А5 — компактный вариант'+(recommended&&o.r.total<recommended.r.total?' с меньшим бюджетом':'')));
      blank();add('Для короткого предложения с основной информацией.');
    }else add(b(label(o)));
    if(c.differentScope){
      add('Размещение:');places.filter(p=>p.members.has(o.sourceIndex)).forEach(p=>add('• ',p.name));
    }
    blank();
    if(o.r.benefit>0){
      const pct=rate(o),promotion=o.r.comboActive||o.r.stM||o.r.scM||o.r.giftStands||o.r.giftScreens;
      add(promotion?'Без акций и скидок: ':'Без скидки: ',s(fmt(o.r.fullNoPromo)+' ₽'));
      add(b((pct!==null?'Со скидкой '+pct+'%':promotion?'С учётом акции':'С учётом скидок')+' — '+fmt(o.r.total)+' ₽'));
    }else add(b('Стоимость — '+fmt(o.r.total)+' ₽'));
    notes(o);
  });
  blank();
  if(onlyStands&&c.sharedMedia&&samePeriod){
    const counts=monthCounts(options[0]),n=counts[0];
    const words={1:'один',2:'два',3:'три',4:'четыре',5:'пять',6:'шесть',7:'семь',8:'восемь',9:'девять',10:'десять'};
    const duration=n===1?'весь месяц':months(n);
    add(options.length>1?'Каждая цена указана ':'Цена указана ',b(one?'за '+(n===1?'месяц':months(n))+' размещения на всех '+fmt(options[0].media.stands)+' стендах района':'за '+duration+' и все '+(words[countNames]||fmt(countNames))+' '+plural(countNames,'район','района','районов')),options.length>1?' при выборе соответствующего формата.':'.');
  }else add('Стоимость каждого расчёта указана за выбранное размещение и срок. Выберите подходящий вариант.');

  if(one&&address(places[0])){blank();add('🏠 ',link('Посмотреть адреса '+(places[0].kind==='stand'?'домов':'размещения')+' · '+places[0].name,address(places[0])));}
  if(!one||hasScreens){
    const map=hasStands?CFG.company.map:CFG.company.mapScreens||CFG.company.map;
    if(safeUrl(map)){blank();add('🗺 ',link(hasStands?'Посмотреть районы на карте':'Посмотреть экраны на карте',safeUrl(map)));}
    if(hasStands&&hasScreens&&safeUrl(CFG.company.mapScreens))add('🗺 ',link('Посмотреть экраны на карте',safeUrl(CFG.company.mapScreens)));
  }
  if(S.sfera!==''&&S.pics.size){
    const sphere=SFERI[+S.sfera];blank();add('📸 ',b('Примеры наших работ · '+sphere.name));
    [...S.pics].forEach((i,n)=>{const href=safeUrl(sphere.imgs[i]);if(href)add(link('Пример '+(n+1),href));});
  }
  blank();
  if(recommended&&onlyStands&&c.sharedMedia){
    const n=monthCounts(recommended)[0],words={2:'два',3:'три',4:'четыре',5:'пять',6:'шесть',7:'семь',8:'восемь',9:'девять',10:'десять'};
    add(b(one?'Как вам вариант А4 за '+fmt(recommended.r.total)+' ₽ на '+(n===1?'месяц':months(n))+'?':
      'Как вам вариант А4 на эти '+(words[countNames]||fmt(countNames))+' '+plural(countNames,'район','района','районов')+'?'));
  }else if(recommended)add(b('Как вам вариант '+label(recommended)+' на выбранные объекты?'));
  else if(options.length===1)add(b('Подходит такое размещение?'));
  else{
    const labels=[...new Set(options.map(label))];
    add(b(hasStands?(labels.length>1?'Какой формат вам ближе: '+labels.join(' или ')+'?':'Какое размещение вам подходит?'):'Какой вариант показов вам ближе?'));
  }

  const html=lines.map(parts=>parts.map(p=>{
    let text=offerEsc(p.text);
    if(p.strike)text='<s>'+text+'</s>';
    if(p.bold)text='<b>'+text+'</b>';
    if(p.href&&safeUrl(p.href))text='<a href="'+offerEsc(safeUrl(p.href))+'">'+text+'</a>';
    return text;
  }).join('')).join('<br>');
  const text=lines.map(parts=>parts.map(p=>p.text+(p.href?' ('+p.href+')':'')).join('')).join('\n');
  return {text,html};
}
