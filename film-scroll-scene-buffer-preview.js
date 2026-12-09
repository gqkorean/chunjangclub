(()=>{
 const phone=matchMedia('(max-width: 760px)').matches &&
  (matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0||new URLSearchParams(location.search).get('qa-mobile')==='1');
 if(!phone||matchMedia('(prefers-reduced-motion: reduce)').matches||!window.gsap||!window.ScrollTrigger||!HTMLImageElement.prototype.decode)return;
 const sizes={'01':192,'02':190,'03':190,'04':190,'05':190,'06':190,'08':190};
 const views=new Map(), detail=new Map(), failures=new Map(), prepared=new Map();
 const order=['01','02','03','04','05','06','08'];
 let lag=260, settleJob=0;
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
  if(!video.dataset.photoPoster){video.dataset.photoPoster='1';video.poster=exactPath(k,posterFrame(video));}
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
  for(let gap=0;gap<=64&&!src;gap++){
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
   const sw=src.naturalWidth,sh=src.naturalHeight;
   const ratio=Math.max(ow/sw,oh/sh),cw=ow/ratio,ch=oh/ratio;
   v.ctx.drawImage(src,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,ow,oh);
   c.dataset.frame=String(index);c.dataset.quality='detail';v.key=key;
  }
  const cacheKey=v.k+':'+index;detail.delete(cacheKey);detail.set(cacheKey,src);
  c.style.display='block';v.video.style.visibility='hidden';
  if(v.k==='08'&&v.video.dataset.endFrame&&wanted>=v.end&&index>=v.end-1&&direction>0)window.filmMixFrameDone?.(c,v.end);
 }
 const inflight=new Map();
 function remembered(k,i){
  const id=k+':'+i;
  return detail.has(id)||inflight.has(id)||(failures.get(id)||0)>performance.now();
 }
 function preparable(k){
  if(prepared.has(k))return prepared.get(k);
  const video=[...document.querySelectorAll('.film-layer video')].find(v=>code(v)===k);
  if(!video)return null;
  const end=Math.min(k==='03'?sizes[k]-1:sizes[k]-2,Number(video.dataset.endFrame)||Infinity);
  const cut=posterFrame(video);
  // The wok / sauce circular reveals begin before their main shots' trimmed starts.
  const starts=(k==='02'||k==='04')?[0,cut]:[cut];
  const v={k,end,starts};
  prepared.set(k,v);return v;
 }
 function seed(v,dir){
  if(!v)return false;
  const positions=dir>0?
    [0,8,16,27,41,58,77].flatMap(d=>v.starts.map(start=>start+d)):
    [0,8,16,27,41,58,77].map(d=>v.end-d);
  for(const i of positions)if(i>=0&&i<=v.end&&!remembered(v.k,i)){
   requestFrame(v,i,'seed');return true;
  }
  return false;
 }

 function requestFrame(v,i,kind){
  if(i<0||i>v.end||inflight.size>=3)return;
  const key=v.k+':'+i;
  if(detail.has(key)||inflight.has(key)||(failures.get(key)||0)>performance.now())return;
  const img=new Image(), job={v,i,kind,img,t:performance.now(),canceled:false};
  inflight.set(key,job);
  img.decoding='async';
  img.fetchPriority=kind==='exact'?'high':kind==='lead'?'auto':'low';
  img.src=exactPath(v.k,i);
  img.decode().then(()=>{
   if(job.canceled)return;
   if(kind!=='seed')lag=.78*lag+.22*clamp(performance.now()-job.t,95,850);
   failures.delete(key);detail.set(key,img);
   while(detail.size>48)detail.delete(detail.keys().next().value);
  },()=>{if(!job.canceled)failures.set(key,performance.now()+4000);}).finally(()=>{
   if(inflight.get(key)===job)inflight.delete(key);
   refresh();
  });
 }
 function pump(){
  const active=visible(), now=performance.now(), main=active[0];
  if(!main)return;
  const dir=main.paintDirection||main.dir, rate=Math.abs(main.motionRate||0);
  const moving=now-(main.motionTime||0)<170&&rate>.028;
  const ordinal=order.indexOf(main.k), next=order[ordinal+dir];
  const activeCodes=new Set(active.map(v=>v.k));
  for(const [key,j] of inflight){
   if(!activeCodes.has(j.v.k)&&j.v.k!==next&&now-j.t>140){
    j.canceled=true;inflight.delete(key);j.img.removeAttribute('src');
   }
  }

  // Reserve one request for the next shot even when the current target keeps moving.
  // Requests already fetching for the current shot are allowed to finish.
  const waitingNext=[...inflight.values()].some(j=>j.v.k===next&&j.kind==='seed');
  const foreground=()=>[...inflight.values()].filter(j=>activeCodes.has(j.v.k)).length;
  const bg=()=>inflight.size-foreground();
  if(!moving&&foreground()<2)requestFrame(main,main.wanted,'exact');
  if(next&&!waitingNext&&bg()===0&&inflight.size<3&&
      (detail.has(main.k+':'+main.wanted)||main.canvas.dataset.frame!==undefined||main.wanted>4)){
    seed(preparable(next),dir);
  }
  if(active.length>1&&foreground()<2)requestFrame(active[1],active[1].wanted,'exact');
  if(moving){
   const lead=clamp(Math.round(rate*lag*.80),4,35), pitch=rate>.10?8:5;
   for(const d of [lead,Math.max(1,lead-pitch),lead+pitch,lead+2*pitch,0]){
    if(inflight.size>=3||foreground()>=2)break;
    const i=clamp(d?Math.round((main.wanted+dir*d)/pitch)*pitch:main.wanted,0,main.end);
    requestFrame(main,i,d?'lead':'exact');
   }
  }else{
   for(const d of [5,11,20,30,42,-4,-11]){
    if(inflight.size>=3||foreground()>=2)break;
    requestFrame(main,main.wanted+dir*d,'near');
   }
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
   clearTimeout(settleJob);settleJob=setTimeout(refresh,178);
  }
  v.wanted=target;v.priority=++clock;
  paint(v);refresh();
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
