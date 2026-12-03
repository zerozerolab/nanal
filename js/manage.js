'use strict';
/* 내원일지 — 관리 창: 백업(.json) · 텍스트로 정리(.txt/복사) · 언어 · 모두 지우기 · 처음 안내 */
let bkData=null;
const bkInfo=()=>{$('bkInfo').textContent=_t('내원 {0}개 · 메모 {1}개 · 약 메모 {2}개 · 말할 것 {3}개',visits.length,notes.length,Object.keys(medNotes).length,says.length)};
$('mgOpen').onclick=()=>{bkInfo();$('bkAsk').hidden=true;$('txInfo').textContent='';tgl('txToggle','txBox',false);tgl('lgToggle','lgBox',false);
 $('lgNow').textContent=({ko:'한국어',en:'English',ja:'日本語'}[LANG]||'한국어')+' ›';$('bkSheet').showModal()};
/* 줄을 누르면 아래에 선택지가 펼쳐짐(텍스트로 정리 · 언어) */
const tgl=(b,box,on)=>{const o=on===undefined?$(box).hidden:on;$(box).hidden=!o;$(b).setAttribute('aria-expanded',String(o));$(b).classList.toggle('open',o)};
$('txToggle').onclick=()=>tgl('txToggle','txBox');$('lgToggle').onclick=()=>tgl('lgToggle','lgBox');
$('bkClose').onclick=()=>$('bkSheet').close();
const stamp=()=>{const d=new Date();return `${d.getFullYear()}${p2(d.getMonth()+1)}${p2(d.getDate())}`};

/* 파일 건네기: 공유 시트(폰) → 안 되면 내려받기. 둘 다 막히면 false */
async function giveFile(name,body,type,infoEl){
 const blob=new Blob([body],{type});
 try{const f=new File([blob],name,{type});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:name});return true}}catch(e){if(e&&e.name==='AbortError')return true}
 try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);infoEl.textContent=_t('{0} 저장됨',name);return true}
 catch(_){infoEl.textContent=_t('이 화면에서는 파일 저장 불가 · 배포된 앱에서 다시 시도');return false}
}

/* ---------- 백업(.json): 앱에 다시 불러오는 용도 ---------- */
$('bkOut').onclick=()=>giveFile(`${_t('나날-백업')}-${stamp()}.json`,
 JSON.stringify({app:'naewon',v:1,exported:new Date().toISOString(),visits,notes,medNotes,says},null,1),'application/json',$('bkInfo'));
$('bkFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const o=JSON.parse(await f.text());if(o.app!=='naewon'||!Array.isArray(o.visits))throw 0;bkData=o;
  $('bkAskT').textContent=_t('{0} · 내원 {1}개 · 메모 {2}개',f.name,o.visits.length,(o.notes||[]).length);$('bkAsk').hidden=false}
 catch(_){$('bkAsk').hidden=true;$('bkInfo').textContent=_t('백업 파일 아님 · 내보내기로 만든 .json 파일 선택')}};
const bkApply=merge=>{if(!bkData)return;const o=cleanAll(bkData);
 if(merge){const by=(a,b)=>{const m=new Map(a.map(i=>[i.id,i]));b.forEach(i=>{if(!m.has(i.id))m.set(i.id,i)});return[...m.values()]};
  visits=by(visits,o.visits);notes=by(notes,o.notes);says=by(says,o.says);medNotes={...o.medNotes,...medNotes}}
 else{visits=o.visits;notes=o.notes;medNotes=o.medNotes;says=o.says}
 bkData=null;save();render();$('bkAsk').hidden=true;bkInfo();$('bkInfo').textContent+=merge?_t(' · 합침'):_t(' · 바꿈')};
$('bkMerge').onclick=()=>bkApply(true);
$('bkReplace').onclick=e=>{if(arm(e.currentTarget,_t('한 번 더 누르면 바꿈')))bkApply(false)};

