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
  const formats=[...new Set(r.st.map(x=>x.fmt))].join(' / ');
  return [formats,r.sc.length?'экраны':''].filter(Boolean).join(' + ')||'расчёт';
}
function renderOfferVariants(){
  const results=offerResults();
  $('#quoteTabs').innerHTML=results.map((r,i)=>`<div class="quote-tab ${i===OFFER.active?'active':''}">
    <button type="button" data-quote="${i}" aria-pressed="${i===OFFER.active}">Вариант ${i+1} · ${offerEsc(offerTitle(r))}</button>
    ${results.length>1?`<button type="button" data-remove-quote="${i}" aria-label="Удалить вариант ${i+1}" title="Удалить вариант">×</button>`:''}</div>`).join('');
  $('#totalLabel').textContent=results.length>1?'Итого · вариант '+(OFFER.active+1):'Итого';
  $('#quoteSummary').innerHTML=results.length>1?'<div class="sblock"><div class="bt">Все варианты в КП</div>'+results.map((r,i)=>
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

function tgText(){
  if(OFFER.items.length===1)return tgSingleText();
  const results=offerResults();
  const lines=['Добрый день! Подготовили для вас варианты размещения на выбор.'];
  if(S.client)lines.push('Для: '+S.client);
  results.forEach((r,i)=>lines.push('\n📑 Вариант '+(i+1)+' · '+offerTitle(r),withOfferState(OFFER.items[i],()=>tgSingleText(true))));
  lines.push('\nВыберите подходящий вариант. Стоимость каждого указана отдельно.');
  lines.push(...tgCommonLines({st:results.flatMap(r=>r.st),sc:results.flatMap(r=>r.sc)}));
  return lines.join('\n');
}

function buildPrint(){
  if(OFFER.items.length===1){buildSinglePrint();return;}
  const results=offerResults(),parts=OFFER.items.map(state=>withOfferState(state,()=>buildSinglePrint(true)));
  const title=(t)=>`<div style="background:#e21f2b;color:#fff;font-size:15px;font-weight:800;padding:8px 14px;margin:20px 0 10px;border-radius:7px;break-after:avoid">${t}</div>`;
  const cell='padding:8px 10px;border:1px solid #e6e8ec;font-size:13px';
  const comparison=title('Варианты размещения на выбор')+
    '<p style="font-size:13px;color:#555">Выберите подходящий вариант. Стоимость каждого указана отдельно.</p>'+
    '<table style="width:100%;border-collapse:collapse;page-break-inside:avoid"><tr>'+['Вариант','Размещение','Стоимость'].map(t=>`<th style="${cell};background:#1b1f27;color:#fff;text-align:left">${t}</th>`).join('')+'</tr>'+
    results.map((r,i)=>`<tr><td style="${cell}">Вариант ${i+1}</td><td style="${cell}">${offerEsc(offerTitle(r))}</td><td style="${cell};font-weight:700;white-space:nowrap">${fmt(r.total)} ₽</td></tr>`).join('')+'</table>';
  const variants=parts.map((p,i)=>
    '<table width="100%" style="width:100%;border-collapse:collapse;page-break-inside:avoid;break-inside:avoid"><tr style="page-break-inside:avoid"><td style="padding:0">'+
    title('Вариант '+(i+1)+' · '+offerEsc(offerTitle(results[i])))+p.placement+'</td></tr></table>'+p.total+p.visual).join('');
  const addresses=new Map();parts.forEach(p=>p.addressBlocks.forEach(b=>addresses.set(b.key,b.html)));
  const addressHtml=addresses.size?'<div data-offer-addresses style="page-break-before:always;break-before:page">'+parts[0].addressHeading+[...addresses.values()].join('')+'</div>':'';
  $('#printArea').innerHTML=parts[0].open+parts[0].header+parts[0].client+comparison+variants+parts[0].pics+parts[0].end+addressHtml+'</div>';
}
