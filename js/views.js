'use strict';
/* 내원일지 — 그리기
   지금 탭: 다음 진료(남은 날) · 말할 것 체크 목록 · 지금 먹는 약(한 줄, 약 메모는 오른쪽 흐리게)
   기록 탭: 달마다 끊기는 세로 타임라인(날짜 | 선·점 | 내용) / 1년 ㄹ자 지도(점 누르면 목록의 그 날짜로)
   기호(같은 크기 알약 테두리): NEW 새로 · ▲ 증량 · ▼ 감량 · × 중단 */
/* 기호는 모두 같은 크기 알약 테두리(NEW · ▲ · ▼ · ×) → 앞뒤 끝이 세로로 맞음 */
const PILL=g=>`<span class="pl" aria-hidden="true"><svg width="12" height="12" viewBox="3 3 12 12">${g}</svg></span>`;
const ICON={
 up:PILL('<path d="M9 5.6 12.2 11.4H5.8Z" fill="currentColor"/>'),
 down:PILL('<path d="M9 12.4 12.2 6.6H5.8Z" fill="currentColor"/>'),
 stop:PILL('<path d="M6.4 6.4l5.2 5.2M11.6 6.4l-5.2 5.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>'),
 new:'<span class="pl t" aria-hidden="true">NEW</span>'
};
const KIND_TXT={new:_t('새로'),up:_t('증량'),down:_t('감량'),chg:_t('바뀜'),stop:_t('중단')};
const medTxt=m=>esc(m.name)+(m.dose?' '+esc(m.dose):'');

/* 약 한 줄: 이름 | 용량(오른쪽 맞춤) | 기호 | 전 용량 — 칸마다 세로로 맞춤 */
const medRow=c=>{
 const st=c.kind==='stop',nm=st?`<s>${esc(c.name)}</s>`:esc(c.name),ds=c.dose?(st?`<s>${esc(c.dose)}</s>`:esc(c.dose)):'';
 const ic=c.kind==='chg'?'':ICON[c.kind]||'';
 const pv=c.prev!=null?`<span class="pv">${esc(_t('전 {0}',c.prev||'-'))}</span>`:'';
 const ch=['new','up','down','chg','stop'].includes(c.kind)?' chg':'';
 return `<span class="mn${ch}">${nm}</span><span class="md${ch}">${ds}</span><span class="mi" title="${KIND_TXT[c.kind]||''}"><span class="sr">${KIND_TXT[c.kind]||''}</span>${ic}</span><span class="mp">${pv}</span>`;
};
const chk=(done,i)=>`<span class="bx${done?' on':''}" aria-hidden="true"></span>`;

/* ---------- 탭 ---------- */
let tab='now',logView='list';
try{const t=localStorage.getItem('naewon.tab');if(t==='log')tab='log'}catch(_){}
function setTab(t){tab=t;try{localStorage.setItem('naewon.tab',t)}catch(_){}
 $('tabNow').setAttribute('aria-selected',String(t==='now'));$('tabLog').setAttribute('aria-selected',String(t==='log'));
 $('pNow').hidden=t!=='now';$('pLog').hidden=t!=='log';render()}
$('tabNow').onclick=()=>setTab('now');$('tabLog').onclick=()=>setTab('log');

