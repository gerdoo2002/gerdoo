(() => {
'use strict';
const cities={yazd:[31.897,54.367],ahvaz:[31.318,48.670],isfahan:[32.655,51.678]};
const wording={
 fa:{title:'هواشناسی',now:'دمای فعلی',today:'امروز',next:'هفت روز آینده',loading:'دریافت هواشناسی…',failed:'فعلاً اطلاعات هواشناسی در دسترس نیست.',retry:'تلاش دوباره',forecast:'پیش‌بینی برای مرکز شهر، نه وضعیت قطعی هر مکان.',source:'منبع: Open-Meteo',updated:'دریافت:',cache:'آخرین اطلاعاتِ ذخیره‌شده',high:'بیشینه',low:'کمینه',conditions:['صاف','عمدتاً صاف','نیمه‌ابری','ابری','مه','نم‌نم باران','باران','برف','رگبار','رعدوبرق','نامشخص']},
 en:{title:'Weather',now:'Current temperature',today:'Today',next:'Next 7 days',loading:'Getting the forecast…',failed:'Weather is temporarily unavailable.',retry:'Try again',forecast:'Forecast for the city center; conditions can change.',source:'Source: Open-Meteo',updated:'Fetched:',cache:'Last saved forecast',high:'High',low:'Low',conditions:['Clear','Mostly clear','Partly cloudy','Cloudy','Fog','Drizzle','Rain','Snow','Showers','Thunderstorm','Unknown']},
 ar:{title:'الطقس',now:'درجة الحرارة الآن',today:'اليوم',next:'الأيام السبعة المقبلة',loading:'جارٍ جلب الطقس…',failed:'بيانات الطقس غير متاحة مؤقتاً.',retry:'إعادة المحاولة',forecast:'توقعات وسط المدينة؛ قد تتغير الظروف.',source:'المصدر: Open-Meteo',updated:'آخر جلب:',cache:'آخر توقع محفوظ',high:'العظمى',low:'الصغرى',conditions:['صحو','صحو غالباً','غائم جزئياً','غائم','ضباب','رذاذ','مطر','ثلج','زخات','عواصف رعدية','غير معروف']}
};
const TTL=30*60*1000,STALE=2*60*60*1000,RETRY_DELAY=5*60*1000;
const cache=new Map(),pending=new Map(),failed=new Map();
let selected='',language='fa';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const L=lang=>wording[lang]||wording.fa;
const locale=lang=>({fa:'fa-IR',en:'en-US',ar:'ar'}[lang]||'fa-IR');
const num=(n,lang)=>Number.isFinite(n)?new Intl.NumberFormat(locale(lang),{maximumFractionDigits:0}).format(n)+'°':'—';
function condition(code){
 if(code===0)return [0,'☀️'];if(code===1)return [1,'🌤️'];if(code===2)return [2,'⛅'];if(code===3)return [3,'☁️'];if([45,48].includes(code))return [4,'🌫️'];if([51,53,55,56,57].includes(code))return [5,'🌦️'];if([61,63,65,66,67].includes(code))return [6,'🌧️'];if([71,73,75,77,85,86].includes(code))return [7,'❄️'];if([80,81,82].includes(code))return [8,'🌦️'];if([95,96,99].includes(code))return [9,'⛈️'];return [10,'·']
}
function valid(d){return !!d&&Number.isFinite(d.current?.temperature_2m)&&Array.isArray(d.daily?.time)&&d.daily.time.length===8&&['temperature_2m_max','temperature_2m_min','weather_code'].every(k=>Array.isArray(d.daily[k])&&d.daily[k].length===8)}
function read(city){
 if(cache.has(city))return cache.get(city);
 try{let d=JSON.parse(sessionStorage.getItem('gerdoo-weather-v1-'+city)||'null');if(d&&valid(d.data)&&Number.isFinite(d.when)&&Date.now()-d.when<STALE){cache.set(city,d);return d}}catch{}
 return null
}
function remember(city,data){let v={data,when:Date.now()};cache.set(city,v);try{sessionStorage.setItem('gerdoo-weather-v1-'+city,JSON.stringify(v))}catch{}return v}
function get(city,force=false){
 if(!cities[city])return Promise.resolve(null);
 let old=read(city);if(!force&&old&&Date.now()-old.when<TTL)return Promise.resolve(old);
 if(pending.has(city))return pending.get(city);
 if(!force&&Date.now()-(failed.get(city)||0)<RETRY_DELAY)return Promise.resolve(old&&Date.now()-old.when<STALE?old:null);
 const [lat,lon]=cities[city],q=new URLSearchParams({latitude:String(lat),longitude:String(lon),current:'temperature_2m,weather_code',daily:'weather_code,temperature_2m_max,temperature_2m_min',timezone:'Asia/Tehran',forecast_days:'8'});
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
 const call=fetch('https://api.open-meteo.com/v1/forecast?'+q.toString(),{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>{if(!r.ok)throw Error('Weather unavailable');return r.json()}).then(d=>{if(!valid(d))throw Error('Forecast invalid');failed.delete(city);return remember(city,d)}).catch(()=>{failed.set(city,Date.now());return old&&Date.now()-old.when<STALE?old:null}).finally(()=>{clearTimeout(timer);pending.delete(city)});
 pending.set(city,call);return call
}
const thermometer='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14.5V5a3 3 0 1 1 6 0v9.5a5 5 0 1 1-6 0z"/><path d="M12 8v8"/><circle cx="12" cy="18" r="1.7" fill="currentColor" stroke="none"/></svg>';
function button(city,lang){
 if(!cities[city])return '';
 const old=read(city),v=old&&Date.now()-old.when<STALE?num(old.data.current.temperature_2m,lang):'—°';
 return '<button type="button" class="gerdoo-weather-toggle" data-act="weatherOpen" aria-label="'+esc(L(lang).title)+'" title="'+esc(L(lang).title)+'">'+thermometer+'<span class="gerdoo-weather-temp" dir="ltr">'+v+'</span></button>'
}
function updateButton(city,lang,v){
 if(selected!==city||language!==lang)return;
 const el=document.querySelector('.gerdoo-weather-temp');if(el)el.textContent=v?num(v.data.current.temperature_2m,lang):'—°'
}
function mount(city,lang){selected=city;language=lang;if(cities[city])get(city).then(v=>updateButton(city,lang,v))}
function dateLabel(date,lang){const d=new Date(date+'T12:00:00+03:30');return Number.isNaN(d.valueOf())?'—':new Intl.DateTimeFormat(locale(lang),{weekday:'short',month:'short',day:'numeric',timeZone:'Asia/Tehran'}).format(d)}
function dialogContent(city,lang,v){
 const l=L(lang);
 if(!v)return '<p class="gerdoo-weather-message" role="status">'+esc(l.failed)+'</p><button class="button secondary" data-act="weatherRefresh">'+esc(l.retry)+'</button>';
 const d=v.data,[ci,symbol]=condition(d.current.weather_code),date=new Date(v.when);
 const fetched=new Intl.DateTimeFormat(locale(lang),{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tehran'}).format(date);
 const cacheText=Date.now()-v.when>=TTL?'<p class="gerdoo-weather-cached">'+esc(l.cache)+'</p>':'';
 return cacheText+'<div class="gerdoo-weather-current"><span class="gerdoo-weather-symbol" aria-hidden="true">'+symbol+'</span><div><small>'+esc(l.now)+'</small><strong dir="ltr">'+num(d.current.temperature_2m,lang)+'</strong><span>'+esc(l.conditions[ci])+'</span></div><div class="gerdoo-weather-today"><small>'+esc(l.today)+'</small><span>'+esc(l.high)+' '+num(d.daily.temperature_2m_max[0],lang)+'</span><span>'+esc(l.low)+' '+num(d.daily.temperature_2m_min[0],lang)+'</span></div></div><h3>'+esc(l.next)+'</h3><div class="gerdoo-weather-days">'+d.daily.time.slice(1,8).map((day,i)=>{const j=i+1,[k,s]=condition(d.daily.weather_code[j]);return '<div class="gerdoo-weather-day"><b>'+esc(dateLabel(day,lang))+'</b><span title="'+esc(l.conditions[k])+'"><span aria-hidden="true">'+s+'</span> '+esc(l.conditions[k])+'</span><div class="gerdoo-weather-range"><b aria-label="'+esc(l.high)+'" dir="ltr">'+num(d.daily.temperature_2m_max[j],lang)+'</b><span aria-label="'+esc(l.low)+'" dir="ltr">'+num(d.daily.temperature_2m_min[j],lang)+'</span></div></div>'}).join('')+'</div><p class="gerdoo-weather-source">'+esc(l.forecast)+'<br><a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">'+esc(l.source)+'</a> · '+esc(l.updated)+' '+esc(fetched)+'</p>'
}
function shell(city,lang){return '<section id="gerdoo-weather-dialog" class="gerdoo-weather-panel" data-city="'+esc(city)+'" aria-live="polite"><p class="gerdoo-weather-message">'+esc(L(lang).loading)+'</p></section>'}
function loadDialog(city,lang,force=false){
 const el=document.getElementById('gerdoo-weather-dialog');if(!el||el.dataset.city!==city)return;
 const old=read(city);if(old&&Date.now()-old.when<STALE&&!force)el.innerHTML=dialogContent(city,lang,old);
 else el.innerHTML='<p class="gerdoo-weather-message">'+esc(L(lang).loading)+'</p>';
 get(city,force).then(v=>{if(el.isConnected&&el.dataset.city===city&&document.documentElement.lang===lang)el.innerHTML=dialogContent(city,lang,v);updateButton(city,lang,v)})
}
setInterval(()=>{if(!document.hidden&&cities[selected])get(selected).then(v=>updateButton(selected,language,v))},TTL);
window.GerdooWeather={button,mount,shell,loadDialog,title:lang=>L(lang).title};
})();
