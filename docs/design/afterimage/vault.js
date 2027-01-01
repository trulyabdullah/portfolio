'use strict';
// A fixed library, two views, and an encrypted copy between them. No
// accounts, persistence, fetches, or key material supplied by the visitor.
const Vault=(()=>{
  const id=name=>document.getElementById(name);
  const clamp=x=>Math.max(0,Math.min(1,x));
  const mix=(x,y,t)=>x+(y-x)*t;
  const ease=(l,r,v)=>{const t=clamp((v-l)/(r-l));return t*t*(3-2*t)};
  const pi=Math.PI,tau=2*pi;
  const samples=[
    ['Two Sum','leetcode.com/problems/two-sum','Practice','Solved yesterday'],
    ['Variable fonts','fonts.google.com/knowledge','Design','A guide to variable fonts'],
    ['Material Symbols','fonts.google.com/icons','Design','Icons for interfaces'],
    ['React source','github.com/facebook/react','Development','Read the source']
  ];
  function library(refresh){
    const records=samples.map(([title,url,tag,note])=>({title,url,tag,note,favorite:false}));
    const key=globalThis.crypto?.subtle?.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    const data={records,local:1,remote:0,online:true,open:false,phone:[],hex:'',fault:false};
    let sealed,cached,opening=0;
    async function read(){
      const token=++opening;
      if(!data.open||!cached)return;
      try{
        const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:cached.iv},await key,cached.bytes);
        if(token!==opening||!data.open)return;
        data.phone=JSON.parse(new TextDecoder().decode(plain)).bookmarks;
        refresh();
      }catch{data.fault=true;refresh()}
    }
    function sync(){
      if(!data.online||!sealed||sealed.revision<=data.remote)return;
      cached=sealed;
      data.remote=cached.revision;
      data.hex=Array.from(new Uint8Array(cached.bytes,0,40),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
      if(data.open)read();
      refresh(true);
    }
    async function seal(){
      const revision=data.local;
      try{
        const plain=new TextEncoder().encode(JSON.stringify({bookmarks:records}));
        const iv=crypto.getRandomValues(new Uint8Array(12));
        const bytes=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key,plain);
        if(revision!==data.local)return;
        sealed={bytes,iv,revision};sync();
      }catch{data.fault=true;refresh()}
    }
    return Object.assign(data,{
      seal,
      favorite(i){
        records[i].favorite=!records[i].favorite;
        data.local++;refresh();seal();
      },
      connect(){data.online=!data.online;sync();refresh()},
      unlock(value){
        data.open=value;data.phone=[];read();refresh();
      }
    });
  }

  function layout(v){
    const {w,h}=v,portrait=w<=h;
    const H=portrait?Math.min(.376*h,.665*w):Math.min(.506*h,.344*w);
    const W=H*.446,cx=w*(portrait?.793:.5),cy=h*(portrait?.446:.479);
    return {W,H,cx,cy,portrait};
  }
  // Fold the two outer thirds of the chart around their shared creases.
  // First lift the far bank, then the near bank, then turn the packet upright.
  function paper(v,t){
    const {W,H,cx,cy}=layout(v);
    const a=ease(.235,.455,t)*pi,b=ease(.29,.527,t)*pi;
    const angle=ease(.282,.585,t)*pi*.5;
    const travel=ease(.21,.604,t);
    const length=mix(v.w*.252,H,travel);
    const width=mix(v.h*.139,W,ease(.256,.54,t));
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const px=mix(v.w*.5,cx,travel),py=mix(v.h*.473,cy,travel);
    const crease=ease(.418,.61,t),smooth=ease(.13,.31,t);
    const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
    return (q,d,x,y)=>{
      const n=q*3-1.5,flap=Math.max(0,Math.abs(n)-.5);
      const z=flap*(n<0?sa:sb);
      const u=n+(n<0?1-ca:cb-1)*flap;
      const s=length*(u-crease*(1-Math.abs(d*2-1))*.106*clamp(u*2));
      const side=(d-.5)*width;
      const wave=Math.sin(pi*q)*Math.sin(t*19+q*5)*(1-travel)*.085*v.h;
      const off=side-z*length*.35+wave;
      const f=1/(1-z*.28);
      return [mix(x,px+(s*cos-off*sin)*f,smooth),mix(y,py+(s*sin+off*cos)*f,smooth)];
    };
  }

  function takeApart(pose,v,t){
    const {cx,cy,W,H}=layout(v);
    const slide=ease(.154,.575,t);
    const dial=pose.core,roll=ease(.184,.505,t);
    const bend=Math.sin(pi*roll);
    dial.x=mix(dial.x,cx,roll);
    dial.y=mix(dial.y,cy-H*.383,roll)-bend*v.h*.089;
    dial.r=mix(dial.r,W*.153,roll);
    dial.roll-=1.8*roll;dial.tilt=-bend*.93;
    pose.r=mix(pose.r,W/5.53,slide);
    pose.x=mix(pose.x,cx,slide);pose.y=mix(pose.y,cy+.066*H,slide)+Math.sin(pi*slide)*v.h*.036;
    pose.thickness=mix(pose.thickness,1.1,slide);
    pose.roll=Math.sin(pi*slide)*.13;
  }

  // Render the two faces and each contact bank once per viewport.
  function plate(){
    const c=document.createElement('canvas');
    c.width=800;c.height=1800;
    const g=c.getContext('2d'),noise=Terrain.random(803);
    g.scale(2,2);
    const gradient=(x,y,u,v,colors)=>{
      const paint=g.createLinearGradient(x,y,u,v);
      colors.forEach((s,i)=>paint.addColorStop(i/(colors.length-1),s));return paint;
    };
    const foil=gradient(0,0,403,705,['#ffb670','#ff793f','#ff4f1c','#f83b0c','#fa5b24','#c52905']);
    const chrome=gradient(0,0,400,0,['#181415','#a0907e','#42362d','#fbebc7','#98775a','#302622','#ceb499','#281b16']);
    const mask=new Path2D('M24 5 H376 Q395 5 395 24 V892 L200 794 L5 892 V24 Q5 5 24 5Z');
    g.save();g.clip(mask);
    g.fillStyle=foil;g.fillRect(0,0,400,900);
    const tile=document.createElement('canvas');
    tile.width=tile.height=193;
    const grain=tile.getContext('2d'),dots=grain.createImageData(193,193);
    for(let i=0;i<dots.data.length;i+=4){
      dots.data[i]=dots.data[i+1]=dots.data[i+2]=noise()<.43?8:254;
      dots.data[i+3]=noise()**2*44;
    }
    grain.putImageData(dots,0,0);
    g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(0,0,400,900);
    g.fillStyle=gradient(0,0,400,0,['#40150d66','#ffb17822','#ffdbaf33','#d52b0900','#25080066']);
    g.fillRect(0,0,400,900);
    for(let i=0;i<=2;i++){
      g.lineWidth=[14,8,2][i];g.strokeStyle=['#34150f','#ff995d','#ffe0a8'][i];g.stroke(mask);
    }
    g.strokeStyle='#651909';g.lineWidth=1.6;
    g.stroke(new Path2D('M23 855 V28 H377 V855 L200 766 Z'));
    g.strokeStyle='#ffebc393';g.lineWidth=1;g.setLineDash([5,6]);
    g.stroke(new Path2D('M31 838 V35 H369 V838 L200 757 L31 838'));
    g.setLineDash([]);
    // Pressed chain mark, foil registration and a riveted eyelet.
    const links=new Path2D('M178 221L207 192A37 37 0 1 1 259 244L232 271 M220 264L193 291A37 37 0 1 1 141 239L166 214 M167 274L233 208');
    g.lineWidth=18;g.lineCap='round';g.strokeStyle='#ffb36a';g.translate(0,3);g.stroke(links);
    g.translate(0,-3);g.strokeStyle='#251410';g.stroke(links);
    for(const [radius,col] of [[53,'#391b11'],[50,chrome],[42,'#311c18'],[38,'#f2bd84'],[34,'#0c090a']]){
      g.beginPath();g.arc(200,105,radius,0,tau);g.fillStyle=col;g.fill();
    }
    g.fillStyle='#2b140c';g.textAlign='center';
    g.font='bold 16px Gauge,monospace';g.fillText('L V    /    0 2',200,382);
    g.font='bold 21px Gauge,monospace';g.fillText('LINKVAULT',200,675);
    for(let i=0;i<168;){
      const width=1+Math.floor(noise()*5);
      g.fillRect(117+i,694,width,35);i+=width+Math.floor(noise()*4)+2;
    }
    for(const side of [53,347])for(let i=0;i<78;i++){
      g.fillStyle='#3d0f0999';g.fillRect(side-4,88+i*8.25,i%5===0?13:6,1.5);
    }
    g.restore();
    return c;
  }

  // The engraved drums are driven by the same physical travel as the pull.
  // At rest the middle cells show a fragment of this revision's ciphertext.
  function lock(g,hex,turn,open){
    const metal=g.createLinearGradient(0,405,0,622);
    ['#fff1d2','#6e625b','#231d1a','#887461','#211b18','#edcfad'].forEach((col,i)=>metal.addColorStop(i/5,col));
    g.fillStyle=metal;g.beginPath();g.roundRect(-13,405,426,211,26);g.fill();
    g.fillStyle='#070707';g.beginPath();g.roundRect(-7,411,414,199,23);g.fill();
    const finish=g.createLinearGradient(0,0,400,0);
    ['#090708','#615c56','#2b2929','#161414','#333335','#766d64','#130f0e'].forEach((col,i)=>finish.addColorStop(i/6,col));
    g.textAlign='center';g.textBaseline='middle';g.font='500 32px Gauge,monospace';
    for(let j=0;j<3;j++){
      const y=448+62*j;
      g.fillStyle=finish;g.fillRect(8,y-29,384,58);
      g.fillStyle='#b8a697';g.fillRect(14,y-28,372,1.6);
      const travel=turn*(j===1?-1:1)*(j+4)+open*(j+1)*2;
      for(let k=-6;k<=6;k++){
        const f=k+travel-Math.round(travel),theta=f*.244;
        const x=200+185*Math.sin(theta);
        const n=(k-Math.round(travel)+80+j*13)%80;
        g.save();g.translate(x,y);g.scale(Math.cos(theta),1);
        g.fillStyle=Math.abs(f)<.51?'#ff713c':'#dfd9cc';
        g.fillText(hex[n]||'·',0,0);g.fillStyle='#090909';g.fillRect(20,-23,2,46);g.restore();
      }
    }
    g.strokeStyle='#ff6b30';g.lineWidth=3;g.strokeRect(177,416,46,188);
    for(const x of [7,393]){
      g.fillStyle=metal;g.fillRect(x-7,416,14,187);
      for(let k=0;k<32;k++){g.fillStyle='#0b0908';g.fillRect(x-7,419+5.7*k,14,1.5)}
    }
  }
  function chapter({pen:g,invalidate,pointer,pause,reduce}){
    const root=id('vault'),pull=id('vPull'),query=id('vQuery');
    const data=library(refresh);
    let view,L,art,selection=0,match=0,drag=null,travel=0,desired=0;
    let pulse=0,time=0,ready=false,started=false,phoneSelection=0;
    const jack=id('vJack');
    let tug=null,slack=0;
    const unit=v=>v+'px';
    const hex=()=>data.hex||'·'.repeat(80);
    const part=(s,i)=>s.slice(i,i+16).match(/.{1,4}/g).join(' ');
    function title(node,item,fav=false){
      const span=document.createElement('span');
      span.textContent=item?.title??'No matches';
      const n=span.textContent.length;
      span.style.setProperty('--fit',Math.min(1,(fav?11:12.2)/n)+'em');
      node.replaceChildren(span);
      if(fav){const star=document.createElement('b');star.textContent='★';star.setAttribute('aria-label','Favorite');node.append(star)}
    }
    function find(){
      const q=query.value.toLowerCase().trim();
      const hits=data.phone.filter(r=>[r.title,r.url,r.tag,r.note].some(s=>s.toLowerCase().includes(q)));
      const item=q?hits[match%hits.length]:data.phone[phoneSelection];
      title(id('vFound'),item,item?.favorite);
      id('vFoundUrl').textContent=item?item.url:'Try “design” or “practice”';
      const next=id('vMatches');
      next.hidden=!q||hits.length<2;
      if(!next.hidden)next.textContent=(match%hits.length+1)+' / '+hits.length+' · Next match →';
    }
    function refresh(sent=false){
      if(sent&&!reduce.matches&&ready)pulse=performance.now();
      const item=data.records[selection];
      id('vCount').textContent='0'+(selection+1)+' of 04';
      title(id('vTitle'),item);
      id('vUrl').textContent=item.url;
      id('vStar').setAttribute('aria-pressed',String(item.favorite));
      id('vStar').firstElementChild.textContent=item.favorite?'★':'☆';
      id('vCipher').textContent=[0,16,32].map(n=>part(hex(),n)).join('\n');
      const unlocked=data.open&&data.phone.length>0;
      id('vPublic').hidden=!unlocked;id('vPrivate').hidden=unlocked;
      id('vUnlock').disabled=data.fault||!data.remote;
      id('vLock').textContent=unlocked?'Unlocked':'Locked';
      if(unlocked)find();
      const action=data.online?'Pull to disconnect the phone':'Reconnect phone cable';
      jack.title=action;jack.setAttribute('aria-label',action);
      id('vHint').textContent=unlocked?'↑ Push to lock':'↓ Pull to unlock';
      pull.setAttribute('aria-pressed',String(unlocked));
      pull.setAttribute('aria-label',unlocked?'Lock phone':'Pull bookmark to unlock phone');
      const sync=id('vSync');
      sync.setAttribute('aria-pressed',String(data.online));
      sync.lastElementChild.textContent=data.online?'Go offline':'Reconnect';
      id('vSealed').textContent='Encrypted copy · Rev '+data.remote;
      const message=data.fault?'Open on localhost to enable the encrypted sample.':
        data.local!==data.remote?(data.online?'Syncing…':'Offline · Changes waiting to sync'):
        !data.online?(unlocked?'Offline · Search still works on this phone.':'Offline · Unlock the cached copy.'):
        'Encrypted on laptop · Synced rev '+data.remote;
      id('vState').textContent=message;
      invalidate();
    }
    function select(step){
      selection=(selection+step+data.records.length)%data.records.length;
      if(data.online){phoneSelection=selection;query.value='';match=0}
      refresh();
    }
    id('vNext').onclick=()=>select(1);
    id('vPrev').onclick=()=>select(-1);
    id('vStar').onclick=()=>data.favorite(selection);
    function connect(){
      if(!data.online)phoneSelection=selection;
      data.connect();
    }
    id('vSync').onclick=connect;
    jack.addEventListener('pointerdown',e=>{
      if(e.button!==0||tug)return;
      jack.setPointerCapture(e.pointerId);
      tug={x:e.clientX,y:e.clientY,id:e.pointerId};
    });
    jack.addEventListener('pointermove',e=>{
      if(e.pointerId!==tug?.id)return;
      tug.dx=e.clientX-tug.x;tug.dy=e.clientY-tug.y;invalidate();
    });
    jack.addEventListener('pointerup',e=>{
      if(e.pointerId!==tug?.id)return;
      const distance=Math.hypot(e.clientX-tug.x,e.clientY-tug.y);
      if(distance<6||distance>14)connect();
      tug=null;invalidate();
    });
    jack.addEventListener('lostpointercapture',()=>{tug=null;invalidate()});
    jack.addEventListener('click',e=>{if(e.detail===0)connect()});
    query.oninput=()=>{match=0;find()};
    id('vMatches').onclick=()=>{match++;find()};
    function setLock(unlock){
      if(data.fault||!data.remote)return;
      desired=unlock?1:0;
      if(!unlock){query.value='';match=0;data.unlock(false)}
      invalidate();
    }
    id('vUnlock').onclick=()=>setLock(true);
    pull.addEventListener('pointerdown',e=>{
      if(e.button!==0||drag)return;
      pause();pull.setPointerCapture(e.pointerId);
      drag={y:e.clientY,initial:travel,id:e.pointerId};
    });
    pull.addEventListener('pointermove',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      travel=clamp(drag.initial+(e.clientY-drag.y)/(L.H*.31));invalidate();
    });
    pull.addEventListener('pointerup',e=>{
      if(!drag||e.pointerId!==drag.id)return;
      setLock(Math.abs(e.clientY-drag.y)<6?!desired:travel>.5);drag=null;
    });
    pull.addEventListener('lostpointercapture',()=>{drag=null;invalidate()});
    pull.addEventListener('click',e=>{if(e.detail===0)setLock(!desired)});
    function key(e){
      if(!ready)return false;
      if(e.target===query){
        if(e.key==='Escape'){query.value='';find();query.blur()}
        return true;
      }
      if(e.key==='Escape'&&desired){setLock(false);pull.focus({preventScroll:true});return true}
      if(e.target===pull&&['ArrowDown','ArrowUp'].includes(e.key)){
        e.preventDefault();setLock(e.key==='ArrowDown');return true;
      }
      return false;
    }
    function resize(v){
      view=v;L=layout(v);
      const {W,H,cx,cy}=L;
      Object.assign(pull.style,{left:unit(cx-W/2),top:unit(cy-H/2),width:unit(W),height:unit(H)});
      root.style.setProperty('--tooth',id('type').style.getPropertyValue('--tooth'));
    }
    // Draw the actual path between the two copies. Disconnecting opens
    // the right end, and sending a new revision lights a traveling packet.
    function cable(now,a,y){
      const {w,h}=view,{cx,W,H,portrait}=L;
      const t=pulse?clamp((now-pulse)/820):1;
      if(t<1)invalidate();
      else pulse=0;
      for(const right of [false,true]){
        const live=!right||data.online;
        const ex=w*(portrait?.586:right?.63:.37);
        const ey=h*(portrait?(right?.611:.31):.479);
        const dir=right?1:-1;
        const sx=cx,sy=y-.384*H;
        const bx=cx+dir*W*(portrait?.78:1.42),by=sy-H*(portrait?.57:.47);
        const dx=portrait?ex+(right?-.07:.03)*W:ex+dir*W*.09;
        const dy=ey+(portrait&&right?-.16:.085)*H;
        const endX=ex+(right?slack*(portrait?.17:-.16)*W+(tug?.dx||0):0);
        const endY=ey+(right?slack*.088*H+(tug?.dy||0):0);
        function point(u){
          const s=1-u,r=s*u*3;
          return [sx*s**3+bx*r*s+dx*r*u+endX*u**3,
            sy*s**3+by*r*s+dy*r*u+endY*u**3];
        }
        for(let i=-16;i<=16;i++){
          const j=i/16;
          g.strokeStyle=live?(i?'#dd683e':'#ff8b58'):'#8a8a86';
          g.globalAlpha=a*(i?.26:.87);g.lineWidth=i?.66:1.35;
          g.beginPath();g.moveTo(sx,sy);
          g.bezierCurveTo(bx+j*.39*W*dir,by+j*H*.3,dx-j*W*.21*dir,dy-j*H*.34,endX,endY);
          g.stroke();
        }
        g.globalAlpha=a;
        for(const [x,z] of [[ex,ey],[endX,endY]]){
          g.beginPath();g.arc(x,z,4,0,tau);g.fillStyle='#150e0c';g.fill();g.stroke();
        }
        if(right){
          jack.style.transform='translate('+(endX-19)+'px,'+(endY-19)+'px)';
          g.lineWidth=1.4;g.strokeStyle=live?'#ff6732':'#ecdccb';
          g.beginPath();g.arc(endX,endY,8,0,tau);g.stroke();
          g.fillStyle=g.strokeStyle;g.fillRect(endX-2,endY-2,4,4);
        }
        if(t<1&&live){
          for(let i=0;i<8;i++){
            const u=(t-i*.015)*2-(right?1:0);
            if(u<0||u>1)continue;
            const [x,z]=point(right?u:1-u);
            g.globalAlpha=a*(1-i*.1);g.fillStyle='#ffecd2';g.fillRect(x-2,z-2,4,4);
          }
        }
      }
    }

    function render(t){
      if(!t){
        if(!root.hidden){root.hidden=true;root.inert=true;ready=false}
        return;
      }
      if(!started){started=true;refresh();data.seal()}
      art??=plate();
      const now=performance.now(),dt=Math.min(55,now-time);time=now;
      root.hidden=false;ready=t>.968;root.inert=!ready;
      const text=ease(.65,.874,t),reveal=ease(.442,.595,t);
      root.style.opacity=text;
      if(!reveal)return;
      const {W,H,cx,cy}=L;
      if(!drag&&travel!==desired){
        travel=reduce.matches?desired:mix(travel,desired,1-Math.exp(-dt/96));
        if(Math.abs(desired-travel)<.002)travel=desired;
        invalidate();
      }
      if(travel>.81&&desired&&!data.open)data.unlock(true);
      const targetSlack=data.online?0:1;
      if(slack!==targetSlack){
        slack=reduce.matches?targetSlack:mix(slack,targetSlack,1-Math.exp(-dt/90));
        if(Math.abs(targetSlack-slack)<.002)slack=targetSlack;
        invalidate();
      }
      const offset=travel*H*.097;
      pull.style.transform='translateY('+offset+'px)';
      const y=cy+offset;
      g.save();g.setTransform(view.dpr,0,0,view.dpr,0,0);
      cable(now,ease(.57,.84,t),y);
      g.globalAlpha=reveal;
      g.save();g.translate(cx,y);
      g.rotate((ease(.282,.585,t)-1)*pi*.5);
      const size=.94+.06*ease(.495,.59,t);
      g.scale(size*W/400,size*H/900);g.translate(-200,-450);
      const stamp=ease(.449,.612,t);
      if(stamp<1){
        // The folded lines acquire their printed face along a moving edge.
        g.save();g.beginPath();g.rect(0,900*(1-stamp),400,900);g.clip();
        g.globalAlpha=1;g.drawImage(art,0,0,400,900);g.restore();
        g.strokeStyle='#ffbc63';g.globalAlpha=Math.sin(pi*stamp);g.lineWidth=4;
        g.beginPath();g.moveTo(0,900*(1-stamp));g.lineTo(400,900*(1-stamp));g.stroke();
      }else g.drawImage(art,0,0,400,900);
      g.restore();
      const clasp=ease(.54,.686,t);
      if(clasp){
        g.save();g.translate(cx,cy+.066*H);
        g.scale(W/400,H/900*(.072+.928*clasp));g.translate(-200,-510);
        g.globalAlpha=ease(0,.25,clasp);
        lock(g,hex(),(1-ease(.56,.851,t))*2+(pulse?1-clamp((now-pulse)/670):0),travel);
        g.restore();
      }
      const fit=ease(.48,.568,t)*(1-ease(.73,.818,t));
      if(fit){
        for(const side of [-1,1]){
          const x=cx+side*W*.5,z=cy+H*.066;
          g.globalAlpha=fit;g.strokeStyle='#55baff';g.lineWidth=1;g.strokeRect(x-3,z-3,6,6);
          pointer(x+(1-fit)*W*side,z,14,side<0?2.13:-1.3);
          g.setTransform(view.dpr,0,0,view.dpr,0,0);
        }
      }
      g.restore();
    }
    // Prepare the textured face while the reader is still on the print.
    if('requestIdleCallback' in window)requestIdleCallback(()=>{art??=plate()});
    return {resize,render,key};
  }
  return {paper,takeApart,chapter};
})();
