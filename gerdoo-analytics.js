/* First-party aggregate analytics. Visitor ID, raw URLs and cookies are not sent. */
(()=>{'use strict';
const ENDPOINT='https://ipaikgtprbnwbjfeygcp.supabase.co', KEY='sb_publishable_dXMPKFVN_SSMs7JZa4X9Lw_h4ucr8sp';
const pages=new Set('language entry city home explore_all explore_history explore_nature explore_food explore_shopping explore_hidden search place planner saved passport more stories season services city_guide place_guide'.split(' '));
const key='gerdoo.traffic.activity',timeout=30*60*1000;
let lastPage='',lastTime=0,sentVisit=false;
function optedOut(){return navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1'||navigator.webdriver===true}
function source(){
 let u='',h='';try{u=(new URL(location.href).searchParams.get('utm_source')||'').toLowerCase();h=new URL(document.referrer).hostname.toLowerCase()}catch{}
 if(/^(instagram|ig)$/.test(u)||/(^|\.)instagram\.com$/.test(h))return 'instagram';
 if(/^(telegram|tg)$/.test(u)||/(^|\.)(t\.me|telegram\.org)$/.test(h))return 'telegram';
 if(u==='google'||/(^|\.)google\.[a-z.]{2,10}$/.test(h))return 'google';
 if(/^(bing|yahoo|duckduckgo|yandex|baidu)$/.test(u)||/(^|\.)(bing\.com|yahoo\.com|duckduckgo\.com|yandex\.[a-z.]+|baidu\.com)$/.test(h))return 'other_search';
 if(/^(facebook|fb|twitter|x|linkedin|tiktok|whatsapp)$/.test(u)||/(^|\.)(facebook\.com|x\.com|twitter\.com|linkedin\.com|tiktok\.com|whatsapp\.com|wa\.me)$/.test(h))return 'social';
 if(h===location.hostname)return 'internal';
 return h||u?'referral':'direct';
}
const initialSource=source();
const validCity=c=>['yazd','ahvaz','isfahan'].includes(c)?c:'none';
const validLang=l=>['fa','en','ar'].includes(l)?l:'none';
// Active engagement only. Timings stay anonymous and are grouped on the server.
const idleMs=90000,heartbeatMs=45000;
let timing=null,heartbeat=null;
const mono=()=>performance.now();
const foreground=()=>document.visibilityState==='visible'&&(!document.hasFocus||document.hasFocus());
function accrue(t,now){
 if(!t)return;
 if(t.visible){const effective=Math.min(now,t.lastInput+idleMs);t.ms+=Math.max(0,Math.min(idleMs,effective-t.lastTick))}
 t.lastTick=now;
}
function postTime(t){
 if(!t||optedOut())return;
 const sec=Math.min(90,Math.floor(t.ms/1000));if(sec<1)return;
 t.ms-=sec*1000;
 const first=!t.sampleSent;t.sampleSent=true;
 const payload={p_page:t.page,p_city:t.city,p_lang:t.lang,p_seconds:sec,p_first:first};
 fetch(ENDPOINT+'/rest/v1/rpc/gerdoo_traffic_time_record',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json'},body:JSON.stringify(payload),credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).then(r=>{if(!r.ok&&first)t.sampleSent=false}).catch(()=>{if(first)t.sampleSent=false});
}
function flush(){if(timing){accrue(timing,mono());postTime(timing)}}
function stop(){flush();timing=null;lastPage='';if(heartbeat){clearInterval(heartbeat);heartbeat=null}}
function timingStart(page,city,lang){
 flush();const now=mono();
 timing={page,city:validCity(city),lang:validLang(lang),ms:0,lastTick:now,lastInput:now,visible:foreground(),sampleSent:false};
 if(!heartbeat)heartbeat=setInterval(flush,heartbeatMs);
}
function input(){if(!timing||!timing.visible)return;const now=mono();if(now-timing.lastInput<500)return;accrue(timing,now);timing.lastInput=now}
function visibility(){if(!timing)return;const now=mono();accrue(timing,now);const visible=foreground();if(!visible)postTime(timing);if(visible&&!timing.visible)timing.lastInput=now;timing.visible=visible;timing.lastTick=now}
if(!optedOut()){
 for(const e of ['pointerdown','keydown','scroll'])document.addEventListener(e,input,{passive:true,capture:true});
 document.addEventListener('visibilitychange',visibility);
 window.addEventListener('focus',visibility);window.addEventListener('blur',visibility);
 window.addEventListener('pagehide',stop);
}

function track(page,city='none',lang='none',detail=''){
 if(optedOut()||!pages.has(page))return;
 const now=Date.now(),signature=[page,city,lang,detail].join('|');
 if(signature===lastPage&&now-lastTime<timeout)return;
 lastPage=signature;lastTime=now;timingStart(page,city,lang);
 let prior=0;try{prior=Number(sessionStorage.getItem(key))||0}catch{}
 const entry=(!prior&&!sentVisit)||(prior>0&&now-prior>=timeout);
 sentVisit=true;try{sessionStorage.setItem(key,String(now))}catch{}
 const data={p_page:page,p_city:validCity(city),p_lang:validLang(lang),p_source:entry?initialSource:'none',p_entry:entry};
 // No blocking UI, no retries, no SDK. A failed delivery is simply not counted.
 fetch(ENDPOINT+'/rest/v1/rpc/gerdoo_traffic_record',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json'},body:JSON.stringify(data),credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
}
window.GerdooTraffic={track,stop};
const b=document.body;if(b?.dataset.trafficPage)track(b.dataset.trafficPage,b.dataset.trafficCity,document.documentElement.lang);
})();