/* ---------- 지금 탭 ---------- */
function renderNow(){
 const nx=nextVisit();
 if(nx){const n=daysTo(nx),t=nextTime();$('nextTxt').textContent=`${dTxt(nx)}${t?' '+D_.tm(t):''} · ${n===0?_t('오늘'):n>0?_t('{0}일 남음',n):_t('{0}일 지남',-n)}`}
 else $('nextTxt').textContent=visits.length?_t('예약 없음'):'';
 $('says').innerHTML=says.length?says.map(s=>`<li class="say${s.done?' done':''}"><button type="button" class="sayB" data-say="${s.id}" aria-pressed="${s.done}">${chk(s.done)}<span class="st">${esc(s.text)}</span></button><button type="button" class="x" data-sayx="${s.id}" aria-label="${_t('빼기')}">✕</button></li>`).join('')
  :`<li class="empty">${_t('진료 때 물어볼 것, 말하고 싶은 것')}</li>`;
 const vs=sortedVisits();
 if(!vs.length){$('curTxt').textContent='';$('cur').innerHTML=`<p class="empty">${_t('첫 내원을 추가하면 지금 먹는 약 표시')}</p>`;return}
 const last=vs[vs.length-1],list=resolvedMap().get(last.id)||[];
 $('curTxt').textContent=_t('{0} 기준',dShort(last.date));
 $('cur').innerHTML=list.length?list.map(m=>{const n=medNotes[mkey(m.name)];return `<button type="button" class="ml" data-med="${esc(m.name)}"><span class="ml-n">${medTxt(m)}</span><small>${n?esc(n):''}</small></button>`}).join('')
  :`<p class="empty">${_t('기록된 약 없음')}</p>`;
}
$('says').addEventListener('click',e=>{
 const b=e.target.closest('[data-say]');if(b){const s=says.find(x=>x.id===b.dataset.say);if(s){s.done=!s.done;save();renderNow()}return}
 const x=e.target.closest('[data-sayx]');if(x){says=says.filter(s=>s.id!==x.dataset.sayx);save();renderNow()}});
$('sayForm').addEventListener('submit',e=>{e.preventDefault();const t=$('sayIn').value.trim();if(!t)return;
 says.push({id:uid(),text:t.slice(0,300),done:false,ts:Date.now()});$('sayIn').value='';save();renderNow()});
$('cur').addEventListener('click',e=>{const b=e.target.closest('[data-med]');if(b)openMedNote(b.dataset.med)});

/* ---------- 기록 탭: 목록 ----------
   상태는 목록·1년 보기에 안 섞음(상태 화면에서만). 글 없이 상태만 남긴 메모는 목록·1년 보기에서 빠짐 */
const txtNotes=()=>notes.filter(n=>n.text.trim());
const prevMap=()=>{const rm=resolvedMap(),m=new Map();let last=null;sortedVisits().forEach(v=>{m.set(v.id,last?rm.get(last.id):null);last=v});return{rm,m}};
function itemHtml(r,pm){
 const dd=pd(r.o.date),dcell=`<span class="dt">${dd.getMonth()+1}.${p2(dd.getDate())}<small>${WD[dd.getDay()]}</small></span>`;
 if(r.t==='n'){const n=r.o;return `<button type="button" class="it memo" data-note="${n.id}" data-id="${n.id}">${dcell}<span class="bd"><span class="mx">${esc(n.text)}</span></span></button>`}
 const v=r.o,prev=pm.m.get(v.id),cur=pm.rm.get(v.id)||[];
 let meds='';
 if(prev===null){if(cur.length)meds=`<span class="g">${cur.map(m=>medRow({name:m.name,dose:m.dose,kind:'first'})).join('')}</span>`}
 else{/* 그날 약 전체: 바뀐 약(진하게+기호) → 그대로인 약(흐리게) → 중단한 약(×) */
  const df=diffMeds(prev,cur),dk=new Set(df.map(c=>mkey(c.name)));
  const changed=df.filter(c=>c.kind!=='stop'),kept=cur.filter(m=>!dk.has(mkey(m.name))),stopped=df.filter(c=>c.kind==='stop');
  const keptRow=m=>`<span class="mn kept">${esc(m.name)}</span><span class="md">${esc(m.dose||'')}</span><span class="mi"><span class="sr">${_t('그대로')}</span></span><span class="mp"></span>`;
  if(changed.length||kept.length||stopped.length)meds=`<span class="g">${changed.map(medRow).join('')}${kept.map(keptRow).join('')}${stopped.map(medRow).join('')}</span>`}
 const said=v.said&&v.said.length?`<span class="said"><b>${_t('말할 것')}</b>${v.said.map(s=>`<span class="say${s.done?' done':''}">${chk(s.done)}<span class="st">${esc(s.text)}</span></span>`).join('')}</span>`:'';
 return `<button type="button" class="it visit" data-visit="${v.id}" data-id="${v.id}">${dcell}<span class="bd">${v.talk?`<span class="talk">${esc(v.talk)}</span>`:''}${meds}${said}</span></button>`;
}
function renderList(){
 const el=$('tl'),pm=prevMap();
 const rows=[...visits.map(v=>({t:'v',o:v})),...txtNotes().map(n=>({t:'n',o:n}))].sort((a,b)=>-byTime(a.o,b.o));
 if(!rows.length){el.innerHTML=`<div class="first"><b>${_t('아직 내원 기록 없음')}</b><span>${_t('아래 "내원 추가"로 날짜·이야기한 것·약을 적으면')}<br>${_t('다음 내원부터 바뀐 약 표시')}</span></div>`;return}
 /* 달마다 묶음: 머리 + 그 달의 선 */
 let html='',cur='',open=false;
 rows.forEach(r=>{const k=r.o.date.slice(0,7);
  if(k!==cur){if(open)html+='</div>';const [y,m]=k.split('-');html+=`<h3 class="mon">${D_.ym(+y,+m-1)}</h3><div class="tl">`;cur=k;open=true}
  html+=itemHtml(r,pm)});
 el.innerHTML=html+(open?'</div>':'');
}
$('tl').addEventListener('click',e=>{const v=e.target.closest('[data-visit]');if(v){openDay(v.dataset.visit);return}
 const n=e.target.closest('[data-note]');if(n)openNote(n.dataset.note)});

