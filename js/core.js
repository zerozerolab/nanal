'use strict';
/* =========================================================
   나날(병원 내원·약 기록) — 데이터 · 저장 · 약 비교 · 공통 도구
   저장: 이 기기 브라우저(localStorage)에만. 서버·외부 연결 없음.
     naewon.v1  내원·메모·약 메모

   파일 지도 (index.html이 이 순서로 불러옴, 모두 같은 전역 공간)
     js/core.js    데이터·저장·약 비교·공통 도구
     js/views.js   그리기: 지금 탭(다음 진료·말할 것·지금 먹는 약), 기록 탭(달별 타임라인·1년 ㄹ자), 그날 약 창
     js/edit.js    입력 창: 내원(약 칩), 메모, 약 메모
     js/manage.js  관리 창: 백업, 모두 지우기
     js/main.js    시작(처음 그리기, 오프라인 캐시 등록)

   데이터 모양
     visits   [{id, date:'YYYY-MM-DD', talk, mood, next:'YYYY-MM-DD'|'', nextT:'HH:MM'|'', meds:[{name,dose}] | null, said:[{text,done}], ts}]
              meds가 null이면 "지난번과 같음" → 바로 앞 내원의 약을 그대로 씀
              said: 이 내원 때 들고 간 "말할 것"(체크한 것·못 한 것)
     says     [{id, text, done, ts}]           다음 진료 때 말할 것. 새 내원(가장 최근)을 추가하면 said로 옮겨 붙고,
                                              체크한 것은 빠지고 못 한 것은 그대로 남음
     notes    [{id, date, text, mood, ts}]    아무 때 메모(타임라인의 빈 점). 상태만 있고 글은 비어도 됨
     q        1 = '지난 상태 칠하기'로 칠한 상태(메모 글 없음, 그 주 가운데 날짜)
     sym      ['sh','el',...] 두드러진 것. 줄(잠·식욕·기운·마음)마다 하나만: sh 과수면/sl 잠 못 잠, fh 식욕 늘음/fl 식욕 줄음, el 기운 없음/eh 들뜸, ma 불안/mi 짜증/mn 무기력/mu 우울(마음만 여러 개)
     mood     0 없음 · 1 아주 좋음 · 2 좋음 · 3 보통 · 4 나쁨 · 5 아주 나쁨 (내원·메모 둘 다, 고르지 않아도 됨)
     medNotes {'약 이름(소문자)': '메모'}      약별 메모. 이름이 같으면 용량이 바뀌어도 따라감
   ========================================================= */
