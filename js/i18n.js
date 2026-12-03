'use strict';
/* 내원일지 — 언어 (한국어 · English · 日本語)  ※ 셈셈과 같은 방식
   원칙: 한국어 문장이 그대로 열쇠. _t('한국어') → 고른 언어 문장(없으면 한국어 그대로).
   {0} {1} 자리에 값이 들어감. 언어를 바꾸면 저장하고 새로 고침(모든 글을 처음부터 다시 그림).
   저장: naewon.lang = ko | en | ja (없으면 폰 언어로 정함: 한국어→ko, 일본어→ja, 나머지→en)
   일본어는 원어민 검수 전 번역. */
const LANGS=['ko','en','ja'];
const LANG=(()=>{try{const v=localStorage.getItem('naewon.lang');if(LANGS.includes(v))return v}catch(_){}
 const n=String((navigator.languages&&navigator.languages[0])||navigator.language||'ko').toLowerCase();return n.startsWith('ko')?'ko':n.startsWith('ja')?'ja':'en'})();
const setLang=l=>{if(!LANGS.includes(l))return;try{localStorage.setItem('naewon.lang',l)}catch(_){}if(l!==LANG)location.reload()};
/* [영어, 일본어] */
const TR={
/* 머리·탭·공통 */
'나날':['Nanal','ナナル'],'관리':['Settings','設定'],'화면':['View','画面'],'지금':['Now','いま'],'기록':['Log','記録'],
'메모':['Note','メモ'],'내원 추가':['Add visit','通院を追加'],'닫기':['Close','閉じる'],'저장':['Save','保存'],'지우기':['Delete','削除'],'추가':['Add','追加'],
'날짜':['Date','日付'],'내용':['Note','内容'],'약':['Meds','薬'],
/* 지금 탭 */
'다음 진료':['Next visit','次回の診察'],'다음 진료 때 말할 것':['Something to bring up next visit','次の診察で伝えること'],'말할 것 추가':['Add item','項目を追加'],
'지금 먹는 약':['Current meds','服用中の薬'],'오늘':['today','今日'],'{0}일 남음':['in {0} days','あと{0}日'],'{0}일 지남':['{0} days ago','{0}日経過'],'예약 없음':['No appointment','予約なし'],
'진료 때 물어볼 것, 말하고 싶은 것':['Jot down questions or things to tell your doctor.','診察で聞きたいこと、伝えたいことを書いておきましょう。'],
'첫 내원을 추가하면 지금 먹는 약 표시':['Add your first visit to see your current meds here.','最初の通院を追加すると、ここに服用中の薬が表示されます。'],
'{0} 기준':['as of {0}','{0} 時点'],'기록된 약 없음':['No meds recorded.','記録された薬はありません。'],'빼기':['Remove','外す'],
/* 기록 탭 */
'1년 보기':['Year view','1年表示'],'목록 보기':['List view','リスト表示'],'이전 해':['Previous year','前の年'],'다음 해':['Next year','次の年'],
'점을 누르면 목록의 그 날짜로 이동':['Tap a dot to jump to that date in the list.','点を押すとリストのその日付に移動します。'],
'검정 점 내원 · 빈 점 메모 · 점선 예약':['Filled: visit · Hollow: note · Dashed: appointment','黒い点: 通院 · 白い点: メモ · 点線: 予約'],
'아직 내원 기록 없음':['Log your first visit','最初の通院を記録しましょう'],
'아래 "내원 추가"로 날짜·이야기한 것·약을 적으면':['Tap "Add visit" below to log the date, what you discussed and your meds.','下の「通院を追加」で日付・話したこと・薬を記録すると、'],
'다음 내원부터 바뀐 약 표시':['From then on, changes are marked.','次回から変わった薬が表示されます。'],
'아직 기록 없음':['Nothing logged yet.','まだ記録がありません。'],'이 해 기록 없음':['Nothing logged this year.','この年の記録はありません。'],
'{0} 예약':['{0} appt.','{0} 予約'],'{0} 메모':['{0} note','{0} メモ'],'{0} 내원':['{0} visit','{0} 通院'],
'말할 것':['To bring up','伝えること'],'그대로':['same','そのまま'],'변화 없음':['No change','変化なし'],
'새로':['new','新規'],'증량':['increased','増量'],'감량':['decreased','減量'],'바뀜':['changed','変更'],'중단':['stopped','中止'],'전 {0}':['was {0}','前 {0}'],
/* 그날 약 창 */
'{0} 먹는 약':['Meds on {0}','{0}の薬'],'이날 기록된 약 없음':['No meds recorded for this day.','この日に記録された薬はありません。'],'다음 예약 {0}':['Next appointment {0}','次回の予約 {0}'],'시간':['Time','時間'],'선택 사항':['optional','空欄でもOK'],'다음 예약 시간':['Next appointment time','次回の予約時間'],'이 내원 고치기':['Edit this visit','この通院を編集'],
/* 내원 입력 */
'내원 고치기':['Edit visit','通院を編集'],'이야기한 것':['What you discussed','話したこと'],'진료 때 이야기한 것':['What you talked about with your doctor','診察で話したこと'],
'지난번과 같음':['Same as last time','前回と同じ'],'+ 새 약 추가':['+ Add new med','+ 新しい薬を追加'],'다음 예약':['Next appointment','次回の予約'],
'약 이름':['Med name','薬の名前'],'용량':['Dose','用量'],'새 약 이름':['New med name','新しい薬の名前'],'새 약 용량':['New med dose','新しい薬の用量'],'이 줄 빼기':['Remove this row','この行を外す'],'{0} 용량':['{0} dose','{0}の用量'],
'중단 취소':['Undo stop','中止を取り消す'],'날짜 선택 필요':['Please pick a date.','日付を選んでください。'],'새 약 이름 입력 필요':['Please enter the new med name.','新しい薬の名前を入力してください。'],
'"{0}" 중복 · 하나만 남기기':['"{0}" is listed twice. Please keep just one.','「{0}」が2回あります。1つだけ残してください。'],
'한 번 더 누르면 삭제':['Tap again to delete','もう一度押すと削除します'],
/* 메모·약 메모 */
'메모 고치기':['Edit note','メモを編集'],'약이나 진료에 대한 생각, 다음에 물어볼 것':['Thoughts on meds or treatment, things to ask next time','薬や診察について思ったこと、次に聞きたいこと'],
'내용을 적어 주세요.':['Please write something.','内容を入力してください。'],'이 약에 대한 메모':['Note about this med','この薬についてのメモ'],'먹고 나서 느낀 것':['How it felt after taking it','飲んだあとに感じたこと'],
'약 이름이 같으면 용량이 바뀌어도 메모 유지':['The note stays with the med name, even if the dose changes.','薬の名前が同じなら、用量が変わってもメモは引き継がれます。'],'메모 지우기':['Delete note','メモを削除'],
/* 관리 */
'언어':['Language','言語'],'백업 · 다른 기기로 옮기기':['Backup · Move to another device','バックアップ · 別の端末へ移す'],
'기록은 내 기기에만 저장.':['Your log is saved only on this device.','記録はこの端末にだけ保存されます。'],'내보내 두면 불러올 수 있어요.':['Export it so you can load it again later.','書き出しておけば、あとで読み込めます。'],
'내보내기':['Export','書き出し'],'가져오기':['Import','読み込み'],'합치기':['Merge','統合'],'바꾸기':['Replace','置き換え'],
'합치기: 지금 기록에 없는 것만 추가 · 바꾸기: 지금 기록을 지우고 파일 내용으로 교체':['Merge adds only what’s missing. Replace clears your log and uses the file instead.','統合は今の記録にないものだけ追加し、置き換えは今の記録を消してファイルに置き換えます。'],
'텍스트로 정리':['Export as text','テキストで整理'],'메모 앱·노션·메일 등에 붙여 넣기 좋은 글로 내보내요.':['A plain-text summary to paste into notes, Notion, email and more.','メモアプリ・Notion・メールなどに貼りやすいテキストで書き出します。'],
'텍스트 파일':['Text file','テキストファイル'],'복사':['Copy','コピー'],'복사됨':['Copied','コピーしました'],'복사 불가 · 텍스트 파일로 받기':['Copy is blocked here. Please use Text file.','ここではコピーできません。テキストファイルを使ってください。'],
'데이터':['Data','データ'],'모두 지우기':['Delete everything','すべて削除'],'내원 · 메모 · 약 메모 · 말할 것 전부 삭제':['Deletes all visits, notes, med notes and items to bring up','通院・メモ・薬メモ・伝えることをすべて削除します'],
'내원 {0}개 · 메모 {1}개 · 약 메모 {2}개 · 말할 것 {3}개':['{0} visits · {1} notes · {2} med notes · {3} items','通院 {0}件 · メモ {1}件 · 薬メモ {2}件 · 伝えること {3}件'],
'{0} 저장됨':['{0} saved','{0} を保存しました'],'이 화면에서는 파일 저장 불가 · 배포된 앱에서 다시 시도':['Saving files is blocked here. Please try again in the installed app.','この画面ではファイルを保存できません。公開版のアプリでもう一度お試しください。'],
'{0} · 내원 {1}개 · 메모 {2}개':['{0} · {1} visits · {2} notes','{0} · 通院 {1}件 · メモ {2}件'],
'백업 파일 아님 · 내보내기로 만든 .json 파일 선택':['That’s not a backup file. Please pick a .json file made with Export.','バックアップファイルではありません。書き出しで作った .json ファイルを選んでください。'],
' · 합침':[' · Merged',' · 統合しました'],' · 바꿈':[' · Replaced',' · 置き換えました'],'한 번 더 누르면 바꿈':['Tap again to replace','もう一度押すと置き換えます'],'한 번 더 누르면 전부 삭제':['Tap again to delete everything','もう一度押すとすべて削除します'],
'나날-백업':['nanal-backup','ナナル-バックアップ'],'나날-정리':['nanal-log','ナナル-記録'],
/* 처음 안내 */
'나날 쓰기 전에':['Before you start','はじめる前に'],'홈 화면에 추가하기':['Add it to your Home Screen','ホーム画面に追加してください'],
'아이폰: 사파리 공유 → 홈 화면에 추가':['iPhone: Safari Share → Add to Home Screen','iPhone: Safariの共有 → ホーム画面に追加'],
'안드로이드: 크롬 메뉴(⋮) → 홈 화면에 추가':['Android: Chrome menu (⋮) → Add to Home screen','Android: Chromeメニュー(⋮) → ホーム画面に追加'],
'브라우저에서만 쓰면 기록이 지워질 수 있음':['If you only use it in the browser, your log may be cleared.','ブラウザだけで使うと記録が消えることがあります。'],
'기록은 내 기기에만 저장':['Your log stays on this device','記録はこの端末にだけ保存されます'],'가입 없음 · 나만 볼 수 있음':['No sign-up. Only you can see it.','登録不要で、自分だけが見られます。'],
'가끔 백업하기':['Back up now and then','ときどきバックアップを'],'⚙︎ 관리 → 백업 파일 내보내기. 앱을 지우면 기록도 삭제됨.':['⚙︎ Settings → Export. Deleting the app deletes your log.','⚙︎ 設定 → 書き出し。アプリを消すと記録も消えます。'],
'진단·치료용 아님':['Not for diagnosis or treatment','診断・治療用ではありません'],'내가 보려고 적는 기록장':['It’s a personal log, just for you.','自分で見るための記録帳です。'],
'시작하기':['Get started','はじめる'],
/* 텍스트 정리(내보내기) */
'[지금 먹는 약] {0} 기준':['[Current meds] as of {0}','[服用中の薬] {0} 時点'],'[약 메모]':['[Med notes]','[薬メモ]'],'[다음 진료] {0}':['[Next visit] {0}','[次回の診察] {0}'],'[다음 진료]':['[Next visit]','[次回の診察]'],
'[기록]':['[Log]','[記録]'],'이야기: {0}':['Discussed: {0}','話したこと: {0}'],'약:':['Meds:','薬:'],'약: 지난번과 같음':['Meds: same as last time','薬: 前回と同じ'],'말할 것:':['To bring up:','伝えること:'],
'({0}, 전 {1})':['({0}, was {1})','({0}、前 {1})'],'내원':['Visit','通院'],
/* 상태 */
'아주 좋음':['Very good','とても良い'],'좋음':['Good','良い'],'보통':['Okay','ふつう'],'나쁨':['Bad','悪い'],'아주 나쁨':['Very bad','とても悪い'],
'상태':['Mood','状態'],'선택 사항':['optional','選ばなくてもOK'],'목록':['List','リスト'],'1년':['Year','1年'],'보기':['View','表示'],
'상태: {0}':['Mood: {0}','状態: {0}'],'{0} 상태':['Mood in {0}','{0}の状態'],'기록 없음':['No record','記録なし'],
'상태 선택 또는 내용 입력 필요':['Pick a mood or write something.','状態を選ぶか、内容を入力してください。'],
'아직 상태 기록 없음':['Start logging your mood','状態を記録してみましょう'],'메모나 내원 추가에서 상태를 고르면':['Pick a mood when adding a note or visit,','メモや通院の追加で状態を選ぶと、'],
'여기에 해마다 한 줄씩 쌓임':['and each year stacks up here as one row.','ここに1年ごとに1行ずつたまります。'],
'{0}에는 {1}쯤부터 "나쁨" 아래로 내려갔어요.':['In {0}, it dropped to "Bad" or below from around {1}.','{0}は{1}ごろから「悪い」以下になりました。'],
'해마다 {0}쯤부터 "나쁨" 아래로 내려갔어요.':['Each year, it dropped to "Bad" or below from around {0}.','毎年{0}ごろから「悪い」以下になりました。'],
'해마다 {0} 사이에 "나쁨" 아래로 내려갔어요.':['Each year, it dropped to "Bad" or below during {0}.','毎年{0}の間に「悪い」以下になりました。'],
'해마다 {0}~{1} 사이에 "나쁨" 아래로 내려갔어요.':['Each year, it dropped to "Bad" or below between {0} and {1}.','毎年{0}〜{1}の間に「悪い」以下になりました。'],
'평균이 가장 낮았던 달은 {0}이에요.':['The month with the lowest average was {0}.','平均がいちばん低かった月は{0}です。'],
'해마다 {0}쯤부터 저조했어요.':['Each year, things were low from around {0}.','毎年{0}ごろから落ち込んでいました。'],
'{0}에는 {1}쯤부터 저조했어요.':['In {0}, things were low from around {1}.','{0}は{1}ごろから落ち込んでいました。'],
'해마다 {0}쯤부터 저조했고, {1}쯤부터 나아졌어요.':['Each year, things were low from around {0} and got better from around {1}.','毎年{0}ごろから落ち込み、{1}ごろから良くなりました。'],
'{0}에는 {1}쯤부터 저조했고, {2}쯤부터 나아졌어요.':['In {0}, things were low from around {1} and got better from around {2}.','{0}は{1}ごろから落ち込み、{2}ごろから良くなりました。'],
'저조':['Low','落ち込み'],'나아짐':['Better','回復'],'저조한 동안 많았던 것':['Most common while low','落ち込んでいた間に多かったこと'],'{0}번':['{0}×','{0}回'],
'두드러진 것':['What stood out','目立ったこと'],'두드러진 것: {0}':['Stood out: {0}','目立ったこと: {0}'],
'잠':['Sleep','睡眠'],'식욕':['Appetite','食欲'],'기운':['Energy','気力'],'마음':['Mind','気持ち'],
'과수면':['Oversleeping','過眠'],'잠 못 잠':["Can't sleep",'眠れない'],'늘음':['Up','増えた'],'줄음':['Down','減った'],'없음':['Low','ない'],'불안':['Anxious','不安'],'짜증':['Irritable','イライラ'],'무기력':['Lethargic','無気力'],'들뜸':['Restless/high','高揚'],'우울':['Down','憂うつ'],
'식욕 늘음':['More appetite','食欲増加'],'식욕 줄음':['Less appetite','食欲低下'],'기운 없음':['Low energy','気力がない'],
'해마다 저조했던 때':['Low stretch, each year','毎年落ち込んだ時期'],'{0} 저조했던 때':['Low stretch in {0}','{0}に落ち込んだ時期'],'{0}부터':['from {0}','{0}から'],
'저조 시작':['Low began','落ち込み始め'],'▼ 저조 시작 · ▲ 나아짐':['▼ low began · ▲ better','▼ 落ち込み始め · ▲ 回復'],
'달을 누르면 해마다 그 달 모아 보기':['Tap a month to compare it across years','月をタップすると毎年のその月をまとめて見られます'],'시기별 컨디션':['Condition by season','時期ごとのコンディション'],'해마다 {0} 보기':['See {0} each year','毎年の{0}を見る'],'해마다 같은 달 · 색은 그 달 평균':['Same month each year · color = monthly average','毎年の同じ月 · 色はその月の平均'],
'해마다 같은 주 · 앞뒤 1주 포함':['Same week each year · ±1 week','毎年の同じ週 · 前後1週を含む'],'이 해는 상태 기록만 있음 · 상태 화면에서 확인':['Only moods were logged this year. See them in Mood.','この年は状態だけ記録しました。状態画面で見られます。'],
'지난 기록':['Past records','過去の記録'],'지난 상태 칠하기':['Paint past moods','過去の状態を塗る'],'앱을 쓰기 전 기분을 주마다 빠르게 칠해요':['Quickly paint how you felt, week by week, before using the app','アプリを使う前の気分を週ごとにすばやく塗ります'],
'칠할 상태':['Mood to paint','塗る状態'],'1주':['W1','1週'],'2주':['W2','2週'],'3주':['W3','3週'],'4주':['W4','4週'],'5주':['W5','5週'],
'색을 고르고 주를 누르거나 끌어서 칠하기 · 한 달에 한 칸만 칠해도 충분':['Pick a color, then tap or drag across weeks. One cell per month is enough.','色を選んで、週をタップかなぞって塗ります。月に1マスだけでも大丈夫です。'],
'저장하고 하나 더':['Save & add another','保存してもう一件'],'{0} 저장됨 · 날짜를 바꿔서 이어 적기':['Saved {0} · change the date to add the next one','{0}を保存しました · 日付を変えて続けて入力できます'],
'기록 옮기기':['Move records','記録の移動'],'백업 파일 내보내기':['Export backup file','バックアップを書き出す'],'다른 기기로 옮기기 · 보관용':['Move to another device or keep a copy','別の端末に移したり保管したりします'],
'백업 파일 가져오기':['Import backup file','バックアップを読み込む'],'내보낸 파일 불러오기':['Load a file you exported','書き出したファイルを読み込みます'],
'다른 앱에 붙여 넣을 글로 정리':['Turn your records into text to paste into other apps','記録を文章にまとめて他のアプリに貼り付けます'],
'앱 쓰기 전 기분을 주 단위로':['Paint how you felt each week before using the app','アプリを使う前の気分を週ごとに塗ります'],'설정':['Settings','設定'],'데이터':['Data','データ'],
'빼기':['Remove','外す'],'되돌리기':['Undo','元に戻す'],'새 약':['New med','新しい薬'],'지난 내원 {0} 기준':['Based on visit {0}','{0}の通院をもとに'],
'용량 칸을 눌러 바로 고치기 · 아무것도 안 바꾸면 지난번과 같음으로 저장':['Tap a dose to edit · save without changes to keep it the same as last time','用量をタップして直接修正 · 何も変えなければ前回と同じとして保存'],
'달을 눌러 해마다 비교':['Tap a month to compare years','月をタップして年ごとに比較'],'{0}주':['W{0}','{0}週'],'많았던':['Often','多かった'],'바뀐 약 없음':['No med changes','薬の変更なし'],'기록 {0}개 보기':['Show {0} entries','記録{0}件を見る'],'접기':['Hide','閉じる'],
'[달별 상태]':['[Mood by month]','[月ごとの状態]'],'전체 기록':['Full record','全記録'],'모든 기록을 빠짐없이 · 보관용':['Everything, nothing left out · for keeping','すべての記録を漏れなく · 保管用'],'진료용 요약':['Summary for your doctor','診察用まとめ'],
'약 변화 · 달별 상태 · 물어볼 것 · 메모 글은 빠짐':['Med changes · mood by month · questions · notes left out','薬の変化 · 月ごとの状態 · 聞くこと · メモ本文は除外'],
'나날 · 진료용 요약':['Nanal · Summary for doctor','ナナル · 診察用まとめ'],'내원 {0}회 · {1} ~ {2}':['{0} visits · {1} – {2}','通院{0}回 · {1}〜{2}'],'[약 변화]':['[Med changes]','[薬の変化]'],'시작':['started','開始'],
'이유·이야기: {0}':['Discussed: {0}','話したこと: {0}'],'[이번에 물어볼 것]':['[To ask this time]','[今回聞くこと]'],'* 본인이 기록한 내용으로, 진단·치료 기록이 아님':['* Self-recorded; not a medical record','* 本人の記録であり、診断・治療の記録ではありません'],
'다음 예약: {0}':['Next appointment: {0}','次回の予約: {0}'],'나날-전체기록':['nanal-full','ナナル-全記録'],'나날-진료용':['nanal-doctor','ナナル-診察用'],
'[지금 먹는 약]  {0} 기준':['[Current meds]  as of {0}','[今飲んでいる薬]  {0}時点'],'[약 변화]  최근부터':['[Med changes]  newest first','[薬の変化]  新しい順'],'시작: {0}':['Started: {0}','開始: {0}'],'{0} 중단':['{0} stopped','{0} 中止'],'{0} 새로':['{0} new','{0} 新規'],
'최근 1년':['Last 1 year','直近1年'],'최근 3년':['Last 3 years','直近3年'],'전체':['All','すべて'],'최근 {0}년':['Last {0} year(s)','直近{0}年'],'기간':['Period','期間'],'기간 안 내원 없음':['No visits in this period','期間内の通院なし'],
'올해':['This year','今年'],
'처음 안내 다시 보기':['Show the intro again','はじめの案内をもう一度見る'],
'이 시기 기록 없음':['No records for this time.','この時期の記録はありません。'],
'첫 내원':['First visit','初回の通院'],'약 그대로':['Meds unchanged','薬は変更なし'],
'아직 저조했던 기록 없음':['No low stretches recorded yet.','まだ落ち込んだ記録はありません。'],'{0} {1}':['{0} {1}','{0} {1}'],
'아직 "나쁨" 아래로 내려간 기록이 없어요.':['No records of "Bad" or below yet.','まだ「悪い」以下の記録はありません。'],
'한 주에 기록이 여러 개면 가장 나빴던 상태로 칠해요.':['If a week has several records, it shows the worst one.','1週間に複数の記録があれば、いちばん悪い状態で塗ります。'],
'기록이 없는 주는 앞 기록 색을 3주까지 이어 칠해요.':['Weeks without a record carry the previous color for up to 3 weeks.','記録のない週は、前の記録の色を3週まで続けて塗ります。'],
};
const _t=(s,...a)=>{const r=LANG==='ko'?s:((TR[s]||[])[LANG==='en'?0:1]??s);return a.length?r.replace(/\{(\d)\}/g,(_,i)=>a[i]):r};
/* 날짜 글씨 */
const WDS={ko:['일','월','화','수','목','금','토'],en:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],ja:['日','月','火','水','木','金','土']}[LANG];
const MONL_EN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const D_={
 ym:(y,m)=>LANG==='en'?`${MONL_EN[m]} ${y}`:LANG==='ja'?`${y}年${m+1}月`:`${y}년 ${m+1}월`,   /* 2026년 11월 */
 y:y=>LANG==='en'?String(y):LANG==='ja'?`${y}年`:`${y}년`,
 md:s=>{const d=pd(s);return LANG==='en'?`${MONL_EN[d.getMonth()].slice(0,3)} ${d.getDate()}`:LANG==='ja'?`${d.getMonth()+1}月${d.getDate()}日`:`${d.getMonth()+1}월 ${d.getDate()}일`},
 /* 시간: 오후 3:00 / 3:00 PM / 15:00 */
 tm:t=>{if(!t)return '';const [h,m]=t.split(':').map(Number);if(LANG==='ja')return t;const h12=h%12||12;
  return LANG==='en'?`${h12}:${p2(m)} ${h<12?'AM':'PM'}`:`${h<12?'오전':'오후'} ${h12}:${p2(m)}`},
 /* 10월 초 / 중순 / 하순 */
 part:(m,d)=>{const k=d<=10?0:d<=20?1:2;return LANG==='en'?`${['early','mid','late'][k]} ${MONL_EN[m]}`:LANG==='ja'?`${m+1}月${['上旬','中旬','下旬'][k]}`:`${m+1}월 ${['초','중순','하순'][k]}`},
 m:m=>LANG==='en'?MONL_EN[m]:LANG==='ja'?`${m+1}月`:`${m+1}월`,
 /* 그 달 몇째 주: 10월 둘째 주 / 2nd week of October / 10月第2週 */
 /* 같은 달 안의 두 주: 10월 둘째~넷째 주 (달이 다르면 '10월 넷째 주~11월 첫째 주') */
 wkr:(a,b)=>{const da=pd(a),db=pd(b),m=da.getMonth(),wa=Math.min(4,Math.ceil(da.getDate()/7)-1),wb=Math.min(4,Math.ceil(db.getDate()/7)-1);
  if(m!==db.getMonth())return null;const K=['첫째','둘째','셋째','넷째','다섯째'],E=['1st','2nd','3rd','4th','5th'];
  return LANG==='en'?`the ${E[wa]}–${E[wb]} weeks of ${MONL_EN[m]}`:LANG==='ja'?`${m+1}月第${wa+1}〜${wb+1}週`:`${m+1}월 ${K[wa]}~${K[wb]} 주`},
 wk:s=>{const d=pd(s),m=d.getMonth(),w=Math.min(4,Math.ceil(d.getDate()/7)-1);
  return LANG==='en'?`the ${['1st','2nd','3rd','4th','5th'][w]} week of ${MONL_EN[m]}`:LANG==='ja'?`${m+1}月第${w+1}週`:`${m+1}월 ${['첫째','둘째','셋째','넷째','다섯째'][w]} 주`},
};
/* index.html에 적힌 한국어(글·placeholder·aria-label·title)를 한 번에 바꿈 */
function applyLang(root){if(LANG==='ko')return;document.documentElement.lang=LANG;
 const w=document.createTreeWalker(root||document.body,NodeFilter.SHOW_TEXT);let n;
 while((n=w.nextNode())){const s=n.nodeValue,k=s.trim();if(k&&TR[k])n.nodeValue=s.replace(k,_t(k))}
 (root||document).querySelectorAll('[placeholder],[aria-label],[title]').forEach(el=>['placeholder','aria-label','title'].forEach(a=>{const v=el.getAttribute(a);if(v&&TR[v])el.setAttribute(a,_t(v))}));
 if(TR[document.title])document.title=_t(document.title)}
