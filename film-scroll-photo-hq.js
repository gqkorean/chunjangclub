(()=>{
 const phone=matchMedia('(max-width: 760px)').matches &&
  (matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0||new URLSearchParams(location.search).get('qa-mobile')==='1');
 if(!phone||matchMedia('(prefers-reduced-motion: reduce)').matches||!window.gsap||!window.ScrollTrigger||!HTMLImageElement.prototype.decode)return;
 const base='assets/film/all-photo/', sizes={'01':192,'02':190,'03':190,'04':190,'05':190,'06':190,'08':190};
 let sauceStarter=null;
 const sheets=new Map(), views=new Map(), detail=new Map(), fetching=new Set(), failures=new Set();
 const tailCount=document.documentElement.dataset.tailFrames==='20'?20:16; const tailMs=tailCount===20?420:350; let clock=0, frameReq=0, gesture=0, dragStart=null, trailing=null;
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const code=v=>v?.dataset.src?.match(/\/(\d\d)-/)?.[1];
 const exactPath=(k,i)=>'assets/film/all-photo-hq/'+k+'/'+String(i).padStart(3,'0')+'.webp';
 const decode=url=>{const img=new Image(); img.decoding='async';img.src=url;return img.decode().then(()=>img);};
 decode('assets/film/all-photo/sauce-starter-compact.webp').then(img=>{sauceStarter=img;refresh();},()=>{});
 function refresh(){if(!frameReq)frameReq=requestAnimationFrame(()=>{frameReq=0;for(const v of visible())paint(v);pump();});}
 function library(k){
  let l=sheets.get(k);
  if(!l){l={status:'idle',number:0,image:null};sheets.set(k,l);}
  l.number=++clock;
  if(l.status==='idle'){
   l.status='loading';
   decode(base+k+'/grid.webp').then(img=>{
    l.image=img;l.status='ready';
    const keep=[...sheets.values()].filter(s=>s.status==='ready').sort((a,b)=>b.number-a.number);
    for(const sheet of keep.slice(3)){sheet.image=null;sheet.status='idle';}
    refresh();
   },()=>{
    l.status='failed';
    for(const v of views.values())if(v.k===k){
      v.canvas.style.display='none';
      v.video.style.visibility='';
      window.loadFilmMedia?.(v.video);
    }
   });
  }
  return l;
 }
 function prime(video){
  const k=code(video);
  if(!sizes[k]||library(k).status==='failed')return false;
  if(!video.dataset.photoPoster){video.dataset.photoPoster='1';if(!video.poster)video.poster=exactPath(k,0);}
  return true;
 }
 function visible(){
  return [...views.values()].filter(v=>{
   const p=v.canvas.parentElement;
   return getComputedStyle(p).visibility==='visible'&&p.getBoundingClientRect().width>0;
  }).sort((a,b)=>b.priority-a.priority);
 }
 function paint(v){
  const l=sheets.get(v.k);
  const lite=l.status!=='ready'&&v.k==='04'&&sauceStarter&&v.wanted<=76;
  if(l.status!=='ready'&&!lite)return;
  const c=v.canvas, parent=c.parentElement, h=parent.clientHeight,w=parent.clientWidth;
  if(!h||!w)return;
  const oh=Math.min(720,Math.max(1,Math.round(h*Math.min(devicePixelRatio||1,1.5)))), ow=Math.max(1,Math.round(w/h*oh));
  const previous=Number(c.dataset.frame);
  if(v.paintTarget!==v.wanted){
   if(v.paintTarget!==undefined)v.paintDirection=Math.sign(v.wanted-v.paintTarget);
   v.paintTarget=v.wanted;
  }
  const direction=trailing?.v===v?trailing.dir:(v.k==='08'?v.dir:(v.paintDirection||v.dir));
  const allowed=i=>!Number.isFinite(previous)||(i-previous)*direction>=0;
  let index=clamp(Math.round(v.wanted/2)*2,0,lite?76:Math.min(sizes[v.k]-2, Math.floor(v.end/2)*2)), src=lite?sauceStarter:l.image, high=false;
  if(!allowed(index))index=previous;
  if(index===previous && index%2!==0){
   const held=detail.get(v.k+':'+index);
   if(held){src=held;high=true;}else src=null;
  }
  for(const i of [v.wanted,v.wanted-v.dir,v.wanted+v.dir]){
   if(i>v.end||!allowed(i)||Math.abs(i-v.wanted)>Math.abs(index-v.wanted))continue;
   const key=v.k+':'+i, item=detail.get(key);
   if(item){index=i;src=item;high=true;detail.delete(key);detail.set(key,item);break;}
  }
  if(trailing?.v===v){
   const {dir,last}=trailing;
   if((index-last)*dir<0||(index-v.wanted)*dir>0){
    index=last;
    const cached=detail.get(v.k+':'+index);
    if(cached){src=cached;high=true;}
    else if(index%2===0){src=lite?sauceStarter:l.image;high=false;}
    else return; // Keep the pixels already displayed instead of jumping out of the tail range.
   }
   trailing.last=index;
  }
  if(!src){c.dataset.target=String(v.wanted);return;}
  const key=[index,high,Boolean(lite),ow,oh].join(':');
  if(v.key!==key){
   if(c.width!==ow)c.width=ow;if(c.height!==oh)c.height=oh;
   const sw=high?src.naturalWidth:lite?108:216,sh=high?src.naturalHeight:lite?90:180;
   const tile=index/2, x=high?0:tile%8*sw,y=high?0:Math.floor(tile/8)*sh;
   const ratio=Math.max(ow/sw,oh/sh),cw=ow/ratio,ch=oh/ratio;
   v.ctx.drawImage(src,x+(sw-cw)/2,y+(sh-ch)/2,cw,ch,0,0,ow,oh);
   c.dataset.frame=String(index);c.dataset.quality=high?'detail':lite?'starter':'nearby';v.key=key;
  }
  c.dataset.target=String(v.wanted);
  c.style.display='block';v.video.style.visibility='hidden';
  if(v.k==='08'&&v.video.dataset.endFrame&&v.wanted>=v.end&&index>=v.end-1&&direction>0)window.filmMixFrameDone?.(c,v.end);
 }
 function pump(){
  const active=visible();
  for(const v of active){
   if(sheets.get(v.k).status!=='ready')continue;
   for(const offset of [0,v.dir,-v.dir,2*v.dir,-2*v.dir,3*v.dir,4*v.dir,5*v.dir,6*v.dir,7*v.dir,8*v.dir]){
    if(fetching.size>=3)return;
    const i=v.wanted+offset;if(i<0||i>=sizes[v.k])continue;
    const key=v.k+':'+i;if(detail.has(key)||fetching.has(key)||failures.has(key))continue;
    fetching.add(key);
    decode(exactPath(v.k,i)).then(img=>{
     detail.set(key,img);
     while(detail.size>18)detail.delete(detail.keys().next().value);
    },()=>failures.add(key)).finally(()=>{fetching.delete(key);refresh();});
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
    const actual=Number(v.canvas.dataset.frame);
    v.wanted=actual;v.offset={raw:v.raw,delta:actual-v.raw};
    trailing=null;
   }
   requestAnimationFrame(step);
  });
 }
 window.filmPhotos={show,prime,beginTouch,releaseTouch,handles:video=>!!sizes[code(video)]};
 addEventListener('resize',refresh,{passive:true});
})();