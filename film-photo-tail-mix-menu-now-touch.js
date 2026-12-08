(()=>{
  const mobile=matchMedia('(max-width: 760px)').matches &&
   (matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0||new URLSearchParams(location.search).get('qa-mobile')==='1');
  if(!mobile||matchMedia('(prefers-reduced-motion: reduce)').matches||!window.gsap||!window.ScrollTrigger)return;
  const selector='.film-shell .film-stage', stages=[...document.querySelectorAll(selector)];
  if(!stages.length)return;
  const cssOwnsPan=typeof CSS!=='undefined'&&CSS.supports('touch-action','pan-x pinch-zoom');
  if(cssOwnsPan)for(const stage of stages)stage.style.touchAction='pan-x pinch-zoom';
  const scale=2.4, threshold=5;
  let active=null,carryId=0;
  const bounds=()=>window.filmIngredientBounds?.();
  const inIngredients=(b,y)=>b&&y>=b.start&&y<b.gate;
  function cutAtLogo(value,from,b){return b&&from<b.gate&&value>=b.gate?Math.ceil(b.gate)+2:value;}
  function setTop(top){window.scrollTo({top,behavior:'instant'});window.ScrollTrigger?.update();}
  function drift(dir,speed){
    const b=bounds(),from=window.scrollY;
    if(!inIngredients(b,from))return false;
    if(Math.abs(speed)<.45||dir*speed<=0)return true;
    const end=Math.max(b.start,Math.min(Math.ceil(b.gate)+2,from+Math.max(-740,Math.min(740,speed*95))));
    const token=++carryId;let begin=null;
    function next(t){
      if(token!==carryId||window.filmLogoBusy?.()||document.hidden)return;
      if(begin===null)begin=t;
      const p=Math.min(1,(t-begin)/260),curve=1-(1-p)**3;
      setTop(from+(end-from)*curve);
      if(p<1)requestAnimationFrame(next);
    }
    requestAnimationFrame(next);return true;
  }
  const passive={capture:true,passive:true};
  const end=()=>{active=null;};
  function track(e){
    carryId++;
    if(e.touches.length!==1){end();return;}
    const stage=e.target.closest?.(selector);
    if(!stage||e.target.closest('a,button,input,textarea,select,[contenteditable]')){end();return;}
    const t=e.changedTouches[0];
    if(!t)return;
    active={id:t.identifier,x:t.clientX,y:t.clientY,origin:window.scrollY,vertical:false,direction:0,at:t.clientY,time:performance.now(),speed:0,logoConsumed:Boolean(window.filmLogoBusy?.())};
    window.filmPhotos?.beginTouch();
  }
  function move(e){
    if(!active)return;
    if(e.touches.length!==1){end();return;}
    const t=Array.from(e.touches).find(t=>t.identifier===active.id);
    if(!t)return;
    if(window.filmLogoBusy?.()||window.filmPeaBusy?.()||active.landedPea||active.landedSauce||active.logoConsumed||window.filmMenuBusy?.()){if(e.cancelable)e.preventDefault();return;}
    const dy=active.y-t.clientY,dx=t.clientX-active.x;
    if(!active.vertical){
      if(Math.abs(dy)<threshold)return;
      if(Math.abs(dx)>Math.abs(dy)){end();return;}
      active.vertical=true;
      window.filmCircleFinish?.begin();
      const visualY=window.filmCircleFinish?.resumeAt();
      if(Number.isFinite(visualY))active.origin=visualY;
    }
    // Older browsers without the CSS guard must let the browser handle non-cancelable events.
    if(e.cancelable)e.preventDefault();
    else if(!cssOwnsPan){end();return;}
    const max=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
    const b=bounds(),previous=window.scrollY,delta=active.at-t.clientY;
    const gain=inIngredients(b,previous)?5.1:scale;
    const wanted=active.origin+delta*gain;
    const sauce=delta>0?window.filmSauceNext?.():null;
    if(Number.isFinite(sauce)&&wanted<sauce){active.landedSauce=true;setTop(sauce);return;}
    let goal=cutAtLogo(wanted,previous,b);
    if(b&&delta>0&&previous<b.gate&&wanted>=b.gate)active.logoConsumed=true;
    if(b&&delta<0&&previous>=b.finishing&&wanted<b.finishing){goal=Math.floor(b.finishing)-2;active.logoConsumed=true;}
    const pea=window.filmPeaBounds?.();
    if(pea&&delta>0&&previous<pea.ingredients&&goal>=pea.ingredients){goal=Math.ceil(pea.ingredients)+2;active.landedPea=true;}
    const menu=window.filmMenuBounds?.();
    if(menu&&previous>=menu.start-1&&previous<menu.menu)window.filmMixInput?.(Math.sign(delta));
    if(menu&&delta>0&&previous<menu.end&&goal>menu.end)goal=Math.ceil(menu.end);
    const top=Math.min(max,Math.max(0,goal));
    const now=performance.now(),elapsed=Math.max(10,now-active.time);
    active.speed=elapsed>100?0:.32*active.speed+.68*(delta*gain/elapsed);
    active.time=now;active.at=t.clientY;active.origin=top;
    if(Math.abs(previous-top)<.5)return;
    active.direction=Math.sign(top-previous);setTop(top);
  }
  document.addEventListener('touchstart',track,passive);
  document.addEventListener('touchmove',move,{capture:true,passive:false});
  function settle(){const landed=active?.landedPea||active?.landedSauce||active?.logoConsumed,dir=active?.direction,speed=performance.now()-(active?.time||0)<110?(active?.speed||0):0;end();if(!dir||landed||document.hidden||window.filmLogoBusy?.())return;
    window.ScrollTrigger?.update();
    if(dir>0&&window.filmPeaHandoff?.())return;
    if(dir>0&&window.filmMenuHandoff?.())return;
    if(drift(dir,speed))return;
    if(!window.filmCircleFinish?.finish(dir))window.filmPhotos?.releaseTouch(dir);
  }
  document.addEventListener('touchend',settle,passive);
  document.addEventListener('touchcancel',settle,passive);
  document.addEventListener('visibilitychange',end,passive);
  window.filmDirectTouch=true;
  document.documentElement.dataset.filmTouchMode='direct';
})();
