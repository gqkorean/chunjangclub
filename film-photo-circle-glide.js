(()=> {
 if(!window.filmDirectTouch || !window.filmPhotos)return;
 const states=new Map();
 const clamp=x=>Math.max(0,Math.min(1,x));
 function draw(s,p){s.shown=p;s.render(p);}
 for(const key of ['renderIntroTransition','renderNoodleTransition']){
  const render=window[key];
  if(typeof render!=='function')continue;
  const s={key,render,raw:-1,shown:-1,run:null,hold:false};
  states.set(key,s);
  window[key]=p=>{
   const changed=Math.abs(p-s.raw)>.012;
   s.raw=p;
   if(p<0||p>=1||changed){s.run=null;s.hold=false;}
   if(!s.run&&!s.hold)draw(s,p);
  };
 }
 function active(){return [...states.values()].find(s=>s.raw>=0&&s.raw<.99995&&s.shown>=0);}
 function begin(){
  const s=active();
  if(!s||!s.run)return;
  s.run=null;s.hold=true;
 }
 function resumeAt(){
  const s=active();
  if(!s?.hold)return null;
  const y=window.filmCircleScrollAt?.(s.key,s.shown);
  return Number.isFinite(y)?y:null;
 }
 function finish(dir){
  const s=active();
  if(!dir)return false;
  if(!s)return dir>0&&window.filmFinishGap?.()?Boolean(window.filmFinishHandoff?.()):false;
  const from=clamp(s.shown),to=dir>0?1:0,remaining=Math.abs(to-from);
  const final=s.key==='renderFinalTransition';
  if(remaining<.002)return final&&dir>0?Boolean(window.filmFinishHandoff?.()):s.hold;
  const run={begin:null};
  // Keep almost the whole radius travel visible, even after a quick flick.
  const duration=final?110+190*remaining:160+240*remaining;
  s.run=run;s.hold=false;
  function step(now){
   if(s.run!==run)return;
   if(run.begin===null)run.begin=now;
   const t=clamp((now-run.begin)/duration),ease=t*t*(3-2*t);
   draw(s,from+(to-from)*ease);
   if(t<1){requestAnimationFrame(step);return;}
   s.run=null;s.hold=true;
   if(final&&dir>0)window.filmFinishHandoff?.();
  }
  requestAnimationFrame(step);
  return true;
 }
 window.filmCircleFinish={begin,resumeAt,finish};
})();