/* ---------- 기록 탭: 1년 ㄹ자 ---------- */
let yrSel=null;
/* 1년 보기에서 넘길 수 있는 해: 내원·메모가 있는 해 (상태만 남긴 해도 포함, 점은 안 찍힘) */
const yearsWith=()=>{const s=new Set([...visits,...notes].map(x=>+x.date.slice(0,4)));const nx=nextVisit();if(nx)s.add(+nx.slice(0,4));return[...s].sort()};
function renderYear(){
 const ys=yearsWith();
 if(!ys.length){$('yrT').textContent='';$('yrMap').innerHTML=`<p class="empty">${_t('아직 기록 없음')}</p>`;return}
 if(yrSel==null||!ys.includes(yrSel))yrSel=ys[ys.length-1];
 $('yrT').textContent=D_.y(yrSel);$('yrPrev').disabled=yrSel===ys[0];$('yrNext').disabled=yrSel===ys[ys.length-1];
 const Y=String(yrSel),its=[...visits.filter(v=>v.date.startsWith(Y)).map(v=>({k:'v',o:v})),...txtNotes().filter(n=>n.date.startsWith(Y)).map(n=>({k:'n',o:n}))].sort((a,b)=>byTime(a.o,b.o));
 const nx=nextVisit();if(nx&&nx.startsWith(Y)&&(!its.length||nx>its[its.length-1].o.date))its.push({k:'x',o:{date:nx}});
 if(!its.length){$('yrMap').innerHTML=`<p class="empty">${notes.some(n=>n.date.startsWith(Y))?_t('이 해는 상태 기록만 있음 · 상태 화면에서 확인'):_t('이 해 기록 없음')}</p>`;return}
 /* 한 줄에 4개, 짝수 줄은 →, 홀수 줄은 ← (ㄹ자) */
 const C=4,L=48,R=272,RH=66,T=34,X=c=>L+c*(R-L)/(C-1);
 const pos=its.map((it,i)=>{const r=Math.floor(i/C),c=i%C;return{x:r%2?X(C-1-c):X(c),y:T+r*RH,it}});
 const rows=Math.ceil(its.length/C);let d=`M${pos[0].x} ${pos[0].y}`;
 for(let r=0;r<rows;r++){const y=T+r*RH,lastIdx=Math.min(its.length,(r+1)*C)-1,end=pos[lastIdx].x;d+=` H${end}`;
  if(r<rows-1){const right=r%2===0;d+=` A${RH/2} ${RH/2} 0 0 ${right?1:0} ${end} ${y+RH}`;
   const nEnd=pos[(r+1)*C].x;if(nEnd!==end)d+=` H${nEnd}`}}
 const H=T+(rows-1)*RH+30;
 const dot=p=>{const o=p.it.o,dd=pd(o.date),lb=`${dd.getMonth()+1}.${p2(dd.getDate())}`;
  const sel=p.it.k==='v'&&o.id===dayId;
  const mark=p.it.k==='v'?`<circle cx="${p.x}" cy="${p.y}" r="5.5" fill="var(--ink)"/>`:p.it.k==='n'?`<circle cx="${p.x}" cy="${p.y}" r="3.8" fill="var(--paper)" stroke="var(--ink)"/>`:`<circle cx="${p.x}" cy="${p.y}" r="5.5" fill="var(--paper)" stroke="var(--ink)" stroke-dasharray="2 2"/>`;
  const txt=`<text x="${p.x}" y="${p.y+21}" text-anchor="middle" class="yl${p.it.k==='v'?'':' dim'}">${p.it.k==='x'?_t('{0} 예약',lb):lb}</text>`;
  const hit=p.it.k==='x'?'':`<circle cx="${p.x}" cy="${p.y}" r="17" fill="transparent" data-go="${o.id}" role="button" tabindex="0" aria-label="${_t(p.it.k==='n'?'{0} 메모':'{0} 내원',dTxt(o.date))}"/>`;
  return mark+txt+hit};
 $('yrMap').innerHTML=`<svg viewBox="0 0 320 ${H}" width="100%" class="yrSvg"><path d="${d}" fill="none" stroke="var(--ink)" stroke-width="1"/>${pos.map(dot).join('')}</svg>`;
}
$('yrPrev').onclick=()=>{const ys=yearsWith(),i=ys.indexOf(yrSel);if(i>0){yrSel=ys[i-1];renderYear()}};
$('yrNext').onclick=()=>{const ys=yearsWith(),i=ys.indexOf(yrSel);if(i<ys.length-1){yrSel=ys[i+1];renderYear()}};
/* 점 누르기 → 목록으로 바꾸고 그 날짜로 스크롤, 잠깐 표시 */
const goTo=id=>{setView('list');const el=document.querySelector(`#tl [data-id="${CSS.escape(id)}"]`);if(!el)return;
 el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});el.classList.add('hl');setTimeout(()=>el.classList.remove('hl'),1600)};
