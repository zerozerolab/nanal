'use strict';
/* 내원일지 — 입력 창: 내원(약 칩) · 메모 · 약 메모
   약 입력 흐름
     1) 앞 내원이 있으면 "지난번과 같음"이 켜져 있음 → 그대로 저장하면 meds=null
     2) 끄면 지난번 약이 칩으로 나옴. 칩을 누르면 펼쳐져서 용량을 고치거나 "중단"
     3) 새 약은 "+ 새 약 추가"로 이름·용량 줄을 더함
     4) 저장할 때 지난번과 비교해서 타임라인 기호(NEW ▲ ▼ ×)가 자동으로 붙음 */

/* 위험한 버튼은 확인 창 대신 "한 번 더 누르기"(4초 안) */
const arm=(btn,msg)=>{if(btn.dataset.armed==='1'){btn.dataset.armed='';clearTimeout(btn._t);btn.classList.remove('armed');if(btn._lab!=null)btn.innerHTML=btn._lab;return true}
 btn._lab=btn.innerHTML;btn.dataset.armed='1';btn.classList.add('armed');btn.innerHTML=msg;clearTimeout(btn._t);btn._t=setTimeout(()=>{btn.dataset.armed='';btn.classList.remove('armed');btn.innerHTML=btn._lab},4000);return false};

/* ---------- 상태 고르기(내원·메모 같이 씀): 누르면 고르고, 같은 걸 다시 누르면 풀림 ---------- */
const moodVal={vMood:0,nMood:0};
function moodPick(id,v){moodVal[id]=v||0;const el=$(id);
 el.innerHTML=[1,2,3,4,5].map(k=>{const nm=moodName(k),sp=nm.indexOf(' ');
  return `<button type="button" role="radio" aria-checked="${moodVal[id]===k}" data-m="${k}"><i class="m${k}" aria-hidden="true"></i><span>${sp>0?esc(nm.slice(0,sp))+'<br>'+esc(nm.slice(sp+1)):esc(nm)}</span></button>`}).join('')}
['vMood','nMood'].forEach(id=>$(id).addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;const k=+b.dataset.m;moodPick(id,moodVal[id]===k?0:k);
 if(id==='nMood')$('nErr').hidden=true}));

/* ---------- 두드러진 것: 잠·식욕·기운은 줄마다 하나, 마음은 여러 개. 같은 걸 다시 누르면 풀림 ---------- */
const symVal={vSym:[],nSym:[]};
function symPick(id,arr){symVal[id]=cleanSym(arr);
 $(id).innerHTML=SYM.map(([r,cs])=>{const n=Math.ceil(cs.length/2);
  return `<b style="grid-row:span ${n}">${_t(r)}</b>${cs.map(([c,lb])=>`<button type="button" data-c="${c}" aria-pressed="${symVal[id].includes(c)}">${_t(lb)}</button>`).join('')}${cs.length%2?'<span class="no" aria-hidden="true"></span>':''}`}).join('')}
['vSym','nSym'].forEach(id=>$(id).addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(!b)return;const c=b.dataset.c,cur=symVal[id];
 symPick(id,cur.includes(c)?cur.filter(x=>x!==c):SYM[SYM_ROW[c]][2]?[...cur,c]:[...cur.filter(x=>SYM_ROW[x]!==SYM_ROW[c]),c]);if(id==='nSym')$('nErr').hidden=true}));

/* ---------- 내원 ---------- */
let vEdit=null,rows=[],hasPrev=false;

/* 약 줄 목록. own이 null이면 지난번과 같음 */
function buildRows(prev,own){
 const out=[],om=new Map((own||[]).map(m=>[mkey(m.name),m]));
 (prev||[]).forEach(p=>{const o=own?om.get(mkey(p.name)):p;
  out.push({name:p.name,prevDose:p.dose,dose:o?o.dose:p.dose,stopped:!o,isNew:false});
  if(own)om.delete(mkey(p.name))});
 if(own)om.forEach(m=>out.push({name:m.name,prevDose:null,dose:m.dose,stopped:false,isNew:true}));
 return out;
}
const rowsToMeds=()=>rows.filter(r=>!r.stopped&&r.name.trim()).map(r=>({name:r.name.trim(),dose:r.dose.trim()}));
/* 지난번에서 하나도 안 바뀌었으면 '지난번과 같음'(meds=null)으로 저장 */
const rowsSame=()=>hasPrev&&rows.filter(r=>!(r.isNew&&!r.name.trim()&&!r.dose.trim())).every(r=>!r.isNew&&!r.stopped&&sameDose(r.prevDose,r.dose));

