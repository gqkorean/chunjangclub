(()=> {
 if(!window.filmDirectTouch||!window.filmPhotos||!window.renderFinalTransition)return;
 const draw=window.renderFinalTransition;
 let running=false,lastY=window.scrollY;
 window.filmLogoBusy=()=>running;
 window.renderFinalTransition=raw=>{
  const bounds=window.filmIngredientBounds?.(),y=window.scrollY,prior=lastY;
  lastY=y;
  if(window.filmRailDragging){if(!running)draw(-1);return;}
  if(!bounds){draw(raw);return;}
  if(running)return;
  if(raw<0||y<bounds.gate-2||y>=bounds.finishing){draw(-1);return;}
  if(Math.abs(y-prior)<.5){draw(-1);return;}
  const reverse=y<prior;
  running=true;const anchor=y;
  const playback=window.playFinalWipes?.(reverse);
  function cancelOnJump(){
   if(Math.abs(anchor-window.scrollY)<=70)return;
   removeEventListener('scroll',cancelOnJump);
   running=false;playback?.cancel();draw(-1);
  }
  addEventListener('scroll',cancelOnJump,{passive:true});
  function finish(){
   if(!running)return;
   removeEventListener('scroll',cancelOnJump);
   draw(reverse?0:1);
   window.filmFinishHandoff?.(reverse);
   running=false;playback?.cancel();draw(-1);
  }
  if(playback){playback.finished.then(finish,()=>{});return;}
  let begin=null;
  requestAnimationFrame(function step(t){
   if(!running)return;
   if(begin===null)begin=t;
   const p=Math.min(1,(t-begin)/530);
   draw(reverse?1-p:p);
   if(p<1)requestAnimationFrame(step);else finish();
  });
 };
})();