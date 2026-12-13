(()=>{
 const stage=document.querySelector('.ingredient-stage'),photo=stage.querySelector('.ingredient-photo'),plate=stage.querySelector('.ingredient-plate'),canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d'),svg=stage.querySelector('svg');
 const rotating=stage.querySelector('.ingredient-rotating');
 const figures=[...stage.querySelectorAll('.ingredient-figure')],labels=[...stage.querySelectorAll('.ingredient-label')],paths=[...svg.querySelectorAll('path')];
 const points=[[.45,.49],[.44,.47],[.44,.5],[.45,.49],[.44,.49],[.44,.49],[.44,.5],[.40,.65],[.50,.44]];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');let w=0,h=0,frame=0,last=0,particles=[],visible=false,current=-1,entryNow=1;
 // A full idle turn takes 30 seconds and follows the last scroll direction.
 let autoAngle=0,autoDirection=1,rotationProgress=0,lastRotationMove=-Infinity;
 // Run the idle turn on the compositor where individual rotate is supported.
 let idleSpin=null,idleSpinDirection=1,idleSpinStart=0;
 if(rotating&&rotating.animate&&window.CSS?.supports('rotate','1deg')&&!reduce.matches){
  idleSpin=rotating.animate([{rotate:'0deg'},{rotate:'360deg'}],{duration:30000,iterations:Infinity});
  idleSpin.pause();idleSpin.currentTime=0;
 }
 function resumeIdleSpin(){
  if(idleSpinDirection!==autoDirection){
   const angle=idleSpinStart+idleSpinDirection*((idleSpin.currentTime||0)%30000)*0.012;
   idleSpinStart=angle;idleSpinDirection=autoDirection;
   idleSpin.effect.setKeyframes([{rotate:`${angle}deg`},{rotate:`${angle+autoDirection*360}deg`}]);
   idleSpin.currentTime=0;
  }
  idleSpin.play();
 }
 function rotatePlate(){if(rotating)rotating.style.transform=`rotate(${reduce.matches?0:rotationProgress*360+autoAngle}deg)`;}
 function layout(){const r=stage.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);w=r.width;h=r.height;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);svg.setAttribute('viewBox',`0 0 ${w} ${h}`);if(current>=0)window.renderIngredients(current,entryNow)}
 function makeParticle(){return{x:w*(.46+Math.random()*.1),y:h*(.52+Math.random()*.07),age:0,life:150+Math.random()*150,phase:Math.random()*6.28,speed:.13+Math.random()*.24,drift:(Math.random()-.5)*.18,length:35+Math.random()*50}}
 function draw(t){if(!visible||document.hidden||reduce.matches||window.filmLogoBusy?.()){idleSpin?.pause();frame=0;last=0;return}const elapsed=last?Math.min(t-last,50):0,dt=Math.min(elapsed/16.67||1,2);last=t;if(t-lastRotationMove>300){if(idleSpin){if(idleSpin.playState!=='running')resumeIdleSpin();}else{autoAngle=(autoAngle+autoDirection*elapsed*0.012)%360;rotatePlate();}}ctx.clearRect(0,0,w,h);if(particles.length<13&&Math.random()<.1)particles.push(makeParticle());particles=particles.filter(p=>p.age<p.life);for(const p of particles){p.age+=dt;p.y-=p.speed*dt;p.x+=p.drift*dt+Math.sin(p.age*.012+p.phase)*.18*dt;const f=p.age/p.life,alpha=Math.sin(f*Math.PI)*.055;ctx.save();ctx.filter='blur(8px)';ctx.lineWidth=8+f*20;ctx.strokeStyle=`rgba(255,255,255,${alpha})`;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.bezierCurveTo(p.x+Math.sin(p.phase+f*4)*12,p.y-p.length*.3,p.x-Math.cos(p.phase+f*3)*18,p.y-p.length*.7,p.x+Math.sin(p.phase+f*5)*18,p.y-p.length);ctx.stroke();ctx.restore()}frame=requestAnimationFrame(draw)}
 function render(progress, entry=1){if(progress<0){stage.style.display='none';stage.style.visibility='hidden';visible=false;idleSpin?.pause();if(frame){cancelAnimationFrame(frame);frame=0;ctx.clearRect(0,0,w,h)}return}stage.style.display='block';stage.style.visibility='visible';stage.style.transform=`translateY(${(1-entry)*100}%)`;const bounds=stage.getBoundingClientRect();if(bounds.width>0&&bounds.height>0&&(w!==bounds.width||h!==bounds.height)){w=bounds.width;h=bounds.height;svg.setAttribute('viewBox',`0 0 ${w} ${h}`);const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}visible=true;if(!frame&&!reduce.matches){last=0;frame=requestAnimationFrame(draw)}
 const nextRotationProgress=Math.max(0,Math.min(1,progress));
 const rotationDelta=nextRotationProgress-rotationProgress;
 if(Math.abs(rotationDelta)>0.000001){lastRotationMove=performance.now();autoDirection=Math.sign(rotationDelta);idleSpin?.pause();}
 rotationProgress=nextRotationProgress;rotatePlate();
 const journey=Math.max(0,Math.min(1,progress/.9))*(figures.length*38+115);
 const items=figures.map((el,i)=>{
  const y=105+i*38-journey, visibleItem=y>-22&&y<110, opacity=Math.max(0,Math.min(1,(110-y)/12,(y+22)/12));
  const label=labels[i],line=paths[i];
  el.style.visibility=label.style.visibility=line.style.visibility=visibleItem?'visible':'hidden';
  if(!visibleItem)return null;
  el.style.opacity=label.style.opacity=opacity;
  el.style.transform='translate3d(0,'+(y-50)+'vh,0)';
  return {i,y,opacity,el,label,line};
 }).filter(Boolean);
 const dish=plate.getBoundingClientRect();
 // Read geometry together, then write labels and paths, so item motion does not force a separate layout per item.
 for(const item of items){
  const rect=item.el.getBoundingClientRect(),labelRect=item.label.getBoundingClientRect();
  item.labelTop=rect.top-bounds.top+(rect.height-labelRect.height-bounds.height)*.5;
  item.x0=labelRect.right-bounds.left+5;item.y0=rect.top-bounds.top+rect.height*.5;
 }
 for(const {i,y,opacity,label,line,labelTop,x0,y0} of items){
  label.style.transform='translate3d(0,'+labelTop+'px,0)';
  const x1=Math.max(x0+8,dish.left-bounds.left+dish.width*points[i][0]);
  const y1=dish.top-bounds.top+dish.height*points[i][1],bend=x0+(x1-x0)*.35;
  line.setAttribute('d','M '+x0+' '+y0+' L '+bend+' '+y0+' L '+x1+' '+y1);
  line.setAttribute('pathLength','1');
  const reveal=reduce.matches?1:Math.max(0,Math.min(1,(105-y)/32));
  line.style.strokeDasharray='1 1';line.style.strokeDashoffset=String(1-reveal);line.style.opacity=opacity;
 }
 }
 let animation=0,shown=-1,goal=-1,lastStep=0;
 function step(t){
  const dt=lastStep?Math.min(33,t-lastStep):16;lastStep=t;
  const remaining=goal-shown;
  shown=Math.abs(remaining)<.001?goal:shown+remaining*(1-Math.exp(-dt/27));
  render(shown,entryNow);
  if(shown===goal){animation=0;lastStep=0;}else animation=requestAnimationFrame(step);
 }
 window.renderIngredients=(progress,entry=1)=>{
  current=progress;entryNow=entry;
  if(!window.filmDirectTouch||!window.filmPhotos||reduce.matches||progress<0){
   if(animation)cancelAnimationFrame(animation);animation=0;lastStep=0;shown=progress;goal=progress;
   if(rotating&&reduce.matches){rotating.style.animation='none';rotating.style.transform='';}
   render(progress,entry);return;
  }
  goal=progress;
  if(shown<0){shown=progress;render(shown,entry);return;}
  if(!animation)animation=requestAnimationFrame(step);
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)idleSpin?.pause();else if(visible&&!frame&&!reduce.matches){last=0;frame=requestAnimationFrame(draw);}});
 photo.addEventListener('load',layout);addEventListener('resize',layout);layout();window.renderIngredients(-1);
})();
