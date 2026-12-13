(()=>{
 const compact=window.filmDirectTouch&&Boolean(window.filmPhotos);
 const entry=document.querySelector('[data-chapter-shell=entrance]'),legacyFinishing=document.querySelector('[data-chapter-shell=finishing]');
 const integrated=Boolean(entry&&legacyFinishing?.querySelector('.film-layer'));
 if(integrated){
  const stage=entry.querySelector('.film-stage'),layer=legacyFinishing.querySelector('.film-layer');
  stage.insertBefore(layer,stage.children[6]);
  for(const key of ['titles','subtitles']){
   entry.dataset[key]=JSON.stringify([...JSON.parse(entry.dataset[key]),...JSON.parse(legacyFinishing.dataset[key])]);
  }
  legacyFinishing.hidden=true;
 }
 const shells=[...document.querySelectorAll('.film-shell:not([hidden])')];
 const glint=document.querySelector('.egg-glint');let flash=null;
 function eggFlash(){if(!glint?.animate||reduced.matches)return;flash?.cancel();flash=glint.animate([{opacity:.08},{opacity:.77,offset:.12},{opacity:.32,offset:.34},{opacity:.14,offset:.63},{opacity:0}],{duration:1220,easing:'linear'});}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const touchFilm=matchMedia('(max-width: 760px)').matches
  && (matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints>0 || new URLSearchParams(location.search).get('qa-mobile')==='1');
 // Extend the two desktop cut ranges only; leave the touch frame path intact.
 const desktopCuts=matchMedia('(min-width: 761px) and (hover: hover) and (pointer: fine)').matches;
 const cutExtension=.10;
 function filmVideoBounds(video,duration){
  const requestedEnd=Number(video.dataset.end);
  let end=Math.max(0,Math.min(duration-.06,Number.isFinite(requestedEnd)&&requestedEnd>0?requestedEnd:duration-.06));
  let start=Math.max(0,Math.min(end,(Number(video.dataset.startFraction)||0)*end));
  if(desktopCuts){
   const addition=(end-start)*cutExtension,source=video.dataset.src||'';
   if(source.includes('/04-sauce-scroll.mp4'))start=Math.max(0,start-addition);
   if(source.includes('/05-egg.mp4'))end=Math.min(duration-.06,end+addition);
  }
  return {start,end};
 }
 // Match the transition's last frame to the expanded desktop sauce cut.
 window.filmSauceTransitionFraction=(video,part)=>{
  const main=document.querySelector('.film-layer video[aria-label="면 위에 춘장을 올리는 장면"]');
  if(!main)return .24;
  if(!desktopCuts){
   if(part===undefined)return .24;
   const start=Number(main.dataset.startFraction)||0,end=Number(main.dataset.endFrame)||188;
   return (start+part*(1-start))*end/188;
  }
  if(!Number.isFinite(video.duration))return .24;
  const bounds=filmVideoBounds(main,video.duration);
  return (bounds.start+(part||0)*(bounds.end-bounds.start))/Math.max(.001,video.duration-.06);
 };
 function loadFilmMedia(video){
  if(window.filmPhotos?.prime(video))return; if(!video?.dataset.src||video.hasAttribute('src'))return;
  const original=video.dataset.src,alternate=false;
  video.preload='auto';
  if(alternate)video.addEventListener('error',()=>{if(video.getAttribute('src')===alternate)video.src=original},{once:true});
  video.src=alternate||original;
 }
 window.loadFilmMedia=loadFilmMedia;
 const seekStates=new WeakMap();
 window.setFilmVideoTime=(video,time)=>{
  // Coalesce rapid scroll updates while the browser decodes the current seek.
  let state=seekStates.get(video);
  if(!state){
   state={target:time};
   state.flush=()=>{
    if(video.seeking||!Number.isFinite(video.duration)||Math.abs(video.currentTime-state.target)<=.01)return;
    try{video.currentTime=state.target}catch{}
   };
   seekStates.set(video,state);
   video.addEventListener('seeked',state.flush);
  }
  state.target=time;
  state.flush();
 };
 function setup(shell){
  const stage=shell.querySelector('.film-stage'),layers=[...shell.querySelectorAll('.film-layer')],videos=layers.map(x=>x.querySelector('video')),heading=stage.querySelector('.film-title'),kicker=stage.querySelector('.film-kicker'),description=stage.querySelector('.film-description'),number=stage.querySelector('.film-number');
  const titles=JSON.parse(shell.dataset.titles),subtitles=JSON.parse(shell.dataset.subtitles),startNumber=Number(shell.dataset.start||0);let active=-1,drag=null,lastProgress=0,allowMedia=shell.dataset.chapterShell!=='finishing';
  const sequences=new WeakMap();
  videos.forEach(v=>{v.pause();if(v.dataset.sequence&&!window.filmPhotos?.handles(v)){const image=document.createElement('canvas');image.className='film-sequence';image.width=960;image.height=540;image.setAttribute('aria-hidden','true');v.parentElement.setAttribute('role','img');v.parentElement.setAttribute('aria-label',v.getAttribute('aria-label'));v.parentElement.appendChild(image);v.style.display='none';sequences.set(v,{image,base:v.dataset.sequence,frames:new Map(),wanted:0,direction:1,pending:0});}else v.addEventListener('loadedmetadata',()=>{if(v.dataset.target!==undefined)seek(v,Number(v.dataset.target))})});
  function paintSequence(s){
   let best=-1,distance=Infinity;
   for(const [i,img] of s.frames){
    if(!img.complete||!img.naturalWidth||Math.abs(i-s.wanted)>32)continue;
    if(s.shown!==undefined&&(i-s.shown)*s.direction<0)continue;
    if((i-s.wanted)*s.direction>0)continue;
    const gap=Math.abs(i-s.wanted);
    if(gap<distance){best=i;distance=gap;}
   }
   if(best>=0&&best!==s.shown){const img=s.frames.get(best),cell=best%16,w=img.naturalWidth/4,h=img.naturalHeight/4;s.image.getContext('2d').drawImage(img,(cell%4)*w,Math.floor(cell/4)*h,w,h,0,0,s.image.width,s.image.height);s.shown=best;}
  }
  function fillSequence(s){
   for(const [i,item] of s.frames)if(Math.abs(i-s.wanted)>32&&item.complete)s.frames.delete(i);
   while(s.pending<4){
    let next=-1;
    for(let d=0;d<=32&&next<0;d++)for(const i of d?[s.wanted+d*s.direction,s.wanted-d*s.direction]:[s.wanted])if(i>=0&&i<190&&!s.frames.has(i)){next=i;break;}
    if(next<0)break;
    const i=next,sheet=Math.floor(i/16),img=new Image();
    for(let frame=sheet*16;frame<Math.min(190,sheet*16+16);frame++)s.frames.set(frame,img);
    s.pending++;
    img.onload=()=>{s.pending--;paintSequence(s);fillSequence(s)};
    img.onerror=()=>{s.pending--;for(const [frame,item] of s.frames)if(item===img)s.frames.delete(frame)};
    img.src='assets/film/noodle-atlas/desktop/'+String(sheet+1).padStart(2,'0')+'.webp';
   }
  }
  function seek(video,fraction){if(!allowMedia)return;if(window.filmPhotos?.show(video,fraction))return;const sequence=sequences.get(video);if(sequence){const wanted=Math.max(0,Math.min(189,Math.round(fraction*(Number(video.dataset.endFrame)||189))));if(wanted!==sequence.wanted)sequence.direction=wanted>sequence.wanted?1:-1;sequence.wanted=wanted;paintSequence(sequence);fillSequence(sequence);return}video.dataset.target=fraction;loadFilmMedia(video);if(!Number.isFinite(video.duration))return;const {start,end}=filmVideoBounds(video,video.duration);
   const time=Math.max(start,Math.min(end,start+fraction*(end-start)));window.setFilmVideoTime(video,time)}
  const isIntro=shell.dataset.chapterShell==='entrance',isFinal=shell.dataset.chapterShell==='finishing';
  const entrance=1.75*(compact?.67:1),clipTime=7.86*24/63;
  const wokTransitionDistance=(.28*clipTime)/.84*(compact?.67:1);
  const introDistance=entrance+wokTransitionDistance,finalDistance=0,finishDuration=clipTime*((169-38)/(188-38));
  const eggTravel=5/7;
  const weights=compact?[.77,.92,.68,.96*eggTravel,.64]:[1,1,1,eggTravel,1];
  const noodleLength=139,noodleIntroExtra=16,eggLength=128,eggIntroExtra=16;
  const sceneDurations=[.72*clipTime,noodleLength/63,.76*clipTime*(97/143), .82*clipTime*(142/154)*.90,clipTime*(136/188)].map((d,i)=>d*weights[i]);
  // Give the first part of the noodle scene 16 frames of extra scroll distance.
  sceneDurations[1]*=(noodleLength+noodleIntroExtra)/noodleLength;
  // Extend the egg scene in proportion to its extra ending frames.
  sceneDurations[3]*=eggLength/118;
  sceneDurations[3]*=(eggLength+eggIntroExtra)/eggLength;
  if(desktopCuts){sceneDurations[1]*=1.3;sceneDurations[2]*=1+cutExtension;sceneDurations[3]*=1+cutExtension;}
  const noodleSpan=(.24*clipTime)/(.78*(noodleLength/63));
  const plateClipEnd=introDistance+sceneDurations.reduce((a,b)=>a+b,0),plateSlideLength=.095;
  const plateReady=plateClipEnd-sceneDurations[4]*(3/136),filmEnd=plateClipEnd+plateSlideLength,ingredientDistance=compact?4.45:8.5;
  const mixStart=filmEnd+ingredientDistance;
  const totalDistance=isIntro?mixStart+(integrated?finishDuration:0):isFinal?finalDistance+layers.length*finishDuration:layers.length*3.5;
  if(isIntro)window.filmChapterOffsets={total:totalDistance,wok:entrance+wokTransitionDistance*.3,noodles:introDistance+sceneDurations[0],bowl:filmEnd};
  // Spend more of the drag on the section where the noodles move most.
  function noodleFrame(p){
   const intro=.25,split=(noodleLength*intro+noodleIntroExtra)/(noodleLength+noodleIntroExtra);
   p=p<=split?p*intro/split:intro+(p-split)*(1-intro)/(1-split);
   if(!compact||p>=.61)return p;
   const points=[[0,0],[.15,.16],[.38,.31],[.61,.61]];
   for(let i=1;i<points.length;i++)if(p<=points[i][0]){
    const [x,y]=points[i-1],[b,c]=points[i];return y+(c-y)*(p-x)/(b-x);
   }
   return p;
  }
  function eggFrame(p){
   const intro=33.5/eggLength,split=(eggLength*intro+eggIntroExtra)/(eggLength+eggIntroExtra);
   p=p<=split?p*intro/split:intro+(p-split)*(1-intro)/(1-split);
   return compact?(p<.55?.38*p/.55:.38+.62*(p-.55)/.45):p;
  }
  let previousDistance=null,previousScene=-1,lastFlash=-Infinity,desktopMixForward=-Infinity;
  const logoStart=.90;
  function update(p){lastProgress=p;const n=layers.length,distance=Math.max(0,Math.min(totalDistance-.00001,p*totalDistance));let i,part,transitionProgress=-1,finalProgress=-1,ingredientProgress=-1,plateSlide=0;if(isIntro&&integrated&&distance>=mixStart){i=6;part=Math.min(1,(distance-mixStart)/finishDuration)}else if(isIntro&&distance>=filmEnd){i=5;part=1;plateSlide=1;ingredientProgress=(distance-filmEnd)/ingredientDistance}else if(isIntro&&distance>=plateClipEnd){i=5;part=1;plateSlide=(distance-plateClipEnd)/plateSlideLength;ingredientProgress=0}else if(isIntro&&distance<introDistance){i=0;part=Math.min(1,distance/(entrance+.395*wokTransitionDistance));if(distance>=entrance)transitionProgress=Math.min(1,(distance-entrance)/wokTransitionDistance)}else if(isFinal&&distance<finalDistance){i=0;part=0;finalProgress=distance/finalDistance}else{if(isIntro){let remaining=distance-introDistance;i=1;while(i<Math.min(n-1,5)&&remaining>=sceneDurations[i-1]){remaining-=sceneDurations[i-1];i++}part=Math.min(1,remaining/sceneDurations[i-1])}else{const scaled=(distance-finalDistance)/(isFinal?finishDuration:3.5);i=Math.min(n-1,Math.floor(scaled));part=scaled-i}}if(i!==active){active=i;heading.textContent=titles[i];description.textContent=subtitles[i];kicker.textContent=i+startNumber===0?'WELCOME TO CHUNJANG CLUB':isFinal?'':'A BOWL IN THE MAKING';number.textContent=String(i+startNumber+1).padStart(2,'0');}
   // Begin loading desktop noodle frames while the wok transition is visible.
   if(desktopCuts&&isIntro&&transitionProgress>=0){const noodle=videos[2],seq=sequences.get(noodle);if(seq&&!seq.frames.size)seek(noodle,0);}
   if(compact&&isIntro&&(i===1||i===2))window.filmPhotos.prime(videos[3]);
   if(allowMedia&&part>=.4&&videos[i+1]){
    const next=videos[i+1],seq=sequences.get(next);
    if(seq){if(!seq.frames.size)seek(next,0)}else loadFilmMedia(next);
    if(isIntro&&i===0)loadFilmMedia(document.querySelector('.transition-media video'));
    if(isIntro&&i===2)loadFilmMedia(document.querySelector('.noodle-media video'));
   }
   const overlay=stage.querySelector('.film-overlay');overlay.dataset.scene=isIntro?String(i):'finish';const fadeProgress=Math.min(1,part/(isIntro&&i===3?.22:.09)),fadeIn=(i===0&&startNumber===0)?1:(isIntro&&i===3?fadeProgress*fadeProgress*(3-2*fadeProgress):fadeProgress),fadeOut=(isFinal||(isIntro&&integrated&&i===6))?1:Math.min(1,(1-part)/.12);overlay.style.opacity=String(isIntro&&(i===0||i===1)?0:Math.max(0,Math.min(fadeIn,fadeOut)));overlay.style.transform=`translateY(calc(${(1-fadeIn)*18}px - ${plateSlide*100}vh))`;overlay.classList.toggle('is-plate',isIntro&&i===5);
   const eggCut=introDistance+sceneDurations[0]+sceneDurations[1]+sceneDurations[2];
   if(isIntro&&previousDistance!==null&&previousDistance<eggCut&&distance>=eggCut&&i===4&&previousScene===3&&performance.now()-lastFlash>1220){lastFlash=performance.now();eggFlash();}
   previousDistance=distance;previousScene=i;
   layers.forEach((layer,j)=>{const directCut=(startNumber===6&&i===0)||(isIntro&&(i===0||i===2||i===3||i===4||i===5));const show=j===i||(j===i+1&&part>.88&&!directCut);layer.style.visibility=show?'visible':'hidden';layer.style.zIndex='';layer.style.opacity='1';layer.style.clipPath='none';const slide=isIntro&&i===5&&j===i?plateSlide:0;layer.style.transform=slide?`translateY(${-100*slide}%)`:'';layer.style.borderRadius='';if(!show)return;if(j===i+1){layer.style.opacity=String(Math.max(0,Math.min(1,(part-.88)/.12)));seek(videos[j],0)}else{seek(videos[j],isIntro&&i===2?noodleFrame(part):isIntro&&i===4?eggFrame(part):part)}});if(isIntro){window.renderIntroTransition?.(transitionProgress);window.renderWokCopy?.(i===1?part:-1);if(i===2&&part>=1-noodleSpan*.5)seek(videos[3],0);window.renderNoodleTransition?.(i===2&&part>=1-noodleSpan?(part-(1-noodleSpan))/noodleSpan:i===3&&part<.18?1:-1,i===3?part:undefined);window.renderBowlTransition?.(-1);window.renderIngredients?.(ingredientProgress,plateSlide);const head=document.querySelector('.site-header');const logoShow=i===0?Math.max(0,Math.min(1,(transitionProgress-.22)/.25)):1;const logoColor=i===0?Math.max(0,Math.min(1,(transitionProgress-.72)/.28)):1;head.style.setProperty('--logo-show',logoShow);head.style.setProperty('--logo-color',logoColor);if(i===5&&part>=.6){loadFilmMedia(document.querySelector('.final-video video'));loadFilmMedia(videos[6]||legacyFinishing?.querySelector('video'));}
   const endTransition=ingredientProgress>=logoStart?(ingredientProgress-logoStart)/(1-logoStart):-1;window.renderFinalTransition?.(endTransition);window.beigeTransitionActive=endTransition>=.25;head.classList.toggle('on-beige',window.beigeTransitionActive&&(integrated||legacyFinishing.getBoundingClientRect().top>0))}
   if((isFinal||(isIntro&&integrated&&i===6))&&!window.filmPhotos&&part>=.999&&performance.now()-desktopMixForward<800)window.filmMixFrameDone?.(null,0);
  }
  if(!allowMedia){
   if(typeof IntersectionObserver==='undefined')allowMedia=true;
   else{
    const nearby=new IntersectionObserver(([entry])=>{
     if(!entry.isIntersecting)return;
     nearby.disconnect();allowMedia=true;update(lastProgress);
    },{rootMargin:'100% 0px'});
    nearby.observe(shell);
   }
  }
  if(!window.gsap||!window.ScrollTrigger||reduced.matches){shell.classList.add('film-fallback');let index=0;const next=stage.querySelector('.film-next');next.addEventListener('click',()=>{index=(index+1)%layers.length;update(isIntro?(index?introDistance+sceneDurations.slice(0,index-1).reduce((a,b)=>a+b,0)+.25*sceneDurations[index-1]:.25*entrance)/totalDistance:(index+.25)/layers.length)});update(.01);return}
  gsap.registerPlugin(ScrollTrigger);
  // Base phone timing on the stable stage height, not the changing address bar height.
  // Leave native scrolling alone; give each film scene more distance and easing.
  const scrollDistance=()=>Math.round(totalDistance*(touchFilm?2*Math.max(960,stage.clientHeight*1.28):innerHeight));
  const playhead={progress:0};const timeline=gsap.to(playhead,{progress:1,ease:'none',onUpdate:()=>update(playhead.progress),scrollTrigger:{trigger:stage,start:'top top',end:()=>'+='+scrollDistance(),pin:true,scrub:window.filmDirectTouch ? true : touchFilm ? .14 : .7,invalidateOnRefresh:true}});
  if(isIntro){
   const absolute=d=>{const t=timeline.scrollTrigger;return t.start+(t.end-t.start)*d/totalDistance;};
   const sauceEnd=introDistance+sceneDurations[0]+sceneDurations[1]+sceneDurations[2];
   const sauceFrames=97*(desktopCuts?1+cutExtension:1);
   window.filmSauceBounds=()=>({earliest:absolute(sauceEnd-sceneDurations[2]*(18/sauceFrames)),near:absolute(sauceEnd-sceneDurations[2]*(4/sauceFrames)),end:absolute(sauceEnd)});
   window.filmSauceNext=()=>{
    const b=window.filmSauceBounds(),y=window.scrollY;
    if(y<b.earliest||y>=b.end)return null;
    const shown=Number(layers[3]?.querySelector('canvas')?.dataset.frame);
    return y>=b.near||shown>=140?Math.ceil(b.end)+1:null;
   };
   window.filmPeaBounds=()=>({ready:absolute(plateReady),clipEnd:absolute(plateClipEnd),ingredients:absolute(filmEnd)});
   let handing=false,expected=0;
   window.filmPeaBusy=()=>handing;
   window.filmPeaHandoff=()=>{
    const b=window.filmPeaBounds(),from=window.scrollY;
    if(handing||from<b.ready-1||from>=b.ingredients)return false;
    const to=Math.ceil(b.ingredients)+2;let start=null;
    expected=from;handing=true;
    requestAnimationFrame(function draw(t){
      if(Math.abs(window.scrollY-expected)>36||document.hidden){handing=false;return;}
      if(start===null)start=t;
      const p=Math.min(1,(t-start)/190);
      window.scrollTo({top:from+(to-from)*(p*p*(3-2*p)),behavior:'instant'});
      expected=window.scrollY;ScrollTrigger.update();
      if(p<1)requestAnimationFrame(draw);else handing=false;
    });
    return true;
   };
   if(!window.filmDirectTouch)stage.addEventListener('wheel',e=>{
    if(e.deltaY<=0||e.ctrlKey||!e.cancelable)return;
    const sauce=window.filmSauceNext();
    if(Number.isFinite(sauce)){e.preventDefault();window.scrollTo({top:sauce,behavior:'instant'});ScrollTrigger.update();return;}
    if(window.filmPeaBusy()||window.filmPeaHandoff())e.preventDefault();
   },{passive:false});
  }
  if(isFinal||(isIntro&&integrated)){
   const menu=document.querySelector('#menu');
   window.filmMenuBounds=()=>{
    const t=timeline.scrollTrigger,absolute=menu.getBoundingClientRect().top+window.scrollY;
    return {start:t.end-(t.end-t.start)*(finishDuration/totalDistance),ready:t.end-1,end:t.end,menu:absolute};
   };
   let moving=false,expected=0,mixForward=-Infinity,queuedFinish=false;
   window.filmMenuBusy=()=>moving;
   window.filmMixInput=(dir)=>{mixForward=dir>0?performance.now():-Infinity;};
   window.filmMixFrameDone=(canvas, end)=>{
    if(moving||queuedFinish||performance.now()-mixForward>950||window.filmRailDragging)return;
    queuedFinish=true;
    requestAnimationFrame(()=>{
     queuedFinish=false;
     if(performance.now()-mixForward>950||window.filmRailDragging)return;
     if(canvas&&(Number(canvas.dataset.target)<end||Number(canvas.dataset.frame)<end-1||getComputedStyle(canvas).visibility!=='visible'))return;
     if(window.filmMenuHandoff(true))mixForward=-Infinity;
    });
   };
   window.filmMenuHandoff=(afterLastFrame=false)=>{
    const b=window.filmMenuBounds(),from=window.scrollY;
    if(moving||!menu||from<(afterLastFrame?b.start:b.ready)-1||from>=b.menu||window.filmRailDragging)return false;
    const to=Math.ceil(b.menu);let start=null;
    expected=from;moving=true;
    requestAnimationFrame(function next(t){
      if(Math.abs(window.scrollY-expected)>46||window.filmRailDragging||document.hidden){moving=false;return;}
      if(start===null)start=t;
      const p=Math.min(1,(t-start)/245),e=p*p*(3-2*p);
      window.scrollTo({top:from+(to-from)*e,behavior:'instant'});
      expected=window.scrollY;ScrollTrigger.update();
      if(p<1)requestAnimationFrame(next);else moving=false;
    });
    return true;
   };
   if(!window.filmDirectTouch)stage.addEventListener('wheel',e=>{
    if(e.deltaY<=0||e.ctrlKey||!e.cancelable)return;
    desktopMixForward=performance.now();window.filmMixInput?.(1);
    if(window.filmMenuBusy()||window.filmMenuHandoff())e.preventDefault();
   },{passive:false});
  }
  if(isIntro&&window.filmDirectTouch&&window.filmPhotos){
   const sauceBoundary=introDistance+sceneDurations[0]+sceneDurations[1];
   const endStart=filmEnd+ingredientDistance*logoStart;
   window.filmCircleScrollAt=(key,shown)=>{
    const t=timeline.scrollTrigger;
    const d=key==='renderIntroTransition'?entrance+wokTransitionDistance*shown:
     key==='renderFinalTransition'?endStart+(mixStart-endStart)*shown:sauceBoundary-noodleSpan*sceneDurations[1]*(1-shown);
    return t.start+(t.end-t.start)*d/totalDistance;
   };
   const finishing=()=>ScrollTrigger.getAll().find(t=>t.trigger===document.querySelector('[data-chapter-shell=finishing] .film-stage'));
   window.filmIngredientBounds=()=>{const t=timeline.scrollTrigger,at=d=>t.start+(t.end-t.start)*d/totalDistance;return {start:at(filmEnd),gate:at(endStart),end:at(mixStart),finishing:integrated?at(mixStart):finishing()?.start};};
   window.filmFinishGap=()=>{const f=finishing(),y=window.scrollY;return f&&y>=timeline.scrollTrigger.end-1&&y<f.start-1;};
   window.filmFinishHandoff=(reverse=false)=>{const b=window.filmIngredientBounds(),at=reverse?Math.floor(b.gate)-2:Math.ceil(b.finishing)+1;if(!Number.isFinite(at))return false;window.scrollTo({top:at,behavior:'instant'});ScrollTrigger.update();return true;};
  }
  update(0);
  stage.classList.add('film-drag');stage.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('a,button'))return;drag={y:e.clientY,scroll:window.scrollY};stage.classList.add('is-dragging');stage.setPointerCapture(e.pointerId)});stage.addEventListener('pointermove',e=>{if(!drag)return;window.scrollTo({top:drag.scroll+(drag.y-e.clientY),behavior:'instant'})});function stop(){drag=null;stage.classList.remove('is-dragging')}stage.addEventListener('pointerup',stop);stage.addEventListener('pointercancel',stop);stage.addEventListener('lostpointercapture',stop);
 }
 shells.forEach(setup);
})();
