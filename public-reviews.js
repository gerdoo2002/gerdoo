(function(){
'use strict';
const texts={
fa:{title:'نظرهای کاربران گردو',loading:'در حال دریافت نظرها…',empty:'هنوز نظری به‌صورت عمومی منتشر نشده.',error:'دریافت نظرها ممکن نیست.',more:'نظرهای بیشتر',mine:'نظر من',publish:'انتشار عمومی',unpublish:'لغو انتشار',published:'منتشر شده',private:'خصوصی',notice:'متن و ستاره و نکات مثبت و منفی این نظر همراه آیدی‌ات برای همه قابل مشاهده خواهد بود.',avatar:'عکس پروفایلم هم عمومی شود',consent:'با انتشار عمومی این نظر موافقم',saved:'نظر عمومی منتشر شد.',removed:'نظر از بخش عمومی حذف شد؛ در حساب خودت باقی می‌ماند.',failed:'انتشار ممکن نشد. بعد از همگام‌سازی دوباره تلاش کن.',pros:'نکات مثبت',cons:'نکات منفی',ownPrivate:'متن نظر در حساب شما خصوصی است، مگر اینکه برای انتشار عمومی تأیید کنید.'},
en:{title:'Gerdoo community reviews',loading:'Loading reviews…',empty:'No public reviews yet.',error:'Reviews could not load.',more:'More reviews',mine:'My review',publish:'Publish publicly',unpublish:'Unpublish',published:'Published',private:'Private',notice:'This review (stars, text, pros and cons) and your username will be visible to everyone.',avatar:'Also share my profile picture',consent:'I agree to publish this review publicly',saved:'Review published.',removed:'Review removed from public view; your private copy remains.',failed:'Publishing failed. Try again after syncing.',pros:'Pros',cons:'Cons',ownPrivate:'Your review text stays private unless you approve public publication.'},
ar:{title:'آراء مستخدمي گردو',loading:'جارٍ تحميل الآراء…',empty:'لا توجد آراء منشورة علناً بعد.',error:'تعذر تحميل الآراء.',more:'المزيد من الآراء',mine:'رأيي',publish:'النشر للجميع',unpublish:'إلغاء النشر',published:'منشور',private:'خاص',notice:'سيتمكن الجميع من رؤية اسم المستخدم والتقييم والنص والمزايا والعيوب في هذا الرأي.',avatar:'أوافق أيضاً على إظهار صورتي الشخصية',consent:'أوافق على نشر هذا الرأي علناً',saved:'تم نشر الرأي.',removed:'أُزيل الرأي من العرض العام وبقي في حسابك.',failed:'تعذر النشر؛ حاول مجدداً بعد المزامنة.',pros:'المزايا',cons:'العيوب',ownPrivate:'يبقى نص رأيك خاصاً في حسابك ما لم توافق على نشره.'}};
const L=lang=>texts[lang]||texts.fa;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const av=v=>typeof v==='string'&&v.length<=90000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v)?v:'';
const C=()=>window.GerdooCloud;
function listMarkup(p,lang){
 const l=L(lang);
 return '<section class="gerdoo-public-review-list" data-public-review-list data-city="'+esc(p.city)+'" data-place="'+esc(p.id)+'" data-lang="'+esc(lang)+'"><h3>'+esc(l.title)+'</h3><div data-review-items aria-live="polite"><p class="detail-unverified">'+esc(l.loading)+'</p></div><button hidden class="button secondary" type="button" data-review-more>'+esc(l.more)+'</button></section>';
}
function consentMarkup(lang,avatar,checked=false){
 const l=L(lang);
 return '<fieldset class="gerdoo-review-consent"><p>'+esc(l.notice)+'</p><label><input type="checkbox" name="reviewPublicConsent" '+(checked?'checked':'')+'> '+esc(l.consent)+'</label>'+(av(avatar)?'<label><input type="checkbox" name="reviewAvatarConsent"> '+esc(l.avatar)+'</label>':'')+'</fieldset>';
}
function ownControls(p,lang,avatar){
 const l=L(lang);
 return '<div class="gerdoo-review-controls" data-public-review-own data-city="'+esc(p.city)+'" data-place="'+esc(p.id)+'" data-lang="'+esc(lang)+'"><p data-review-status class="fineprint">'+esc(l.loading)+'</p><form data-review-optin hidden>'+consentMarkup(lang,avatar)+'<button type="submit" class="button secondary">'+esc(l.publish)+'</button></form><button hidden type="button" data-review-unpublish class="button secondary">'+esc(l.unpublish)+'</button></div>';
}
function card(r,l,lang){
 const count=Math.max(1,Math.min(5,Number(r.rating)||1));
 return '<article class="discovery-review gerdoo-public-review-card"><div class="gerdoo-review-author">'+(av(r.avatar)?'<img loading="lazy" src="'+esc(r.avatar)+'" alt="">':'<span class="gerdoo-review-placeholder" aria-hidden="true">●</span>')+'<b dir="ltr">@'+esc(r.username)+'</b>'+(r.mine?'<small>'+esc(l.mine)+'</small>':'')+'<span class="review-stars" dir="ltr">'+('★'.repeat(count))+' '+count+'</span></div><p>'+esc(r.body)+'</p>'+(r.pros?'<p><b>'+esc(l.pros)+':</b> '+esc(r.pros)+'</p>':'')+(r.cons?'<p><b>'+esc(l.cons)+':</b> '+esc(r.cons)+'</p>':'')+GerdooPublicTranslation(lang,[r.body,r.pros,r.cons])+'</article>';
}
async function loadList(el,append=false){
 const l=L(el.dataset.lang),content=el.querySelector('[data-review-items]'),more=el.querySelector('[data-review-more]');
 if(!el.isConnected)return;
 more.disabled=true;const offset=append?Number(el.dataset.offset||0):0;
 try{
  const rows=await C().socialRpc('gerdoo_public_place_reviews',{p_city:el.dataset.city,p_place:el.dataset.place,p_offset:offset},false);
  if(!Array.isArray(rows))throw Error('rows');
  if(!el.isConnected)return;
  if(!append)content.innerHTML=rows.length?rows.map(r=>card(r,l,el.dataset.lang)).join(''):'<p class="detail-unverified">'+esc(l.empty)+'</p>'; else content.insertAdjacentHTML('beforeend',rows.map(r=>card(r,l,el.dataset.lang)).join(''));
  el.dataset.offset=offset+rows.length;more.hidden=rows.length<20;
 }catch(e){if(el.isConnected&&!append)content.textContent=l.error;more.hidden=true}
 finally{more.disabled=false}
}
async function loadOwn(el){
 const l=L(el.dataset.lang),status=el.querySelector('[data-review-status]'),form=el.querySelector('[data-review-optin]'),un=el.querySelector('[data-review-unpublish]');
 try{
  const published=await C().socialRpc('gerdoo_my_review_public',{p_city:el.dataset.city,p_place:el.dataset.place},true);
  if(!el.isConnected)return;
  if(typeof published!=='boolean')throw Error('status');
  status.textContent=published?l.published:l.private;form.hidden=published;un.hidden=!published;
 }catch(e){if(el.isConnected)status.textContent=l.error}
}
async function publish(r,avatar,consent){
 const owner=C()?.account?.id;if(!consent||!owner)throw Error('consent');
 await C().flush();
 if(C()?.account?.id!==owner)throw Error('account_changed');
 const ok=await C().socialRpc('gerdoo_publish_review',{p_city:r.city,p_place:r.place,p_rating:Number(r.rating),p_body:r.text,p_pros:r.pros||'',p_cons:r.cons||'',p_avatar:av(avatar),p_consent:true},true);
 if(ok!==true)throw Error('publish');
 return true;
}
async function unpublish(city,place){
 const ok=await C().socialRpc('gerdoo_unpublish_review',{p_city:city,p_place:place},true);if(ok!==true)throw Error('unpublish');return true
}
let initialized=false;
function init(adapter){
 if(initialized)return;initialized=true;
 const scan=()=>{
  document.querySelectorAll('[data-public-review-list]:not([data-review-bound])').forEach(el=>{el.dataset.reviewBound='1';loadList(el)});
  document.querySelectorAll('[data-public-review-own]:not([data-review-bound])').forEach(el=>{el.dataset.reviewBound='1';loadOwn(el)});
 };
 const observer=new MutationObserver(scan);observer.observe(document.body,{subtree:true,childList:true});scan();
 document.addEventListener('click',async e=>{
  const more=e.target.closest('[data-review-more]');if(more){e.preventDefault();loadList(more.closest('[data-public-review-list]'),true);return}
  const un=e.target.closest('[data-review-unpublish]');if(!un)return;e.preventDefault();const el=un.closest('[data-public-review-own]'),l=L(el.dataset.lang);un.disabled=true;
  try{await unpublish(el.dataset.city,el.dataset.place);adapter.notify(l.removed);refresh()}catch{adapter.notify(l.failed)}finally{un.disabled=false}
 });
 // Capture before the existing catch-all form listener.
 document.addEventListener('submit',async e=>{
  const form=e.target;if(!form.matches('[data-review-optin]'))return;e.preventDefault();e.stopImmediatePropagation();const el=form.closest('[data-public-review-own]'),l=L(el.dataset.lang),d=new FormData(form),r=adapter.ownReview(el.dataset.place);
  if(!r||!d.has('reviewPublicConsent'))return adapter.notify(l.notice);
  const button=form.querySelector('button');button.disabled=true;
  try{await publish(r,d.has('reviewAvatarConsent')?adapter.avatar():'',true);adapter.notify(l.saved);refresh()}catch{adapter.notify(l.failed)}finally{button.disabled=false}
 },true);
}
function refresh(){
 document.querySelectorAll('[data-public-review-list]').forEach(el=>loadList(el));
 document.querySelectorAll('[data-public-review-own]').forEach(el=>loadOwn(el));
}
window.GerdooPublicReviews={texts,L,consentMarkup,listMarkup,ownControls,publish,unpublish,init,refresh};
})();
