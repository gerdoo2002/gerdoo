/* Server-verified owner dashboard. No private user content or direct database access. */
(() => {
'use strict';
const labels={
 fa:{title:'مدیریت گردو',open:'داشبورد مدیریت',users:'کاربران',reviews:'نظرات عمومی',memories:'خاطرات عمومی',comments:'نظرات خاطرات',loading:'در حال دریافت اطلاعات…',denied:'این بخش فقط برای مالک گردو در دسترس است.',failed:'دریافت اطلاعات ممکن نشد. دوباره تلاش کن.',retry:'تلاش دوباره',empty:'موردی ثبت نشده است.',name:'نام کاربری',registered:'تاریخ ثبت‌نام',totalReviews:'تعداد رأی‌ها',publicReviews:'نظرات عمومی',publicMemories:'خاطرات عمومی',publicComments:'کامنت‌ها',remove:'حذف از نمایش عمومی',confirm:'این محتوا از نمایش عمومی حذف می‌شود. اطلاعات خصوصی کاربر و امتیاز ثبت‌شده‌ی مکان دست‌نخورده می‌ماند. مطمئنی؟',prev:'قبلی',next:'بعدی',removed:'محتوا از نمایش عمومی حذف شد.',notFound:'این محتوا دیگر در دسترس نیست.',updated:'بروزرسانی',yazd:'یزد',ahvaz:'اهواز',moderation:'فقط محتوای عمومی قابل مدیریت است؛ رمز، ایمیل، اطلاعات شخصی و متن خصوصی نمایش داده نمی‌شوند.',pros:'نکات مثبت',cons:'نکات منفی'},
 en:{title:'Gerdoo administration',open:'Admin dashboard',users:'Users',reviews:'Public reviews',memories:'Public memories',comments:'Memory comments',loading:'Loading…',denied:'This area is available to the Gerdoo owner only.',failed:'Could not load data. Try again.',retry:'Retry',empty:'Nothing to display.',name:'Username',registered:'Registered',totalReviews:'Votes',publicReviews:'Public reviews',publicMemories:'Public memories',publicComments:'Comments',remove:'Remove from public view',confirm:'This content will be removed from public view. Private user content and the place rating will remain unchanged. Continue?',prev:'Previous',next:'Next',removed:'Removed from public view.',notFound:'The content is no longer available.',updated:'Refresh',yazd:'Yazd',ahvaz:'Ahvaz',moderation:'Only public content can be managed. Passwords, emails, private details and private text are never shown.',pros:'Pros',cons:'Cons'},
 ar:{title:'إدارة گردو',open:'لوحة الإدارة',users:'المستخدمون',reviews:'المراجعات العامة',memories:'الذكريات العامة',comments:'تعليقات الذكريات',loading:'جارٍ التحميل…',denied:'هذه اللوحة متاحة لمالك گردو فقط.',failed:'تعذر تحميل البيانات. حاول مجدداً.',retry:'إعادة المحاولة',empty:'لا توجد عناصر.',name:'اسم المستخدم',registered:'تاريخ التسجيل',totalReviews:'عدد التقييمات',publicReviews:'المراجعات العامة',publicMemories:'الذكريات العامة',publicComments:'التعليقات',remove:'حذف من العرض العام',confirm:'سيزال هذا المحتوى من العرض العام. ستبقى البيانات الخاصة وتقييم المكان كما هي. هل أنت متأكد؟',prev:'السابق',next:'التالي',removed:'أزيل المحتوى من العرض العام.',notFound:'المحتوى لم يعد متاحاً.',updated:'تحديث',yazd:'يزد',ahvaz:'الأهواز',moderation:'تدار فقط المحتويات العامة. لا تظهر كلمات المرور أو البريد أو البيانات والنصوص الخاصة.',pros:'الإيجابيات',cons:'السلبيات'}
};
const trafficLabels={
fa:{analytics:'آمار بازدید',visits:'ورودها (تقریبی)',views:'بازدید صفحات',daily:'روند روزانه بازدید',sources:'مسیر ورود',pages:'صفحات محبوب',cities:'شهرهای پربازدید',languages:'زبان صفحه',days:'روز',note:'از زمان فعال‌سازی آمار؛ ورودها تخمین تعداد نشست‌های مرورگرند، نه تعداد افراد یکتا. بازدیدهای مسدودشده یا آفلاین ثبت نمی‌شوند.',privacy:'هیچ شناسه کاربری، محتوای شخصی، نشانی کامل یا IP در جدول آمار ذخیره نمی‌شود.',direct:'مستقیم / نامشخص',google:'گوگل',other_search:'سایر موتورهای جست‌وجو',instagram:'اینستاگرام',telegram:'تلگرام',social:'سایر شبکه‌های اجتماعی',referral:'لینک سایر سایت‌ها',internal:'لینک داخلی / نامشخص',none:'نامشخص',language:'انتخاب زبان',entry:'ورود یا مهمان',city:'انتخاب شهر',home:'خانه',explore_all:'کشف شهر: همه',explore_history:'تاریخ و فرهنگ',explore_nature:'طبیعت و قدم‌زدن',explore_food:'شکم‌گردی',explore_shopping:'سوغات و بازار',explore_hidden:'کمتر دیده‌شده',search:'جست‌وجو',place:'جزئیات مکان',planner:'سفرم',saved:'علاقه‌مندی‌ها',passport:'پاسپورت',more:'حساب کاربری',stories:'خاطرات',season:'سفرهای فصلی',services:'خدمات',city_guide:'راهنمای شهر (گوگل)',place_guide:'راهنمای مکان (گوگل)',yazd:'یزد',ahvaz:'اهواز',isfahan:'اصفهان',fa:'فارسی',en:'انگلیسی',ar:'عربی'},
en:{analytics:'Traffic',visits:'Estimated sessions',views:'Page views',daily:'Daily page views',sources:'Entry sources',pages:'Popular pages',cities:'Popular cities',languages:'Page languages',days:'days',note:'Since activation. Sessions are approximate browser visits, not unique people. Blocked and offline views are not counted.',privacy:'No account ID, personal content, full URL or IP is stored in the analytics table.',direct:'Direct / unknown',google:'Google',other_search:'Other search',instagram:'Instagram',telegram:'Telegram',social:'Other social',referral:'Other websites',internal:'Internal / unknown',none:'Unknown',language:'Language selection',entry:'Login or guest',city:'City selection',home:'Home',explore_all:'Explore: all',explore_history:'History & culture',explore_nature:'Nature',explore_food:'Local food',explore_shopping:'Markets & crafts',explore_hidden:'Hidden gems',search:'Search',place:'Place details',planner:'My trip',saved:'Favorites',passport:'Passport',more:'Account',stories:'Memories',season:'Seasonal trips',services:'Services',city_guide:'City guide (search)',place_guide:'Place guide (search)',yazd:'Yazd',ahvaz:'Ahvaz',isfahan:'Isfahan',fa:'Persian',en:'English',ar:'Arabic'},
ar:{analytics:'إحصاءات الزيارات',visits:'جلسات تقديرية',views:'مشاهدات الصفحات',daily:'المشاهدات اليومية',sources:'مصادر الزيارات',pages:'الصفحات الأكثر مشاهدة',cities:'المدن الأكثر مشاهدة',languages:'لغة الصفحة',days:'أيام',note:'من تاريخ التفعيل. الجلسات تقديرية وليست عدد أشخاص فريدين. لا تُحتسب المشاهدات المحجوبة أو دون اتصال.',privacy:'لا تُخزن هوية الحساب أو المحتويات الخاصة أو الرابط الكامل أو IP في جدول الإحصاءات.',direct:'مباشر / غير معروف',google:'غوغل',other_search:'محركات البحث الأخرى',instagram:'إنستغرام',telegram:'تلغرام',social:'شبكات أخرى',referral:'مواقع أخرى',internal:'داخلي / غير معروف',none:'غير معروف',language:'اختيار اللغة',entry:'الدخول أو ضيف',city:'اختيار المدينة',home:'الرئيسية',explore_all:'استكشاف الكل',explore_history:'التاريخ والثقافة',explore_nature:'الطبيعة',explore_food:'الطعام المحلي',explore_shopping:'الأسواق والحرف',explore_hidden:'أماكن خفية',search:'البحث',place:'تفاصيل المكان',planner:'رحلتي',saved:'المفضلة',passport:'جواز السفر',more:'الحساب',stories:'الذكريات',season:'رحلات موسمية',services:'الخدمات',city_guide:'دليل المدينة (بحث)',place_guide:'دليل المكان (بحث)',yazd:'يزد',ahvaz:'الأهواز',isfahan:'أصفهان',fa:'الفارسية',en:'الإنجليزية',ar:'العربية'}
};
Object.assign(trafficLabels.fa,{engagement:'صفحات با بیشترین زمان حضور',avgTime:'میانگین زمان فعال',totalTime:'مجموع زمان فعال',timedViews:'بازدید دارای زمان',smallSample:'نمونه کم',timeNote:'زمان تقریبی فقط در صفحه فعال و تا ۹۰ ثانیه پس از آخرین تعامل شمرده می‌شود. زمان تب پنهان و حساب افراد ثبت نمی‌شود. میانگین بر اساس بازدیدهای دارای زمان است؛ نمونه کم را با احتیاط مقایسه کن.',timeUnavailable:'هنوز داده زمان حضور ثبت نشده است.'});
Object.assign(trafficLabels.en,{engagement:'Most engaging pages',avgTime:'Average active time',totalTime:'Total active time',timedViews:'Timed views',smallSample:'Small sample',timeNote:'Estimated active time while the page is visible and up to 90 seconds after interaction. Hidden tabs and individual accounts are not tracked. Averages use timed views; interpret small samples with care.',timeUnavailable:'No active-time data has been recorded yet.'});
Object.assign(trafficLabels.ar,{engagement:'الصفحات الأكثر جذباً',avgTime:'متوسط الوقت النشط',totalTime:'إجمالي الوقت النشط',timedViews:'مشاهدات ذات وقت',smallSample:'عينة صغيرة',timeNote:'يُقدّر الوقت عندما تكون الصفحة ظاهرة وحتى ٩٠ ثانية بعد آخر تفاعل؛ لا يسجل وقت التبويبات المخفية أو الحسابات الفردية. المتوسط من المشاهدات ذات الوقت؛ العينات الصغيرة تقريبية.',timeUnavailable:'لم تسجل بيانات الوقت النشط بعد.'});
const rpc=(name,args)=>window.GerdooCloud.socialRpc(name,args,true);
const accountId=()=>window.GerdooCloud?.account?.id||'';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const language=()=>labels[document.documentElement.lang] ? document.documentElement.lang:'fa';
const text=(key)=>labels[language()][key]||trafficLabels[language()]?.[key]||key;
let identity='',allowed=false,checked=false,checking=null,activeKind='users',offset=0,sequence=0,trafficDays=7,counts={};
function reset(id){identity=id;allowed=false;checked=false;checking=null;counts={};activeKind='users';sequence++}
function isAllowed(){if(identity!==accountId())reset(accountId());return !!identity&&checked&&allowed}
async function checkAccess(force=false){
 const id=accountId();
 if(identity!==id)reset(id);if(!id)return false;
 if(checked&&!force)return allowed;
 if(checking)return checking;
 const task=(async()=>{try{const v=await rpc('gerdoo_admin_is_member',{});if(accountId()===id&&identity===id){checked=true;allowed=v===true}return accountId()===id&&identity===id&&allowed}catch{if(accountId()===id){checked=false;allowed=false}return false}finally{if(identity===id)checking=null}})();
 checking=task;return task;
}
const date=x=>{try{return new Intl.DateTimeFormat(language()==='fa'?'fa-IR':language()==='ar'?'ar':'en-GB',{dateStyle:'medium'}).format(new Date(x))}catch{return ''}};
const number=x=>new Intl.NumberFormat(language()).format(Number(x)||0);
const clip=x=>String(x??'');
function button(){return isAllowed()?'<button class="button secondary gerdoo-admin-entry" data-act="adminOpen">'+esc(text('open'))+'</button>':''}
function render(){return '<section class="gerdoo-admin" id="gerdooAdmin"><h1>'+esc(text('title'))+'</h1><div data-admin-content><p>'+esc(text('loading'))+'</p></div></section>'}
function card(kind,r,placeName){
 const d=kind==='users'?r.created_at:kind==='comments'?r.created_at:r.published_at;
 const header='<div class="gerdoo-admin-card-head"><strong dir="ltr">@'+esc(r.username)+'</strong><small>'+esc(date(d))+'</small></div>';
 if(kind==='users')return '<article class="gerdoo-admin-card">'+header+'<div class="gerdoo-admin-user-stats">'+[['totalReviews',r.review_count],['publicReviews',r.public_review_count],['publicMemories',r.public_memory_count],['publicComments',r.public_comment_count]].map(([k,v])=>'<span>'+esc(text(k))+' <b>'+esc(number(v))+'</b></span>').join('')+'</div></article>';
 let details='';
 if(kind==='reviews'){const title=placeName?.(r.place_id)||r.place_id;details='<h3>'+esc(title)+' · '+esc(text(r.city))+'</h3><span class="gerdoo-admin-stars">'+esc(number(r.rating))+' ★</span><p>'+esc(clip(r.body))+'</p>'+(r.pros?'<p><b>'+esc(text('pros'))+':</b> '+esc(r.pros)+'</p>':'')+(r.cons?'<p><b>'+esc(text('cons'))+':</b> '+esc(r.cons)+'</p>':'')}
 if(kind==='memories'){const photo=typeof r.photo==='string'&&r.photo.length<400000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.photo)?'<img class="gerdoo-admin-photo" loading="lazy" alt="" src="'+esc(r.photo)+'">':'';details='<h3>'+esc(r.title)+' · '+esc(text(r.city))+'</h3><p>'+esc(clip(r.body))+'</p>'+photo}
 if(kind==='comments')details='<h3>'+esc(r.title)+'</h3><p>'+esc(clip(r.body))+'</p>';
 const key=kind==='reviews'?r.username:kind==='memories'?r.memory_id:r.id;
 return '<article class="gerdoo-admin-card">'+header+details+'<button type="button" class="button secondary gerdoo-admin-remove" data-admin-remove="'+esc(key)+'" data-city="'+esc(r.city||'')+'" data-place="'+esc(r.place_id||'')+'">'+esc(text('remove'))+'</button></article>';
}
function tabs(kind){
 const kinds=['users','reviews','memories','comments','analytics'];
 return '<div class="gerdoo-admin-tabs">'+kinds.map(k=>'<button type="button" class="gerdoo-admin-tab'+(k===kind?' active':'')+'" data-admin-tab="'+k+'" aria-pressed="'+(k===kind)+'"><span>'+esc(text(k))+'</span><b>'+esc(k==='analytics'?'▥':counts[k]==null?'–':number(counts[k]))+'</b></button>').join('')+'</div>';
}
function duration(seconds){
 const n=Math.max(0,Math.round(Number(seconds)||0)),h=Math.floor(n/3600),m=Math.floor(n%3600/60),sec=n%60;
 const part=x=>new Intl.NumberFormat(language(),{minimumIntegerDigits:2,useGrouping:false}).format(x);
 return (h?number(h)+':':'')+part(m)+':'+part(sec);
}
function timeDetails(row){
 if(!row||row.avg_seconds==null||Number(row.samples)<1)return '';
 return '<div class="traffic-time-meta"><span>'+esc(text('avgTime'))+' <b dir="ltr">'+esc(duration(row.avg_seconds))+'</b></span><span>'+esc(text('totalTime'))+' <b dir="ltr">'+esc(duration(row.total_seconds))+'</b></span><span>'+esc(text('timedViews'))+' '+esc(number(row.samples))+(Number(row.samples)<3?' · '+esc(text('smallSample')):'')+'</span></div>';
}
function trafficRows(title,rows,timing={}){
 const max=Math.max(1,...rows.map(r=>Number(r.count)||0));
 return '<section class="gerdoo-admin-card traffic-block"><h3>'+esc(text(title))+'</h3>'+(rows.length?rows.map(r=>'<div class="traffic-row"><label>'+esc(text(r.name))+'</label><b>'+esc(number(r.count))+'</b><progress max="'+max+'" value="'+Math.max(0,Number(r.count)||0)+'"></progress>'+(title==='pages'?timeDetails(timing[r.name]):'')+'</div>').join(''):'<p>'+esc(text('empty'))+'</p>')+'</section>';
}
function engagementRows(timing){
 const rows=Object.values(timing).filter(x=>x.avg_seconds!=null&&Number(x.samples)>0).sort((a,b)=>Number(b.avg_seconds)-Number(a.avg_seconds));
 return '<section class="gerdoo-admin-card traffic-block"><h3>'+esc(text('engagement'))+'</h3>'+(rows.length?rows.map(r=>'<div class="traffic-row traffic-engagement-row"><label>'+esc(text(r.name))+'</label><b dir="ltr">'+esc(duration(r.avg_seconds))+'</b>'+timeDetails(r)+'</div>').join(''):'<p>'+esc(text('timeUnavailable'))+'</p>')+'<p class="fineprint">'+esc(text('timeNote'))+'</p></section>';
}
function trafficReport(r){
 const timing=Object.fromEntries((Array.isArray(r.timing?.pages)?r.timing.pages:[]).map(x=>[x.name,x]));
 const daily=Array.isArray(r.daily)?r.daily:[],max=Math.max(1,...daily.map(x=>Number(x.views)||0));
 const chart=daily.map(x=>'<div class="traffic-day" title="'+esc(date(x.day+'T12:00:00Z'))+': '+esc(number(x.views))+'"><span style="height:'+Math.max(2,Math.min(100,100*(Number(x.views)||0)/max))+'%"></span></div>').join('');
 return tabs('analytics')+'<div class="gerdoo-admin-list-head"><h2>'+esc(text('analytics'))+'</h2><button type="button" class="button secondary" data-admin-refresh>'+esc(text('updated'))+'</button></div><div class="traffic-period">'+[7,30,90].map(n=>'<button type="button" class="button secondary'+(n===trafficDays?' active':'')+'" data-admin-days="'+n+'" aria-pressed="'+(n===trafficDays)+'">'+esc(number(n))+' '+esc(text('days'))+'</button>').join('')+'</div><div class="traffic-kpis">'+[['visits',r.visits],['views',r.views]].map(([k,v])=>'<section class="gerdoo-admin-card"><span>'+esc(text(k))+'</span><strong>'+esc(number(v))+'</strong></section>').join('')+'</div><section class="gerdoo-admin-card"><h3>'+esc(text('daily'))+'</h3><div class="traffic-chart" aria-hidden="true">'+chart+'</div><div class="traffic-chart-dates"><small>'+esc(daily.length?date(daily[0].day+'T12:00:00Z'):'')+'</small><small>'+esc(daily.length?date(daily[daily.length-1].day+'T12:00:00Z'):'')+'</small></div><details><summary>'+esc(text('daily'))+'</summary><div class="traffic-daily-list">'+daily.map(x=>'<div><span>'+esc(date(x.day+'T12:00:00Z'))+'</span><b>'+esc(number(x.views))+'</b></div>').join('')+'</div></details></section><div class="traffic-grid">'+['sources','pages','cities','languages'].map(k=>trafficRows(k,Array.isArray(r[k])?r[k]:[],timing)).join('')+'</div>'+engagementRows(timing)+'<p class="fineprint">'+esc(text('note'))+' '+esc(text('privacy'))+'</p>';
}
async function mount(placeName){
 const section=document.getElementById('gerdooAdmin'); if(!section)return;
 const body=section.querySelector('[data-admin-content]'),id=accountId();if(identity!==id)reset(id);const ticket=++sequence;let pending=false;
 const current=()=>section.isConnected&&accountId()===id&&ticket===sequence;
 const fallback=(key)=>{if(current())body.innerHTML='<p>'+esc(text(key))+'</p>'+(key==='failed'?'<button class="button secondary" data-admin-refresh>'+esc(text('retry'))+'</button>':'')};
 const load=async(kind=activeKind,start=offset,notice='')=>{
   if(!current()||pending)return;
   pending=true; body.querySelectorAll('button').forEach(b=>b.disabled=true);
   try{
     if(!await checkAccess(true)){fallback('denied');return}
     if(kind==='analytics'){
       const [report,timing]=await Promise.all([rpc('gerdoo_traffic_summary',{p_days:trafficDays}),rpc('gerdoo_traffic_time_summary',{p_days:trafficDays}).catch(()=>null)]);
       if(report)report.timing=timing;
       if(!current())return;
       if(!report||!Array.isArray(report.daily))throw Error('invalid');
       activeKind=kind;offset=0;body.innerHTML=trafficReport(report);return;
     }
     const result=await rpc('gerdoo_admin_dashboard',{p_kind:kind,p_offset:start});
     if(!current())return;
     if(!result||!Array.isArray(result.items)||!result.counts)throw Error('invalid');
     activeKind=kind;offset=start;
     counts=result.counts;
     const total=Number(result.total)||0;
     body.innerHTML='<p class="fineprint">'+esc(text('moderation'))+'</p>'+tabs(kind)+'<div class="gerdoo-admin-list-head"><h2>'+esc(text(kind))+'</h2><button type="button" class="button secondary" data-admin-refresh>'+esc(text('updated'))+'</button></div>'+(notice?'<p role="status">'+esc(text(notice))+'</p>':'')+'<div class="gerdoo-admin-list">'+(result.items.length?result.items.map(r=>card(kind,r,placeName)).join(''):'<p>'+esc(text('empty'))+'</p>')+'</div><nav class="gerdoo-admin-pagination"><button class="button secondary" data-admin-step="-25"'+(!start?' disabled':'')+'>'+esc(text('prev'))+'</button><span>'+esc(number(total?Math.min(start+1,total):0))+'–'+esc(number(Math.min(start+25,total)))+' / '+esc(number(total))+'</span><button class="button secondary" data-admin-step="25"'+(start+25>=total?' disabled':'')+'>'+esc(text('next'))+'</button></nav>';
   }catch{if(current()&&kind==='analytics'){activeKind='analytics';body.innerHTML=tabs('analytics')+'<p>'+esc(text('failed'))+'</p><button class="button secondary" data-admin-refresh>'+esc(text('retry'))+'</button>'}else fallback('failed')}finally{pending=false}
 };
 if(!id){fallback('denied');return}
 section.onclick=async e=>{
   const b=e.target.closest('button');if(!b||b.disabled||pending||!current())return;
   if(b.hasAttribute('data-admin-tab'))return load(b.dataset.adminTab,0);
   if(b.hasAttribute('data-admin-days')){trafficDays=[7,30,90].includes(Number(b.dataset.adminDays))?Number(b.dataset.adminDays):7;return load('analytics',0)}
   if(b.hasAttribute('data-admin-refresh'))return load();
   if(b.hasAttribute('data-admin-step'))return load(activeKind,Math.max(0,offset+Number(b.dataset.adminStep)));
   if(b.hasAttribute('data-admin-remove')){
     if(!window.confirm(text('confirm')))return;
     pending=true; b.disabled=true;
     try{
       const result=await rpc('gerdoo_admin_unpublish',{p_kind:activeKind,p_key:b.dataset.adminRemove,p_city:b.dataset.city||null,p_place:b.dataset.place||null});
       pending=false;
       return load(activeKind,Math.max(0,offset-(section.querySelectorAll('.gerdoo-admin-card').length===1?25:0)),result?'removed':'notFound');
     }catch{pending=false;fallback('failed')}
   }
 };
 await load();
}
window.GerdooAdmin={checkAccess,isAllowed,button,render,mount};
})();