/* 약 줄: 이름 | 용량 | 기호 | 버튼. 바뀐 줄만 굵게, 전 용량은 이름 아래 */
function rowKind(r){
 if(r.isNew)return'new';if(r.stopped)return'stop';if(sameDose(r.prevDose,r.dose))return'';
 const a=parseDose(r.prevDose),b=parseDose(r.dose);return a&&b&&a.u===b.u&&a.n!==b.n?(b.n>a.n?'up':'down'):'chg';
}
const rowSub=r=>!r.isNew&&!r.stopped&&!sameDose(r.prevDose,r.dose)?esc(_t('전 {0}',r.prevDose||'-')):'';
function rowHtml(r,i){
 const k=rowKind(r),nm=r.isNew?`<input class="mtI" data-f="name" value="${esc(r.name)}" placeholder="${_t('약 이름')}" aria-label="${_t('새 약 이름')}" autocomplete="off">`
  :`<span class="mtN">${esc(r.name)}<small>${rowSub(r)}</small></span>`;
 const act=r.isNew?_t('빼기'):r.stopped?_t('되돌리기'):({ko:'중단',en:'Stop',ja:'中止'}[LANG]||'중단');
 return `<div class="mtR${k?' chg':''}${r.stopped?' stop':''}" data-i="${i}">${nm}<input class="mtI mtD" data-f="dose" value="${esc(r.dose)}" placeholder="${_t('용량')}" aria-label="${esc(_t('{0} 용량',r.name||_t('새 약')))}" autocomplete="off"${r.stopped?' disabled':''}><span class="mtK">${k&&k!=='chg'?ICON[k]:''}</span><button type="button" class="mtA" data-a="${i}">${act}</button></div>`;
}
function renderRows(){$('vMeds').innerHTML=rows.length?`<div class="mt">${rows.map(rowHtml).join('')}</div>`:''}
function prevVisitDate(d){const v=vEdit&&visits.find(x=>x.id===vEdit),et=v&&v.ts;
 const ps=sortedVisits().filter(x=>x.id!==vEdit&&(x.date<d||x.date===d&&(et?x.ts<et:true)));return ps.length?ps[ps.length-1].date:''}
function syncMedHead(){const pd_=hasPrev?prevVisitDate($('vDate').value):'';$('vMedFrom').textContent=pd_?_t('지난 내원 {0} 기준',dShort(pd_)):''}
$('vMeds').addEventListener('click',e=>{
 const a=e.target.closest('[data-a]');if(!a)return;const i=+a.dataset.a,r=rows[i];
 if(r.isNew)rows.splice(i,1);else{r.stopped=!r.stopped;if(!r.stopped&&!r.dose)r.dose=r.prevDose||''}
 renderRows()});
/* 입력 중엔 줄 전체를 다시 그리지 않고 굵기·기호·전 용량만 바꿈(커서 유지) */
$('vMeds').addEventListener('input',e=>{const f=e.target.dataset.f;if(!f)return;const box=e.target.closest('[data-i]'),r=rows[+box.dataset.i];r[f]=e.target.value;
 const k=rowKind(r);box.classList.toggle('chg',!!k);box.querySelector('.mtK').innerHTML=k&&k!=='chg'?ICON[k]:'';
 const sm=box.querySelector('.mtN small');if(sm)sm.innerHTML=rowSub(r);$('vErr').hidden=true});
