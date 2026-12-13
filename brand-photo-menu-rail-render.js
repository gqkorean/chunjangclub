(()=>{
 const header=document.querySelector('.site-header'),nav=[...document.querySelectorAll('.chapter-nav a')].filter(link=>!link.hidden);
 const stage=document.querySelector('.transition-stage'),circle=stage.querySelector('.transition-circle'),copy=stage.querySelector('.transition-copy'),media=stage.querySelector('.transition-media'),wok=media.querySelector('video');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const instantFilmNav=reduce||(matchMedia('(max-width: 760px)').matches && (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints>0 || new URLSearchParams(location.search).get('qa-mobile')==='1'));
 let queued=false,wokFraction=0;
 function seekWok(){if(window.filmPhotos?.show(wok,wokFraction,true))return;if(!Number.isFinite(wok.duration))return;const t=wokFraction*Math.max(0,wok.duration-.06);window.setFilmVideoTime(wok,t)}
 wok.addEventListener('loadedmetadata',seekWok);
 const clamp=x=>Math.max(0,Math.min(1,x));
 const paced=Boolean(window.filmDirectTouch && window.filmPhotos);
 window.renderIntroTransition=progress=>{
  if(progress<0){stage.style.display='none';stage.style.visibility='hidden';return}
  window.loadFilmMedia?.(wok);stage.style.display='block';stage.style.visibility='visible';circle.style.visibility='visible';media.style.visibility='visible';
  const p=clamp(progress),radius=clamp(p/(paced?.90:.395))*(Math.hypot(innerWidth*.5,innerHeight*.5)+2);
  circle.style.clipPath=`circle(${radius}px at 50% 50%)`;
  const videoProgress=clamp((p-.16)/.84),visualProgress=p*(1.2-.2*p);
  copy.style.opacity=String(clamp((p-.16)/.08));
  copy.style.transform=`translateY(${(1-videoProgress)*28}vh)`;
  copy.style.color='#f5ecd9';
  media.style.transform=`translateY(${(1-visualProgress)*84}%) scale(${.84+.16*visualProgress})`;
  wokFraction=.28*videoProgress;seekWok();
 };
 window.renderWokCopy=value=>{if(value<0)return;stage.style.display='block';stage.style.visibility='visible';circle.style.visibility='hidden';media.style.visibility='hidden';copy.style.opacity=String(1-clamp((value-.78)/.22));copy.style.transform='translateY(0)';copy.style.color='#f5ecd9'};
 window.renderIntroTransition(-1);
 const noodle=document.querySelector('.noodle-transition'),noodleCircle=noodle.querySelector('.noodle-circle'),noodleHeadline=noodle.querySelector('.noodle-headline'),noodleMedia=noodle.querySelector('.noodle-media'),sauce=noodleMedia.querySelector('video');let sauceFraction=0,sauceProgress=0,saucePart;
 function seekSauce(){sauceFraction=saucePart===undefined?(window.filmSauceTransitionFraction?.(sauce)??.24)*sauceProgress:(window.filmSauceTransitionFraction?.(sauce,saucePart)??.24);if(window.filmPhotos?.show(sauce,sauceFraction,true))return;if(Number.isFinite(sauce.duration)){const t=sauceFraction*Math.max(0,sauce.duration-.06);window.setFilmVideoTime(sauce,t)}}sauce.addEventListener('loadedmetadata',seekSauce);
 window.renderNoodleTransition=(value,part)=>{noodle.style.visibility=value<0?'hidden':'visible';if(value<0)return;saucePart=part;const fade=part===undefined?0:clamp(part/.18);noodle.style.opacity=String(1-fade*fade*(3-2*fade));window.loadFilmMedia?.(sauce);const p=clamp(value),radius=clamp(p/(paced?.90:.4))*(Math.hypot(innerWidth*.5,innerHeight*.5)+2),v=clamp((p-.22)/.78);noodleCircle.style.clipPath=`circle(${radius}px at 50% 50%)`;noodleHeadline.style.transform=`translate(${-20-p*45}%,${35-v*100}vh)`;noodleHeadline.style.opacity=String(clamp((p-.16)/.08)*(1-clamp((p-.82)/.15)));noodleMedia.style.transform=`translateY(${(1-v)*100}%) scale(${.84+.16*v})`;const shade=clamp((p-.72)/.28),smoothShade=shade*shade*(3-2*shade);noodleMedia.style.setProperty("--noodle-shade",smoothShade);noodleMedia.style.borderRadius=`calc(clamp(14px, 2vw, 32px) * ${1-smoothShade})`;sauceProgress=v;seekSauce()};
 const bowl=document.querySelector('.bowl-transition'),bowlCircle=bowl.querySelector('.bowl-circle');
 window.renderBowlTransition=value=>{bowl.style.visibility=value<0?'hidden':'visible';if(value<0)return;const p=clamp(value),radius=clamp(p/.65)*(Math.hypot(innerWidth*.5,innerHeight*.5)+2);bowlCircle.style.clipPath=`circle(${radius}px at 50% 50%)`};
 const ending=document.querySelector('.final-transition'),finalCircle=ending.querySelector('.final-circle'),red=ending.querySelector('.final-red'),finalMedia=ending.querySelector('.final-video'),finalVideo=finalMedia.querySelector('video');let finalFraction=.20;
 function seekFinal(){if(window.filmPhotos?.show(finalVideo,finalFraction,true))return;if(Number.isFinite(finalVideo.duration)){const t=finalFraction*Math.max(0,finalVideo.duration-.06);if(Math.abs(finalVideo.currentTime-t)>.01)try{finalVideo.currentTime=t}catch{}}}finalVideo.addEventListener('loadedmetadata',seekFinal);
 window.renderFinalTransition=value=>{
  ending.style.visibility=value<0?'hidden':'visible';
  if(value<0){finalMedia.style.visibility='hidden';return;}
  const p=clamp(value),radius=Math.hypot(innerWidth*.5,innerHeight*.5)+2;
  const curve=x=>{const a=clamp(x);return a*a*(3-2*a);};
  const cover=curve(p/.41)*radius,enter=curve((p-.53)/.47)*radius;
  const logoMask='circle('+cover+'px at 50% 50%)';
  finalCircle.style.clipPath=logoMask;
  red.style.clipPath=logoMask;red.style.opacity=String(clamp((p-.09)/.23));
  finalMedia.style.visibility=p>.47?'visible':'hidden';
  finalMedia.style.clipPath='circle('+enter+'px at 50% 50%)';
  if(p>.36&&!finalVideo.dataset.logoWarm){finalVideo.dataset.logoWarm='1';window.loadFilmMedia?.(finalVideo);seekFinal();}
 };
 window.playFinalWipes=(reverse=false)=>{
  if(!ending.animate)return null;
  const radius=Math.hypot(innerWidth*.5,innerHeight*.5)+2;
  const circle=r=>'circle('+r+'px at 50% 50%)';
  const mask=[{clipPath:circle(0)},{clipPath:circle(radius)}];
  if(reverse)mask.reverse();
  ending.style.visibility='visible';
  finalMedia.style.visibility='visible';
  finalMedia.style.clipPath=circle(0);
  window.loadFilmMedia?.(finalVideo);seekFinal();
  const opts={duration:225,easing:'cubic-bezier(.35,0,.65,1)',fill:'both'};
  const logoDelay=reverse?303:0,mixDelay=reverse?0:286;
  const motions=[
   finalCircle.animate(mask,{...opts,delay:logoDelay}),
   red.animate(mask,{...opts,delay:logoDelay}),
   red.animate(reverse?[{opacity:1},{opacity:.35}]:[{opacity:.35},{opacity:1}],{duration:185,delay:logoDelay,fill:'both',easing:'ease-out'}),
   finalMedia.animate(mask,{...opts,duration:242,delay:mixDelay})
  ];
  return {finished:motions[reverse?0:3].finished,cancel:()=>motions.forEach(a=>a.cancel())};
 };
 window.renderNoodleTransition(-1);window.renderBowlTransition(-1);window.renderFinalTransition(-1);
 const menu=document.querySelector('.menu-carousel');[...menu.querySelectorAll('.menu-slide')].forEach(item=>{const clone=item.cloneNode(true);clone.setAttribute('aria-hidden','true');menu.appendChild(clone)});
 let held=false,lastX=0,lastTime=0,velocity=0,previous=0,autoCarry=0,touching=false,nativeUntil=0;
 const period=()=>menu.children[6].offsetLeft-menu.children[0].offsetLeft;
 function wrap(){const width=period();if(width>0){if(menu.scrollLeft>=width)menu.scrollLeft-=width;else if(menu.scrollLeft<=0)menu.scrollLeft+=width}}
 function loop(t){if(!previous)previous=t;const dt=Math.min(40,t-previous);previous=t;if(!held&&!touching&&t>=nativeUntil&&!document.hidden){if(Math.abs(velocity)>.005){menu.scrollLeft+=velocity*dt;velocity*=Math.pow(.94,dt/16.67)}else{velocity=0;if(!reduce){autoCarry+=dt*.035;const step=Math.floor(autoCarry);if(step){menu.scrollLeft+=step;autoCarry-=step}}}wrap()}requestAnimationFrame(loop)}requestAnimationFrame(loop);
 menu.addEventListener('touchstart',()=>{touching=true;velocity=0;},{passive:true});
 for(const evt of ['touchend','touchcancel'])menu.addEventListener(evt,()=>{touching=false;nativeUntil=performance.now()+520;},{passive:true});
 menu.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;if(e.pointerType!=='mouse'||e.button!==0)return;held=true;velocity=0;lastX=e.clientX;lastTime=performance.now();menu.setPointerCapture(e.pointerId);menu.classList.add('dragging')});
 menu.addEventListener('pointermove',e=>{if(!held)return;const now=performance.now(),delta=lastX-e.clientX,dt=Math.max(1,now-lastTime);menu.scrollLeft+=delta;wrap();velocity=.7*velocity+.3*delta/dt;lastX=e.clientX;lastTime=now});
 function stopDrag(){if(held&&performance.now()-lastTime>100)velocity=0;held=false;menu.classList.remove('dragging')}menu.addEventListener('pointerup',stopDrag);menu.addEventListener('pointercancel',stopDrag);menu.addEventListener('lostpointercapture',stopDrag);
 function points(){const stages=[...document.querySelectorAll('.film-stage')],tr=ScrollTrigger.getAll(),trigger=el=>tr.find(x=>x.trigger===el),film=trigger(stages[0]),timing=window.filmChapterOffsets||{total:28.65,wok:2.32,noodles:7.15,bowl:20.15},at=d=>film?film.start+(film.end-film.start)*d/timing.total:0;return {entrance:at(0),wok:at(timing.wok),noodles:at(timing.noodles),bowl:at(timing.bowl),menu:document.querySelector('#menu').getBoundingClientRect().top+scrollY,...(window.siteConfig.franchiseVisible?{franchise:document.querySelector('#franchise').getBoundingClientRect().top+scrollY}:{}),visit:document.querySelector('#visit').getBoundingClientRect().top+scrollY}}
 nav.forEach(link=>link.addEventListener('click',e=>{e.preventDefault();window.scrollTo({top:points()[link.dataset.chapter]+1,behavior:instantFilmNav?'instant':'smooth'})}));
 document.querySelector('.site-logo').addEventListener('click',e=>{e.preventDefault();window.scrollTo({top:0,behavior:reduce?'instant':'smooth'})});
 function update(){queued=false;header.classList.toggle('on-beige',Boolean(window.beigeTransitionActive)&&(document.querySelector('[data-chapter-shell=finishing]').hidden||document.querySelector('[data-chapter-shell=finishing]').getBoundingClientRect().top>0));const p=points(),y=scrollY+innerHeight*.25;let current='entrance';for(const [key,value] of Object.entries(p))if(y>=value)current=key;nav.forEach((a,index)=>{a.setAttribute('aria-current',String(a.dataset.chapter===current));const start=p[a.dataset.chapter],next=Object.values(p).filter(x=>x>start+1).sort((x,z)=>x-z)[0];const end=Number.isFinite(next)?next:document.documentElement.scrollHeight-innerHeight;const progress=Math.max(0,Math.min(1,(y-start)/Math.max(1,end-start)));a.style.setProperty('--chapter-progress',progress*100+'%')});const navRect=document.querySelector('.chapter-nav').getBoundingClientRect(),navLine=(navRect.top+navRect.bottom)/2,menuTop=document.querySelector('#menu').getBoundingClientRect().top,visitTop=document.querySelector('#visit').getBoundingClientRect().top;header.classList.toggle('is-light',menuTop<=navLine&&visitTop>navLine);header.classList.toggle('on-visit',visitTop<=navLine)}
 addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(update)}},{passive:true});addEventListener('resize',update);ScrollTrigger.addEventListener('refresh',update);update();
})();
