'use strict';
// The printing pass is rewindable. Each operation has one working point. The
// type, paper cut and pointer all take their coordinates from that point.
const Opening=(() => {
  const clamp=n=>Math.max(0,Math.min(1,n));
  const mix=(a,b,t)=>a+t*(b-a);
  const ease=(a,b,t)=>{const s=clamp((t-a)/(b-a));return s*s*(3-2*s)};
  const pi=Math.PI;
  const serif='"Times New Roman",Times,serif';
  const paper='#f5f1e8',red='#ff3918';

  function proofTexture() {
    const sheet=document.createElement('canvas'), random=Terrain.random(731);
    sheet.width=476;sheet.height=336;
    const g=sheet.getContext('2d'), data=g.createImageData(sheet.width,sheet.height);
    for(let y=0;y<sheet.height;y++){
      const pressure=.91+random()*.09;
      for(let x=0;x<sheet.width;x++){
        const rub= Math.pow(Math.abs(Math.sin(.031*x+.099*y+Math.sin(x*.075))),7);
        const grain=random();
        data.data[(y*sheet.width+x)*4+3]=255*pressure*(grain<.055+rub*.087?random()*.58:1-random()*.09);
      }
    }
    g.putImageData(data,0,0);
    g.globalCompositeOperation='destination-out';
    for(let i=0;i<90;i++){
      g.fillStyle='rgba(0,0,0,'+random()*.77+')';
      g.save();g.translate(random()*476,random()*336);g.rotate(-.29+random()*.1);
      g.fillRect(0,0,random()*16,random()*1.9);g.restore();
    }
    return sheet;
  }

  function press({surface,pen,flock,pointer,signature,roman,word,point}) {
    const g=surface.getContext('2d'),texture=proofTexture();
    const pattern=g.createPattern(texture,'repeat');
    document.getElementById('frame').style.setProperty('--tooth','url('+texture.toDataURL()+')');
    const groups=[roman.textContent,word.firstChild.textContent].map((copy,j)=>{
      const parent=j?word:roman;
      const letters=[...copy].map(ch=>{
        const el=document.createElement('span');
        el.className='sort pressed';el.textContent=ch;
        return el;
      });
      parent.replaceChildren(...letters);
      if(j)parent.append(point);
      return letters;
    });
    let view,art,rows,slugs,crease;
    function arrange(box,picture){
      view=box;art=picture;
      const {w,h,mobile,dpr}=view;
      surface.width=w*dpr;surface.height=h*dpr;
      // A misplaced l is pulled out of the first l, then both are registered.
      const em=Math.min(w*(mobile?.219:.192),h*.375);
      const scale=parseFloat(getComputedStyle(signature).fontSize);
      rows=['Abdullah','Ansar\u0131'].map((text,j)=>{
        const target=signature.children[j].getBoundingClientRect();
        const italic=j?'italic ':'';
        g.font=italic+em+'px '+serif;
        g.letterSpacing=(-em*(j?.073:.059))+'px';
        const x=j?(mobile?.32:.352)*w:.057*w;
        const y=h*(j?(mobile?.614:.744):(mobile?.447:.465));
        const entries=[...text].map((ch,i)=>{
          const a=g.measureText(text.slice(0,i)).width;
          const z=g.measureText(text.slice(0,i+1)).width;
          return {ch,x:a,advance:z-a,top:g.measureText(ch).actualBoundingBoxAscent};
        });
        const end=entries.at(-1);
        return {x,y,em,italic,entries,width:end.x+end.advance,scale,
          left:target.left,base:target.top+target.height*.5+scale*.335,
          finalWidth:target.width};
      });
      slugs=groups.map(row=>row.map(letter=>{
        const b=letter.getBoundingClientRect(),style=getComputedStyle(letter);
        const dx=parseFloat(style.paddingLeft),dy=parseFloat(style.paddingTop);
        return new DOMRect(b.x+dx,b.y+dy,b.width-2*dx,b.height-2*dy);
      }));
      slugs[1].push(point.getBoundingClientRect());
      prepareEdit();
      crease=Math.min(h*.58,w*.34);
    }
    function grip(x,y,angle=0,leader=false,weight=1) {
      const size=(view.mobile?11:16)*weight;
      pointer(x,y,size,angle,leader);
    }
    function hair(x,y,b,c,color=paper,weight=.75) {
      const {dpr}=view;
      pen.setTransform(dpr,0,0,dpr,0,0);
      pen.strokeStyle=color;pen.lineWidth=weight;pen.beginPath();
      pen.moveTo(x,y);pen.lineTo(b,c);pen.stroke();
    }
    function handle(x,y,size=5){
      const {dpr}=view;
      pen.setTransform(dpr,0,0,dpr,0,0);
      pen.fillStyle='#080807';pen.fillRect(x-size/2,y-size/2,size,size);
      pen.strokeStyle=paper;pen.lineWidth=.9;
      pen.strokeRect(x-size/2,y-size/2,size,size);
    }

    function lockup(time) {
      const {w,h,dpr,mobile}=view;
      const fold=ease(2.46,3.93,time);
      const pressIn=ease(2.15,2.43,time);
      const home=1-fold;
      let dot;
      rows.forEach((row,j)=>{
        const {em,entries,italic}=row;
        const pull=ease(.13+j*.27,.77+j*.27,time);
        const fit=ease(1.84+j*.14,2.33+j*.09,time);
        const a=home*(1-fit)*(j?-.118:.036);
        const sx=mix(1,row.finalWidth/row.width,fold);
        const sy=mix(1,row.scale/em,fold);
        const x=mix(row.x,row.left,fold),y=mix(row.y,row.base,fold)-h*.055*Math.sin(pi*fold)*j;
        const at=(u,v)=>[x+u*sx*Math.cos(a)-v*sy*Math.sin(a),y+v*sy*Math.cos(a)+u*sx*Math.sin(a)];
        const end=at(row.width*pull,0);
        const first=at(0,0);
        const begin=.73+j*.36;
        const caret=clamp((time-begin)/1.04);
        const letters=1+Math.floor(caret*(entries.length-1)+.000001);
        const twin=ease(1.41,1.69,time);
        const working=entries[letters-1];
        const edge=at(working.x+working.advance,0);
        g.save();g.translate(x,y);g.rotate(a);g.scale(sx,sy);
        g.font=italic+em+'px '+serif;
        g.fillStyle=paper;
        for(let i=0;i<entries.length;i++){
          const e=entries[i],title=i===0;
          if(!title&&(i>=letters||time<begin))continue;
          const t=title?ease(.01+j*.22,.84+j*.27,time):1;
          if(!t)continue;
          const grab=title?1-t:0;
          const dupe=!j&&i===5;
          const cx=dupe?mix(entries[4].x,e.x,twin):e.x;
          const ex=cx+grab*w*(j?.18:.01);
          const ey=grab*h*(j?.11:-.055);
          const lean=grab*(j?.8:-.5)+(j&&i===2?.125*(1-fit):0);
          g.save();
          g.translate(ex,ey);g.rotate(lean);
          g.scale(t,t);
          if(title&&t<1){
            // Each row is physically printed only as far as the nib of its own
            // pointer. Reverse the sweep for the italic A.
            const rows=50,h=.72*em,scale=em*.9;
            g.beginPath();
            for(let k=0;k<rows;k++){
              const c=flock[k+j*rows];
              const progress=ease(.035+.22*c.speed+.19*k/rows,.78+.21*c.angle,t);
              const cut=(j?1-progress:progress)*scale-em*.1;
              const height=-h*(1-k/rows);
              const side=j?em*.8:-em*.1;
              g.rect(side,height,cut-side,h/rows+.65);
              if(progress>.98)continue;
              const dx=cut*t,dy=height*t;
              const [bx,by]=at(ex+dx*Math.cos(lean)-dy*Math.sin(lean),ey+dy*Math.cos(lean)+dx*Math.sin(lean));
              const gather=ease(.015,.43,t+.17*c.speed);
              const fromLeft=(k%3===0)!==!!j;
              pen.globalAlpha=(1-ease(.92,1,t))*(.45+c.depth*.54);
              const xx=mix(fromLeft?-12:w+12,bx,gather);
              const yy=mix(view.h*c.t,by,gather);
              if(k%7===0)hair(xx,yy,xx+(j?1:-1)*17,yy,'#bbb5a9',.54);
              pointer(xx,yy,(mobile?2:3)+6*c.depth,j?-.89:2.44);
            }
            g.clip();
          }
          g.fillText(e.ch,0,0);
          g.restore();
          if(title&&t<1){
            pen.globalAlpha=t;
            grip(...at(ex,ey),-.28);
          }
          if(dupe&&time<1.9){
            pen.globalAlpha=1-ease(1.72,1.9,time);
            const top=at(ex+e.advance*.8,-em*.68);
            handle(...top);grip(...top,-1.23);
          }
        }
        g.restore();
        // Two different tools. One draws a baseline. The other types against it.
        pen.globalAlpha=ease(.01,.16,time)*(1-ease(2.15,2.52,time));
        hair(...first,...end,'#c5c0b6',.65);handle(...end);
        const arrive=ease(0,.17+j*.22,time);
        grip(mix(j?w*.97:0,end[0],arrive),mix(j?h*.8:h*.71,end[1],arrive),.13);
        if(time>=begin&&time<begin+1.21) {
          const top=at(working.x+working.advance,-em*.684);
          pen.globalAlpha=1-ease(begin+1.05,begin+1.21,time);
          hair(...edge,...top,j?red:paper,1.15);
          grip(...edge,-.29,!!j,.85);
        }
        // Pin the lower-right corner first. The upper-left arrow pulls the type home.
        if(time>2.04){
          pen.globalAlpha=ease(2.04,2.35,time)*(1-ease(3.65,4.08,time));
          const tl=at(0,-.7*em),tr=at(row.width,-.7*em),br=at(row.width,0);
          hair(...tl,...tr);hair(...tr,...br);hair(...br,...first);hair(...first,...tl);
          handle(...br);handle(...tl);grip(...tl,pi);
          grip(...br,.12,false,.76);
        }
        if(j){
          const i=entries.at(-1);
          dot=at(i.x+.194*em,-.615*em);
        }
      });
      // Dry ink in the display letters. Small text is left clean once it is seated.
      g.save();g.resetTransform();g.globalCompositeOperation='destination-in';
      g.fillStyle=pattern;g.fillRect(0,0,surface.width,surface.height);
      g.restore();
      const take=ease(2.39,3.58,time);
      const row=rows[1],last=row.entries.at(-1);
      const rest=[row.x+last.x+.194*row.em,row.y-row.em*.615];
      const dx=mix(mix(dot[0],rest[0],pressIn),art.px,take)+Math.sin(pi*take)*w*.052;
      const dy=mix(mix(dot[1],rest[1],pressIn),art.py,take)-Math.sin(pi*take)*h*.165;
      const size=row.em*.046*ease(2.05,2.18,time)*(1-.76*take);
      if(size>0){
        pen.setTransform(dpr,0,0,dpr,0,0);pen.globalAlpha=1;
        pen.fillStyle=red;pen.beginPath();pen.arc(dx,dy,size,0,pi*2);pen.fill();
        for(let i=0;i<2;i++){
          const arm=(i?.041:.025)*art.h*ease(3.31,3.69,time);
          if(arm>0)hair(dx-(1-i)*arm,dy-i*arm,dx+(1-i)*arm,dy+i*arm,red,1.1);
        }
        pen.globalAlpha=ease(2.04,2.22,time)*(1-ease(3.54,3.87,time));
        grip(dx,dy,-1.55*take,true);
      }
    }

    // Each cursor owns one interval of a print line. The edge is not interpolated
    // separately. It is the current position of its tip, even on reverse playback.
    function print(time) {
      const {w,h,mobile}=view;
      const {px,py}=art;
      if(time<3.26){
        g.fillRect(0,0,w,h);return;
      }
      if(time>=5.98)return;
      const lines=flock.length/2, stride=(h+crease)/lines;
      const firstY=-(px/w)*crease;
      const reach=h+crease;
      const skew=-crease/w;
      // Draw the two jagged banks as continuous paths to avoid antialiasing gaps.
      for(let side=0;side<2;side++){
        const limit=side?w+2:-2;
        const sign=side?1:-1;
        g.beginPath();g.moveTo(limit,-crease-2);
        for(let j=0;j<=lines;j++){
          const c=flock[Math.min(j,lines-1)*2+side];
          const middleY=firstY+stride*j;
          const norm=(middleY-py)/reach;
          const distance=Math.abs(norm);
          const lag=distance*2.67+.105*Math.sin(29*norm)+.042*Math.sin(174*norm);
          const start=3.33+lag+c.speed*.19;
          const t=ease(start,start+.64+c.size*.69,time);
          const x=mix(px+sign*-.7,limit,t);
          const y=middleY+(x-px)*skew;
          g.lineTo(x,y);
          if(time<3.36||y<-12||y>h+12)continue;
          const coming=ease(start-.53,start,time);
          const release=ease(.8,1,t);
          if(coming<=0||release===1)continue;
          const approachX=mix(px+c.offset*54,x,coming);
          const approachY=mix(py+c.angle*11,y,coming);
          const size=(mobile?2.4:3.6)+Math.pow(c.depth,4)*(mobile?6:9);
          pen.globalAlpha=coming*(1-release)*(.38+.62*c.depth);
          pointer(approachX,approachY,size,Math.atan2(-sign*skew,-sign)-.9);
          if(t>0&&t<.94&&j%21===0){
            const edge=x-sign*Math.min(54,Math.abs(px-x));
            hair(x,y,edge,y+(edge-x)*skew,'#ede9db',.68);
          }
        }
        g.lineTo(limit,h+crease+2);g.closePath();g.fill();
      }
    }

    // A typing caret for the first line. Each sort of the second line is pulled
    // in by a different operator. The period arrives from the eye last.
    function typeset(time) {
      const {w,h,mobile}=view;
      const first=groups[0];
      const written=clamp((time-5.02)/1.03);
      const i=Math.floor(written*first.length);
      first.forEach((letter,n)=>{letter.style.visibility=n<i?'':'hidden'});
      if(time>4.67&&time<6.32){
        const b=slugs[0][Math.min(i,first.length-1)];
        const x=i===first.length?b.right:b.left;
        const y=b.top+b.height*.84;
        const approach=ease(4.68,5.02,time);
        pen.globalAlpha=1-ease(6.065,6.26,time);
        if(approach>.97)hair(x,y,x,b.y+b.height*.1,red,1.2);
        grip(mix(-24,x,approach),mix(y-60,y,approach),.45,false,.88);
      }
      const lower=groups[1];
      for(let n=0;n<lower.length;n++){
        const cell=slugs[1][n];
        const start=5.76+n*.076+(n%3)*.057;
        const pull=ease(start,start+.61,time);
        const height=cell.height;
        const dx=(1-pull)*(n%2===0?.09:-.08)*w;
        const dy=(1-pull)*height*(n%2===0?1.25:-1.57);
        const tilt=(n%3-1)*.36*(1-pull);
        const alpha=ease(start,start+.22,time);
        const stretch=.12+pull*.88;
        const origin=cell.x+cell.width*.5;
        const base=cell.top+height*.75;
        const glyph=lower[n];
        glyph.style.opacity=alpha;
        glyph.style.transform='translate('+dx+'px,'+dy+'px) rotate('+tilt+'rad) scale('+stretch+',1)';
        const push=ease(start-.32,start,time);
        const top=height*.48;
        const x=origin+dx+top*Math.sin(tilt),y=base+dy-top*Math.cos(tilt);
        if(time>=start-.32&&time<start+.89){
          pen.globalAlpha=push*(1-ease(start+.65,start+.89,time));
          if(pull<1&&pull>0)handle(x,y,4);
          grip(mix(art.px,x,push),mix(art.py,y,push),n%2?-.33:-1.74,false,mobile?.73:.88);
        }
      }
      const dot=slugs[1].at(-1);
      const land=ease(6.71,7.36,time);
      const dx=(1-land)*(art.px-dot.left-dot.width*.5);
      const dy=(1-land)*(art.py-dot.top-dot.height*.718)-Math.sin(pi*land)*.143*h;
      point.style.transform='translate('+dx+'px,'+dy+'px)';
      point.style.visibility=land===0?'hidden':'';
      if(time>6.57){
        pen.globalAlpha=ease(6.57,6.76,time)*(1-ease(7.45,7.81,time));
        grip(dot.left+dot.width*.5+dx,dot.top+dot.height*.72+dy,.04,true);
      }
    }
    // The cursor's contact point is the same pivot that translates the printed sort.
    // A reader can disturb a letter and watch the setters pick it up again.
    let disturbed=null,returning=0;
    function pick(e){
      if(disturbed)return false;
      const i=slugs[1].slice(0,-1).findIndex(b=>
        e.clientX>=b.x&&e.clientX<=b.right&&e.clientY>=b.y&&e.clientY<=b.bottom);
      if(i<0)return false;
      disturbed={i,x:e.clientX,y:e.clientY,id:e.pointerId,dx:0,dy:0};
      returning=0;
      word.setPointerCapture(e.pointerId);
      return true;
    }
    function move(e){
      if(!disturbed||disturbed.id!==e.pointerId||returning)return;
      disturbed.dx=e.clientX-disturbed.x;
      disturbed.dy=e.clientY-disturbed.y;
    }
    function drop(){
      if(disturbed&&!returning)returning=performance.now();
    }
    // Re-compose the actual slugs. Keeping their bounds lets a cursor stay on the
    // same point of an enlarged glyph, including when the page is scrubbed backwards.
    let retained,discarded;
    function prepareEdit(){
      const small=parseFloat(getComputedStyle(roman).fontSize);
      const large=parseFloat(getComputedStyle(word).fontSize);
      const row=slugs[1][0], gap=large*.224;
      const smallScale=large*.975/small;
      const picks=[[0,12],[0,4],[0,1],[1,0],[1,1],[1,3],[1,9]];
      const baseline=row.top+row.height*.81;
      let offset=row.x;
      retained=picks.map(([j,i],k)=>{
        const box=slugs[j][i];
        const el=j===1&&i===9?point:groups[j][i];
        const x=box.x+box.width*.5;
        const y=box.y+box.height*(j&&el!==point?.8325:.75);
        const scale=j?1:smallScale;
        const width=box.width*scale;
        if(k===3)offset+=gap;
        const goalX=offset+width*.5;
        offset+=width;
        return {x,y,el,box,scale,goalX,goalY:baseline-large*(el===point?.082:j?0:.019)};
      });
      discarded=[];
      groups.forEach((row,j)=>row.forEach((el,i)=>{
        if(retained.some(m=>m.el===el)||el.textContent===' ')return;
        const b=slugs[j][i];
        discarded.push({el, x:b.x+b.width/2, y:b.y+b.height*(j?.8325:.75), b,j,i});
      }));
    }

    function proofread(p,eyeX,eyeY){
      const {w,h,mobile}=view, em=slugs[1][0].height;
      const strength=ease(.004,.027,p)*(1-ease(.079,.123,p));
      // Two passes pull out the surplus letters. Each removed sort narrows to
      // the width of a pencil stroke before it disappears into the wing.
      for(const {el,b,j,i,x,y} of discarded){
        const start=.023+i*.0015+j*.009;
        const take=ease(start,start+.049,p);
        const yTo=eyeY+(j?.17:-.14)*h;
        const dx=(eyeX-x)*take;
        const dy=(yTo-y)*take+Math.sin(Math.PI*take)*h*(j?.12:-.13);
        const angle=take*(j?1.2:-1.83);
        const thin=1-.98*take;
        el.style.transform='translate('+dx+'px,'+dy+'px) rotate('+angle+'rad) scale('+thin+',1)';
        el.style.opacity=1-ease(.63,.96,take);
        if(p>0&&take<.94){
          const arm=b.height*.43;
          const approach=ease(start-.024,start,p);
          pen.globalAlpha=strength*approach*(1-ease(.57,.95,take));
          pointer(x+dx+Math.sin(angle)*arm,
            y+dy-Math.cos(angle)*arm-(1-approach)*h*.12, mobile?6:8,angle-1.6);
        }
      }
      // n from finished, o from looked, t from It. The italic y, e, t and
      // period never change fonts. Hold the answer before starting the reset.
      const pulse=ease(.009,.032,p)*(1-ease(.10,.125,p));
      for(let k=0;k<retained.length;k++){
        const {el,x,y,scale,goalX,goalY,box}=retained[k];
        const start=.039+.0038*k;
        const move=ease(start,start+.047,p);
        const stamp=ease(.181+.005*(6-k),.261+.004*(6-k),p);
        const arc=Math.sin(move*pi);
        const bow=Math.sin(stamp*pi);
        const size=mix(1,scale,move)*(1-stamp*.966);
        const turn=(k===6?0:stamp*(k*pi/3+.65));
        const tx=mix(mix(x,goalX,move),eyeX,stamp)+w*.06*bow*Math.sin(k*1.27);
        const ty=mix(mix(y,goalY,move),eyeY,stamp)
          -arc*em*[.08,.48,.84,-.39,.17,-.23,.32][k]+h*.166*bow*Math.sin(k*1.61-1.2);
        const stretch=size*(1-.8*bow);
        el.style.opacity=1-ease(.83,1,stamp);
        el.style.transform='translate('+(tx-x)+'px,'+(ty-y)+'px) rotate('+turn+'rad) scale('+stretch+','+size+')';
        const reach=ease(.004+k*.002,start,p);
        const lift=ease(.166+.005*(6-k),.185+.005*(6-k),p)*(1-ease(.78,.98,stamp));
        const height=box.height*(k<3?.43:k<6?.465:.045)*size;
        const gx=tx+Math.sin(turn)*height,gy=ty-Math.cos(turn)*height;
        pen.globalAlpha=Math.max(pulse*reach,lift);
        if(pen.globalAlpha>.01){
          const direction=k%2?1:-1;
          const land=(1-reach)*em;
          if(move<1&&reach===1)handle(gx,gy,4);
          grip(gx+direction*land*.38,gy-land,turn+(k%2?-1.3:pi),k===6,mobile?.85:.9);
        }
      }
      // The proofreading stroke is dragged right up to the punctuation.
      const draw=ease(.115,.152,p),release=ease(.176,.21,p);
      if(draw>0&&release<1){
        const x=slugs[1][0].left, end=retained[6].goalX;
        const base=retained[0].goalY+em*.119;
        const tip=mix(x,end,draw);
        pen.globalAlpha=ease(.115,.119,p)*(1-release);
        hair(mix(x,end,release),base,tip,base-em*.027,red,1.4);
        hair(mix(x+em*.09,end,release),base+1,tip,base-em*.031,red,.64);
        grip(tip,base-em*.027,0,true);
      }
    }

    function repair(){
      if(!disturbed)return false;
      const i=disturbed.i,b=slugs[1][i],el=groups[1][i];
      const initialX=b.x+b.width*.5,initialY=b.y+b.height*.75;
      const {mobile}=view;
      const time=returning?(performance.now()-returning)/1000:0;
      const k=1-ease(.11,.53,time)+Math.sin((time-.53)*25)*.04*ease(.5,.535,time)*(1-ease(.55,.76,time));
      const offsX=k*disturbed.dx,offsY=k*disturbed.dy;
      const turn=k*.28*Math.tanh(disturbed.dx/(view.w*.12));
      el.style.transform='translate('+offsX+'px,'+offsY+'px) rotate('+turn+'rad)';
      const u=initialX+offsX,v=initialY+offsY;
      const half=b.width*.5,top=b.height*.59;
      pen.globalAlpha=1-ease(.62,.79,time);
      for(const dir of [-1,1]){
        const gx=u+Math.cos(turn)*dir*half+Math.sin(turn)*top;
        const gy=v+Math.sin(turn)*dir*half-Math.cos(turn)*top;
        const dx=initialX+dir*half,dy=initialY-top;
        hair(gx,gy,dx,dy,dir<0?paper:red,.86);
        handle(gx,gy,4.8);
        grip(gx,gy,dir<0?pi:-.9,dir>0,.93);
        for(let n=1;n<=4;n++){
          const spacing=n*(mobile?4:7);
          pointer(gx+dir*spacing,gy-spacing*.62,6-n*.55,dir<0?pi:-.9);
        }
      }
      if(time>=.79){el.style.transform='';disturbed=null;returning=0}
      return !!returning;
    }
    function reset(){
      disturbed=null;returning=0;

      for(const row of groups)for(const el of row)el.removeAttribute('style');
      point.removeAttribute('style');
    }
    function draw(time){
      const {w,h,dpr}=view;
      surface.hidden=false;
      g.setTransform(dpr,0,0,dpr,0,0);
      g.clearRect(0,0,w,h);
      g.globalCompositeOperation='source-over';
      if(time<3.93)lockup(time);
      g.globalCompositeOperation='destination-over';
      g.fillStyle='#060607';
      print(time);
      typeset(time);
    }
    return {draw,arrange,reset,pick,move,drop,repair,proofread};
  }
  return {press};
})();
