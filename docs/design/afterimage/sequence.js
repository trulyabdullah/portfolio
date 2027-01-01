'use strict';
(() => {
  const byId=id=>document.getElementById(id);
  const frame=byId('frame'), type=byId('type'), word=byId('correction'), roman=byId('roman');
  const image=byId('image'),sketch=byId('sketch'),falloff=byId('falloff');
  const peel=document.createElement('div');
  peel.id='peel';
  sketch.before(peel);
  peel.append(sketch);
  let cuts;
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
  const surface=byId('press'),signature=byId('signature'),point=byId('point');
  const introLength=8;
  // One set of optical poses, two independent clocks. Space out the proof
  // and the iris without stretching the entire scroll or the later chapters.
  // Columns are pose, screen heights, and milliseconds from Play.
  const track=[
    [0,0,0],[.065,.53,1450],[.144,1.34,3520],[.163,1.82,4790],
    [.239,2.56,6670],[.304,3.16,8220],[.358,3.75,9710],[.417,4.34,11200],
    [.438,4.7,12400],[.456,5.56,15300],[.461,5.82,16150],
    [.54,6.43,18635],[.608,6.96,20315],[.641,7.43,22000],[.768,8.30,25135],
    [1,9.84,29404],[1.58,13.73,40076],
    [1.638,14.35,41730],[2.2,18.20,52090]
  ];
  function convert(value,from,to){
    for(let i=1;i<track.length;i++){
      const a=track[i-1],b=track[i];
      if(value<=b[from])return lerp(a[to],b[to],clamp((value-a[from])/(b[from]-a[from])));
    }
    return track.at(-1)[to];
  }
  const cut=new URLSearchParams(location.search).get('cut');
  const solve=1.58,end=cut==='terrain'?1:cut==='solvesideup'?solve:2.2;
  const length=convert(end,0,1);
  document.querySelector('main').style.height=(100+length*100)+(CSS.supports('height','1lvh')?'lvh':'vh');
  const stamp=p=>convert(p,0,2);
  const progressAt=ms=>Math.min(end,convert(ms,2,0));
  let elapsed=0,firstFrame=0,booting=false,follow=false,ready=false;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const poses=[0,.04,.085,.15,.21,.304,.358,.417,.458,.479,.507,.536,.575,.616,.68,.743,.793,.841,1];
  if(end>1)for(const beat of [.09,.204,.332,.466,.598,.743,.856,1])poses.push(1+beat*(solve-1));
  if(end>solve)for(const beat of [.126,.225,.32,.415,.513,.625,.808,1])poses.push(solve+(end-solve)*beat);
  const map=Terrain.chart();
  let drawLens,view,art,pending=0,active=false,target=0,progress=0;
  let lastTime=0,originTime=0,requested=58,drag=null,playUntil=end;
  const count=1152;
  const flock=Array.from({length:count},(_,i)=>({
    team:i%9,t:noise(),offset:noise()-.5,angle:noise(),size:noise(),speed:noise(),depth:noise()
  }));

  const press=Opening.press({surface,pen,flock,pointer,signature,roman,word,point});
  const half=HalfSecond(byId('half'),pen,pointer);
  const recall=Recall.chapter({pen,pointer,flock,invalidate,reduce,pause});
  const vault=Vault.chapter({pen,pointer,invalidate,reduce,pause});
  surface.hidden=true;
  function measure() {
    if(!ready)return;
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
    cuts=makeCuts(w,h,mobile);
    type.style.transform='none';word.style.transform='none';byId('point').style.transform='none';
    press.reset();
    const hidden=type.hidden;type.hidden=false;
    view.px=art.px;view.py=art.py;view.iw=art.w;
    press.arrange(view,art);
    half.resize(view);
    recall.resize(view);vault.resize(view);
    type.hidden=hidden;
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
  // Bake each edge once, in the same units as the image. Moving the mask
  // and counter-moving the sheet keeps the graphite registered to the eye.
  function makeCuts(w,h,mobile){
    const count=mobile?164:350;
    const crease=Math.min(h*.36,w*.42),length=Math.min(w*.11,126);
    const pad=.66*length;
    function bank(sign){
      const points=[];
      const polygon=[];
      for(let i=0;i<=count;i++){
        const seed=flock[i],t=i/count,intensity=seed.depth**3;
        const x=-crease*t+sign*(intensity-.65)*length,y=t*h;
        points.push({x,y,alpha:.27+.6*seed.depth,size:(mobile?2.6:3.2)+seed.depth**4*6.3});
        polygon.push(x.toFixed(2)+'px '+(y-art.y).toFixed(2)+'px');
      }
      const mask=side=>'polygon('+side+' 0,0 0,'+polygon.join(',')+','+(-crease)+'px 100%,'+side+' 100%)';
      return {points,ink:mask('-300%'),pencil:mask('300%')};
    }
    return {pad,span:w+crease+2*pad,out:bank(1),back:bank(-1)};
  }
  function clearCut(){
    image.classList.remove('proofing');
    peel.style.clipPath=peel.style.transform=sketch.style.transform='';
    cuts.mask=null;
  }
  function pullProof(p,pose) {
    const {w,h}=view;
    const pencil=frame.dataset.stock==='pencil';
    const back=ease(.163,.239,p);
    const distance=ease(.065,.144,p)-back;
    falloff.style.opacity=1-distance;
    sketch.style.opacity=pencil||distance>0?1:0;
    if(distance===0){
      if(peel.style.clipPath)clearCut();
      return;
    }
    const bank=back>0?cuts.back:cuts.out;
    const mask=pencil?bank.pencil:bank.ink;
    if(mask!==cuts.mask){
      image.classList.add('proofing');
      peel.style.clipPath=cuts.mask=mask;
    }
    const front=cuts.span*distance-cuts.pad;
    const offset=front-art.x;
    peel.style.transform='translateX('+offset+'px)';
    sketch.style.transform='translateX('+(-offset)+'px)';
    if(distance===1)return;
    const fade=Math.min(1,Math.sin(distance*Math.PI)*6);
    for(const point of bank.points){
      const x=pose.x+(front+point.x-art.px)*pose.zoom;
      const y=pose.y+(point.y-art.py)*pose.zoom;
      if(x<-14||x>w+14||y<-14||y>h+14)continue;
      pen.globalAlpha=point.alpha*fade;
      pointer(x,y,point.size,back>0?-.94:2.1);
    }
  }

  let edited=false;
  function compose(p,pose) {
    marker.style.opacity=1-ease(.256,.275,p);
    type.style.opacity=1-ease(.281,.299,p);
    const {x:lensX,y:lensY,zoom}=pose;
    image.style.transform='translate('+(lensX-art.px)+'px,'+(lensY-art.py)+'px) scale('+zoom+')';
    image.style.opacity=1-ease(.389,.463,p);
    pullProof(p,pose);
    if(p<.001){
      if(edited)press.reset();
      edited=false;
      if(press.repair())invalidate();
      return;
    }
    if(!edited)press.reset();
    edited=true;
    if(p<.3)press.proofread(p,lensX,lensY);
  }

  // The aperture is visible behind the printed eyelids before either opens.
  // Both surfaces use the very same optical centre throughout the zoom.
  function pupil(p,pose){
    const active=p>.258&&p<.442;
    sight.style.opacity=active?ease(.258,.286,p)*(1-ease(.395,.44,p)):0;
    if(!active)return;
    const {x,y,r,zoom}=pose;
    lens.style.opacity=ease(.258,.309,p);
    Object.assign(sight.style,{
      left:x+'px',top:y+'px',
      width:lerp(Math.min(r*.51,art.h*.053*zoom),8,ease(.338,.415,p))+'px',
      transform:'translate(-50%,-50%) rotate('+(p-.26)*2.9+'rad)'
    });
  }

  // The marquee starts at one corner and grows to meet the opposite tip.
  // Work in the plane of the metal, including perspective during the turn.
  function mount(p,pose) {
    if(p<.461||p>.827)return;
    const {w,h,dpr,mobile}=view;
    const blue='#4daaff',tip=mobile?13:17,unit=mobile?4:5.5;
    const plane=(u,v,z)=>Optics.project(pose,Math.atan2(v,u),Math.hypot(u,v),z);
    const front=pose.slideBarrel+.113,back=pose.slideBack-.051;
    const approach=ease(.461,.481,p),select=ease(.483,.496,p);
    const split=ease(.544,.566,p),leave=ease(.708,.741,p);
    const held=1-leave;
    const half=1.028;
    const knob=half+Math.min(.16,(mobile?17:25)/pose.r);
    const pivot=plane(0,0,front);
    const screen=()=>pen.setTransform(dpr,0,0,dpr,0,0);
    function path(points,alpha,closed=false){
      screen();pen.beginPath();
      for(const [x,y] of points)pen.lineTo(x,y);
      if(closed)pen.closePath();
      pen.globalAlpha=alpha*.48;pen.lineWidth=2.45;pen.strokeStyle='#001a30';pen.stroke();
      pen.globalAlpha=alpha;pen.lineWidth=1.16;pen.strokeStyle=blue;pen.stroke();
    }
    function handle([x,y],alpha,round=false){
      screen();pen.globalAlpha=alpha;pen.lineWidth=1.25;
      pen.fillStyle='#effaff';pen.strokeStyle=blue;
      pen.beginPath();
      if(round)pen.arc(x,y,unit*.68,0,tau);
      else pen.rect(x-unit/2,y-unit/2,unit,unit);
      pen.fill();pen.stroke();
    }
    function click([x,y],time){
      const t=ease(time,time+.015,p);
      if(t===0||t===1)return;
      screen();pen.globalAlpha=1-t;pen.strokeStyle=blue;pen.lineWidth=1.6;
      pen.beginPath();pen.arc(x,y,unit*(1+2.8*t),0,tau);pen.stroke();
    }
    function box(z,size,k,alpha){
      const u=lerp(-size,size,k);
      const corners=[plane(-size,size,z),plane(u,size,z),plane(u,-u,z),plane(-size,-u,z)];
      path(corners,alpha,true);
      for(const pt of corners)handle(pt,alpha);
      if(k===1){
        for(const [x,y] of [[0,size],[size,0],[0,-size],[-size,0]])handle(plane(x,y,z),alpha);
      }
      return corners;
    }
    function hold([x,y],centre,amount,scale=1){
      const dir=Math.atan2(y-centre[1],x-centre[0]);
      const d=(1-amount)*Math.min(w,h)*.34;
      pen.globalAlpha=amount;
      pointer(x+Math.cos(dir)*d,y+Math.sin(dir)*d,tip*scale,dir-.91);
    }
    pen.save();
    if(held>0){
      const fade=1-.66*ease(.586,.61,p)*(1-ease(.628,.661,p));
      const alpha=held*fade;
      const corner=plane(-half,half,front);
      const arrive=ease(.463,.483,p);
      let drag=corner;
      if(select>0){
        if(split>0){
          const part=split*(1-ease(.696,.727,p));
          const rear=box(back,lerp(half,.92,part),1,alpha*part);
          const centre=plane(0,0,back);
          for(const i of [1,3])hold(rear[i],centre,held*part,.89);
        }
        drag=box(front,half,select,alpha)[2];
      }
      // Give the grip time to close. The rod and cursor share the same end
      // point until the turn is over, even when scrubbing in reverse.
      const stem=ease(.49,.498,p)*(1-ease(.564,.585,p));
      if(stem>0){
        const end=plane(0,knob,front);
        const a=pose.roll-pose.pickup;
        if(a>0&&p<.566){
          const guide=[];
          for(let i=0;i<=28;i++)guide.push(Optics.project(pose,Math.PI/2-a*(1-i/28),knob,front));
          pen.setLineDash([2.5,4]);path(guide,.88*(1-ease(.54,.566,p)));pen.setLineDash([]);
        }
        path([plane(0,half,front),end],stem);handle(end,stem,true);
        const grasp=ease(.49,.505,p),release=ease(.564,.585,p);
        click(end,.505);
        pen.globalAlpha=grasp*(1-release);
        pointer(end[0]+(1-grasp)*w*.19-release*tip*2,end[1]-(1-grasp)*h*.19-release*tip,
          tip*1.17,-1.47-pose.roll,true);
      }
      hold(corner,pivot,approach*held);
      if(select===1)hold(drag,pivot,held);
      else{
        pen.globalAlpha=arrive;
        pointer(drag[0]+(1-arrive)*w*.25,drag[1]+(1-arrive)*h*.21,tip,-.1-pose.roll);
      }
      click(corner,.481);click(drag,.496);

      // As the carriage opens, the smaller teams take the moving fasteners.
      // Anchor each tip to a pin at its actual spin and depth.
      if(pose.fan>0){
        const sensor=plane(0,0,pose.slideSensor);
        const pull=ease(.558,.576,p)*(1-ease(.657,.685,p));
        for(const s of [-1,1]){
          const a=pose.turnSensor+Math.atan2(s*.571,.792);
          const screw=Optics.project(pose,a,Math.hypot(.792,.571),pose.slideSensor+.052);
          handle(screw,pull*.72,true);
          hold(screw,sensor,pull,.78);
          const shoe=Optics.project(pose,pose.turnSleeve+s*tau/3,.86,pose.slideSleeve-.22);
          hold(shoe,plane(0,0,pose.slideSleeve),pull,.68);
        }
        const z=pose.slideBarrel-.12-.602*pose.fan;
        for(let j=0;j<3;j++){
          const a=j*tau/3+.31+pose.turnBarrel;
          const pin=Optics.project(pose,a,.954,z);
          const on=ease(.16,.58,pose.fan);
          handle(pin,on*.8,true);hold(pin,plane(0,0,z),on,.64);
        }
      }
      const pins=[
        [pose.turnBarrel+Math.PI/8,.958,front],
        [pose.turnBack,.865,(pose.slideLeaves??pose.slideBack)-.051],
        [pose.turnCam+tau/20,.904,pose.slideCam-.09],
        [pose.turnGlass+Math.PI/6,.704,pose.slideGlass+.043],
        [pose.turnLock+Math.PI/6,.78,pose.slideLock+.119],
        [pose.turnSpring+.147,.711,pose.slideSpring+.078]
      ];
      pins.forEach(([a,d,z],i)=>{
        const start=.514+i*.0035;
        const grip=ease(start,start+.017,p)*(1-ease(.696-i*.003,.742-i*.003,p));
        if(!grip)return;
        for(let j=0;j<2;j++){
          const pt=Optics.project(pose,a+j*Math.PI,d,z);
          const centre=plane(0,0,z);
          if(grip===1)handle(pt,.84,true);
          hold(pt,centre,grip,.73);
        }
      });
    }
    const on=ease(.711,.749,p)*(1-ease(.798,.826,p));
    const [px,py]=Optics.project(pose,Math.PI/2+pose.turnBarrel,.958,front);
    pen.globalAlpha=on;
    pointer(px+lerp(41,0,on),py-lerp(16,0,on),mobile?13:18,-1.36,true);
    pen.restore();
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
  const marker=document.querySelector('.mark'),sight=document.querySelector('.sight');
  let lastAction='',lastState='',lastLevel=-1;
  function render() {
    if(!view)return;
    const at=reduce.matches?poses.reduce((a,b)=>Math.abs(b-progress)<Math.abs(a-progress)?b:a):progress;
    const p=Math.min(1,at),study=clamp((at-1)/(solve-1));
    const fold=end>solve?clamp((at-solve)/(end-solve)):0;
    const printing=elapsed<introLength,live=p>=.905&&study<.04,done=at>=end-.005;
    pen.resetTransform();pen.globalAlpha=1;pen.clearRect(0,0,canvas.width,canvas.height);
    image.hidden=falloff.hidden=p>.464;
    type.hidden=p>.294;
    lens.style.visibility=p>.258&&fold<.62?'visible':'hidden';
    // Only the readout and printed contour bands use integer percentages.
    const tide=lerp(49,requested,ease(.796,.91,p));
    const water=Math.round(tide);
    const pose=Optics.pose(view,p,tide);
    lens.style.opacity=1-ease(.51,.62,fold);
    pupil(p,pose);
    if(printing){
      if(surface.hidden){
        surface.hidden=false;
        press.reset();edited=false;type.style.opacity=1;clearCut();
        image.style.transform='none';image.style.opacity=1;
        falloff.style.opacity=1;
      }
      sketch.style.opacity=frame.dataset.stock==='pencil'?1:0;
      marker.style.opacity=ease(3.47,3.83,elapsed);
      signature.disabled=elapsed<3.93;
      press.draw(elapsed);
    } else {
      if(!surface.hidden){surface.hidden=true;press.reset();signature.disabled=false}
      if(p<=.464)compose(p,pose);
    }
    if(p>.258&&fold<.62){
      pose.macro=p<.429;
      if(!drawLens)setupLens();
      pose.roll+=.036*ease(.694,.746,p)*(1-ease(.757,.777,p));
      if(study>0)recall.split(pose,study);
      if(fold>0)Vault.takeApart(pose,view,fold);
      pose.ink=drawLens(view,pose);
      mount(p,pose);
    }
    half.draw(p);
    map(view,tide,ease(.758,.899,p),1-ease(.094,.34,study));
    recall.render(study,water,pose,fold);
    vault.render(fold);
    if(water!==lastLevel){
      lastLevel=water;
      const land=Terrain.landAt(water);
      level.value=water;
      byId('reading').value=water+'%';
      byId('land').textContent=land+'% land';
      byId('sea').textContent=(100-land)+'% sea';
      level.setAttribute('aria-valuetext',water+' percent water level, '+land+' percent land');
    }
    const reveal=ease(.864,.934,p)*(1-ease(.018,.126,study));
    project.style.opacity=reveal;
    project.inert=!live;
    dial.style.pointerEvents=live?'auto':'none';
    header.style.opacity=1-ease(.301,.371,p)*(1-ease(.424,.44,p));
    choices.style.opacity=1-ease(.004,.056,p);
    choices.inert=printing||p>.046;
    footer.style.opacity=ease(7.38,8,elapsed)*(1-ease(.267,.366,p)*(1-ease(.424,.44,p)));
    step.disabled=printing;
    word.classList.toggle('movable',!printing&&!active&&p<.001&&!reduce.matches);
    const state=printing?'Skip intro':active?'Pause':progress>end-.005?'Replay':progress>.003?'Resume':'Play';
    if(lastState!==state){
      byId('verb').textContent=state;
      play.setAttribute('aria-label',printing?state:state+' sequence');
      frame.classList.toggle('playing',active);
      lastState=state;
    }
    const back=end>solve?'SolveSideUp':end>1?'Terrain':'Back to print';
    const action=done?back:live&&end>1?'SolveSideUp':
      study>.97&&fold<.08&&end>solve?'LinkVault':p<.01?'Scroll':'Next';
    if(action!==lastAction){
      lastAction=action;
      byId('action').textContent=action;
      step.classList.toggle('back',done);
    }
    frame.classList.remove('unprinted');
  }

  // The opening runs once, then waits on the assembled print. Scrolling takes
  // control immediately. Clicking the signature repeats just the opening.
  function distance(){return Math.max(1,(document.documentElement.scrollHeight-innerHeight)/length)}
  function scrollPosition(p){return Math.round(convert(p,0,1)*distance())}
  function position(){
    const p=Math.min(end,convert(scrollY/distance(),1,0));
    return Math.abs(p-1)<.0003?1:Math.abs(p-solve)<.0003?solve:p;
  }
  function invalidate(){if(!pending)pending=requestAnimationFrame(tick)}
  function tick(now){
    pending=0;
    if(!ready)return;
    // A stalled frame can delay playback, but should never skip a handoff.
    // Scrubbing and explicit jumps still have direct access to the full track.
    const maxAdvance=66;
    if(booting){
      if(!firstFrame)firstFrame=now;
      // If the visitor scrolls through the credits, finish printing in
      // fast motion while retaining their requested destination.
      const hurry=target>0?Math.min(5,2.25+target*19):1;
      const dt=clamp(now-firstFrame-elapsed*1000,0,maxAdvance);
      elapsed=Math.min(introLength,elapsed+dt*hurry/1000);
      firstFrame=now-elapsed*1000;
      if(elapsed>=introLength){
        booting=false;
        if(follow){active=true;originTime=now;follow=false}
      }
    }
    if(active){
      originTime=Math.max(originTime,now-stamp(progress)-maxAdvance);
      progress=Math.min(playUntil,progressAt(now-originTime));
      target=progress;
      window.scrollTo(0,scrollPosition(progress));
      if(progress>=playUntil)active=false;
    } else if(!booting){
      const span=lastTime?clamp(now-lastTime,1,54):16.7;
      const early=progress<.47&&target<.8;
      const rate=reduce.matches?1:1-Math.exp(-span/(early?116:75));
      let next=lerp(progress,target,rate);
      if(early&&!reduce.matches&&target>progress){
        // Preserve readable in-betweens on a fast wheel. Direct chapter
        // jumps, backwards scrubs and reduced motion stay immediate.
        next=Math.min(next,progressAt(stamp(progress)+span*4.6));
      }
      progress=next;
      if(Math.abs(target-progress)<.00007)progress=target;
    }
    lastTime=now;
    render();
    if(active||booting||progress!==target)invalidate();
  }
  function intro(at,run=false,all=false){
    active=false;target=progress=0;window.scrollTo(0,0);
    firstFrame=at?performance.now()-1000*at:0;
    elapsed=at;booting=run;follow=all;
    invalidate();
  }
  function finishIntro(){
    if(elapsed>=introLength)return;
    elapsed=introLength;booting=follow=false;invalidate();
  }
  function pause(){
    if(!active)return;
    active=false;target=progress;invalidate();
  }
  function jump(to){
    pause();finishIntro();
    target=clamp(to,0,end);
    window.scrollTo(0,scrollPosition(target));
    invalidate();
  }
  function transport(until=end){
    if(elapsed<introLength)return finishIntro();
    if(active)return pause();
    playUntil=until;
    if(progress>end-.005){
      if(!reduce.matches)return intro(0,true,true);
      progress=target=0;
    }
    originTime=performance.now()-stamp(progress);
    active=true;invalidate();
  }
  signature.addEventListener('click',()=>intro(0,true));
  function changeArt(btn) {
    frame.dataset.stock=btn.dataset.art;
    for(const b of choices.children)b.setAttribute('aria-pressed',String(b===btn));
    invalidate();
  }
  for(const btn of choices.children)btn.addEventListener('click',()=>changeArt(btn));
  play.addEventListener('click',()=>transport());
  step.addEventListener('click',()=>{
    if(progress>end-.005)jump(end>solve?solve:end>1?1:0);
    else if(progress>solve-.019&&progress<solve+.05&&end>solve){
      if(reduce.matches)jump(end);else if(!active)transport();
    }
    else if(progress>.9&&progress<1.02&&end>1){
      // "SolveSideUp" starts the choreography at the current tide.
      if(reduce.matches)jump(solve);else if(!active)transport(solve);
    }else jump(poses.find(v=>v>progress+.008)??end);
  });
  window.addEventListener('scroll',()=>{
    // A viewport change can dispatch a clamped scroll before resize.
    if(active||!ready||view.w!==frame.clientWidth||view.h!==frame.clientHeight)return;
    if(scrollY>0&&(!booting||scrollY>distance()*6))finishIntro();
    target=position();invalidate();
  },{passive:true});
  window.addEventListener('wheel',pause,{passive:true});
  window.addEventListener('touchstart',e=>{if(!play.contains(e.target))pause()},{passive:true});
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.target===level)return;
    if(vault.key(e)||recall.key(e))return;
    if(e.key==='Escape'){finishIntro();pause()}
    if(e.key===' '&&e.target===document.body){e.preventDefault();transport()}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();
      const back=e.key==='ArrowLeft';
      if(elapsed<introLength||(back&&progress<.006)){
        const keys=[.42,1.35,2.32,3.05,3.92,4.46,5.31,6.47,7.24,introLength];
        const at=back?keys.filter(v=>v<elapsed-.05).pop()??keys[0]:keys.find(v=>v>elapsed+.05)??introLength;
        intro(at);
      } else jump(back?poses.filter(n=>n<progress-.006).pop()??0:poses.find(n=>n>progress+.006)??end);
    }
    if(['Home','End','PageDown','PageUp','ArrowDown','ArrowUp'].includes(e.key))pause();
    if(['1','2','3'].includes(e.key)&&progress<.045){finishIntro();changeArt(choices.children[Number(e.key)-1])}
  });
  word.addEventListener('pointerdown',e=>{
    if(!active&&progress<.001&&elapsed>=introLength&&!reduce.matches&&e.button===0&&press.pick(e))invalidate();
  });
  word.addEventListener('pointermove',e=>{
    if(word.hasPointerCapture(e.pointerId)){press.move(e);invalidate()}
  });
  word.addEventListener('lostpointercapture',()=>{press.drop();invalidate()});
  const angle=e=>Math.atan2(e.clientY-view.y,e.clientX-view.x);
  dial.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag)return;
    pause();
    if(Math.abs(progress-1)>.001)jump(1);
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
  level.addEventListener('input',()=>{pause();requested=level.valueAsNumber;if(progress>1)jump(1);invalidate()});
  window.addEventListener('resize',()=>{
    if(!ready)return;
    // Preserve the selected beat and review when the phone turns.
    window.scrollTo(0,scrollPosition(target));
    measure();
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){pause();if(booting)firstFrame=0}
    else if(booting){firstFrame=performance.now()-elapsed*1000;invalidate()}
  });
  reduce.addEventListener('change',()=>{if(reduce.matches)finishIntro();invalidate()});
  const chapter=()=>location.hash==='#half-second'?.458:location.hash==='#optics'?.621:
    location.hash==='#terrain'?1:location.hash==='#solvesideup'?Math.min(end,solve):
    location.hash==='#linkvault'?end:null;
  window.addEventListener('hashchange',()=>{
    if(!ready)return;
    jump(chapter()??0);progress=target;
  });
  Promise.all([document.fonts.ready,byId('plate').decode(),sketch.decode()]).catch(console.warn).then(()=>{
    const direct=chapter();
    progress=target=direct??position();
    if(direct)window.scrollTo(0,scrollPosition(direct));
    ready=true;
    booting=!progress&&!reduce.matches;
    elapsed=booting?0:introLength;
    setupLens();measure();
  });
})();
