/* Независимые варианты размещения в одном КП. Клиент, менеджер и примеры работ общие. */
const OFFER={items:[null],active:0};
const offerEsc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const offerClone=v=>v instanceof Map?new Map(v):v instanceof Set?new Set(v):v;
function offerState(){
  const state={};
  Object.keys(S).filter(k=>!['client','manager','sfera','pics'].includes(k)).forEach(k=>state[k]=offerClone(S[k]));
  return state;
}
function applyOfferState(state){Object.keys(state).forEach(k=>S[k]=offerClone(state[k]));}
function saveOfferVariant(){OFFER.items[OFFER.active]=offerState();}
function withOfferState(state,fn){
  const previous=offerState();
  try{applyOfferState(state);return fn();}finally{applyOfferState(previous);}
}
function offerResults(){saveOfferVariant();return OFFER.items.map(state=>withOfferState(state,()=>calc()));}
function offerTitle(r){
  const formats=[...new Map(r.st.map(x=>[x.fi,x.fmt])).entries()].sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join(' / ');
  return [formats,r.sc.length?'экраны':''].filter(Boolean).join(' + ')||'расчёт';
}
function renderOfferVariants(){
  const results=offerResults();
  $('#quoteTabs').innerHTML=results.map((r,i)=>`<div class="quote-tab ${i===OFFER.active?'active':''}">
    <button type="button" data-quote="${i}" aria-pressed="${i===OFFER.active}">Вариант ${i+1} · ${offerEsc(offerTitle(r))}</button>
    ${results.length>1?`<button type="button" data-remove-quote="${i}" aria-label="Удалить вариант ${i+1}" title="Удалить вариант">×</button>`:''}</div>`).join('');
  $('#totalLabel').textContent=results.length>1?'Итого · вариант '+(OFFER.active+1):'Итого';
  $('#quoteSummary').innerHTML=results.length>1?'<div class="sblock"><div class="bt">Все варианты в КП</div>'+results.map((r,i)=>({r,i})).sort((a,b)=>a.r.total-b.r.total).map(({r,i})=>
    `<div class="sline"><span class="k">Вариант ${i+1} · ${offerEsc(offerTitle(r))}</span><span class="v">${fmt(r.total)} ₽</span></div>`).join('')+
    '<div class="hint">Клиент выбирает вариант. Цены показаны отдельно.</div></div>':'';
}
function syncOfferForm(){
  ['standsPeriods','screensMonths','videoFix','discStands','discStands2','discScreens','discScreens2'].forEach(id=>{
    const key={discStands:'standsDiscount',discStands2:'standsDiscount2',discScreens:'screensDiscount',discScreens2:'screensDiscount2'}[id]||id;
    $('#'+id).value=S[key];
  });
  $$('[data-int]').forEach(x=>x.classList.toggle('sel',+x.dataset.int===S.intensity));
  $('#videoCheck').classList.toggle('sel',S.video);
  updateStandsMode();updateScreensMode();
  renderStands(searchFor(1),1);renderStands(searchFor(2),2);
  renderScreens(scSearchFor(1),1);renderScreens(scSearchFor(2),2);
  render();
}
function bindOfferVariants(){
  $('#addQuoteVariant').addEventListener('click',()=>{
    const r=calc();if(!r.st.length&&!r.sc.length){toast('Сначала выберите размещение для текущего варианта');return;}
    saveOfferVariant();OFFER.items.push(offerState());OFFER.active=OFFER.items.length-1;
    syncOfferForm();toast('Новый вариант добавлен — измените формат или размещение');
  });
  $('#quoteTabs').addEventListener('click',e=>{
    const remove=e.target.closest('[data-remove-quote]'),tab=e.target.closest('[data-quote]');
    if(!remove&&!tab)return;saveOfferVariant();
    if(remove){
      const i=+remove.dataset.removeQuote;OFFER.items.splice(i,1);
      OFFER.active=Math.min(OFFER.items.length-1,OFFER.active-(i<OFFER.active?1:0));
    }else OFFER.active=+tab.dataset.quote;
    applyOfferState(OFFER.items[OFFER.active]);syncOfferForm();
  });
}
function validateOffer(){
  const results=offerResults(),empty=results.findIndex(r=>!r.st.length&&!r.sc.length);
  if(empty<0)return true;
  toast(results.length===1?'Сначала выберите размещение':'Вариант '+(empty+1)+' пуст: выберите размещение или удалите вариант');return false;
}

