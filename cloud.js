/* Gerdoo account data. Only a public Supabase key belongs in this file. */
(() => {
'use strict';
const URL='https://ipaikgtprbnwbjfeygcp.supabase.co';
const KEY='sb_publishable_dXMPKFVN_SSMs7JZa4X9Lw_h4ucr8sp';
const SESSION='gerdoo.cloud.session.v1', GUEST='gerdou.app.v1';
let session=null, baseline=null, pending={}, busy=null, refreshJob=null, listener=()=>{};
const copy=x=>JSON.parse(JSON.stringify(x));
function read(k,fallback){try{return JSON.parse(localStorage.getItem(k)||'null')??fallback}catch{return fallback}}
function put(k,v){localStorage.setItem(k,JSON.stringify(v))}
const cacheKey=id=>'gerdoo.cloud.cache.'+id, queueKey=id=>'gerdoo.cloud.queue.'+id;
const empty=()=>({lang:'fa',city:'yazd',mode:'auto',profile:null,saved:[],visited:[],plans:{},stories:[],userReviews:[],ready:true});
const isUUID=x=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(x));
const validCities=['yazd','ahvaz','isfahan'];
const username=x=>String(x||'').trim().toLowerCase();
const internalId=x=>username(x)+'@accounts.gerdoo.invalid';
function err(code,status=0){return Object.assign(new Error(code),{code,status})}
async function req(path,body,options={}){
 if(KEY.startsWith('__'))throw err('unavailable');
 const headers={apikey:KEY,Accept:'application/json',...options.headers};
 if(options.token)headers.Authorization='Bearer '+options.token;
 if(body!==undefined)headers['Content-Type']='application/json';
 let r;try{r=await fetch(URL+path,{method:options.method||(body===undefined?'GET':'POST'),headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(15000)})}catch{throw err('network')}
 const data=await r.json().catch(()=>null);
 if(!r.ok)throw err(data?.code||data?.error_code||'server',r.status);
 return data;
}
function storeSession(data){
 if(!data?.access_token||!data?.refresh_token||!data?.user?.id||!data.user.email?.endsWith('@accounts.gerdoo.invalid'))throw err('invalid');
 session={id:data.user.id,username:data.user.email.split('@')[0],access:data.access_token,refresh:data.refresh_token,expires:Date.now()+Number(data.expires_in||3600)*1000};
 put(SESSION,session);return session;
}
async function token(){
 if(!session)throw err('signedout');
 if(session.expires>Date.now()+60000)return session.access;
 if(refreshJob)return refreshJob;
 const prior=session;
 refreshJob=(async()=>{try{
 const newer=read(SESSION,null);if(newer?.id===prior.id&&newer.refresh!==prior.refresh&&newer.expires>Date.now()+60000){session=newer;return session.access}
 const data=await req('/auth/v1/token?grant_type=refresh_token',{refresh_token:prior.refresh});
 if(session?.id!==prior.id)throw err('signedout');return storeSession(data).access;
 }catch(e){if([400,401,403].includes(e.status)){if(session?.id===prior.id){localStorage.removeItem(SESSION);session=null;listener('expired')}}throw e}finally{refreshJob=null}})();
 return refreshJob;
}
async function db(path,method='GET',body,headers={}){
 const id=session?.id,t=await token();if(session?.id!==id)throw err('signedout');
 return req('/rest/v1/'+path,body,{method,token:t,headers});
}
function clean(state){
 const data=empty();for(const k of Object.keys(data))if(state[k]!==undefined)data[k]=copy(state[k]);
 data.lang=['fa','en','ar'].includes(data.lang)?data.lang:'fa';data.city=validCities.includes(data.city)?data.city:'yazd';
 data.mode=['auto','light','dark'].includes(data.mode)?data.mode:'auto';
 data.stories=(Array.isArray(data.stories)?data.stories:[]).filter(s=>validCities.includes(s.city));
 data.saved=Array.isArray(data.saved)?data.saved:[];data.visited=Array.isArray(data.visited)?data.visited:[];
 data.userReviews=Array.isArray(data.userReviews)?data.userReviews:[];data.ready=true;
 return data;
}
const pairs=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])];
function rows(st,cityOf){
 const p=st.profile||{};const result={profiles:{profile:{first_name:p.firstName||null,last_name:p.lastName||null,age:p.age||null,residence:p.residence||null,language:st.lang,theme:st.mode,city:st.city}},memories:{},place_activity:{},plans:{},reviews:{}};
 for(const s of st.stories){if(isUUID(s.id))result.memories[s.id]={id:s.id,city:s.city,title:s.title,body:s.text,entry_date:s.date}}
 for(const id of new Set([...st.saved,...st.visited])){const city=cityOf(id);if(validCities.includes(city))result.place_activity[city+'|'+id]={city,place_id:id,favorite:st.saved.includes(id),visited:st.visited.includes(id)}}
 for(const city of validCities){if(st.plans?.[city])result.plans[city]={city,data:st.plans[city]}}
 for(const r of st.userReviews){if(validCities.includes(r.city))result.reviews[r.city+'|'+r.place]={city:r.city,place_id:r.place,rating:r.rating,body:r.text,pros:r.pros||'',cons:r.cons||''}}
 return result;
}
function filterFor(table,key,id){
 const owner='user_id=eq.'+encodeURIComponent(id);if(table==='profiles')return owner;
 if(table==='memories')return owner+'&id=eq.'+encodeURIComponent(key);
 if(table==='plans')return owner+'&city=eq.'+encodeURIComponent(key);
 const [city,place]=key.split('|');return owner+'&city=eq.'+encodeURIComponent(city)+'&place_id=eq.'+encodeURIComponent(place);
}
function diff(prev,next,cityOf){
 const a=rows(prev,cityOf),b=rows(next,cityOf);
 for(const table of Object.keys(a))for(const k of pairs(a[table],b[table]))if(JSON.stringify(a[table][k])!==JSON.stringify(b[table][k]))pending[table+'::'+k]={table,key:k,data:b[table][k]??null};
}
async function push(op,id){
 const {table,key,data}=op,where=filterFor(table,key,id);
 if(data===null)return db(table+'?'+where,'DELETE');
 if(table==='reviews'){
  const existing=await db('reviews?select=id&'+where);
  if(existing.length){const {rating,body,pros,cons}=data;return db('reviews?'+where,'PATCH',{rating,body,pros,cons})}
  return db('reviews','POST',data);
 }
 const conflict={profiles:'user_id',memories:'id',place_activity:'user_id,place_id,city',plans:'user_id,city'}[table];
 return db(table+'?on_conflict='+conflict,'POST',{...data,user_id:id},{Prefer:'resolution=merge-duplicates,return=minimal'});
}
async function flush(){
 if(busy)return busy;if(!session||!Object.keys(pending).length)return;
 const id=session.id;
 busy=(async()=>{listener('syncing');try{
 while(session?.id===id&&Object.keys(pending).length){
 const [k,value]=Object.entries(pending)[0];await push(value,id);
 if(session?.id!==id)return;
 if(pending[k]===value){delete pending[k];put(queueKey(id),pending)}
 }
 if(session?.id===id)listener('synced');
 }catch{if(session?.id===id)listener('offline')}finally{busy=null}})();return busy;
}
function applyRemote(source,op){
 const {table,data,key}=op;
 if(table==='profiles'&&data){const p=data;source.lang=p.language;source.city=p.city;source.mode=p.theme;source.profile=p.first_name||p.last_name?{firstName:p.first_name||'',lastName:p.last_name||'',name:[p.first_name,p.last_name].filter(Boolean).join(' '),age:p.age,residence:p.residence||''}:null}
 if(table==='memories'){source.stories=source.stories.filter(s=>s.id!==key);if(data)source.stories.unshift({id:data.id,city:data.city,title:data.title,text:data.body,date:data.entry_date})}
 if(table==='place_activity'){const place=key.split('|')[1];source.saved=source.saved.filter(x=>x!==place);source.visited=source.visited.filter(x=>x!==place);if(data?.favorite)source.saved.push(place);if(data?.visited)source.visited.push(place)}
 if(table==='plans'){if(data)source.plans[data.city]=data.data;else delete source.plans[key]}
 if(table==='reviews'){const [city,place]=key.split('|');source.userReviews=source.userReviews.filter(r=>r.city!==city||r.place!==place);if(data)source.userReviews.unshift({city,place,rating:data.rating,text:data.body,pros:data.pros,cons:data.cons,date:(data.created_at||new Date().toISOString()).slice(0,10)})}
}
async function load(defaults){
 const id=session.id;pending=read(queueKey(id),{});const old=read(cacheKey(id),null);
 let result=clean({...empty(),lang:defaults.lang,city:defaults.city,mode:defaults.mode});
 try{
 const [p,m,a,pl,r]=await Promise.all(['profiles','memories','place_activity','plans','reviews'].map(table=>db(table+'?user_id=eq.'+encodeURIComponent(id)+'&select=*')));
 if(session?.id!==id)throw err('signedout');
 if(p[0])applyRemote(result,{table:'profiles',data:p[0]});
 for(const item of m)applyRemote(result,{table:'memories',key:item.id,data:item});
 for(const item of a)applyRemote(result,{table:'place_activity',key:item.city+'|'+item.place_id,data:item});
 for(const item of pl)applyRemote(result,{table:'plans',key:item.city,data:item});
 for(const item of r)applyRemote(result,{table:'reviews',key:item.city+'|'+item.place_id,data:item});
 for(const op of Object.values(pending))applyRemote(result,op);
 if(!p.length&&!pending['profiles::profile']){pending['profiles::profile']={table:'profiles',key:'profile',data:{language:result.lang,city:result.city,theme:result.mode}};put(queueKey(id),pending)}
 result.stories.sort((x,y)=>String(y.date).localeCompare(String(x.date)));
 baseline=copy(result);put(cacheKey(id),result);listener('synced');flush();return result;
 }catch(e){if(session?.id!==id||!old)throw e;baseline=clean(old);listener('offline');return baseline}
}
async function enter(name,password,registration,defaults){
 name=username(name);if(!/^(?=[a-z0-9_.]{3,24}$)[a-z0-9_]+(?:[.][a-z0-9_]+)*$/.test(name)||password.length<8||new TextEncoder().encode(password).length>72)throw err('invalid');
 if(registration)await req('/functions/v1/gerdoo-register',{username:name,password},{token:KEY});
 const data=await req('/auth/v1/token?grant_type=password',{email:internalId(name),password});
 storeSession(data);
 try{return await load(defaults)}catch(e){localStorage.removeItem(SESSION);session=null;throw e}
}
async function restore(defaults){
 const s=read(SESSION,null);if(!s?.id||!s.refresh)return null;session=s;
 try{await token();return await load(defaults)}catch(e){if(!session)return null;const cached=read(cacheKey(s.id),null);if(cached){baseline=clean(cached);pending=read(queueKey(s.id),{});listener('offline');return baseline}localStorage.removeItem(SESSION);session=null;return null}
}
function saveState(state,cityOf){
 if(!session)return false;
 const next=clean(state);if(!baseline)baseline=empty();
 diff(baseline,next,cityOf);put(queueKey(session.id),pending);put(cacheKey(session.id),next);baseline=copy(next);flush();return true
}
async function leave(){
 await flush();if(!session)return;
 try{await req('/auth/v1/logout?scope=local',{}, {token:await token()})}catch{}
 localStorage.removeItem(SESSION);session=null;pending={};baseline=null;listener('signedout');
}
function guest(){return read(GUEST,{});}
function mergeGuest(current,old){
 const out=clean(current);out.saved=[...new Set([...out.saved,...(old.saved||[])])];out.visited=[...new Set([...out.visited,...(old.visited||[])])];
 for(const m of old.stories||[]){if(!validCities.includes(m.city)||out.stories.some(s=>s.city===m.city&&s.title===m.title&&s.text===m.text&&s.date===m.date))continue;out.stories.push({...m,id:crypto.randomUUID()})}
 for(const city of validCities)if(!out.plans[city]&&old.plans?.[city])out.plans[city]=old.plans[city];
 for(const r of old.userReviews||[])if(!out.userReviews.some(x=>x.city===r.city&&x.place===r.place))out.userReviews.push(r);
 if(!out.profile&&old.profile)out.profile=old.profile;return out;
}
async function ratingSummary(){return req('/rest/v1/rpc/gerdoo_rating_summary',{}, {token:session?await token():KEY})}
async function socialRpc(name,args={},authRequired=false){if(!/^gerdoo_[a-z0-9_]+$/.test(name))throw err('invalid');if(authRequired&&!session)throw err('signedout');return req('/rest/v1/rpc/'+name,args,{token:session?await token():KEY})}
window.GerdooCloud={socialRpc,enter,restore,saveState,leave,flush,guest,mergeGuest,ratingSummary,get account(){return session?{id:session.id,username:session.username}:null},onStatus(fn){listener=fn}};
window.addEventListener('online',()=>flush());
})();