$('yrMap').addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g)goTo(g.dataset.go)});
$('yrMap').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset.go){e.preventDefault();goTo(e.target.dataset.go)}});
/* ---------- 기록 탭: 상태 띠 (해마다 한 줄, 52주) ----------
   칠하는 법: 한 주에 기록이 여러 개면 그 주에 가장 나빴던 상태.
             기록이 없는 주는 바로 앞 기록 색을 최대 3주까지 이어서 칠함(2주마다 내원해도 띠가 끊기지 않게). 그 뒤는 빗금(기록 없음)
   한 줄 요약(사실만, 진단·예측 말 없음): 해마다 그해 가장 좋았던 기록 뒤 처음 '나쁨' 이하가 된 날(그해 내내 나빴으면 첫 기록)
   → 그 날들의 가운데 값을 'O월 초·중순·하순'으로. 나아짐 = 그 뒤 처음 '보통' 이상(다음 해 가능). 아래에 해마다 표
   저조한 동안 많았던 것: '나쁨' 이하 기록에 고른 두드러진 것을 세서 많은 순 3개 */
const MOODS=['아주 좋음','좋음','보통','나쁨','아주 나쁨'];
const moodName=k=>_t(MOODS[k-1]);
const weekOf=s=>{const d=pd(s),j=Math.round((d-new Date(d.getFullYear(),0,1))/864e5);return Math.min(51,Math.floor(j/7))};
const moodRecs=()=>[...visits,...notes].filter(x=>x.mood).sort(byTime);
function moodStrip(y,recs){
 const c=Array(52).fill(0),has=Array(52).fill(false);
 recs.filter(r=>r.date.startsWith(String(y))).forEach(r=>{const w=weekOf(r.date);c[w]=Math.max(c[w],r.mood);has[w]=true});
 const t=today(),lastW=+t.slice(0,4)===y?weekOf(t):+t.slice(0,4)<y?-1:51;
 let last=0,gap=0;
 for(let w=0;w<52;w++){if(has[w]){last=c[w];gap=0;continue}gap++;if(last&&gap<=3&&w<=lastW)c[w]=last}
 return c;
}
function moodSummary(recs,years){
 const rows=[];
 years.forEach(y=>{const rs=recs.filter(r=>r.date.startsWith(String(y)));if(!rs.length)return;
  const best=Math.min(...rs.map(r=>r.mood)),bi=rs.findIndex(r=>r.mood===best);
  const s=best>=4?rs[0]:rs.slice(bi+1).find(r=>r.mood>=4);if(!s)return;
  /* 나아짐: 저조해진 뒤 처음 '보통' 이상(다음 해로 넘어가도 됨) */
  const up=recs.find(r=>r.date>s.date&&r.mood<=3);rows.push({y,down:s,up:up||null})});
 if(!rows.length)return null;
 const midMD=a=>a.map(d=>d.slice(5)).sort()[Math.floor((a.length-1)/2)];
 const part=md=>D_.part(+md.slice(0,2)-1,+md.slice(3));
 const dMD=midMD(rows.map(r=>r.down.date)),ups=rows.filter(r=>r.up).map(r=>r.up.date);
 return{rows,many:rows.length>1,dMD,dn:part(dMD),un:ups.length?part(midMD(ups)):''};
}
/* 저조할 때('나쁨' 이하 기록) 고른 두드러진 것, 많은 순 3개 */
function lowSyms(recs){const n={};recs.filter(r=>r.mood>=4).forEach(r=>(r.sym||[]).forEach(c=>n[c]=(n[c]||0)+1));
 return Object.keys(n).sort((a,b)=>n[b]-n[a]).slice(0,3).map(c=>({c,n:n[c]}))}