// Охват одинаковой локации показываем один раз; цены остаются независимыми.
function offerComparison(){
  const results=offerResults(),places=new Map();
  const options=results.map((r,i)=>{
    const state=OFFER.items[i],terms=[];
    if(r.st.length)terms.push('Стенды: '+(state.stands2m?'2 месяца (акция)':state.standsPeriods+' '+plural(state.standsPeriods,'месяц','месяца','месяцев')));
    if(r.sc.length)terms.push('Экраны: '+(state.screens2m?'2 месяца':state.screensMonths+' '+plural(state.screensMonths,'месяц','месяца','месяцев'))+', '+CFG.intensity[state.intensity].label+' в сутки');
    if(r.comboActive)terms.push('КОМБО: экраны-участники по 490 ₽/экран');
    if(r.stM)r.stM.forEach(m=>terms.push(m.label+': '+m.st.map(x=>x.name+' '+x.fmt+(x.gift?' (подарок)':x.disc?' (−'+x.disc+'%)':'')).join(', ')));
    else {
      const discounts=r.st.filter(x=>x.disc>0&&!x.gift);
      if(discounts.length)terms.push('Скидки на стенды: '+discounts.map(x=>x.name+' −'+x.disc+'%').join(', '));
      const gifts=r.st.filter(x=>x.gift);if(gifts.length)terms.push('Стенды в подарок: '+gifts.map(x=>x.name).join(', '));
    }
    if(r.scM)r.scM.forEach(m=>terms.push('Экраны, '+m.label.toLowerCase()+': '+m.sc.map(x=>x.name+(x.gift?' (подарок)':'')).join(', ')+(m.disc?' · скидка '+m.disc+'%':'')));
    else {
      const discounts=r.sc.filter(x=>x.disc>0&&!x.gift);
      if(discounts.length)terms.push('Скидки на экраны: '+discounts.map(x=>x.name+' −'+x.disc+'%').join(', '));
      const gifts=r.sc.filter(x=>x.gift);if(gifts.length)terms.push('Экраны в подарок: '+gifts.map(x=>x.name).join(', '));
    }
    if(r.posSum)terms.push('Позиционирование '+posBreakText(r.posBreak)+': '+fmt(r.posSum)+' ₽, включено');
    if(r.videoCost)terms.push('Видео: '+fmt(r.videoCost)+' ₽ до скидки'+(state.videoFix?' · доп. корректировок: '+state.videoFix:''));
    [['stand',r.st],['screen',r.sc]].forEach(([kind,list])=>list.forEach(x=>{
      const key=kind+'|'+x.name+'|'+x.count+'|'+x.res;
      if(!places.has(key))places.set(key,{kind,name:x.name,count:x.count,res:x.res,contacts:x.res*V,members:new Set()});
      places.get(key).members.add(i);
    }));
    const formatDetails=[...new Set(r.st.map(x=>x.fmt))].length>1?r.st.map(x=>x.name+' — '+x.fmt).join('; '):'';
    if(formatDetails)terms.push(formatDetails);
    return {r,state,sourceIndex:i,label:offerTitle(r),terms};
  });
  const differentScope=[...places.values()].some(p=>p.members.size!==results.length);
  if(differentScope)options.forEach(o=>o.terms.push('Размещение: '+[...new Set(o.r.st.map(x=>x.name).concat(o.r.sc.map(x=>x.name)))].join(', ')));
  const common=options[0].terms.filter(t=>options.every(o=>o.terms.includes(t)));
  options.forEach(o=>o.specific=o.terms.filter(t=>!common.includes(t)));
  options.sort((a,b)=>a.r.total-b.r.total||Math.max(-1,...a.r.st.map(x=>x.fi))-Math.max(-1,...b.r.st.map(x=>x.fi))||a.sourceIndex-b.sourceIndex);
  options.forEach(o=>o.media=offerMedia(o));
  const sharedMedia=!differentScope&&options.every(o=>JSON.stringify(o.media)===JSON.stringify(options[0].media));
  return {results,options,places:[...places.values()],common,differentScope,sharedMedia};
}