$('vAddMed').onclick=()=>{rows.push({name:'',prevDose:null,dose:'',stopped:false,isNew:true});renderRows();
 const ins=$('vMeds').querySelectorAll('.mtR input[data-f=name]');if(ins.length)ins[ins.length-1].focus()};
/* 날짜를 바꾸면 "지난번"도 바뀜 → 지금까지 고친 내용은 살리고 칩만 다시 만듦 */
$('vDate').onchange=()=>{const d=$('vDate').value;if(!isDate(d))return;const own=rowsSame()?null:rowsToMeds();
 const v=vEdit&&visits.find(x=>x.id===vEdit),prev=prevMedsFor(d,vEdit,v&&v.ts);hasPrev=prev!==null;
 /* 바꾼 게 없는 채로 더 앞 날짜(그 전 내원 없음)로 옮기면 지금 약을 끌고 가지 않고 빈 목록에서 시작 */
 rows=buildRows(prev||[],own===null&&!hasPrev?[]:own);renderRows();syncMedHead();syncMore()};

/* 과거 날짜의 새 내원이면 "저장하고 하나 더" (지난 기록을 이어서 넣을 때) */
let vMoreOn=false;
const syncMore=()=>{const on=!vEdit&&isDate($('vDate').value)&&$('vDate').value<today();$('vMore').hidden=!on;$('vBtns').classList.toggle('one',!vEdit&&!on);$('vBtns').classList.toggle('two',on)};
function openVisit(id){
 const v=id?visits.find(x=>x.id===id):null;vEdit=v?v.id:null;
 const date=v?v.date:today(),prev=prevMedsFor(date,vEdit,v&&v.ts);hasPrev=prev!==null;
 rows=v?buildRows(prev||[],v.meds===null?(hasPrev?null:[]):v.meds):buildRows(prev||[],hasPrev?null:[]);
 $('vT').textContent=v?_t('내원 고치기'):_t('내원 추가');
 $('vDate').value=date;moodPick('vMood',v?v.mood:0);symPick('vSym',v?v.sym:[]);$('vTalk').value=v?v.talk:'';$('vNext').value=v?v.next:'';$('vNextT').value=v&&v.next?v.nextT||'':'';syncPh();
 $('vDel').hidden=!v;$('vBtns').classList.toggle('one',!v);$('vErr').hidden=true;$('vMsg').hidden=true;syncMore();
 renderRows();syncMedHead();if(!$('vSheet').open)$('vSheet').showModal();
}
/* 다음 예약 날짜·시간 칸이 비면 연한 글씨(날짜 / 시간)를 보여줌 */
const syncPh=()=>['vNext','vNextT'].forEach(id=>$(id).toggleAttribute('data-empty',!$(id).value));
['vNext','vNextT'].forEach(id=>['input','change','blur'].forEach(ev=>$(id).addEventListener(ev,syncPh)));
$('addVisit').onclick=()=>openVisit(null);
$('vClose').onclick=()=>$('vSheet').close();
$('vForm').addEventListener('submit',e=>{
 const date=$('vDate').value,err=m=>{e.preventDefault();$('vErr').textContent=m;$('vErr').hidden=false};
 if(!isDate(date))return err(_t('날짜 선택 필요'));
 let meds=null;
 if(!rowsSame()){
  if(rows.some(r=>r.isNew&&!r.name.trim()&&r.dose.trim()))return err(_t('새 약 이름 입력 필요'));
  meds=rowsToMeds();const seen=new Set();
  for(const m of meds){const k=mkey(m.name);if(seen.has(k))return err(_t('"{0}" 중복 · 하나만 남기기',m.name));seen.add(k)}
 }
 const next=isDate($('vNext').value)?$('vNext').value:'',nextT=next&&/^\d{2}:\d{2}$/.test($('vNextT').value)?$('vNextT').value:'',talk=$('vTalk').value.trim(),mood=moodVal.vMood,sym=[...symVal.vSym];
 if(vEdit){const v=visits.find(x=>x.id===vEdit);Object.assign(v,{date,talk,mood,sym,next,nextT,meds})}
 else{const nv={id:uid(),date,talk,mood,sym,next,nextT,meds,said:[],ts:Date.now()};visits.push(nv);
  /* 가장 최근 내원이면 "말할 것"을 이 내원 기록으로 옮김: 체크한 건 빠지고, 못 한 건 지금 탭에 남음 */
  const sv=sortedVisits();if(sv[sv.length-1].id===nv.id&&says.length){nv.said=says.map(x=>({text:x.text,done:x.done}));says=says.filter(x=>!x.done)}}
 save();render();
 /* 저장하고 하나 더: 창을 닫지 않고 새 내원으로. 날짜는 방금 저장한 날, 약은 방금 저장한 약을 이어받음 */
 if(vMoreOn){vMoreOn=false;e.preventDefault();$('vSheet').querySelector('.sh-body,form').scrollTop=0;
  openVisit(null);$('vDate').value=date;$('vDate').onchange();$('vMsg').textContent=_t('{0} 저장됨 · 날짜를 바꿔서 이어 적기',dShort(date));$('vMsg').hidden=false;$('vDate').focus()}
});
$('vMore').onclick=()=>{vMoreOn=true;$('vForm').requestSubmit()};
$('vSheet').addEventListener('close',()=>{vMoreOn=false});
$('vDel').onclick=e=>{if(!arm(e.currentTarget,_t('한 번 더 누르면 삭제')))return;
 /* 지우는 내원 바로 뒤가 "지난번과 같음"이면, 그 내원이 약 목록을 잃지 않게 실제 목록으로 바꿔 둠 */
 const rm=resolvedMap(),sv=sortedVisits(),i=sv.findIndex(v=>v.id===vEdit);
 if(i>=0&&sv[i+1]&&sv[i+1].meds===null)sv[i+1].meds=(rm.get(sv[i+1].id)||[]).map(m=>({...m}));
 visits=visits.filter(v=>v.id!==vEdit);save();render();$('vSheet').close()};