const wkX=w=>((w+.5)/52*100).toFixed(2)+'%';
let mdYears=[],mdSel=-1;
function renderMood(){
 const recs=moodRecs(),el=$('md');
 if(!recs.length){el.innerHTML=`<div class="first"><b>${_t('아직 상태 기록 없음')}</b><span>${_t('메모나 내원 추가에서 상태를 고르면')}<br>${_t('여기에 해마다 한 줄씩 쌓임')}</span></div>`;return}
 const years=[...new Set(recs.map(r=>+r.date.slice(0,4)))].sort();mdYears=years;
 const sm=moodSummary(recs,years);
 /* 맨 위: 저조했던 때 크게 */
 const head=`<div class="mdTt"><h3>${_t('시기별 컨디션')}</h3><span>${_t('달을 눌러 해마다 비교')}</span></div>`;
 const read=sm?`<div class="mdRd"><p class="mdHl">${sm.many?_t('해마다 저조했던 때'):esc(_t('{0} 저조했던 때',D_.y(sm.rows[0].y)))}</p><p class="mdBig">${esc(sm.un?`${sm.dn} → ${sm.un}`:_t('{0}부터',sm.dn))}</p></div>`
  :`<div class="mdRd"><p class="mdHl">${_t('아직 저조했던 기록 없음')}</p></div>`;
 /* 띠 위 표시: ▼ 저조 시작 · ▲ 나아짐 (누르면 그 기록으로) */
 const mk={};years.forEach(y=>mk[y]=[]);
 if(sm)sm.rows.forEach(r=>{[[r.down,'▼',_t('저조 시작')],[r.up,'▲',_t('나아짐')]].forEach(([o,c,t])=>{if(!o)return;const y=+o.date.slice(0,4);if(mk[y])mk[y].push({o,c,t})})});
 /* 달 버튼: 누르면 해마다 그 달을 모아 봄 */
 const mo=`<div class="mdMo"><span></span><div class="mdMb">${Array.from({length:12},(_,m)=>`<button type="button" data-mon="${m}" aria-pressed="${mdSel===m}" aria-label="${esc(_t('해마다 {0} 보기',D_.m(m)))}">${m+1}</button>`).join('')}</div></div>`;
 const rows=years.map(y=>`<span class="mdY">${y}</span><div class="mdStrip" data-yr="${y}">${moodStrip(y,recs).map(k=>`<i class="${k?'m'+k:'e'}"></i>`).join('')}${mk[y].map(m=>`<button type="button" class="mdMk" style="left:${wkX(weekOf(m.o.date))}" data-go="${m.o.id}" aria-label="${esc(m.t+' '+dTxt(m.o.date))}">${m.c}</button>`).join('')}</div>`).join('');
 /* 해마다 시작한 날의 가운데 값에 이름 없는 점선 하나 */
 const guide=sm&&sm.many?`<div class="mdGd" aria-hidden="true"><i style="left:${wkX(weekOf(years[0]+'-'+sm.dMD))}"></i></div>`:'';
 const sel=mdSel>=0?`<div class="mdGd" aria-hidden="true"><b style="left:${(mdSel/12*100).toFixed(2)}%;width:${(100/12).toFixed(2)}%"></b></div>`:'';
 const sc=`<div class="mdSc"><span class="mdK">${sm?`<span>▼ ${_t('저조 시작')}</span><span>▲ ${_t('나아짐')}</span>`:''}</span><span class="mdC"><span>${_t('좋음')}</span><span class="bar" aria-hidden="true">${[1,2,3,4,5].map(k=>`<i class="m${k}"></i>`).join('')}</span><span>${_t('나쁨')}</span></span></div>`;
 const ls=lowSyms(recs),mx=ls.length?ls[0].n:1;
 const sy=ls.length?`<div class="mdSy"><p>${_t('저조한 동안 많았던 것')}</p>${ls.map(x=>`<div class="br"><span>${esc(_t(SYM_NAME[x.c]))}</span><i style="width:${Math.round(x.n/mx*100)}%"></i><span>${esc(_t('{0}번',x.n))}</span></div>`).join('')}</div>`:'';
 el.innerHTML=`<div class="mdBox">${head}<div class="mdChart">${mo}<div class="mdRows">${rows}<div class="mdOv">${guide}${sel}</div></div></div>${sc}${read}${sy}</div>`;
}
/* ▼▲ 누르기 → 그 기록으로 / 달 버튼 → 해마다 그 달 */
$('md').addEventListener('click',e=>{
 const g=e.target.closest('[data-go]');if(g){goTo(g.dataset.go);return}
 const b=e.target.closest('[data-mon]');if(!b)return;mdSel=+b.dataset.mon;renderMood();openMonth(mdSel)});