function offerMedia(o){
  const r=o.r,s=o.state;
  const stMonths=s.stands2m?2:s.standsPeriods,scMonths=s.screens2m?2:s.screensMonths;
  const stContacts=r.st.reduce((n,x)=>n+x.contacts,0),scContacts=r.sc.reduce((n,x)=>n+x.contacts,0);
  const month=stContacts/stMonths+scContacts/scMonths;
  return {stands:r.standsUnits,screens:r.scUnits,res:r.totalRes,month,day:month/30};
}
function offerMediaText(m){
  return [m.stands?wStend(m.stands):'',m.screens?wScreen(m.screens):'',fmt(m.res)+' жителей',fmt(m.month)+' контактов/мес',fmt(m.day)+' контактов/день'].filter(Boolean).join(' · ');
}
function offerVisualSlots(o,kind){
  const formats=new Set(o.r.st.filter(x=>(isSouth(x.i)?'south':'std')===kind).map(x=>CFG.formats[x.fi].id));
  if(!formats.size)return new Set();
  const slots=MATRIX[kind].slots,stored=o.state[kind==='std'?'slotsStd':'slotsSouth'];
  const matching=new Set([...stored].filter(i=>slots[i]&&formats.has(slots[i][4])));
  if(matching.size)return matching;
  const largest=[...formats].sort((a,b)=>CFG.formats.findIndex(f=>f.id===b)-CFG.formats.findIndex(f=>f.id===a))[0];
  const i=slots.findIndex(s=>s[4]===largest);
  return new Set(i<0?[]:[i]);
}

function tgText(){
  if(OFFER.items.length===1)return tgSingleText();
  const c=offerComparison(),lines=['Добрый день! Предложение по размещению рекламы.'];
  if(S.client)lines.push('Для: '+S.client);
  lines.push('\n📍 Размещение и охват:');
  c.places.forEach(p=>lines.push(p.name+' · '+(p.kind==='stand'?wStend(p.count):wScreen(p.count))+' · '+fmt(p.res)+' жителей · '+fmt(p.contacts)+' контактов/мес'+(c.differentScope?' · '+c.options.filter(o=>p.members.has(o.sourceIndex)).map(o=>o.label).join(', '):'')));
  if(c.sharedMedia)lines.push('\n📊 Общий охват: '+offerMediaText(c.options[0].media));
  if(c.common.length)lines.push('\nУсловия: '+c.common.join('; '));
  lines.push('\n💰 Стоимость по форматам:');
  c.options.forEach(o=>lines.push(o.label+' — '+fmt(o.r.total)+' ₽ · 1 контакт: '+fmtCpc(o.r.cpc)+(!c.sharedMedia?'\nОхват: '+offerMediaText(o.media):'')+(o.specific.length?'\n'+o.specific.join('; '):'')));
  lines.push('\nКлиент выбирает формат.');
  lines.push(...tgCommonLines({st:c.results.flatMap(r=>r.st),sc:c.results.flatMap(r=>r.sc)}));
  return lines.join('\n');
}

function offerVisuals(c){
  const cell='padding:6px;vertical-align:top;text-align:center';let html='';
  [['std','Стенд в лифте','assets/board_stend.jpg'],['south','Стенд у входа в лифт','assets/board_south.jpg']].forEach(([kind,label,photo])=>{
    if(!c.results.some(r=>r.st.some(x=>(isSouth(x.i)?'south':'std')===kind)))return;
    let group='';
    const matrices=c.options.map(o=>({label:o.label,slots:offerVisualSlots(o,kind)})).filter(o=>o.slots.size);
    if(matrices.length){
      group+='<div style="margin-top:14px;font-weight:700;font-size:13px;page-break-after:avoid">Пример места на стенде по форматам</div>';
      for(let i=0;i<matrices.length;i+=3)group+='<table width="100%" style="width:100%;border-collapse:collapse;page-break-inside:avoid"><tr>'+matrices.slice(i,i+3).map(o=>
        `<td width="${Math.floor(100/Math.min(3,matrices.length-i))}%" style="${cell}"><div style="font-size:12px;font-weight:700;margin-bottom:4px">${offerEsc(o.label)}</div>`+matrixSVG(kind,o.slots,false).replace('<svg ', '<svg data-offer-matrix style="height:155px;max-width:100%" ' )+'</td>').join('')+'</tr></table>';
    }
    group+=`<div style="text-align:center;page-break-inside:avoid;margin:12px 0"><div style="font-weight:700;font-size:13px;margin-bottom:5px">${label} — как выглядит реклама</div><img data-offer-photo src="${photo}" style="max-height:230px;max-width:70%;object-fit:contain"></div>`;
    // Одна неделимая строка сохраняет схемы и фото вместе и в PDF, и в Word.
    html+='<table data-offer-visual-group width="100%" border="0" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;page-break-inside:avoid;break-inside:avoid"><tr style="page-break-inside:avoid;break-inside:avoid"><td style="padding:0;border:0">'+group+'</td></tr></table>';
  });
  if(c.results.some(r=>r.sc.length))html+='<div style="text-align:center;page-break-inside:avoid;margin:12px 0"><div style="font-weight:700;font-size:13px">Экран в лифте</div><img data-offer-photo src="assets/screen.jpg" style="max-height:230px;max-width:70%;object-fit:contain"></div>';
  return html;
}