/* ---------- 아무 때 메모 ---------- */
let nEdit=null;
function openNote(id){const n=id?notes.find(x=>x.id===id):null;nEdit=n?n.id:null;
 $('nT').textContent=n?_t('메모 고치기'):_t('메모');$('nDate').value=n?n.date:today();moodPick('nMood',n?n.mood:0);symPick('nSym',n?n.sym:[]);$('nText').value=n?n.text:'';
 $('nDel').hidden=!n;$('nBtns').classList.toggle('one',!n);$('nErr').hidden=true;$('nSheet').showModal()}
$('addNote').onclick=()=>openNote(null);
$('nClose').onclick=()=>$('nSheet').close();
$('nForm').addEventListener('submit',e=>{const date=$('nDate').value,text=$('nText').value.trim(),mood=moodVal.nMood,sym=[...symVal.nSym];
 if(!isDate(date)||!(text||mood||sym.length)){e.preventDefault();$('nErr').textContent=!isDate(date)?_t('날짜 선택 필요'):_t('상태 선택 또는 내용 입력 필요');$('nErr').hidden=false;return}
 if(nEdit)Object.assign(notes.find(x=>x.id===nEdit),{date,text,mood,sym});else notes.push({id:uid(),date,text,mood,sym,ts:Date.now()});
 save();render()});
$('nDel').onclick=e=>{if(!arm(e.currentTarget,_t('한 번 더 누르면 삭제')))return;notes=notes.filter(n=>n.id!==nEdit);save();render();$('nSheet').close()};

/* ---------- 약 메모 ---------- */
let mName=null;
function openMedNote(name){mName=name;$('mT').textContent=name;$('mText').value=medNotes[mkey(name)]||'';$('mDel').hidden=!medNotes[mkey(name)];$('mSheet').showModal()}
$('mClose').onclick=()=>$('mSheet').close();
$('mForm').addEventListener('submit',()=>{const t=$('mText').value.trim();if(t)medNotes[mkey(mName)]=t.slice(0,500);else delete medNotes[mkey(mName)];save();render()});
$('mDel').onclick=()=>{delete medNotes[mkey(mName)];save();render();$('mSheet').close()};
