'use strict';
// A single chapter clock drives both the physical instrument and the print.
// t = 0 is the fully opened Terrain lens, t = 1 the working review example.
const Recall=(()=>{
  const tau=Math.PI*2,half=Math.PI;
  const clamp=(t,a=0,b=1)=>Math.min(b,Math.max(a,t));
  const mix=(a,b,t)=>a+(b-a)*t;
  const ease=(a,b,t)=>{const f=clamp((t-a)/(b-a));return f*f*(3-2*f)};
  const bell=t=>Math.sin(half*t);
  const ivory='#faf5e9',red='#ff381b',yellow='#ffe65c',blue='#4caeff',pink='#ff406b';
  const tones=[yellow,'#ff871d',pink,'#b23be0','#6356ff'];
  const heat=(day,gap=7)=>100*2**(-Math.max(0,day)/gap);
  const reviewGap=choice=>choice===1?14:1;
  const N=180,reviewIndex=N*7/30;
  const byId=id=>document.getElementById(id);

  // Make the clock's pivot, the day rail and the chart agree at any size.
  function layout(view){
    const {w,h}=view,portrait=w<=h;
    const radius=portrait?Math.min(w*.121,h*.084):Math.min(w*.079,h*.133);
    const cx=w*.94-radius,cy=h*(portrait?.29:h<=540?.27:.25);
    const x=w*.06,span=w-2*x,rail=h*(portrait?.67:.69);
    const font=clamp(Math.min(w*.011,h*.018),10,22);
    const top=h*(portrait?.426:.449),bottom=rail-Math.max(19,h*.041);
    const scale=span/(tau*.88),thick=clamp(h*.033/(scale*.24),.32,1.8);
    const X=d=>x+span*d/30,Y=n=>bottom-(bottom-top)*n/100;
    return {w,h,portrait,cx,cy,radius,x,span,rail,top,bottom,scale,thick,font,X,Y};
  }

  // Lift the front collar clear of the glass. The rear assembly turns over
  // independently. It will become the rotating day control.
  function split(pose,v,L,t){
    const lift=ease(.08,.267,t),fold=ease(.22,.605,t);
    const depart=ease(.14,.57,t),bend=bell(depart);
    const shift=ease(.152,.62,t),lock=ease(.53,.66,t);
    const aim=mix(v.r,L.scale,shift);
    const pitch=bell(shift),wide=clamp((v.w/v.h-1.75)/1.25);
    const path=Math.min(v.w,v.h);
    pose.core={
      x:mix(v.x,L.cx,depart)+bend*path*.03,
      y:mix(v.y,L.cy,depart)+bend*path*.015,
      r:mix(v.r,L.radius/.916,depart),
      roll:-depart*1.42,tilt:-bend*.92
    };
    pose.aperture=1-ease(.19,.526,t)*.97;
    pose.x=mix(v.x,v.w*.5,shift)-pitch*v.w*(L.portrait?.015:.09);
    pose.y=mix(v.y,L.rail,shift)-pitch*v.h*(L.portrait?.04:.174);
    pose.slideBarrel=.28*lift*(1-fold);
    pose.tilt=.69*bell(ease(.085,.515,t));
    pose.roll=-.24*bell(ease(.09,.54,t));
    pose.r=aim*(1-(.30+.14*wide+(v.mobile?.032:0))*pitch);
    // The rotation of the engraving has to settle before the seam opens.
    pose.angle=mix(pose.angle,0,ease(.072,.218,t))-pose.slideBarrel*2.5;
    pose.unwind=fold;
    pose.thickness=mix(1,L.thick,ease(.4,.61,t));
    pose.y+=Math.sin(lock*half)*path*.006;
  }

  // Arc-length resampling lets the heat trace start exactly on the longest
  // visible stretch of coastline, even after visitors change the water level.
  function register(level){
    const lead=Terrain.coast(level);
    const paths=[lead];
    if(lead)for(let i=1;i<=6;i++)paths.push(Terrain.coast(level+i*.62)||lead);
    const samples=N;
    const contours=paths.map(points=>{
      if(!points)return Array.from({length:samples+1},(_,j)=>[(j/samples-.5)*.025,-.969]);
      const distances=[0];
      for(let i=1;i<points.length;i++){
        distances.push(distances[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
      }
      let n=1;
      return Array.from({length:samples+1},(_,i)=>{
        const d=distances.at(-1)*i/samples;
        while(n+1<points.length&&distances[n]<d)n++;
        const f=(d-distances[n-1])/(distances[n]-distances[n-1]||1);
        return [mix(points[n-1][0],points[n][0],f),mix(points[n-1][1],points[n][1],f)];
      });
    });
    return {contours,level};
  }

  function chapter({pen:g,pointer,flock,invalidate,reduce,pause}){
    const root=byId('recall'),days=byId('days'),crown=byId('crown');
    const prompt=byId('prompt'),answer=byId('answer');
    const credit=byId('credit'),grade=byId('grade'),status=byId('status');
    const buttons=[byId('recalled'),byId('help')],reset=byId('resetReview');
    const measure=byId('estimate');
    root.style.setProperty('--tooth',byId('type').style.getPropertyValue('--tooth'));
    let view,L,trace,ramp,reviewRamps,palettes,entered=false,enabled=false;
    let day=1,outcome=0,start=0,from=1,pull=null,previousWord='',glyphs=[],midpoints=[];
    let flight=0,previousGrade=-1,lastShown=-1,preview=0;
    const screen=()=>g.setTransform(view.dpr,0,0,view.dpr,0,0);
    function line(x,y,b,c,color,alpha=1,width=1){
      g.globalAlpha=alpha;g.beginPath();g.moveTo(x,y);g.lineTo(b,c);
      g.strokeStyle=color;g.lineWidth=width;g.stroke();
    }
    function text(s,x,y,color,alpha=1,align='left',size=L.font){
      g.font='500 '+size+'px Gauge, monospace';g.fillStyle=color;
      g.globalAlpha=alpha;g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y);
    }
    function nib(x,y,a,size=12,angle=-1.1,main=false){
      if(a<=0)return;
      g.globalAlpha=a;
      pointer(x,y,size,angle,main);screen();
    }
    function square(x,y,size,c,a){
      g.globalAlpha=a;g.fillStyle='#0a0a0a';g.strokeStyle=c;g.lineWidth=1.2;
      g.fillRect(x-size/2,y-size/2,size,size);g.strokeRect(x-size/2,y-size/2,size,size);
    }
    function resize(size){
      view=size;L=layout(size);
      const {cx,cy,radius:w,x,span,top,rail,font}=L;
      Object.assign(crown.style,{left:cx-w+'px',top:cy-w+'px',width:2*w+'px',height:2*w+'px'});
      Object.assign(days.style,{left:x+'px',width:span+'px',top:top-15+'px',height:rail-top+font*2+15+'px'});
      ramp=g.createLinearGradient(x,0,x+span,0);
      tones.forEach((color,i)=>ramp.addColorStop([0,.12,.244,.50,1][i],color));
      reviewRamps=[14,1].map(gap=>{
        const gradient=g.createLinearGradient(x,0,x+span,0);
        gradient.addColorStop(0,yellow);
        gradient.addColorStop(3.5/30,tones[1]);
        gradient.addColorStop(7/30,pink);
        tones.forEach((color,i)=>gradient.addColorStop(Math.min(1,(7+[0,.5,1,2,4][i]*gap)/30),color));
        return gradient;
      });
      // Sample the same gradients for the GPU and the manual drawing.
      palettes=[ramp,...reviewRamps].map(gradient=>{
        const strip=document.createElement('canvas');
        strip.width=1024;strip.height=1;
        const ctx=strip.getContext('2d');
        ctx.scale(strip.width/L.w,1);ctx.fillStyle=gradient;ctx.fillRect(0,0,L.w,1);
        return strip;
      });
      previousWord='';
    }

    function choose(value){
      pause();outcome=preview=0;day=clamp(Math.round(value),0,30);
      days.value=day;lastShown=-1;invalidate();
    }
    function review(value){
      pause();preview=0;
      if(outcome===value){choose(1);return}
      from=outcome?7:day;outcome=value;start=performance.now();invalidate();
    }
    buttons.forEach((b,i)=>{
      function hint(e){
        if(e.pointerType==='touch'||(e.type==='focus'&&!b.matches(':focus-visible')))return;
        preview=i+1;invalidate();
      }
      function leave(){if(preview===i+1){preview=0;invalidate()}}
      b.addEventListener('pointerenter',hint);b.addEventListener('focus',hint);
      b.addEventListener('pointerleave',leave);b.addEventListener('blur',leave);
      b.addEventListener('click',()=>review(i+1));
    });
    reset.addEventListener('click',()=>choose(1));
    days.addEventListener('input',()=>choose(days.valueAsNumber));
    // Place the pointer on the chart itself, independent of the native thumb width.
    days.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      e.preventDefault();days.focus({preventScroll:true});days.setPointerCapture(e.pointerId);
      choose((e.clientX-L.x)*30/L.span);
    });
    days.addEventListener('pointermove',e=>{
      if(days.hasPointerCapture(e.pointerId))choose((e.clientX-L.x)*30/L.span);
    });
    crown.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      crown.setPointerCapture(e.pointerId);
      pull={angle:Math.atan2(e.clientY-L.cy,e.clientX-L.cx),value:outcome?7:day};
    });
    crown.addEventListener('pointermove',e=>{
      if(!pull||!crown.hasPointerCapture(e.pointerId))return;
      const a=Math.atan2(e.clientY-L.cy,e.clientX-L.cx);
      const diff=a-pull.angle;
      pull.value=clamp(pull.value+Math.atan2(Math.sin(diff),Math.cos(diff))*36/tau,0,30);
      pull.angle=a;choose(pull.value);
    });
    crown.addEventListener('lostpointercapture',()=>{pull=null});
    function key(e){
      if(!enabled)return false;
      if(e.key==='1'||e.key==='2'){review(+e.key);return true}
      if(e.key==='Escape'&&outcome){choose(1);return true}
      return e.target===days;
    }

    // On the first pull, the grapples are exactly on the coast. Each row
    // follows that same stroke through an edge-on twist, then fans out into
    // SolveSideUp's cooling-curve engraving.
    const strands=34;
    const coords=new Float32Array((N+1)*2);
    // Insert an extra point at the review for the vertical return to 100.
    // A pair of edge vertices per sample keeps fractional line weights on
    // both high-density and standard displays.
    const strip=(N+2)*2,edges=new Float32Array(strip*3*strands);
    function ribbonRow(index,alpha,offset,reset){
      let lastX=coords[0],lastY=coords[1];
      for(let i=0;i<=N+1;i++){
        const j=(i>reviewIndex?i-1:i)*2;
        const x=coords[j],y=i===reviewIndex?reset:coords[j+1];
        const next=Math.min(N*2,i===reviewIndex?j:j+2);
        const dx=coords[next]-lastX,dy=(i===reviewIndex-1?reset:coords[next+1])-lastY;
        const norm=offset/Math.sqrt(dx*dx+dy*dy+.00001);
        const ax=dy*norm,ay=dx*norm;
        edges[index++]=x-ax;edges[index++]=y+ay;edges[index++]=alpha;
        edges[index++]=x+ax;edges[index++]=y-ay;edges[index++]=alpha;
        lastX=x;lastY=y;
      }
      return index;
    }
    function threads(t,ink,fold){
      const shape=fold>.13?Vault.paper(view,fold):null;
      const pick=ease(.073,.139,fold)*(1-ease(.47,.592,fold));
      if(t<=.012)return;
      const {w,h,X,Y,top,bottom,portrait}=L;
      const grips=ease(.016,.086,t)*(1-ease(.56,.72,t));
      const conductor=[0,reviewIndex,N];
      const lift=ease(.09,.408,t);
      const light=ease(.19,.466,t);
      const take=ease(.015,.09,t);
      const returning=outcome?ease(.24,.42,flight):0;
      const targetGap=reviewGap(outcome);
      const decay=i=>{
        const d=i*30/N;
        const value=heat(d);
        return mix(value,d<7?value:heat(d-7,targetGap),returning);
      };
      const graph=Array.from({length:N+1},(_,i)=>Y(decay(i)));
      // Limit the depth of each stroke before it touches the graduations,
      // especially when the curve drops sharply after a missed review.
      const depthAt=(q,y)=>{
        const width=(bottom-top)*(.076+.61*Math.sin(q*half)**2)*(1-q)**.37;
        const space=(L.rail-L.thick*L.scale*.16-y)*.95;
        const blend=space*.77;
        return Math.min(width,space)-Math.max(0,blend-Math.abs(width-space))**2/(4*blend);
      };
      const depths=graph.map((y,i)=>depthAt(i/N,y));
      g.lineJoin='round';
      const seeds=[];
      let written=0;
      for(let row=strands;row>=0;row--){
        const depth=row/strands;
        const src=trace.contours[Math.round(depth*(trace.contours.length-1))];
        const rise=row?ease(.107+depth*.059,.16+depth*.08,t):take;
        if(!rise)continue;
        const alpha=row?rise*(.58-.465*depth):take;
        const lag=.093*depth;
        const flatten=ease(.33+lag,.634+lag,t);
        const release=ease(.084+lag,.408+lag,t);
        const gpu=row&&ink;
        const corner=Y(50)+depth*depthAt(7/30,Y(50));
        if(!gpu)g.beginPath();
        for(let i=0;i<=N;i++){
          const q=i/N;
          const dx=X(q*30);
          if(!gpu&&returning&&i===reviewIndex){
            if(shape)g.lineTo(...shape(q,depth,dx,corner));else g.lineTo(dx,corner);
          }
          const dy=graph[i]+depths[i]*depth;
          let x=dx,y=dy;
          if(flatten<1){
            const a=(1-q)*.028;
            const raised=ease(a,1,release);
            const old=src[i];
            const spin=(q*2.1-depth*.49)*tau+lift*2.6;
            const fan=bell(q)*.9+.1;
            // The centre section rolls through a half twist as the pins pull
            // the two ends in opposite directions.
            const warp=fan*(depth-.5);
            const bx=w*(.081+.84*q)+Math.sin(spin)*warp*w*.162;
            const by=h*(.452-.19*Math.sin(q*5.5+.12)+warp*.39*Math.cos(spin));
            x=mix(mix(view.x+old[0]*view.r,bx,raised),dx,flatten);
            y=mix(mix(view.y+old[1]*view.r,by,raised),dy,flatten);
          }
          if(shape)[x,y]=shape(q,depth,x,y);
          coords[i*2]=x;coords[i*2+1]=y;
          if(!gpu){if(!i)g.moveTo(x,y);else g.lineTo(x,y)}
        }
        const width=row?(portrait?.62:.82):clamp(w*.0022,1.95,4.6);
        if(gpu){
          const reset=shape?shape(7/30,depth,X(7),corner)[1]:corner;
          written=ribbonRow(written,alpha,width/2,returning&&fold<.28?reset:coords[2*reviewIndex+1]);
        }else{
          g.lineWidth=width;
          if(light<1){
            g.globalAlpha=alpha*(1-light);g.strokeStyle=row?'#28201b':red;g.stroke();
          }
          if(light){
            g.globalAlpha=alpha*light;g.strokeStyle=returning?reviewRamps[outcome-1]:ramp;g.stroke();
          }
        }
        if(pick&&(row===0||row===strands)){
          for(const k of [0,60,120,180]){
            const x=coords[k*2],y=coords[k*2+1],dir=(k/N-.5)*2;
            square(x,y,5,blue,pick);
            nib(x+(1-pick)*dir*w*.081,y+(1-pick)*(row?1:-1)*h*.084,pick,14,row?1.31:-1.67,k===60&&!row);
          }
        }
        if(!grips)continue;
        if(row===0){
          for(const [j,i] of conductor.entries()){
            const x=coords[2*i],y=coords[2*i+1];
            const grab=ease(.012+j*.009,.077+j*.006,t);
            const vx=j===0?-1:j===1?.3:1;
            if(grab===1)square(x,y,portrait?4:6,blue,grips);
            const travel=(1-grab)*h*.23+ease(.619,.714,t)*h*.071;
            nib(x+vx*travel,y-travel,grips*grab,portrait?13:17,j===0?-2.9:-1.39,j===1);
          }
        }else if(t<.675){
          const strength=ease(.09+lag,.188+lag,t)*(1-ease(.446+lag,.575+lag,t));
          if(!strength)continue;
          for(let j=0;j<(portrait?4:9);j++){
            const a=flock[row*10+j],n=Math.round(a.speed*N)*2;
            seeds.push([coords[n],coords[n+1],strength*(.3+.69*a.size),2.7+5*a.depth,a.offset*3-1.4]);
          }
        }
      }
      if(ink)ink(view,edges,written,strip,palettes[returning?outcome:0],light);
      for(const seed of seeds)nib(...seed);
    }

    function jaws(pose,t,fade){
      const {portrait,h}=L;
      const active=ease(.025,.095,t)*(1-ease(.562,.672,t));
      const fixed=ease(.065,.11,t)*(1-ease(.255,.34,t));
      // The drivers leave with the two cut ends. Long, thin traces are
      // dimension lines between the moving cursors and their opposite pin.
      if(active>0){
        for(const sign of [-1,1]){
          const theta=sign*(half-.022);
          const [x,y]=Optics.collar(pose,theta,.966,.113);
          const shift=(1-ease(.027,.087,t))*h*.18+ease(.57,.672,t)*h*.085;
          const [x0,y0]=Optics.collar(pose,theta,.773,.09);
          line(x,y,x0,y0,blue,active,1.2);
          square(x,y,5,blue,active);
          nib(x+sign*shift,y+shift,active,portrait?13:17,sign<0?1.4:-.42);
          if(t>.21)nib(x0+sign*shift,y0+shift,active*ease(.21,.27,t),10,sign<0?1.99:-.34);
        }
        if(fixed)for(let i=0;i<8;i++){
          const theta=(i+.5)*tau/8;
          const [x,y]=Optics.collar(pose,theta,.958,.113);
          const reach=(1-fixed)*h*.062;
          nib(x+Math.sin(theta)*reach,y-Math.cos(theta)*reach,fixed,11,theta-2.48);
        }
      }
      const engaged=ease(.43,.603,t)*fade;
      if(!engaged)return;
      const {font,rail,scale,thick,X}=L;
      const tick=scale*.095*thick;
      const points=[0,7,14,21,30];
      for(let i=0;i<=120;i++){
        const theta=(i/120-.5)*tau;
        const long=points.includes(i/4);
        const [x1,y1]=Optics.collar(pose,theta,.822,.095);
        const [x2,y2]=Optics.collar(pose,theta,long?.982:i%4?.853:.90,.095);
        line(x1,y1,x2,y2,long?ivory:'#cfcdbe',engaged*(long?.97:i%4?.34:.75),long?1.35:.85);
      }
      const legible=ease(.578,.692,t)*fade;
      for(const i of points){
        text(i?(portrait?i:'DAY '+i):'SOLVED',X(i),rail+tick+font*1.45,i===7?pink:'#c8c5be',legible,
          i===0?'left':i===30?'right':'center',font);
      }
      // Transfer the red index from the centre of the opened bezel to day 1.
      const lock=ease(.58,.732,t),free=1-ease(.733,.805,t);
      if(free){
        const x=X(mix(15,1,lock));
        line(x,rail-tick,x,rail+tick,red,free*legible,3);
        nib(x,rail-tick,legible*free,15,-1.4,true);
      }
    }

    function face(t,value,core,fade){
      const {portrait,font}=L;
      const {x:cx,y:cy}=core,r=core.r*.916;
      const a=ease(.49,.606,t)*fade;
      if(!a)return;
      g.save();g.translate(cx,cy);g.globalAlpha=a;
      g.beginPath();g.arc(0,0,r*.764,0,tau);
      const enamel=g.createRadialGradient(-r*.4,-r*.52,0,0,0,r*.85);
      enamel.addColorStop(0,'#2c2b2d');enamel.addColorStop(.85,'#0b0b0d');enamel.addColorStop(1,'#020203');
      g.fillStyle=enamel;g.fill();
      for(const radius of [.415,.597,.741]){
        g.strokeStyle='#eeead63b';g.lineWidth=.7;
        g.beginPath();g.arc(0,0,r*radius,0,tau);g.stroke();
      }
      const angle=d=>(d-15)*tau/36;
      for(let i=0;i<=60;i++){
        const m=angle(i*.5),vx=Math.sin(m),vy=-Math.cos(m);
        const l=i%10===0?.56:i%2?.686:.63;
        line(r*.72*vx,r*.72*vy,r*l*vx,r*l*vy,ivory,a*(i%2?.3:.79),i%10?.7:1.2);
      }
      g.save();g.rotate(angle(value));
      g.fillStyle=yellow;g.globalAlpha=a;g.beginPath();
      g.moveTo(0,-.886*r);g.lineTo(-.046*r,-.469*r);g.lineTo(.046*r,-.469*r);g.fill();
      g.restore();
      text('DAY',0,-r*.151,'#d5d1c4',a,'center',Math.max(7,r*.139));
      text(String(Math.round(value)).padStart(2,'0'),0,r*.102,ivory,a,'center',r*.355);
      g.restore();
      if(!portrait)text('TURN',cx,cy+r+font*1.24,'#b6b4ab',a*.89,'center',font*.87);
      const arm=ease(.395,.55,t)*(1-ease(.603,.677,t));
      if(arm)nib(cx+Math.sin(angle(value))*r*.88,cy-Math.cos(angle(value))*r*.88,arm,14,1.8,true);
    }

    function reading(t,value,fade){
      const {rail,X,Y,top,bottom,font,portrait,w,h}=L;
      const presence=ease(.545,.72,t)*fade;
      if(!presence)return;
      const due=X(7);
      const grid=presence*.18;
      for(let i=0;i<=30;i+=portrait?2:1)line(X(i),top,X(i),bottom,'#b6b3a8',grid*.59,.7);
      for(let i=0;i<5;i++)line(X(0),Y(i*25),X(30),Y(i*25),'#ddd8c6',grid,.62);
      g.setLineDash([2,4]);line(due,top,due,rail,pink,presence*.74);g.setLineDash([]);
      const show=ease(.694,.782,t)*fade;
      const phase=outcome?ease(.42,1,flight)*fade:0;
      const n=reviewGap(outcome);
      const at=outcome?mix(heat(value),heat(value-7,n),ease(.24,.42,flight)):heat(value);
      const x=X(value),y=Y(at);
      const color=tones[clamp(4-Math.floor(at/20),0,4)];
      const marker=clamp(w*.009,8,15);
      if(enabled&&preview&&preview!==outcome&&(!outcome||flight===1)){
        // Ghost the alternative on the same scale before committing a grade.
        const finish=X(7+reviewGap(preview)),tint=preview===1?yellow:pink;
        const rise=Math.min(h*.12,(finish-due)*.78);
        g.setLineDash([3,3]);g.lineWidth=1.45;g.strokeStyle=tint;g.globalAlpha=.95;
        g.beginPath();g.moveTo(due,rail);
        g.quadraticCurveTo((finish+due)/2,rail-2*rise,finish,rail);
        g.stroke();g.setLineDash([]);
        square(finish,rail,marker*.74,tint,1);
        text(preview===1?'+14D':'+1D',finish+font*.75,rail-1.91*font,tint);
      }
      if(outcome&&phase){
        // A common origin and the same scale make a one-day retry physically
        // shorter than a fourteen-day interval.
        const to=X(7+n*phase);
        const archHeight=Math.min(h*.12,(to-due)*.78);
        for(let j=0;j<14;j++){
          g.beginPath();g.moveTo(due,rail);
          g.quadraticCurveTo((to+due)/2,rail-archHeight*(2-j*.084),to,rail);
          g.strokeStyle=outcome===1?yellow:pink;g.lineWidth=j?.72:1.6;
          g.globalAlpha=ease(0,.09,phase)*(j?.41-j*.019:.95);g.stroke();
        }
        nib(to,rail,1-ease(.88,1,phase),14,-.29,true);
        text('+'+n+(portrait?'D':n===1?' DAY':' DAYS'),to+font*.74,rail-1.91*font,ivory,phase);
      }
      const left=value>24;
      const hand=mix(rail,y,ease(.708,.794,t));
      const headY=clamp(y,top,bottom-font*.8);
      const label='HEAT '+Math.round(at);
      const anchor=left?x-font:x+font;
      const block=font*(label.length*.71+.64);
      const leftEdge=left?anchor-block+font*.35:anchor-font*.3;
      if(!outcome){
        text(portrait?'DUE':'REVIEW DUE',due,top-font*1.42,pink,ease(.87,.975,t)*fade,'center',font);
      }
      line(x,top-font*.36,x,rail+L.thick*L.scale*.114,color,show*.67,1.3);
      square(x,hand,marker,color,show);
      g.fillStyle='#080809';g.globalAlpha=show*.95;g.fillRect(leftEdge,headY-font*.86,block,font*1.7);
      text(label,anchor,headY,color,show,left?'right':'left',font*1.12);
      const letGo=ease(.793,.863,t);
      nib(x+letGo*w*.022,hand-letGo*h*.062,show*(1-letGo),15,-1.59,true);
      if(outcome&&flight<.5){
        const grab=ease(0,.115,flight)*(1-ease(.42,.5,flight));
        nib(x+(1-grab)*w*.046,hand-(1-grab)*h*.042,grab,portrait?12:16,-1.5,true);
      }
    }

    function title(t,value){
      const second=outcome&&flight>.24;
      const count=Math.round(value);
      const word=second?(outcome===1?'in 14 days.':'tomorrow.'):
        count===1?'yesterday.':count===0?'today.':count===7?'last week.':count===30?'last month.':count+' days ago.';
      const build=ease(.61,.728,t);
      prompt.style.opacity=build;
      if(t<.597){answer.style.opacity=0;return}
      if(previousWord!==word){
        previousWord=word;
        prompt.textContent=second?'When will it return?':'When did you last solve it?';
        answer.setAttribute('aria-label',word);
        glyphs=Array.from(word,ch=>{
          const el=document.createElement('span');
          el.textContent=ch;el.setAttribute('aria-hidden','true');return el;
        });
        answer.replaceChildren(...glyphs);
        answer.style.fontSize='';
        const limit=L.w*(L.portrait?.59:.506);
        // Measure once per answer. Large italic overhangs need space for the
        // dry ink mask, so the glyph boxes are intentionally wider than type.
        if(answer.offsetWidth>limit)answer.style.fontSize=parseFloat(getComputedStyle(answer).fontSize)*limit/answer.offsetWidth+'px';
        const em=parseFloat(getComputedStyle(answer).fontSize);
        g.font='italic '+em+'px "Times New Roman",serif';
        g.textAlign='left';g.textBaseline='alphabetic';
        const grip={y:.24,e:.62,s:.73,t:.7,r:.78,d:.9,a:.63};
        midpoints=glyphs.map(el=>{
          const b=el.getBoundingClientRect(),ch=el.textContent;
          const m=g.measureText(ch);
          // Keep each grip in the glyph's own coordinates as the type turns.
          const ink=mix(-m.actualBoundingBoxLeft,m.actualBoundingBoxRight,grip[ch]??.5);
          return [b.x+b.width*.5,b.y+b.height*.75,ink+em*.29-b.width*.5,-m.actualBoundingBoxAscent*.9];
        });
      }
      const fading=outcome?1-ease(.10,.24,flight)+ease(.24,.43,flight):1;
      answer.style.opacity=fading;
      for(const [i,el] of glyphs.entries()){
        const f=i/(glyphs.length-1);
        const arrive=ease(.67+f*.117,.854+f*.122,t);
        const [x,y,ox,oy]=midpoints[i];
        const arc=bell(arrive);
        const dx=(1-arrive)*(L.X(1+f*6)-x)+arc*(i%2?-.061:.054)*L.w;
        const dy=(1-arrive)*(L.rail-y)-arc*L.h*(.066+.051*Math.cos(i));
        const tilt=(1-arrive)*(i%2?-1:1)*(.68+f);
        const opacity=ease(.05,.32,arrive),size=mix(.04,1,arrive);
        el.style.opacity=opacity;
        el.style.transform=arrive===1?'none':'translate('+dx+'px,'+dy+'px) rotate('+tilt+'rad) scale('+size+')';
        if(arrive>0&&arrive<1&&el.textContent!==" "){
          const on=opacity*(1-ease(.914,1,arrive));
          const c=Math.cos(tilt)*size,s=Math.sin(tilt)*size;
          const px=x+dx+ox*c-oy*s,py=y+dy+ox*s+oy*c;
          square(px,py,L.portrait?3:4,blue,on);
          nib(px,py,on,L.portrait?10:15,i%2?-2.9:-1.78,i===glyphs.length-1);
        }
      }
    }
    function readingDay(){
      if(!outcome)return day;
      return mix(from,7,ease(0,.24,flight))+reviewGap(outcome)*ease(.42,1,flight);
    }
    function fitHardware(pose,t){
      const grip=ease(.079,.15,t)*(1-ease(.51,.575,t));
      if(!grip)return;
      for(const sign of [-1,1]){
        const [x,y]=Optics.collar(pose,sign*half);
        square(x,y,5,blue,grip);
        nib(x+sign*(1-grip)*L.w*.07,y+(1-grip)*L.h*.077,grip,14,sign<0?1.67:-.28);
      }
      // Follow one point on the rotating rim right into the eyelet.
      const [x,y]=Optics.project(pose.core,2.65,.88,-.19);
      square(x,y,5,blue,grip);
      nib(x-(1-grip)*L.w*.08,y-(1-grip)*L.h*.075,grip,16,-2.73,true);
    }
    function render(t,level,pose,fold=0){
      if(t<=0){
        if(entered){
          root.hidden=true;root.inert=true;entered=enabled=false;
          previousWord='';day=1;outcome=0;
        }
        return;
      }
      if(!entered){root.hidden=false;entered=true}
      if(!trace||trace.level!==level)trace=register(level);
      enabled=t>.977&&fold<.072;root.inert=!enabled;
      root.style.opacity=1-ease(.09,.215,fold);
      if(!enabled){preview=0;if(outcome&&t<.977){day=1;outcome=0}}
      const value=readingDay();

      if(outcome&&flight<1)invalidate();
      credit.style.opacity=ease(.575,.71,t);
      grade.style.opacity=measure.style.opacity=ease(.852,.993,t);
      if(previousGrade!==outcome){
        previousGrade=outcome;lastShown=-1;
        buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===outcome)));
        status.textContent=['Sample review · Day 7','Next review in 14 days','Try again tomorrow'][outcome];
      }
      if(lastShown!==value){
        days.value=Math.round(value);
        days.setAttribute('aria-valuetext',outcome?status.textContent:
          'Day '+day+', estimated heat '+Math.round(heat(day))+' out of 100');
        lastShown=value;
      }
      g.save();screen();
      if(fold<.62)threads(t,pose.ink,fold);
      const fade=1-ease(.08,.163,fold);
      if(fade){
        jaws(pose,t,fade);
        reading(t,value,fade);
        title(t,value);
      }
      if(fold<.33)face(t,value,pose.core,1-ease(.157,.33,fold));
      if(fold>0&&fold<.575)fitHardware(pose,fold);
      g.restore();
    }
    return {resize,split(pose,t){
      split(pose,view,L,t);
      flight=outcome?(reduce.matches?1:clamp((performance.now()-start)/1230)):0;
      if(t>.977)pose.core.roll-=(readingDay()-1)*tau/36;
    },render,key};
  }
  return {chapter};
})();