/* ---------- 텍스트로 정리: 어디에 붙여도 깨지지 않게 키보드 문자만 ----------
   제목은 [대괄호], 목록은 "- ", 체크는 "- [ ]" / "- [x]"(노션·옵시디언에선 체크박스로 바뀜), 날짜는 2026-12-01 (화) */
const dIso=s=>`${s} (${WD[pd(s).getDay()]})`;
function buildText(){
 const L=[],sv=sortedVisits(),rm=resolvedMap();
 const all=[...visits,...notes].map(x=>x.date).sort();
 L.push(_t('나날'));if(all.length)L.push(`${all[0]} ~ ${all[all.length-1]}`);
 /* 지금 먹는 약 · 약 메모 */
 if(sv.length){const last=sv[sv.length-1],list=rm.get(last.id)||[];
  L.push('',_t('[지금 먹는 약] {0} 기준',last.date));list.forEach(m=>L.push(`- ${m.name}${m.dose?' '+m.dose:''}`));
  const names=new Map();visits.forEach(v=>(v.meds||[]).forEach(m=>names.set(mkey(m.name),m.name)));
  const mn=Object.keys(medNotes).filter(k=>medNotes[k]);
  if(mn.length){L.push('',_t('[약 메모]'));mn.forEach(k=>L.push(`- ${names.get(k)||k}: ${medNotes[k]}`))}}
 /* 다음 진료 · 말할 것 */
 const nx=nextVisit();
 if(nx||says.length){L.push('',nx?_t('[다음 진료] {0}',dIso(nx)+(nextTime()?' '+nextTime():'')):_t('[다음 진료]'));says.forEach(s=>L.push(`- [${s.done?'x':' '}] ${s.text}`))}
 /* 기록: 최근부터 */
 const prevOf=new Map();let lv=null;sv.forEach(v=>{prevOf.set(v.id,lv?rm.get(lv.id):null);lv=v});
 /* 글 없는 상태 메모(지난 상태 칠하기 등)는 [기록]에 하나씩 넣지 않고 맨 아래 [달별 상태]로 묶음 */
 const bare=notes.filter(n=>!n.text.trim());
 const rows=[...visits.map(v=>({t:'v',o:v})),...notes.filter(n=>n.text.trim()).map(n=>({t:'n',o:n}))].sort((a,b)=>-byTime(a.o,b.o));
 if(rows.length)L.push('',_t('[기록]'));
 rows.forEach(r=>{L.push('');
  const md0=r.o.mood?_t('상태: {0}',moodName(r.o.mood)):'';
  const sy0=r.o.sym&&r.o.sym.length?_t('두드러진 것: {0}',r.o.sym.map(c=>_t(SYM_NAME[c])).join(', ')):'';
  if(r.t==='n'){L.push(`${dIso(r.o.date)} ${_t('메모')}`);if(md0)L.push(md0);if(sy0)L.push(sy0);if(r.o.text)L.push(r.o.text);return}
  const v=r.o,prev=prevOf.get(v.id),cur=rm.get(v.id)||[];
  L.push(`${dIso(v.date)} ${_t('내원')}`);
  if(md0)L.push(md0);
  if(sy0)L.push(sy0);
  if(v.talk)L.push(_t('이야기: {0}',v.talk.replace(/\n+/g,' / ')));
  const md=m=>`${m.name}${m.dose?' '+m.dose:''}`;
  if(prev===null){if(cur.length){L.push(_t('약:'));cur.forEach(m=>L.push(`- ${md(m)}`))}}
  else{const df=diffMeds(prev,cur);
   if(!df.length)L.push(_t('약: 지난번과 같음'));
   else{const dk=new Set(df.map(c=>mkey(c.name)));L.push(_t('약:'));
    df.filter(c=>c.kind!=='stop').forEach(c=>L.push(`- ${md(c)} `+(c.prev!=null?_t('({0}, 전 {1})',KIND_TXT[c.kind],c.prev||'-'):`(${KIND_TXT[c.kind]})`)));
    cur.filter(m=>!dk.has(mkey(m.name))).forEach(m=>L.push(`- ${md(m)}`));
    df.filter(c=>c.kind==='stop').forEach(c=>L.push(`- ${c.name} (${KIND_TXT.stop})`))}}
  if(v.next)L.push(_t('다음 예약: {0}',dIso(v.next)+(v.nextT?' '+v.nextT:'')));
  if(v.said&&v.said.length){L.push(_t('말할 것:'));v.said.forEach(s=>L.push(`- [${s.done?'x':' '}] ${s.text}`))}
 });
 if(bare.length){const by=new Map();bare.forEach(n=>{const k=n.date.slice(0,7);if(!by.has(k))by.set(k,[]);by.get(k).push(n)});
  L.push('',_t('[달별 상태]'));
  /* 한 달 한 줄, 그 안에 날짜별로 하나도 빼지 않고: 2024-11 · 06 나쁨 (과수면, 기운 없음) · 20 아주 나쁨 (짜증) */
  [...by.keys()].sort().reverse().forEach(k=>{const ns=by.get(k).sort((a,b)=>byTime(a,b));
   L.push(`- ${k} · `+ns.map(n=>{const sy=(n.sym||[]).map(x=>_t(SYM_NAME[x])).join(', ');
    return `${n.date.slice(8)} ${n.mood?moodName(n.mood):''}${sy?` (${sy})`:''}`.replace(/\s+/g,' ').trim()}).join(' · '))})}
 return L.join('\n')+'\n';
}
/* ---------- 진료용 요약: 의사에게 보여줄 것만 (메모 글·약 메모는 빠짐) ---------- */
/* 기간: 최근 1년 · 3년 · 전체(0). 지금 먹는 약·물어볼 것은 기간과 상관없이 넣음 */
let dcYears=1;
function buildDoc(){
 const from=dcYears?ymd(new Date(new Date().getFullYear()-dcYears,new Date().getMonth(),new Date().getDate()+1)):'',inR=d=>!from||d>=from;
 const L=[],allV=sortedVisits(),sv=allV.filter(v=>inR(v.date)),rm=resolvedMap(),dd=d=>d.replace(/-/g,'.'),md=m=>`${m.name}${m.dose?' '+m.dose:''}`,HR='------------------------------';
 L.push(_t('나날 · 진료용 요약'));
 L.push((dcYears?_t('최근 {0}년',dcYears):_t('전체'))+' · '+(sv.length?_t('내원 {0}회 · {1} ~ {2}',sv.length,dd(sv[0].date),dd(sv[sv.length-1].date)):_t('기간 안 내원 없음')));
 L.push(HR);
 if(allV.length){const last=allV[allV.length-1];L.push('',_t('[지금 먹는 약]  {0} 기준',dd(last.date)));(rm.get(last.id)||[]).forEach(m=>L.push(`- ${md(m)}`))}
 /* 약 변화: 바뀐 내원만 최근부터. 날짜 한 줄 → 바뀐 약 → > 그날 이야기 */
 const ch=[];let prev=null;allV.forEach(v=>{const keep=inR(v.date);const cur=rm.get(v.id)||[];
  if(!keep){prev=cur;return}
  if(prev===null){if(cur.length)ch.push({v,lines:[_t('시작: {0}',cur.map(md).join(', '))]})}
  else{const df=diffMeds(prev,cur);if(df.length)ch.push({v,lines:df.map(c=>c.kind==='stop'?_t('{0} 중단',c.name)
   :c.kind==='new'?_t('{0} 새로',md(c)):`${c.name} ${c.prev||'-'} -> ${c.dose||'-'} (${KIND_TXT[c.kind]})`)})}
  prev=cur});
 if(ch.length){L.push('',_t('[약 변화]  최근부터'));
  ch.slice().reverse().forEach(({v,lines},i)=>{if(i)L.push('');L.push(dIso(v.date).replace(/-/g,'.'));lines.forEach(l=>L.push(`  ${l}`));if(v.talk)L.push(`  > ${v.talk.replace(/\n+/g,' / ')}`)})}
 /* 달별 상태: 해마다 묶고 1월부터 */
 const rs=[...visits,...notes].filter(x=>inR(x.date)&&(x.mood||(x.sym&&x.sym.length)));
 if(rs.length){const by=new Map();rs.forEach(x=>{const k=x.date.slice(0,7);if(!by.has(k))by.set(k,[]);by.get(k).push(x)});
  L.push('',_t('[달별 상태]'));let y0='';
  [...by.keys()].sort().forEach(k=>{const xs=by.get(k),ms=xs.filter(x=>x.mood);
   const mo=ms.length?moodName(Math.round(ms.reduce((t,x)=>t+x.mood,0)/ms.length)):'';
   const c={};xs.forEach(x=>(x.sym||[]).forEach(s_=>c[s_]=(c[s_]||0)+1));
   const sy=Object.keys(c).sort((a,b)=>c[b]-c[a]).slice(0,3).map(s_=>_t(SYM_NAME[s_])).join(', ');
   if(k.slice(0,4)!==y0){if(y0)L.push('');y0=k.slice(0,4);L.push(D_.y(+y0))}
   L.push(`  ${+k.slice(5)<10&&LANG!=='en'?' ':''}${D_.m(+k.slice(5)-1)}  ${[mo,sy].filter(Boolean).join(' · ')}`.trimEnd())})}
 const open=says.filter(s_=>!s_.done);
 if(open.length){L.push('',_t('[이번에 물어볼 것]'));open.forEach(s_=>L.push(`- ${s_.text}`))}
 L.push('',HR,_t('* 본인이 기록한 내용으로, 진단·치료 기록이 아님'));
 return L.join('\n')+'\n';
}
document.querySelectorAll('#dcSeg [data-y]').forEach(b=>b.onclick=()=>{dcYears=+b.dataset.y;document.querySelectorAll('#dcSeg [data-y]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
const copyTo=async t=>{try{await navigator.clipboard.writeText(t);$('txInfo').textContent=_t('복사됨')}catch(_){$('txInfo').textContent=_t('복사 불가 · 텍스트 파일로 받기')}};
$('txOut').onclick=()=>giveFile(`${_t('나날-전체기록')}-${stamp()}.txt`,buildText(),'text/plain;charset=utf-8',$('txInfo'));
$('txCopy').onclick=()=>copyTo(buildText());
$('dcOut').onclick=()=>giveFile(`${_t('나날-진료용')}-${dcYears?dcYears+'y-':''}${stamp()}.txt`,buildDoc(),'text/plain;charset=utf-8',$('txInfo'));
$('dcCopy').onclick=()=>copyTo(buildDoc());

/* ---------- 언어 ---------- */
document.querySelectorAll('.lgSeg [data-lang]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.lang===LANG));b.onclick=()=>setLang(b.dataset.lang)});

/* ---------- 모두 지우기 ---------- */
$('clrAll').onclick=e=>{if(!arm(e.currentTarget,_t('한 번 더 누르면 전부 삭제')))return;visits=[];notes=[];medNotes={};says=[];save();render();bkInfo()};

/* ---------- 처음 안내(언어 고르기 포함): 한 번 보면 다시 안 뜸 ---------- */
const introSeen=()=>{try{localStorage.setItem('naewon.intro','1')}catch(_){}};
/* ---------- 지난 상태 칠하기: 달마다 5칸(1~7·8~14·15~21·22~28·29~말일일) ----------
   칠한 칸 = 글 없는 상태 메모(q:1), 날짜는 그 칸의 가운데 날. 저장 전까지는 화면에서만 바뀜 */
let qYear=new Date().getFullYear(),qBrush=4,qWork=new Map(),qPaint=false;
const qCell=(y,m,k)=>{const last=new Date(y,m+1,0).getDate(),a=1+7*k;if(a>last)return null;const b=k===4?last:Math.min(a+6,last);
 return{a:ymd(new Date(y,m,a)),b:ymd(new Date(y,m,b)),mid:ymd(new Date(y,m,Math.min(b,a+3)))}};
const qKey=(y,m,k)=>`${y}-${m}-${k}`;
const qSaved=(y,m,k)=>{const c=qCell(y,m,k),n=c&&notes.find(n=>n.q&&n.date>=c.a&&n.date<=c.b);return n?n.mood:0};
const qVal=(y,m,k)=>{const key=qKey(y,m,k);return qWork.has(key)?qWork.get(key):qSaved(y,m,k)};
function qRender(){
 const t=today();$('qY').textContent=D_.y(qYear);$('qNext').disabled=qYear>=+t.slice(0,4);
 $('qBr').innerHTML=[1,2,3,4,5,0].map(k=>{const nm=k?moodName(k):({ko:'지우기',en:'Erase',ja:'消す'}[LANG]||'지우기'),sp=nm.indexOf(' ');
  return `<button type="button" role="radio" aria-checked="${qBrush===k}" data-b="${k}"><i class="${k?'m'+k:'e'}" aria-hidden="true"></i><span>${sp>0?esc(nm.slice(0,sp))+'<br>'+esc(nm.slice(sp+1)):esc(nm)}</span></button>`}).join('');
 let h='';for(let m=0;m<12;m++){h+=`<span class="qM">${esc(D_.m(m))}</span>`;
  for(let k=0;k<5;k++){const c=qCell(qYear,m,k);if(!c){h+='<span class="qC x"></span>';continue}
   if(c.a>t){h+='<span class="qC off" aria-hidden="true"></span>';continue}
   const v=qVal(qYear,m,k);h+=`<button type="button" class="qC${v?' m'+v:''}" data-q="${m}-${k}" aria-label="${esc(dShort(c.a)+'~'+dShort(c.b)+(v?' '+moodName(v):''))}"></button>`}}
 $('qGr').innerHTML=h;
}
const qHit=el=>{const b=el&&el.closest&&el.closest('[data-q]');if(!b)return;const [m,k]=b.dataset.q.split('-').map(Number),key=qKey(qYear,m,k);
 if(qVal(qYear,m,k)===qBrush)return;qWork.set(key,qBrush);b.className='qC'+(qBrush?' m'+qBrush:'')};
$('qBr').addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(!b)return;qBrush=+b.dataset.b;qRender()});
$('qGr').addEventListener('pointerdown',e=>{if(!e.target.closest('[data-q]'))return;qPaint=true;e.preventDefault();qHit(e.target)});
$('qGr').addEventListener('pointermove',e=>{if(qPaint)qHit(document.elementFromPoint(e.clientX,e.clientY))});
addEventListener('pointerup',()=>{qPaint=false});addEventListener('pointercancel',()=>{qPaint=false});
$('qGr').addEventListener('click',e=>{if(e.detail===0)qHit(e.target)});
$('qPrev').onclick=()=>{qYear--;qRender()};$('qNext').onclick=()=>{qYear++;qRender()};
$('qOpen').onclick=()=>{$('bkSheet').close();qWork=new Map();qYear=new Date().getFullYear()-1;setTimeout(()=>{qRender();$('qSheet').showModal()},200)};
$('qClose').onclick=()=>$('qSheet').close();
$('qSave').onclick=()=>{
 qWork.forEach((v,key)=>{const [y,m,k]=key.split('-').map(Number),c=qCell(y,m,k);if(!c)return;
  notes=notes.filter(n=>!(n.q&&n.date>=c.a&&n.date<=c.b));
  if(v)notes.push({id:uid(),date:c.mid,text:'',mood:v,sym:[],q:1,ts:Date.now()})});
 qWork=new Map();save();render();$('qSheet').close()};
$('introAgain').onclick=()=>{$('bkSheet').close();setTimeout(()=>$('introSheet').showModal(),200)};
$('inGo').onclick=()=>{introSeen();$('introSheet').close()};
$('introSheet').addEventListener('close',introSeen);