/* ---------- 해마다 같은 달 모아 보기 ---------- */
const monRange=(y,m)=>[ymd(new Date(y,m,1)),ymd(new Date(y,m+1,0))];
function openMonth(mo){
 const rm=resolvedMap(),sv=sortedVisits(),recs=moodRecs(),t=today();
 $('wT').textContent=D_.m(mo);
 /* 맨 위 비교표: 해마다 그 달을 5칸(1~7·8~14·15~21·22~28·29~)으로, 칸 색 = 그 칸에서 가장 나빴던 상태 */
 const cells=y=>{const last=new Date(y,mo+1,0).getDate();return[0,1,2,3,4].map(k=>{const a0=1+7*k;if(a0>last)return'<i class="x"></i>';
  const a=ymd(new Date(y,mo,a0)),b=ymd(new Date(y,mo,k===4?last:Math.min(a0+6,last)));if(a>t)return'<i class="e"></i>';
  let v=Math.max(0,...recs.filter(r=>r.date>=a&&r.date<=b).map(r=>r.mood));
  /* 그 칸에 기록이 없으면 띠처럼 바로 앞 기록 색을 3주(21일)까지 이어 칠함 */
  if(!v){const pr=recs.filter(r=>r.date<a);const l=pr[pr.length-1];if(l&&(pd(a)-pd(l.date))/864e5<=21)v=l.mood}
  return `<i class="${v?'m'+v:'e'}"></i>`}).join('')};
 const cmp=`<div class="wCmp"><span></span>${[1,2,3,4,5].map(n=>`<em>${esc(_t('{0}주',n))}</em>`).join('')}${mdYears.map(y=>`<b>${y}</b>${cells(y)}`).join('')}</div>`;
 const yrs=mdYears.map(y=>{
  const [a,b]=monRange(y,mo),ms=recs.filter(r=>r.date>=a&&r.date<=b),k=ms.length?Math.round(ms.reduce((s_,r)=>s_+r.mood,0)/ms.length):0;
  /* 많았던 것: 그 달 기록에 고른 두드러진 것, 많은 순 3개 */
  const n={};[...visits,...notes].filter(x=>x.date>=a&&x.date<=b).forEach(x=>(x.sym||[]).forEach(c=>n[c]=(n[c]||0)+1));
  const top=Object.keys(n).sort((p,q)=>n[q]-n[p]).slice(0,3).map(c=>_t(SYM_NAME[c])).join(' · ');
  /* 약: 그 달 들어오기 전 약 → 그 달 마지막 내원 약 */
  const before=sv.filter(v=>v.date<a),inM=sv.filter(v=>v.date>=a&&v.date<=b);
  let med='';
  if(inM.length){const p0=before.length?rm.get(before[before.length-1].id):null,cur=rm.get(inM[inM.length-1].id)||[];
   if(p0===null)med=_t('첫 내원');else{const df=diffMeds(p0,cur);med=df.length?df.map(c=>`<span class="wM">${esc(c.name)}${c.dose&&c.kind!=='stop'?' '+esc(c.dose):''}${ICON[c.kind]||''}</span>`).join(''):_t('바뀐 약 없음')}}
  /* 날짜별 글(내원·글 있는 메모)은 접어 둠 */
  const its=[...visits.map(v=>({t:'v',o:v})),...notes.filter(x=>x.text.trim()).map(x=>({t:'n',o:x}))].filter(x=>x.o.date>=a&&x.o.date<=b).sort((p,q)=>byTime(p.o,q.o));
  const list=its.map(x=>`<button type="button" class="wIt" data-wgo="${x.o.id}"><span class="dt2">${dShort(x.o.date)}</span><span class="wTx${x.t==='n'?' m':''}">${x.t==='v'?`<b>${_t('내원')}</b> `:''}${esc(x.t==='v'?x.o.talk:x.o.text)}</span></button>`).join('');
  const kv=(top?`<span>${_t('많았던')}</span><span>${esc(top)}</span>`:'')+(med?`<span>${_t('약')}</span><span class="wMs">${med}</span>`:'');
  return `<section class="wYr"><h3><i class="${k?'m'+k:'e'}" aria-hidden="true"></i>${y}<span>${k?moodName(k):''}</span></h3>
   ${kv?`<div class="wKv">${kv}</div>`:''}
   ${its.length?`<button type="button" class="wMore" data-wy="${y}" aria-expanded="false">${esc(_t('기록 {0}개 보기',its.length))}</button><div class="wList" hidden>${list}</div>`:(kv?'':`<p class="empty">${_t('이 시기 기록 없음')}</p>`)}</section>`}).join('');
 $('wBody').innerHTML=cmp+yrs;
 $('wSheet').showModal();
}
$('wBody').addEventListener('click',e=>{const m=e.target.closest('[data-wy]');if(!m)return;const l=m.nextElementSibling,o=l.hidden;l.hidden=!o;m.setAttribute('aria-expanded',String(o));
 m.textContent=o?_t('접기'):_t('기록 {0}개 보기',l.children.length)});