const KEY='naewon.v1';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`;
const pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>ymd(new Date());
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const WD=WDS;   /* 요일 글자는 js/i18n.js(언어별) */
/* 날짜 글씨: 올해면 11.30 (월), 다른 해면 2025.11.30 (월) */
const dTxt=s=>{const d=pd(s),y=d.getFullYear()===new Date().getFullYear()?'':d.getFullYear()+'.';return `${y}${d.getMonth()+1}.${p2(d.getDate())} (${WD[d.getDay()]})`};
const dShort=s=>{const d=pd(s);return `${d.getMonth()+1}.${p2(d.getDate())}`};
const isDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);

let visits=[],notes=[],medNotes={},says=[];

/* 불러오기 검사: 이상한 값은 버리고 모양을 맞춤 (백업 가져오기에도 씀) */
const cleanMood=x=>{const n=+x;return n>=1&&n<=5&&Number.isInteger(n)?n:0};
/* 두드러진 것: [줄 이름, [[코드, 칸 이름, 셀 때 이름]...], 여러 개 고르기(1)] — 잠·식욕·기운은 하나만, 마음은 여러 개 */
const SYM=[['잠',[['sh','과수면','과수면'],['sl','잠 못 잠','잠 못 잠']]],['식욕',[['fh','늘음','식욕 늘음'],['fl','줄음','식욕 줄음']]],['기운',[['el','없음','기운 없음'],['eh','들뜸','들뜸']]],['마음',[['ma','불안','불안'],['mi','짜증','짜증'],['mn','무기력','무기력'],['mu','우울','우울']],1]];
const SYM_ROW={},SYM_NAME={};SYM.forEach(([r,cs],i)=>cs.forEach(([c,,n])=>{SYM_ROW[c]=i;SYM_NAME[c]=n}));
const cleanSym=a=>{const out=[],used=new Set();(Array.isArray(a)?a:[]).forEach(c=>{if(!(c in SYM_ROW)||out.includes(c))return;const r=SYM_ROW[c],multi=SYM[r][2];if(multi||!used.has(r)){used.add(r);out.push(c)}});return out};
const cleanMed=m=>m&&typeof m.name==='string'&&m.name.trim()?{name:m.name.trim().slice(0,60),dose:String(m.dose||'').trim().slice(0,40)}:null;
function cleanAll(o){
 o=o||{};
 const vs=(Array.isArray(o.visits)?o.visits:[]).filter(v=>v&&isDate(v.date)).map(v=>({
  id:String(v.id||uid()),date:v.date,talk:String(v.talk||'').slice(0,2000),mood:cleanMood(v.mood),sym:cleanSym(v.sym),next:isDate(v.next)?v.next:'',nextT:isDate(v.next)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v.nextT||'')?v.nextT:'',
  meds:v.meds===null?null:(Array.isArray(v.meds)?v.meds.map(cleanMed).filter(Boolean):[]),
  said:(Array.isArray(v.said)?v.said:[]).filter(x=>x&&typeof x.text==='string'&&x.text.trim()).map(x=>({text:x.text.trim().slice(0,300),done:!!x.done})),ts:+v.ts||0}));
 const ss=(Array.isArray(o.says)?o.says:[]).filter(x=>x&&typeof x.text==='string'&&x.text.trim()).map(x=>({id:String(x.id||uid()),text:x.text.trim().slice(0,300),done:!!x.done,ts:+x.ts||0}));
 const ns=(Array.isArray(o.notes)?o.notes:[]).filter(n=>n&&isDate(n.date)&&typeof n.text==='string'&&(n.text.trim()||cleanMood(n.mood)||cleanSym(n.sym).length)).map(n=>({id:String(n.id||uid()),date:n.date,text:n.text.slice(0,2000),mood:cleanMood(n.mood),sym:cleanSym(n.sym),...(n.q?{q:1}:{}),ts:+n.ts||0}));
 const mn={};if(o.medNotes&&typeof o.medNotes==='object')Object.keys(o.medNotes).forEach(k=>{const t=String(o.medNotes[k]||'').trim();if(t)mn[k]=t.slice(0,500)});
 return{visits:vs,notes:ns,medNotes:mn,says:ss};
}
try{const raw=localStorage.getItem(KEY);if(raw){const c=cleanAll(JSON.parse(raw));visits=c.visits;notes=c.notes;medNotes=c.medNotes;says=c.says}}catch(_){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({visits,notes,medNotes,says}))}catch(_){}};

/* ---------- 약 ---------- */
const mkey=name=>name.trim().toLowerCase().replace(/\s+/g,' ');
const sameDose=(a,b)=>a.trim().replace(/\s+/g,' ').toLowerCase()===b.trim().replace(/\s+/g,' ').toLowerCase();
/* 용량 앞쪽 숫자와 단위: "100mg" → {n:100,u:'mg'}, "1.5정 아침" → {n:1.5,u:'정'} */
const parseDose=s=>{const m=String(s).match(/(\d+(?:[.,]\d+)?)\s*([a-zA-Zμµ㎎㎍가-힣]*)/);return m?{n:parseFloat(m[1].replace(',','.')),u:m[2].toLowerCase()}:null};

/* 시간 순서(오래된 것 먼저). 같은 날이면 먼저 적은 것 먼저 */
const byTime=(a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.ts||0)-(b.ts||0);
const sortedVisits=()=>[...visits].sort(byTime);

/* 내원마다 실제로 먹는 약 목록. null(지난번과 같음)은 바로 앞 내원 것을 씀 */
function resolvedMap(){const out=new Map();let last=[];sortedVisits().forEach(v=>{const list=v.meds===null?last:v.meds;out.set(v.id,list);last=list});return out}
/* 어떤 날짜(와 고치는 중인 내원) 바로 앞 내원의 약. 앞 내원이 없으면 null */
function prevMedsFor(date,editId,editTs){
 const rm=resolvedMap();let prev=null;
 sortedVisits().forEach(v=>{if(v.id===editId)return;const before=v.date<date||(v.date===date&&(editId?(v.ts||0)<(editTs||0):true));if(before)prev=v});
 return prev?rm.get(prev.id):null;
}

/* 지난번과 비교. kind: new 새로 / up 증량 / down 감량 / chg 숫자로 비교 못 하는 변화 / stop 중단 */
function diffMeds(prev,cur){
 const out=[],pm=new Map(prev.map(m=>[mkey(m.name),m]));
 cur.forEach(m=>{const p=pm.get(mkey(m.name));
  if(!p){out.push({name:m.name,dose:m.dose,kind:'new'});return}
  pm.delete(mkey(m.name));
  if(sameDose(p.dose,m.dose))return;
  const a=parseDose(p.dose),b=parseDose(m.dose);
  const kind=a&&b&&a.u===b.u&&a.n!==b.n?(b.n>a.n?'up':'down'):'chg';
  out.push({name:m.name,dose:m.dose,prev:p.dose,kind})});
 pm.forEach(p=>out.push({name:p.name,dose:p.dose,kind:'stop'}));
 return out;
}

/* 다음 진료: 가장 최근 내원에 적은 다음 예약 */
const nextVisit=()=>{const vs=sortedVisits();return vs.length?vs[vs.length-1].next:''};
/* 다음 예약 시간('HH:MM' 또는 '') */
const nextTime=()=>{const vs=sortedVisits();return vs.length&&vs[vs.length-1].next?vs[vs.length-1].nextT||'':''};
const daysTo=s=>Math.round((pd(s)-pd(today()))/864e5);
