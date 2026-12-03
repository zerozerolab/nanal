'use strict';
/* 내원일지 — 시작 */
applyLang();
/* 일본어는 한자·가나를 일본 글꼴로(한국 글꼴로 나오면 한자 모양이 다름) */
if(LANG==='ja')document.documentElement.style.setProperty('--font','"Pretendard Variable","Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",system-ui,sans-serif');
/* 아래 창(sheet)은 열린 순간의 높이로 고정: 새 약 추가·펼치기 등으로 내용이 바뀌어도 창 크기가 출렁이지 않고 안에서만 스크롤 */
document.querySelectorAll('dialog.sheet').forEach(d=>{
 const open=d.showModal.bind(d);
 d.showModal=()=>{d.style.height='';open();requestAnimationFrame(()=>{d.style.height=Math.ceil(d.getBoundingClientRect().height)+'px'})};
 d.addEventListener('close',()=>{d.style.height=''});
});
setTab(tab);
/* 처음 여는 사람: 언어 고르기 + 안내 */
try{if(!localStorage.getItem('naewon.intro'))setTimeout(()=>$('introSheet').showModal(),300)}catch(_){}
/* 날짜가 바뀌면(자정 넘김) 남은 날 등을 다시 그림 */
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
/* 오프라인 캐시: 깃헙 페이지(https)에서만 등록 */
if('serviceWorker' in navigator&&location.protocol==='https:'&&location.hostname.endsWith('github.io'))navigator.serviceWorker.register('sw.js').catch(()=>{});