$('wClose').onclick=()=>$('wSheet').close();
$('wSheet').addEventListener('close',()=>{mdSel=-1;if(logView==='mood')renderMood()});
$('wBody').addEventListener('click',e=>{const b=e.target.closest('[data-wgo]');if(!b)return;const id=b.dataset.wgo;$('wSheet').close();goTo(id)});

function setView(v){logView=v;$('tl').hidden=v!=='list';$('yr').hidden=v!=='year';$('md').hidden=v!=='mood';
 document.querySelectorAll('#viewSeg [data-v]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)));renderLog()}
document.querySelectorAll('#viewSeg [data-v]').forEach(b=>b.onclick=()=>setView(b.dataset.v));
function renderLog(){if(logView==='list')renderList();else if(logView==='year')renderYear();else renderMood()}

/* ---------- 그날 먹는 약 전체(아래 창) ---------- */
let dayId=null;
function openDay(id){
 const v=visits.find(x=>x.id===id);if(!v)return;dayId=id;
 const list=resolvedMap().get(id)||[];
 $('dT').textContent=_t('{0} 먹는 약',dTxt(v.date));
 $('dBody').innerHTML=(list.length?list.map(m=>{const n=medNotes[mkey(m.name)];return `<div class="ml static"><span class="ml-n">${medTxt(m)}</span><small>${n?esc(n):''}</small></div>`}).join(''):`<p class="empty">${_t('이날 기록된 약 없음')}</p>`)
  +(v.next?`<p class="mgd">${_t('다음 예약 {0}',dTxt(v.next)+(v.nextT?' '+D_.tm(v.nextT):''))}</p>`:'');
 $('dSheet').showModal();
}
$('dClose').onclick=()=>$('dSheet').close();
$('dEdit').onclick=()=>{$('dSheet').close();openVisit(dayId)};

function render(){if(tab==='now')renderNow();else renderLog()}
