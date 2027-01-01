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
function track(page,city='none',lang='none',detail=''){
 if(optedOut()||!pages.has(page))return;
 const now=Date.now(),signature=[page,city,lang,detail].join('|');
 if(signature===lastPage&&now-lastTime<timeout)return;
 lastPage=signature;lastTime=now;
 let prior=0;try{prior=Number(sessionStorage.getItem(key))||0}catch{}
 const entry=(!prior&&!sentVisit)||(prior>0&&now-prior>=timeout);
 sentVisit=true;try{sessionStorage.setItem(key,String(now))}catch{}
 const data={p_page:page,p_city:['yazd','ahvaz','isfahan'].includes(city)?city:'none',p_lang:['fa','en','ar'].includes(lang)?lang:'none',p_source:entry?initialSource:'none',p_entry:entry};
 // No blocking UI, no retries, no SDK. A failed delivery is simply not counted.
 fetch(ENDPOINT+'/rest/v1/rpc/gerdoo_traffic_record',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+KEY,'Content-Type':'application/json'},body:JSON.stringify(data),credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
}
window.GerdooTraffic={track};
const b=document.body;if(b?.dataset.trafficPage)track(b.dataset.trafficPage,b.dataset.trafficCity,document.documentElement.lang);
})();
