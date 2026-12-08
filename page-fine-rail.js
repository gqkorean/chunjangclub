(()=>{
 const rail=document.querySelector('.page-rail'),root=document.documentElement;if(!rail)return;
 let pointer=null,offset=0,queued=false;
 const cap=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 const limit=()=>Math.max(0,root.scrollHeight-innerHeight);
 const thumb=rail.querySelector(".page-rail-thumb");
 const thumbHeight=()=>thumb?.offsetHeight||25;
 const travel=()=>Math.max(1,rail.clientHeight-thumbHeight());
 function update(){
  queued=false;const max=limit();rail.hidden=max<5;
  const progress=max?cap(scrollY/max,0,1):0;
  rail.style.setProperty('--rail-top',progress*travel()+'px');
  rail.setAttribute('aria-valuenow',String(Math.round(progress*100)));
 }
 function schedule(){if(!queued){queued=true;requestAnimationFrame(update);}}
 function go(y){window.scrollTo({top:cap(y,0,limit()),behavior:'instant'});window.ScrollTrigger?.update();schedule();}
 function seek(clientY){go((clientY-rail.getBoundingClientRect().top-offset)/travel()*limit());}
 rail.addEventListener('pointerdown',e=>{
  if(pointer!==null||e.button!==0)return;
  const r=rail.getBoundingClientRect(),p=Number(rail.getAttribute('aria-valuenow'))/100;
  const current=(limit()?scrollY/limit():p)*travel(),local=e.clientY-r.top;
  const height=thumbHeight(),slop=7;
  offset=local>=current-slop&&local<=current+height+slop?local-current:height*.5;
  pointer=e.pointerId;window.filmRailDragging=true;rail.classList.add("is-dragging");
  rail.setPointerCapture(pointer);e.preventDefault();seek(e.clientY);
 });
 rail.addEventListener('pointermove',e=>{if(e.pointerId===pointer)seek(e.clientY);});
 function finish(e){if(e.pointerId!==pointer)return;pointer=null;rail.classList.remove("is-dragging");requestAnimationFrame(()=>{if(pointer===null)window.filmRailDragging=false;});}
 for(const name of ['pointerup','pointercancel','lostpointercapture'])rail.addEventListener(name,finish);
 rail.addEventListener('keydown',e=>{
  const delta={ArrowUp:-60,ArrowDown:60,PageUp:-innerHeight*.8,PageDown:innerHeight*.8};
  if(!(e.key in delta)&&e.key!=='Home'&&e.key!=='End')return;
  e.preventDefault();window.filmRailDragging=true;go(e.key==='Home'?0:e.key==='End'?limit():scrollY+delta[e.key]);
  requestAnimationFrame(()=>{if(pointer===null)window.filmRailDragging=false;});
 });
 root.classList.add('has-page-rail');
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});
 window.ScrollTrigger?.addEventListener('refresh',schedule);
 update();
})();