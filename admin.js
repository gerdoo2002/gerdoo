/* Server-verified owner dashboard. No private user content or direct database access. */
(() => {
'use strict';
const labels={
 fa:{title:'مدیریت گردو',open:'داشبورد مدیریت',users:'کاربران',reviews:'نظرات عمومی',memories:'خاطرات عمومی',comments:'نظرات خاطرات',loading:'در حال دریافت اطلاعات…',denied:'این بخش فقط برای مالک گردو در دسترس است.',failed:'دریافت اطلاعات ممکن نشد. دوباره تلاش کن.',retry:'تلاش دوباره',empty:'موردی ثبت نشده است.',name:'نام کاربری',registered:'تاریخ ثبت‌نام',totalReviews:'تعداد رأی‌ها',publicReviews:'نظرات عمومی',publicMemories:'خاطرات عمومی',publicComments:'کامنت‌ها',remove:'حذف از نمایش عمومی',confirm:'این محتوا از نمایش عمومی حذف می‌شود. اطلاعات خصوصی کاربر و امتیاز ثبت‌شده‌ی مکان دست‌نخورده می‌ماند. مطمئنی؟',prev:'قبلی',next:'بعدی',removed:'محتوا از نمایش عمومی حذف شد.',notFound:'این محتوا دیگر در دسترس نیست.',updated:'بروزرسانی',yazd:'یزد',ahvaz:'اهواز',moderation:'فقط محتوای عمومی قابل مدیریت است؛ رمز، ایمیل، اطلاعات شخصی و متن خصوصی نمایش داده نمی‌شوند.',pros:'نکات مثبت',cons:'نکات منفی'},
 en:{title:'Gerdoo administration',open:'Admin dashboard',users:'Users',reviews:'Public reviews',memories:'Public memories',comments:'Memory comments',loading:'Loading…',denied:'This area is available to the Gerdoo owner only.',failed:'Could not load data. Try again.',retry:'Retry',empty:'Nothing to display.',name:'Username',registered:'Registered',totalReviews:'Votes',publicReviews:'Public reviews',publicMemories:'Public memories',publicComments:'Comments',remove:'Remove from public view',confirm:'This content will be removed from public view. Private user content and the place rating will remain unchanged. Continue?',prev:'Previous',next:'Next',removed:'Removed from public view.',notFound:'The content is no longer available.',updated:'Refresh',yazd:'Yazd',ahvaz:'Ahvaz',moderation:'Only public content can be managed. Passwords, emails, private details and private text are never shown.',pros:'Pros',cons:'Cons'},
 ar:{title:'إدارة گردو',open:'لوحة الإدارة',users:'المستخدمون',reviews:'المراجعات العامة',memories:'الذكريات العامة',comments:'تعليقات الذكريات',loading:'جارٍ التحميل…',denied:'هذه اللوحة متاحة لمالك گردو فقط.',failed:'تعذر تحميل البيانات. حاول مجدداً.',retry:'إعادة المحاولة',empty:'لا توجد عناصر.',name:'اسم المستخدم',registered:'تاريخ التسجيل',totalReviews:'عدد التقييمات',publicReviews:'المراجعات العامة',publicMemories:'الذكريات العامة',publicComments:'التعليقات',remove:'حذف من العرض العام',confirm:'سيزال هذا المحتوى من العرض العام. ستبقى البيانات الخاصة وتقييم المكان كما هي. هل أنت متأكد؟',prev:'السابق',next:'التالي',removed:'أزيل المحتوى من العرض العام.',notFound:'المحتوى لم يعد متاحاً.',updated:'تحديث',yazd:'يزد',ahvaz:'الأهواز',moderation:'تدار فقط المحتويات العامة. لا تظهر كلمات المرور أو البريد أو البيانات والنصوص الخاصة.',pros:'الإيجابيات',cons:'السلبيات'}
};
const rpc=(name,args)=>window.GerdooCloud.socialRpc(name,args,true);
const accountId=()=>window.GerdooCloud?.account?.id||'';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const language=()=>labels[document.documentElement.lang] ? document.documentElement.lang:'fa';
const text=(key)=>labels[language()][key]||key;
let identity='',allowed=false,checked=false,checking=null,activeKind='users',offset=0,sequence=0;
function reset(id){identity=id;allowed=false;checked=false;checking=null;sequence++}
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
     const result=await rpc('gerdoo_admin_dashboard',{p_kind:kind,p_offset:start});
     if(!current())return;
     if(!result||!Array.isArray(result.items)||!result.counts)throw Error('invalid');
     activeKind=kind;offset=start;
     const kinds=['users','reviews','memories','comments'];
     const total=Number(result.total)||0;
     body.innerHTML='<p class="fineprint">'+esc(text('moderation'))+'</p><div class="gerdoo-admin-tabs">'+kinds.map(k=>'<button type="button" class="gerdoo-admin-tab'+(k===kind?' active':'')+'" data-admin-tab="'+k+'" aria-pressed="'+(k===kind)+'"><span>'+esc(text(k))+'</span><b>'+esc(number(result.counts[k]))+'</b></button>').join('')+'</div><div class="gerdoo-admin-list-head"><h2>'+esc(text(kind))+'</h2><button type="button" class="button secondary" data-admin-refresh>'+esc(text('updated'))+'</button></div>'+(notice?'<p role="status">'+esc(text(notice))+'</p>':'')+'<div class="gerdoo-admin-list">'+(result.items.length?result.items.map(r=>card(kind,r,placeName)).join(''):'<p>'+esc(text('empty'))+'</p>')+'</div><nav class="gerdoo-admin-pagination"><button class="button secondary" data-admin-step="-25"'+(!start?' disabled':'')+'>'+esc(text('prev'))+'</button><span>'+esc(number(total?Math.min(start+1,total):0))+'–'+esc(number(Math.min(start+25,total)))+' / '+esc(number(total))+'</span><button class="button secondary" data-admin-step="25"'+(start+25>=total?' disabled':'')+'>'+esc(text('next'))+'</button></nav>';
   }catch{fallback('failed')}finally{pending=false}
 };
 if(!id){fallback('denied');return}
 section.onclick=async e=>{
   const b=e.target.closest('button');if(!b||b.disabled||pending||!current())return;
   if(b.hasAttribute('data-admin-tab'))return load(b.dataset.adminTab,0);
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
