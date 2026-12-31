'use strict';
(() => {
  const byId=id=>document.getElementById(id);
  const frame=byId('frame'), type=byId('type'), word=byId('correction'), roman=byId('roman');
  const image=byId('image'),sketch=byId('sketch'),falloff=byId('falloff');
  const header=document.querySelector('header'), footer=document.querySelector('footer');
  const play=byId('play'),step=byId('step'),choices=byId('proofs'),project=byId('project');
  let lens=byId('lens');
  const dial=byId('dial'),level=byId('level');
  const canvas=byId('crowd'), pen=canvas.getContext('2d');
  const clamp=(n,low=0,high=1)=>Math.min(high,Math.max(low,n));
  const lerp=(a,b,k)=>a+k*(b-a);
  const ease=(a,b,t)=>{const f=clamp((t-a)/(b-a));return f*f*(3-2*f)};
  const noise=Terrain.random(981);
  const tau=Math.PI*2;
  const duration=15500;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const poses=[0,.125,.205,.31,.555,.68,.79,.945,1];
  const map=Terrain.chart();
  let drawLens,view,art,bounds,points,pending=0,active=false,dir=1,target=0,progress=0;
  let lastTime=0,originTime=0,requested=58,drag=null,afterCut=0;
  const count=1152;
  const flock=Array.from({length:count},(_,i)=>({
    team:i%9,t:noise(),offset:noise()-.5,angle:noise(),size:noise(),speed:noise(),depth:noise()
  }));

  // Sample real typeset outlines. The same letters are measured again when the viewport changes.
  function outline() {
    const style=getComputedStyle(word);
    const size=196;
    const surface=document.createElement('canvas');
    surface.width=1100;surface.height=270;
    const ctx=surface.getContext('2d',{willReadFrequently:true});
    ctx.font='italic '+size+'px '+style.fontFamily;
    ctx.letterSpacing=(-.062*size)+'px';
    const text=word.textContent, run=ctx.measureText(text);
    ctx.lineWidth=2;ctx.strokeText(text,32,185);
    const a=ctx.getImageData(0,0,surface.width,surface.height).data;
    const trace=[];
    for(let j=3;j<a.length;j+=4) if(a[j]>100){
      const i=(j-3)/4;
      trace.push([(i%surface.width-32)/run.width,(Math.floor(i/surface.width)-185)/size+.76]);
    }
    points=flock.map(c=>trace[Math.floor(c.t*trace.length)]);
  }
  function measure() {
    const w=frame.clientWidth,h=frame.clientHeight,mobile=matchMedia('(max-aspect-ratio:4/5)').matches;
    const r=mobile?Math.min(w*.45,h*.263):Math.min(w*.294,h*.418);
    const x=w*(mobile?.5:.665), y=h*(mobile?.377:.506);
    const dpr=Math.min(window.devicePixelRatio,2,2900/Math.max(w,h));
    view={w,h,x,y,r,mobile,dpr};
    const iw=Math.max(w,h*16/9),ih=iw*9/16;
    const ix=(w-iw)*(mobile?.708:.684),iy=(h-ih)*.404;
    art={w:iw,h:ih,x:ix,y:iy,px:ix+iw*.684,py:iy+ih*.404};
    Object.assign(image.style,{width:iw+'px',height:ih+'px',left:ix+'px',top:iy+'px'});
    Object.assign(dial.style,{width:2*r+'px',height:2*r+'px',left:x-r+'px',top:y-r+'px'});
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    type.style.transform='none';word.style.transform='none';byId('point').style.transform='none';
    bounds=word.getBoundingClientRect();
    outline();
    invalidate();
  }

  // Solid arrowhead, two notches and a short tail. Larger crews get a contrasting outline.
  const arrow=new Path2D('M0 0 L.91 .55 L.54 .62 L.76 1.02 L.54 1.13 L.33 .72 L.05 1 Z');
  // Rasterise each weight once. Repainting thousands of individually stroked
  // paths on each frame can exhaust the driver's path cache on integrated GPUs.
  const stamps=Array.from({length:4},(_,i)=>{
    const img=document.createElement('canvas');
    const s=5*(1<<i);
    img.width=img.height=1.6*s;
    const ctx=img.getContext('2d');
    ctx.scale(s,s);ctx.translate(.2,.2);
    ctx.lineWidth=i===0?.125:.17;ctx.lineJoin='round';
    ctx.strokeStyle='#080808';ctx.stroke(arrow);
    ctx.fillStyle='#fffdf6';ctx.fill(arrow);
    return img;
  });
  function pointer(x,y,size,angle,leader=false) {
    const cos=Math.cos(angle)*size*view.dpr,sin=Math.sin(angle)*size*view.dpr;
    pen.setTransform(cos,sin,-sin,cos,x*view.dpr,y*view.dpr);
    if(leader){
      pen.fillStyle='#ff3c17';pen.strokeStyle='#3d0900';
      pen.lineWidth=.065;pen.stroke(arrow);pen.fill(arrow);
    } else {
      const width=size*view.dpr;
      const stamp=stamps[width<=4?0:width<=9?1:width<=17?2:3];
      pen.drawImage(stamp,-.2,-.2,1.6,1.6);
    }
  }
  function line(x,y,tx,ty) {
    pen.moveTo(x,y);pen.lineTo(tx,ty);
  }
  function corners(x,y,w,h) {
    pen.save();
    pen.lineWidth=.75;pen.strokeStyle='#fff';pen.fillStyle='#151515';
    pen.beginPath();pen.rect(x,y,w,h);pen.stroke();
    for(const tx of [x,x+w/2,x+w]) for(const ty of [y,y+h]){
      pen.fillRect(tx-3,ty-3,6,6);pen.strokeRect(tx-3,ty-3,6,6);
    }
    pen.restore();
  }

  function compose(p) {
    const {w,h,mobile,dpr}=view;
    const dive=ease(.253,.39,p);
    const come=ease(.005,.115,p);
    const fit=ease(.135,.19,p);
    const settle=ease(.20,.222,p);
    const lifting=come*(1-fit);
    const scan=ease(.028,.103,p);
    const retreat=ease(.221,.31,p);
    const dy=-h*(mobile?.07:.055)*come*(1-retreat);
    const skew=-.138*lifting;
    const mot=1+.054*lifting;
    const tx=bounds.x+4, ty=bounds.y+bounds.height*.5+dy;
    const shift=(1-settle)*come*bounds.height*.055;
    word.style.transformOrigin='4px 50%';
    word.style.transform='translateY('+dy+'px) rotate('+skew+'rad) scale('+mot+')';
    roman.style.opacity=1-come;
    byId('point').style.transform='translateY('+(-shift)+'px)';
    type.style.opacity=1-ease(.218,.268,p);
    const zoom=1+Math.pow(dive,2)*3.6;
    const push=ease(.276,.385,p)*dive;
    image.style.transform='translate('+((w*.5-art.px)*push)+'px,'+((h*.5-art.py)*push)+'px) scale('+zoom+')';
    const lensX=lerp(art.px,w*.5,push),lensY=lerp(art.py,h*.5,push);
    image.style.opacity=1-ease(.34,.391,p);
    // The newly exposed area follows the angled edge of the feather.
    const pencil=frame.dataset.stock==='pencil';
    sketch.style.opacity=pencil||(scan>0&&scan<1)?1:0;
    const front=-34+scan*174;
    sketch.style.clipPath=pencil?'none':'polygon('+front+'% 0,'+(front+12)+'% 0,'+(front-10)+'% 100%,'+(front-19)+'% 100%)';
    if(p<.003||p>.371)return;
    if(p>.044&&p<.213){
      pen.setTransform(dpr,0,0,dpr,0,0);
      pen.globalAlpha=ease(.044,.095,p)*(1-ease(.175,.203,p));
      pen.translate(tx,ty);pen.rotate(skew);pen.scale(mot,mot);
      if(mobile||frame.dataset.stock==='pencil')pen.filter='invert(1)';
      corners(-4,-bounds.height*.4,bounds.width,bounds.height*.93);
      pen.filter='none';
    }
    const pace=ease(.008,.053,p)*(1-ease(.296,.364,p));
    const ww=bounds.width,wh=bounds.height;
    const tipSize=mobile?10:14;
    const at=(a,b)=>[tx+mot*(a*Math.cos(skew)-b*Math.sin(skew)),ty+mot*(b*Math.cos(skew)+a*Math.sin(skew))];
    const ends=[];
    for(let team=0;team<6;team++) ends.push(at((team%3)*.5*ww-4,(team>2?.53:-.4)*wh));
    for(let i=0;i<flock.length;i++){
      const c=flock[i],team=c.team;
      const t=ease(.002+c.speed*.052,.098+c.depth*.035,p);
      const leave=ease(.143+c.speed*.041,.249+c.depth*.043,p);
      const arrive=ease(.224+c.depth*.026,.304+c.speed*.044,p);
      const fromX=art.x+art.w*(.09+c.t*.88);
      const fromY=art.y+art.h*((team<6?.96:.53)-c.t*(team<6?.64:1.17)
        +c.offset*.055+.028*Math.sin(4*c.t));
      const [u,v]=points[i];
      const outlineTeam=team>=6;
      const sign=team>2?1:-1;
      const travel=(mobile?.53:1)*(9+c.t*62);
      const offset=(team%3-1)*.55+c.offset*.34;
      const [ex,ey]=outlineTeam?at(ww*u-4,wh*(v-.5)):
        [ends[team][0]+offset*travel,ends[team][1]+sign*travel*(1-.2*c.depth)];
      // Arc from paper to type. After the correction, nine spiral arms meet in the pupil.
      const bow=Math.sin(t*Math.PI);
      const a=lerp(fromX,ex,t)+bow*w*(.04+.035*team+c.offset*.18);
      const b=lerp(fromY,ey,t)+bow*h*(.22*Math.sin(team*3)+c.offset*.36);
      const radius=(1-arrive)*Math.min(w,h)*(.068+.255*c.t);
      const theta=team*tau/9+leave*2.2+c.t*1.1+arrive*1.85+.12*c.offset;
      const x=lerp(a,lensX+radius*Math.cos(theta),leave);
      const y=lerp(b,lensY+radius*Math.sin(theta)*.69,leave)+
        Math.sin(leave*Math.PI)*h*.22*Math.sin(team*2);
      const size=(1.9+Math.pow(c.size,5)*7.8)*(mobile?.76:1)*(1-.63*arrive);
      const alpha=outlineTeam?.67:clamp(1.25-c.t,.16,.84);
      pen.globalAlpha=pace*(1-arrive)*(.48+.52*c.depth)*lerp(1,alpha,t*(1-leave));
      const dragAngle=outlineTeam?.31*Math.sin(team)+.32*c.offset:Math.atan2(sign,offset)-.95;
      if(pen.globalAlpha>.03) pointer(x,y,size,lerp(dragAngle,theta-.75,leave));
    }
    for(const [index,corner] of ends.entries()){
      pen.globalAlpha=ease(.068,.115,p)*(1-ease(.159,.176,p));
      pointer(...corner,tipSize,index<3?Math.PI*.96:.06);
    }
    const end=at(ww-.122*wh,.26*wh-shift);
    const last=ease(.022,.105,p)*(1-ease(.222,.262,p));
    pen.globalAlpha=ease(.018,.041,p)*(1-ease(.272,.301,p));
    pointer(lerp(art.px,end[0],last),lerp(art.py,end[1],last)+Math.sin(last*Math.PI)*h*.15,tipSize*1.3,0,true);
  }
  // Use the same camera as the vertex shader to plant pointers on the moving rings.
  function mount(p,pose) {
    if(p<.475||p>.827) return;
    const {w,h,dpr,mobile}=view;
    const {x,y,r,tilt,roll,slideBarrel,slideBack,slideGlass}=pose;
    function projection(a,d,z){
      const ux=d*Math.cos(a),dy=d*Math.sin(a);
      const dx=ux*Math.cos(tilt)-z*Math.sin(tilt);
      const f=r/(1-(z*Math.cos(tilt)+ux*Math.sin(tilt))/7);
      return [x+f*(dx*Math.cos(roll)-dy*Math.sin(roll)),y-f*(dx*Math.sin(roll)+dy*Math.cos(roll))];
    }
    for(let k=0;k<12;k++){
      const i=k%3;
      const z=[slideBarrel+.113,slideGlass+.044,slideBack-.139][i];
      const a=k*tau/12+[slideBarrel*1.8,slideGlass*1.3,slideBack*.8][i]+Math.PI/8;
      const [u,v]=projection(a,[.958,.79,.8][i],z);
      const attached=ease(.48,.57,p)*(1-ease(.68,.734,p));
      for(let n=0;n<22;n++){
        const c=flock[k*23+n];
        const t=ease(.477+.045*c.depth,.564+.051*c.speed,p);
        const off=ease(.646+i*.019,.714+.04*c.speed,p);
        const l=Math.min(w,h)*(.7*(1-t)+off*.16);
        const angle=-a-roll+(1-t)*.61+c.offset*.19;
        const gap=11+n*(mobile?1.65:2.1)+l;
        pen.globalAlpha=attached*(1-off)*(.4+.6*c.size);
        pointer(u+Math.cos(angle)*gap+c.offset*16,v+Math.sin(angle)*gap+c.depth*12,
          (2.1+4.7*c.depth)*(mobile?.75:1),angle-.94);
      }
      pen.globalAlpha=attached;
      pointer(u,v,mobile?9:12,-a-roll-.82);
    }
    // The late red pointer takes a short second pass at the zero mark.
    const on=ease(.716,.748,p)*(1-ease(.81,.826,p));
    const [px,py]=projection(Math.PI/2,.958,.12);
    pen.globalAlpha=on;
    pointer(px+lerp(39,0,on),py-lerp(15,0,on),mobile?12:17,-1.36,true);
    pen.setTransform(dpr,0,0,dpr,0,0);
  }
  function setupLens(){
    const main=lens;
    function backup() {
      if(lens!==main)return;
      const replacement=main.cloneNode(false);
      main.replaceWith(replacement);
      lens=replacement;
      drawLens=Optics.flat(replacement);
      invalidate();
    }
    main.addEventListener('webglcontextlost',e=>{e.preventDefault();backup()});
    main.addEventListener('webglcontextrestored',()=>{
      try{
        const restored=Optics.init(main);
        lens.replaceWith(main);lens=main;drawLens=restored;
        invalidate();
      }catch(error){console.warn(error)}
    });
    try{drawLens=Optics.init(main)}
    catch(error){console.warn(error);backup()}
  }
  let lastActive=false,lastState='',lastLevel=-1;
  function render() {
    if(!view)return;
    const p=reduce.matches?poses.reduce((a,b)=>Math.abs(b-progress)<Math.abs(a-progress)?b:a):progress;
    const inside=p>=.418;
    const blackout=ease(.355,.386,p)*(1-ease(.418,.455,p));
    const live=p>=.905;
    pen.resetTransform();pen.globalAlpha=1;pen.clearRect(0,0,canvas.width,canvas.height);
    byId('shutter').style.opacity=blackout;
    image.hidden=type.hidden=falloff.hidden=inside;
    lens.style.visibility=inside?'visible':'hidden';
    if(!inside) compose(p);
    const water=Math.round(lerp(49,requested,ease(.796,.91,p)));
    if(inside){
      if(!drawLens)setupLens();
      const pose=Optics.pose(view,p,water);
      // One detent of overshoot is corrected after everyone else has gone.
      pose.roll+=.036*ease(.694,.746,p)*(1-ease(.757,.777,p));
      drawLens(view,pose);
      mount(p,pose);
    }
    const develop=ease(.758,.899,p);
    map(view,water,develop);
    if(water!==lastLevel){
      lastLevel=water;
      const land=Terrain.landAt(water);
      level.value=water;
      byId('reading').value=water+'%';
      byId('land').textContent=land+'% land';
      byId('sea').textContent=(100-land)+'% sea';
      level.setAttribute('aria-valuetext',water+' percent water level, '+land+' percent land');
    }
    const reveal=ease(.864,.934,p);
    project.style.opacity=reveal;
    project.inert=!live;
    dial.style.pointerEvents=live?'auto':'none';
    header.style.opacity=1-ease(.303,.368,p)*(1-ease(.54,.58,p));
    choices.style.opacity=1-ease(.004,.056,p);
    choices.inert=p>.046;
    footer.style.opacity=1-ease(.267,.366,p)*(1-ease(.50,.57,p));
    const state=active?'Pause':progress>.995?'Replay':progress>.003?'Resume':'Play';
    if(lastState!==state){
      byId('verb').textContent=state;
      play.setAttribute('aria-label',state+' sequence');
      frame.classList.toggle('playing',active);
      lastState=state;
    }
    if(live!==lastActive||p<.905){
      lastActive=live;
      byId('action').textContent=live?'Back to print':p<.01?'Scroll':'Next';
      step.classList.toggle('back',live);
    }
  }

  // Scroll is the source of truth. Play drives the same transport and yields on user input.
  function distance(){return Math.max(1,document.documentElement.scrollHeight-innerHeight)}
  function invalidate(){if(!pending)pending=requestAnimationFrame(tick)}
  function tick(now){
    pending=0;
    if(active){
      progress=clamp((now-originTime)/duration);
      target=progress;
      window.scrollTo(0,Math.round(progress*distance()));
      if(progress>=1)active=false;
    } else {
      const span=lastTime?clamp(now-lastTime,1,54):16.7;
      const rate=reduce.matches?1:1-Math.exp(-span/69);
      progress=lerp(progress,target,rate);
      if(Math.abs(target-progress)<.00007)progress=target;
    }
    lastTime=now;
    render();
    if(active||progress!==target)invalidate();
  }
  function pause(){
    if(!active)return;
    active=false;target=progress;
    if(progress>.35&&progress<.48)jump(.52);
    invalidate();
  }
  function jump(to){
    pause();
    target=clamp(to);
    window.scrollTo(0,Math.round(distance()*target));
    invalidate();
  }
  function transport(){
    if(active) return pause();
    if(progress>.995) progress=target=0;
    originTime=performance.now()-progress*duration;
    active=true;invalidate();
  }
  function changeArt(btn) {
    frame.dataset.stock=btn.dataset.art;
    for(const b of choices.children)b.setAttribute('aria-pressed',String(b===btn));
    invalidate();
  }
  for(const btn of choices.children)btn.addEventListener('click',()=>changeArt(btn));
  play.addEventListener('click',transport);
  step.addEventListener('click',()=>{
    if(progress>.9)jump(0);
    else jump([.12,.206,.294,.557,.68,.797,1].find(v=>v>progress+.008)??1);
  });
  window.addEventListener('scroll',()=>{
    if(active)return;
    const to=clamp(scrollY/distance());
    dir=Math.sign(to-target)||dir;
    target=to;invalidate();
    // A scroll that stops in the dark carries on to the next visible exposure.
    clearTimeout(afterCut);
    if(to>.35&&to<.48)afterCut=setTimeout(()=>{
      if(!active&&target===to)jump(dir>0?.525:.309);
    },210);
  },{passive:true});
  window.addEventListener('wheel',pause,{passive:true});
  window.addEventListener('touchstart',e=>{if(!play.contains(e.target))pause()},{passive:true});
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.target===level)return;
    if(e.key==='Escape')pause();
    if(e.key===' '&&e.target===document.body){e.preventDefault();transport()}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      if(e.key==='ArrowRight')jump(poses.find(n=>n>progress+.006)??1);
      else jump(poses.filter(n=>n<progress-.006).pop()??0);
    }
    if(['Home','End','PageDown','PageUp','ArrowDown','ArrowUp'].includes(e.key))pause();
    if(['1','2','3'].includes(e.key)&&progress<.045)changeArt(choices.children[Number(e.key)-1]);
  });
  const angle=e=>Math.atan2(e.clientY-view.y,e.clientX-view.x);
  dial.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag)return;
    pause();
    if(progress<.999)jump(1);
    dial.setPointerCapture(e.pointerId);
    drag={angle:angle(e),value:requested,id:e.pointerId};
  });
  dial.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const delta=angle(e)-drag.angle;
    // Dial markings increase clockwise. Turn anticlockwise to bring a higher number under the index.
    drag.value=clamp(drag.value-Math.atan2(Math.sin(delta),Math.cos(delta))*45/Math.PI,20,88);
    requested=Math.round(drag.value);drag.angle=angle(e);invalidate();
  });
  dial.addEventListener('lostpointercapture',()=>{drag=null});
  level.addEventListener('input',()=>{pause();requested=level.valueAsNumber;invalidate()});
  window.addEventListener('resize',()=>{target=clamp(scrollY/distance());measure()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  reduce.addEventListener('change',invalidate);
  document.fonts.ready.then(()=>{if(!drawLens)setupLens();measure()});
  progress=target=clamp(scrollY/distance());
  measure();
})();
