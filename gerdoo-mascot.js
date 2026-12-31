/* Recurring, lightweight mascot acts in measured free space. */
(() => {
'use strict';
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const label={fa:'گردو را به نشان بالای صفحه برگردان',en:'Send Gerdoo back to the logo',ar:'أعد گردو إلى الشعار أعلى الصفحة'};
const actions={home:'run',explore:'hop',place:'peek',saved:'pause',passport:'hop',more:'peek',stories:'pause',planner:'run',season:'hop',services:'peek'};
let lastKey='',activePage='',button=null,motion=null,returning=false,schedule=null,generation=0,actIndex=0,lastTrack=null,lastPeek=null,peekIndex=0;
const repertoire=['run','peek','hop','peek','pause','peek'];
const peekSides=['left','right','bottom','top'];
const durations={run:3600,hop:4000,peek:3500,pause:3900};
const rest=()=>900+Math.floor(Math.random()*201);
const eligible=()=>!!actions[activePage]&&!!Element.prototype.animate&&!muted();
const muted=()=>document.hidden||reduced.matches||!!document.querySelector('#modal[open]');
function clear(){
 generation++;clearTimeout(schedule);schedule=null;returning=false;
 if(motion){motion.cancel();motion=null}
 if(button){button.remove();button=null}
}
function intersects(a,b){return a.x<b.right&&a.x+a.w>b.left&&a.y<b.bottom&&a.y+a.h>b.top}
function visibleRect(el){const r=el.getBoundingClientRect();return r.width&&r.height&&r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight?r:null}
function diversity(x,y,d,prior=lastTrack){
 if(!prior)return 0;
 const distance=Math.hypot(x+d/2-prior.x-prior.d/2,(y-prior.y)*1.8);
 return Math.min(125,distance*.45)-Math.max(0,80-distance)*1.6;
}
function safeTrack(action){
 const main=document.querySelector('main.wrap'),bar=document.querySelector('.topbar'),logo=document.querySelector('.topbar .mark');
 if(!main||!bar||!logo)return null;
 const mr=main.getBoundingClientRect(),hr=bar.getBoundingClientRect();
 const size=innerWidth<=620?36:42;
 const maxDistance=innerWidth<=620?220:340;
 const nav=document.querySelector('.mobile-nav'),nr=nav&&getComputedStyle(nav).display!=='none'?visibleRect(nav):null;
 const limit=Math.min(innerHeight-12,nr?nr.top-8:innerHeight-12);
 const cards='.card,.place-card,.entry-card,.discovery-card,.gerdoo-saved-card,.gerdoo-profile-hero,.gerdoo-passport-cover,.gerdoo-saved-hero,.gerdoo-memory-link,.home-travel-banner,.panel,.detail-intro,.hero,article';
 const obstacles=[];
 for(const el of document.querySelectorAll('#app :is(button,a,input,textarea,select,summary,label,img,p,h1,h2,h3,h4,small,svg,[role="button"],'+cards+')')){
  if(getComputedStyle(el).visibility==='hidden')continue;
  const r=visibleRect(el);if(r)obstacles.push(r);
 }
 // A clipped sprite really emerges from a card edge, not across its content.
 // Rotate the art so its head leads from either side or beneath the card.
 if(action==='peek'){
  const controls=Array.from(document.querySelectorAll('#app input,#app textarea,#app select,#app .mobile-nav button,#app .topbar button')).map(visibleRect).filter(Boolean);
  const order=peekSides.map((_,i)=>peekSides[(peekIndex+i)%peekSides.length]);
  for(const side of order){
   let best=null;
   const vertical=side==='top'||side==='bottom';
   for(const el of main.querySelectorAll(cards)){
    const r=visibleRect(el);if(!r||r.width<size+12||r.height<size+12)continue;
    // On narrow phones a slightly inset peek is preferable to a
    // nearly invisible character: keep the clipped face tappable.
    const baseEdge=side==='top'?r.top-1:side==='bottom'?r.bottom+1:side==='left'?r.left-1:r.right+1;
    const positions=vertical?[r.left+10,r.right-size-10,r.left+(r.width-size)/2]:[r.top+10,r.bottom-size-10,r.top+(r.height-size)/2];
    for(const inset of [0,10,18])for(const reveal of [size-5,Math.round(size*.76),Math.round(size*.62),Math.round(size*.45)])for(const cross of positions){
     const edge=baseEdge+inset*(side==='left'||side==='top'?1:-1);
     const x=vertical?cross:side==='left'?edge-reveal:edge;
     const y=vertical?(side==='top'?edge-reveal:edge):cross;
     const strip={x:x-1,y:y-1,w:(vertical?size:reveal)+2,h:(vertical?reveal:size)+2};
     if(strip.x<2||strip.x+strip.w>innerWidth-2||strip.y<hr.bottom+2||strip.y+strip.h>limit)continue;
     // Prefer truly empty strips; a briefly overlapping card edge is
     // permitted by the owner, but don't cover input or navigation controls.
     const overlaps=obstacles.filter(o=>intersects(strip,o)).length;
     if(!inset&&overlaps)continue;
     if(inset&&(!overlaps||controls.some(cr=>intersects(strip,cr))))continue;
     const score=reveal*5-inset*6-overlaps*10-(y-hr.bottom)*.07+diversity(x,y,0,lastPeek||lastTrack);
     if(!best||score>best.score)best={x,y,edge,reveal,size,d:0,side,score};
    }
   }
   if(best){peekIndex=(peekSides.indexOf(side)+1)%peekSides.length;return best}
  }
 }
 // Search measured whitespace across the full page, preferring longer tracks.
 // For every possible row the forbidden horizontal intervals are expanded for
 // the sprite's box, so even its entire interpolated run stays clear of content.
 const candidates=[],keys=new Set();
 const add=(x,y,w,kind)=>{if(w<size+6||y<2||y+size+9>=limit)return;const k=[Math.round(x),Math.round(y),Math.round(w)].join(',');if(!keys.has(k)){keys.add(k);candidates.push({x,y,w,kind})}};
 const left=Math.max(3,mr.left-8),right=Math.min(innerWidth-3,mr.right+8);
 const y=Math.max(hr.bottom+18,85),lineLeft=Math.max(5,mr.left+8),lineRight=Math.min(innerWidth-5,mr.right-8);
 add(4,y,left-8,'gutter');add(right,y,innerWidth-right-4,'gutter');
 for(const heading of main.querySelectorAll('.page-head,.section-head,.gerdoo-inline-head,.discovery-back')){
  const r=visibleRect(heading);if(r&&r.top>=hr.bottom&&r.height>=size-2)add(r.left+2,r.top+(r.height-size)/2,r.width-4,'heading');
 }
 const lower=Math.min(limit,Math.max(hr.bottom+250,innerHeight*.88));
 const addRow=yy=>{if(yy>=hr.bottom+8&&yy+size+9<lower)add(lineLeft,yy,lineRight-lineLeft,'space')};
 // Position rows immediately before/after actual element edges as well as sampling
 // regularly; this finds narrow section gaps that an arbitrary grid would miss.
 for(const r of obstacles){addRow(Math.ceil(r.bottom+8));addRow(Math.floor(r.top-size-6))}
 for(let yy=Math.ceil(hr.bottom+9);yy+size+9<lower;yy+=18)addRow(yy);
 add(6,Math.max(5,hr.top+(hr.height-size)/2),innerWidth-12,'header');
 let best=null;
 for(const c of candidates){
  const start=Math.max(4,c.x),end=Math.min(innerWidth-4,c.x+c.w)-size-4;
  if(end-start<6)continue;
  const top=c.y-8,bottom=c.y+size+6;
  const blocked=obstacles.filter(r=>r.top<bottom&&r.bottom>top)
   .map(r=>[Math.max(start,r.left-size-4),Math.min(end,r.right+4)])
   .filter(r=>r[1]>r[0]).sort((a,b)=>a[0]-b[0]);
  let cursor=start;
  const consider=(lo,hi)=>{
   const d=Math.min(maxDistance,hi-lo);if(d<6)return;
   const base=d+(c.kind==='heading'?16:c.kind==='space'?12:c.kind==='header'?-20:0)-Math.max(0,c.y-hr.bottom)*.045;
   for(const x of new Set([lo,lo+Math.max(0,(hi-lo-d)/2),hi-d])){
    const score=base+diversity(x,c.y,d);
    if(!best||score>best.score)best={x,y:c.y,d,size,score};
   }
  };
  for(const [lo,hi] of blocked){if(lo>cursor)consider(cursor,lo);cursor=Math.max(cursor,hi)}
  if(cursor<end)consider(cursor,end);
 }
 return best;
}
const position=(x,y,scale=1,rotate=0)=>'translate3d('+x+'px,'+y+'px,0) scale('+scale+') rotate('+rotate+'deg)';
const frame=(x,y,opacity=1,scale=1,rotate=0,offset)=>({transform:position(x,y,scale,rotate),opacity,...(offset===undefined?{}:{offset})});
function keyframes(track,action,reverse){
 if(action==='peek'&&track.edge!==undefined){
  const {side,edge,size}=track;
  const peekFrame=(rise,opacity,offset)=>{
   const hidden=size-rise;
   const x=side==='left'?edge-rise:side==='right'?edge-hidden:track.x;
   const y=side==='top'?edge-rise:side==='bottom'?edge-hidden:track.y;
   const clip=side==='top'?'0 0 '+hidden+'px 0':side==='bottom'?hidden+'px 0 0 0':side==='left'?'0 '+hidden+'px 0 0':'0 0 0 '+hidden+'px';
   return {...frame(x,y,opacity,1,0,offset),clipPath:'inset('+clip+')'};
  };
  const n=track.reveal;
  return [peekFrame(0,0,0),peekFrame(1,1,.04),peekFrame(n,1,.23),peekFrame(n-3,1,.46),peekFrame(n,1,.63),peekFrame(n,1,.78),peekFrame(1,1,.96),peekFrame(0,0,1)];
 }
 let {x,y,d}=track;
 if((document.documentElement.dir==='rtl')!==reverse){x+=d;d=-d}
 const m=x+d/2,end=x+d;
 if(action==='hop')return [frame(x,y,0,.8,0,0),frame(x,y,1,1,0,.06),frame(m,y-6,1,1,4,.36),frame(m,y,1,1,-2,.50),frame(end,y-5,1,1,-4,.68),frame(end,y,1,1,0,.94),frame(end,y,0,.8,0,1)];
 if(action==='peek')return [frame(x,y+3,0,.75,-7,0),frame(x,y,1,1,-7,.07),frame(x,y,1,1,7,.43),frame(x,y,1,1,-3,.62),frame(x,y,1,1,0,.94),frame(x,y+4,0,.78,0,1)];
 if(action==='pause')return [frame(x,y,0,.85,0,0),frame(m,y,1,1,0,.07),frame(m,y,1,1,-5,.44),frame(m,y,1,1,5,.62),frame(m,y,1,1,0,.94),frame(m,y,0,.85,0,1)];
 return [frame(x,y,0,.85,0,0),frame(x,y,1,1,0,.06),frame(m,y,1,1,0,.55),frame(end,y,1,1,0,.94),frame(end,y,0,.85,0,1)];
}
function makeButton(){
 const el=document.createElement('button');el.type='button';el.className='gerdoo-mascot-float';el.setAttribute('aria-label',label[document.documentElement.lang]||label.fa);
 el.innerHTML='<span class="gerdoo-mascot-art" aria-hidden="true"><i class="gerdoo-mascot-left"></i><i class="gerdoo-mascot-right"></i><i class="gerdoo-mascot-torso"></i></span>';
 el.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();returnToLogo()});
 // Freeze the moving target for keyboard focus; the ordinary button activates on Enter/Space.
 el.addEventListener('focus',()=>{if(!returning&&motion){motion.pause();const time=motion.currentTime||0;if(time<500||time>(motion.effect?.getTiming().duration||3500)-500)motion.currentTime=1600;el.dataset.trot='false'}});
 el.addEventListener('blur',()=>{if(!returning&&motion&&motion.playState==='paused')motion.play()});
 document.body.append(el);return el;
}
function returnToLogo(){
 if(!button||returning||muted())return;
 const logo=document.querySelector('.topbar .mark');if(!logo){clear();return}
 const from=button.getBoundingClientRect(),target=logo.getBoundingClientRect(),currentClip=getComputedStyle(button).clipPath||'none';
 if(!target.width||!target.height){clear();return}
 returning=true;clearTimeout(schedule);schedule=null;
 if(motion)motion.cancel();
 const x=from.left,y=from.top,toX=target.left+(target.width-from.width)/2,toY=target.top+(target.height-from.height)/2;
 button.style.pointerEvents='none';button.tabIndex=-1;button.dataset.trot='true';delete button.dataset.peek;
 if(document.activeElement===button)button.blur();
 window.scrollTo({top:0,behavior:'smooth'});
 const duration=Math.min(1100,Math.max(500,Math.hypot(toX-x,toY-y)*1.8));
 motion=button.animate([{...frame(x,y,1,1,0,0),clipPath:currentClip==='none'?'inset(0px)':currentClip},{...frame(x+(toX-x)*.58,y+(toY-y)*.58-8,1,1,0,.55),clipPath:'inset(0px)'},{...frame(toX,toY,0,.42,0,1),clipPath:'inset(0px)'}],{duration,easing:'ease-in',fill:'both'});
 const ticket=generation,returnMotion=motion;
 motion.onfinish=()=>{if(ticket===generation&&motion===returnMotion){clear();queue(rest())}};
}
function queue(delay=rest(),replace=false){
 if(replace){clearTimeout(schedule);schedule=null}
 if(!eligible()||button||schedule!==null)return;
 const ticket=generation;
 schedule=setTimeout(()=>{if(ticket!==generation)return;schedule=null;start(ticket)},delay);
}
function start(ticket){
 if(ticket!==generation||!eligible()||button)return;
 const action=repertoire[actIndex%repertoire.length];const reverse=(Math.floor(actIndex/repertoire.length)+actIndex)%2===1;
 const track=safeTrack(action);
 if(!track){queue(1000);return}
 actIndex++;lastTrack=track;if(track.edge!==undefined)lastPeek=track;
 button=makeButton();if(track.side)button.dataset.peek=track.side;button.dataset.trot=action==='run'?'true':'false';
 motion=button.animate(keyframes(track,action,reverse),{duration:durations[action],easing:'linear',fill:'both'});
 const current=motion;
 motion.onfinish=()=>{if(ticket===generation&&motion===current&&!returning){clear();queue()}};
}
function afterNavigation(page,key){
 if(key===lastKey){
  if(button&&!returning){clear();queue(220)}
  else if(!returning)queue(220);
  return;
 }
 lastKey=key;activePage=page;actIndex=Math.max(0,repertoire.indexOf(actions[page]));lastTrack=null;lastPeek=null;peekIndex=0;clear();
 // Navigation often resets scroll immediately after render; wait for the new layout.
 queue(180);
}
function onScroll(){
 if(returning)return;
 if(button)clear();
 // Scroll events only move one pending retry; no animation during motion.
 queue(240,true);
}
function refreshAvailability(){
 if(!eligible()){if(button||schedule!==null)clear();return}
 if(!returning)queue(180);
}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('resize',()=>{if(returning)return;if(button)clear();queue(240,true)},{passive:true});
document.addEventListener('visibilitychange',refreshAvailability);
document.addEventListener('toggle',e=>{if(e.target?.id==='modal')refreshAvailability()},true);
const dialog=document.getElementById('modal');
if(dialog&&typeof MutationObserver==='function')new MutationObserver(refreshAvailability).observe(dialog,{attributes:true,attributeFilter:['open']});
reduced.addEventListener?.('change',refreshAvailability);
window.GerdooMascot={afterNavigation};
})();
