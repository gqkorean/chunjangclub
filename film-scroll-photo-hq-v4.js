(()=>{
 const phone=matchMedia('(max-width: 760px)').matches &&
  (matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0||new URLSearchParams(location.search).get('qa-mobile')==='1');
 if(!phone||matchMedia('(prefers-reduced-motion: reduce)').matches||!window.gsap||!window.ScrollTrigger||!HTMLImageElement.prototype.decode)return;
 const sizes={'01':192,'02':190,'03':190,'04':190,'05':190,'06':190,'08':190};
 const views=new Map(), detail=new Map(), failures=new Map(), sheetUse=new WeakMap();
 let sheetClock=0;
 function touchSheet(img){sheetUse.set(img,++sheetClock)}
 function trimSheets(){
  // Keep three decoded sheets so the current, preceding and approaching
  // frames can coexist during a swipe without repeatedly decoding a sheet.
  while(detail.size>48){
   let oldest=null,oldestUse=Infinity;
   for(const img of detail.values()){
    const last=sheetUse.get(img)||0;
    if(last<oldestUse){oldest=img;oldestUse=last;}
   }
   if(!oldest)break;
   for(const [key,img] of detail)if(img===oldest)detail.delete(key);
  }
 }
 const tailCount=document.documentElement.dataset.tailFrames==='20'?20:16; const tailMs=tailCount===20?420:350; let clock=0, frameReq=0, gesture=0, dragStart=null, trailing=null;
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const code=v=>v?.dataset.src?.match(/\/(\d\d)-/)?.[1];
 const exactPath=(k,i)=>'assets/film/all-photo-hq/'+k+'/'+String(i).padStart(3,'0')+'.webp';
 const posterFrame=v=>Math.round((Number(v.dataset.startFraction)||0)*(Number(v.dataset.endFrame)||sizes[code(v)]-2));
 const decode=url=>{const img=new Image(); img.decoding='async'; img.src=url; return img.decode().then(()=>img);};
 function refresh(){if(!frameReq)frameReq=requestAnimationFrame(()=>{frameReq=0;for(const v of visible())paint(v);pump();});}
 function prime(video){
  const k=code(video);
  if(!sizes[k])return false;
  if(!video.dataset.photoPoster){video.dataset.photoPoster='1';video.poster=exactPath(k,posterFrame(video));if(k==='03')requestFrame({k,end:139,from:'02'},0,'next');}
  return true;
 }
 function visible(){
  return [...views.values()].filter(v=>{
   const p=v.canvas.parentElement,r=p.getBoundingClientRect();
   return r.width>0&&r.bottom>0&&r.top<innerHeight&&getComputedStyle(p).visibility==='visible';
  }).sort((a,b)=>b.priority-a.priority);
 }
 function paint(v){
  const c=v.canvas,parent=c.parentElement,h=parent.clientHeight,w=parent.clientWidth;
  if(!h||!w)return;
  const oh=Math.min(720,Math.max(1,Math.round(h*Math.min(devicePixelRatio||1,1.5)))),ow=Math.max(1,Math.round(w/h*oh));
  const previous=Number(c.dataset.frame),wanted=v.wanted;
  if(v.paintTarget!==wanted){
   if(v.paintTarget!==undefined)v.paintDirection=Math.sign(wanted-v.paintTarget);
   v.paintTarget=wanted;
  }
  const direction=trailing?.v===v?trailing.dir:(v.k==='08'?v.dir:(v.paintDirection||v.dir));
  const allowed=i=>!Number.isFinite(previous)||(i-previous)*direction>=0;
  let index=-1,src=null;
  // Show the closest decoded frame in this shot without reversing the playhead.
  for(let gap=0;gap<=26&&!src;gap++){
   for(const i of gap?[wanted-gap*direction]:[wanted]){
    if(i<0||i>v.end||!allowed(i)||(trailing?.v===v&&(i-wanted)*direction>0))continue;
    const item=detail.get(v.k+':'+i);
    if(item){index=i;src=item;break;}
   }
  }
  c.dataset.target=String(wanted);
  if(!src)return;
  if(trailing?.v===v)trailing.last=index;
  const key=[index,ow,oh].join(':');
  if(v.key!==key){
   if(c.width!==ow)c.width=ow;if(c.height!==oh)c.height=oh;
   const atlas=true,sw=src.naturalWidth/4,sh=src.naturalHeight/4,cell=index%16;
   const ratio=Math.max(ow/sw,oh/sh),cw=ow/ratio,ch=oh/ratio;
   const sx=atlas?(cell%4)*sw:0,sy=atlas?Math.floor(cell/4)*sh:0;
   v.ctx.drawImage(src,sx+(sw-cw)/2,sy+(sh-ch)/2,cw,ch,0,0,ow,oh);
   c.dataset.frame=String(index);c.dataset.quality='detail';v.key=key;
  }
  const cacheKey=v.k+':'+index;detail.delete(cacheKey);detail.set(cacheKey,src);touchSheet(src);
  c.style.display='block';v.video.style.visibility='hidden';
  if(v.k==='08'&&v.video.dataset.endFrame&&wanted>=v.end&&index>=v.end-1&&direction>0)window.filmMixFrameDone?.(c,v.end);
 }
 const inflight=new Map();
 function requestFrame(v,i,kind){
  if(i<0||i>v.end||inflight.size>=3)return;
  const frameKey=v.k+':'+i,sheet=Math.floor(i/16);
  const key=v.k+':sheet:'+sheet;
  if(detail.has(frameKey)||inflight.has(key)||(failures.get(key)||0)>performance.now())return;
  const img=new Image(), job={v,i,kind,img,t:performance.now(),canceled:false};
  inflight.set(key,job);
  img.decoding='async';
  img.fetchPriority=kind==='exact'?'high':kind==='lead'?'auto':'low';
  const atlasBase=v.k==='03'?'assets/film/noodle-atlas/mobile/':'assets/film/mobile-atlas/'+v.k+'/';
  img.src=atlasBase+String(sheet+1).padStart(2,'0')+'.webp';
  img.decode().then(()=>{
   if(job.canceled)return;
   failures.delete(key);
   for(let frame=sheet*16;frame<Math.min(sizes[v.k],sheet*16+16);frame++)detail.set(v.k+':'+frame,img);
   touchSheet(img);trimSheets();
  },()=>{if(!job.canceled)failures.set(key,performance.now()+4000);}).finally(()=>{
   if(inflight.get(key)===job)inflight.delete(key);
   refresh();
  });
 }
 function pump(){
  const active=visible(), now=performance.now(), main=active[0];
  if(!main)return;
  const moving=now-(main.motionTime||0)<155 && Math.abs(main.motionRate||0)>.025;
  const dir=main.paintDirection||main.dir;
  const lead=clamp(Math.round(Math.abs(main.motionRate||0)*230),5,25);
  for(const [key,j] of inflight){
   const related=active.some(v=>v.k===j.v.k&&Math.abs(v.wanted-j.i)<30);
   const obsolete=j.kind==='next'?main.k!==j.v.from&&main.k!==j.v.k:
    !related || (j.kind==='near'&&moving&&((j.i-main.wanted)*dir< -3)&&now-j.t>95);
   // Keep same-scene exact requests alive on slower connections so they can
   // populate the cache instead of being repeatedly restarted mid-download.
   const sameScene=active.some(v=>v.k===j.v.k);
   if(obsolete&&(j.kind!=='exact'||!sameScene||now-j.t>600)){
    j.canceled=true;inflight.delete(key);j.img.removeAttribute('src');
   }
  }
  requestFrame(main,main.wanted,'exact');
  for(const v of active.slice(1))requestFrame(v,v.wanted,'exact');
  if(moving){
   for(const d of [lead, Math.max(3,Math.floor(lead/2)),lead+5]){
    if(inflight.size>=3)break;
    requestFrame(main,clamp(main.wanted+dir*d,0,main.end),'lead');
   }
  }else{
   for(const d of [1,3,6,9,12,-1]){
    if(inflight.size>=2)break;
    requestFrame(main,main.wanted+d*dir,'near');
   }
  }
  // Use spare capacity to prepare the next shot before a fast swipe reaches it.
  if(inflight.size>=2||!detail.has(main.k+':'+main.wanted))return;
  const order=['01','02','03','04','05','06','08'], p=order.indexOf(main.k);
  const neighbor=order[p+dir];
  if(!neighbor||(dir>0?main.end-main.wanted:main.wanted-posterFrame(main.video))>80)return;
  const video=[...document.querySelectorAll('.film-layer video')].find(v=>code(v)===neighbor);
  if(!video)return;
  const end=Math.min(sizes[neighbor]-2,Number(video.dataset.endFrame)||sizes[neighbor]-2);
  const first=posterFrame(video), edge=dir>0?first:end;
  for(const d of [0,3,6]){
   if(inflight.size>=2)break;
   requestFrame({k:neighbor,end,from:main.k},edge+dir*d,'next');
  }
 }
 function show(video,progress,absolute=false){
  const k=code(video);
  if(!sizes[k]||!prime(video))return false;
  let v=views.get(video);
  if(!v){
   const c=document.createElement('canvas'),ctx=c.getContext('2d',{alpha:false});
   if(!ctx)return false;
   c.className='film-photo-frame';c.dataset.clip=k;c.setAttribute('aria-hidden','true');
   Object.assign(c.style,{position:'absolute',inset:'0',width:'100%',height:'100%',display:'none',pointerEvents:'none'});
   video.after(c);
   views.set(video,v={video,canvas:c,ctx,k,dir:1,wanted:0,key:'',priority:0});
  }
  const f=clamp(progress,0,1),start=absolute?0:clamp(Number(video.dataset.startFraction)||0,0,1);
  const naturalEnd=k==='03'?sizes[k]-1:sizes[k]-2;
  const end=Math.min(naturalEnd,Number(video.dataset.endFrame)||naturalEnd);
  const next=Math.round((start+f*(1-start))*end);
  if(trailing?.v===v&&v.raw!==next)stopTail();
  const old=v.raw;
  v.raw=next;v.end=end;
  if(next!==old)v.dir=old===undefined||next>old?1:-1;
  const o=v.offset;
  let target=next;
  if(trailing?.v===v)target=v.wanted;
  else if(o){
   // Successive short gestures can build up more than 28 frames of carry.
   // Let it decay more slowly than the real playhead advances in the mixing shot.
   const settleSpan=k==='08'?Math.max(28,2*Math.abs(o.delta)):28;
   const f=Math.max(0,1-Math.abs(next-o.raw)/settleSpan);
   target=clamp(next+Math.round(o.delta*f),0,end);
   if(!f)v.offset=null;
  }
  if(target!==v.wanted){
   const now=performance.now(), dt=now-(v.motionTime||0), diff=target-v.wanted;
   const rate=dt>0&&dt<180?diff/Math.max(dt,12):0;
   v.motionRate=rate*(Math.sign(rate)===Math.sign(v.motionRate)?0.65:1)+(Math.sign(rate)===Math.sign(v.motionRate)?v.motionRate*.35:0);
   v.motionTime=now;
  }
  v.wanted=target;v.priority=++clock;
  // Coalesce scroll updates into one animation-frame paint.
  refresh();
  return true;
 }
 function primary(){
  return visible().filter(v=>v.canvas.dataset.frame!==undefined).sort((a,b)=>{
   const score=v=>{const p=v.canvas.parentElement, opacity=Number(getComputedStyle(p).opacity)||0;
    const transition=p.matches('.transition-media,.noodle-media')?2:0;
    return transition+opacity;};
   return score(b)-score(a)||b.priority-a.priority;
  })[0];
 }
 function stopTail(){
  gesture++;
  if(trailing){
   const v=trailing.v, actual=Number(v.canvas.dataset.frame);
   v.wanted=actual;v.offset={raw:v.raw,delta:actual-v.raw};
   trailing=null;
  }
 }
 function beginTouch(){
  stopTail();
  const v=primary(); dragStart=v?{v,raw:v.raw}:null;
 }
 function releaseTouch(dir){
  if(!dir)return;
  const id=++gesture,y=window.scrollY;
  requestAnimationFrame(()=>{
   if(id!==gesture||Math.abs(y-window.scrollY)>1)return;
   const v=primary();
   if(!v||(dragStart?.v===v&&dragStart.raw===v.raw))return;
   const start=Number(v.canvas.dataset.frame);
   const noodleBurst=v.k==='03'&&start>=27&&start<=78;
   const eggEntrance=v.k==='05'&&start<90;
   const end=clamp(start+dir*(noodleBurst?10:eggEntrance?8:tailCount),0,v.end);
   if(start===end)return;
   const state={v,start,end,dir,last:start,raw:v.raw,started:null};
   trailing=state;
   function step(now){
    if(id!==gesture||trailing!==state)return;
    if(Math.abs(y-window.scrollY)>1||primary()!==v||state.raw!==v.raw){stopTail();return;}
    if(state.started===null)state.started=now;
    const m=Math.min(1,(now-state.started)/tailMs);
    const count=Math.abs(end-start);
    const n=Math.min(count,Math.floor(count*(1-Math.pow(1-m,1.35))));
    v.wanted=start+dir*n;paint(v);if(m<1)refresh();
    if(m<1){requestAnimationFrame(step);return;}
    v.offset={raw:v.raw,delta:end-v.raw};
    trailing=null;
    v.wanted=end;refresh();
   }
   requestAnimationFrame(step);
  });
 }
 window.filmPhotos={show,prime,beginTouch,releaseTouch,handles:video=>!!sizes[code(video)]};
 addEventListener('resize',refresh,{passive:true});
})();