function buildPrint(){
  if(OFFER.items.length===1){buildSinglePrint();return;}
  const c=offerComparison(),parts=OFFER.items.map(state=>withOfferState(state,()=>buildSinglePrint(true)));
  const title=t=>`<div style="background:#e21f2b;color:#fff;font-size:14px;font-weight:800;padding:7px 10px;margin:13px 0 8px;page-break-after:avoid">${t}</div>`;
  const cell='padding:7px 8px;border:1px solid #e6e8ec;font-size:12px';
  const head=labels=>'<tr>'+labels.map(t=>`<th style="${cell};background:#1b1f27;color:#fff;text-align:left">${t}</th>`).join('')+'</tr>';
  const geography=title('Размещение и охват')+'<table width="100%" style="width:100%;border-collapse:collapse">'+
    head(['Район / объект','Стендов / экранов','Охват, жителей','Контактов / мес',...(c.differentScope?['Форматы']:[])])+
    c.places.map(p=>`<tr><td style="${cell}">${offerEsc(p.name)}</td><td style="${cell}">${p.kind==='stand'?wStend(p.count):wScreen(p.count)}</td><td style="${cell}">${fmt(p.res)}</td><td style="${cell}">${fmt(p.contacts)}</td>`+(c.differentScope?`<td style="${cell}">${c.options.filter(o=>p.members.has(o.sourceIndex)).map(o=>offerEsc(o.label)).join(', ')}</td>`:'')+'</tr>').join('')+'</table>';
  const media=c.sharedMedia?'<div data-offer-media style="margin:9px 0;page-break-inside:avoid"><div style="font-size:12px;font-weight:700;margin-bottom:5px">Общий охват размещения</div><table width="100%" style="width:100%;border-collapse:collapse">'+
    head([...(c.options[0].media.stands?['Стендов']:[]),...(c.options[0].media.screens?['Экранов']:[]),'Жителей','Контактов / мес','Контактов / день'])+
    '<tr>'+[...(c.options[0].media.stands?[c.options[0].media.stands]:[]),...(c.options[0].media.screens?[c.options[0].media.screens]:[]),c.options[0].media.res,c.options[0].media.month,c.options[0].media.day].map(v=>`<td style="${cell};font-weight:700">${fmt(v)}</td>`).join('')+'</tr></table></div>':'';
  const differentTerms=c.options.some(o=>o.specific.length);
  const prices=title('Стоимость по форматам')+'<table width="100%" style="width:100%;border-collapse:collapse;page-break-inside:avoid">'+
    head(['Формат',...(differentTerms?['Отличия в условиях']:[]),...(!c.sharedMedia?['Охват']:[]),'Стоимость','1 контакт'])+
    c.options.map(o=>`<tr><td style="${cell};font-weight:700">${offerEsc(o.label)}</td>`+(differentTerms?`<td style="${cell};font-size:11px">${o.specific.map(offerEsc).join('<br>')}</td>`:'')+
      (!c.sharedMedia?`<td style="${cell};font-size:11px">${offerEsc(offerMediaText(o.media))}</td>`:'')+
      `<td style="${cell};white-space:nowrap">${o.r.benefit>0?`<div style="color:#999;font-size:11px;text-decoration:line-through">${fmt(o.r.fullNoPromo)} ₽</div>`:''}<b style="color:#e21f2b">${fmt(o.r.total)} ₽</b></td><td style="${cell};white-space:nowrap">${fmtCpc(o.r.cpc)}</td></tr>`).join('')+'</table>';
  const conditions='<div data-offer-conditions style="page-break-inside:avoid">'+geography+media+
    (c.common.length?'<p style="font-size:12px;margin:10px 0"><b>Условия:</b> '+c.common.map(offerEsc).join('; ')+'.</p>':'')+prices+
    '<p style="font-size:12px;color:#666;margin:7px 0">Выберите подходящий формат размещения.</p>'+parts[0].end+'</div>';
  const addresses=new Map();parts.forEach(p=>p.addressBlocks.forEach(b=>addresses.set(b.key,b.html)));
  const addressHtml=addresses.size?'<div data-offer-addresses style="page-break-before:always;break-before:page">'+parts[0].addressHeading+[...addresses.values()].join('')+'</div>':'';
  $('#printArea').innerHTML=parts[0].open+parts[0].header+parts[0].client+conditions+offerVisuals(c)+parts[0].pics+addressHtml+'</div>';
}
