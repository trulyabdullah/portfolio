// A local, unbundled copy of random() and heights() from src/demos.
// Keeping this proof usable via file:// avoids coupling it to the portfolio build.
const Terrain = (() => {
  function random(seed) {
    let state=seed>>>0;
    return ()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
  }
  const mix=(a,b,k)=>a+k*(b-a);
  const smooth=(t)=>t*t*(3-2*t);
  // A phone displays each sample as a small block. Keep the five octaves
  // proportional to this grid so a seed keeps the same major landforms.
  const width=120,height=66;
  function heights(seed) {
    const next=random(seed);
    const field=new Float32Array(width*height);
    for (let layer=0;layer<5;layer++) {
      const scale=32>>layer,stride=Math.ceil(width/scale)+1;
      const grid=Float32Array.from({length:stride*(Math.ceil(height/scale)+1)},next);
      const weight=.75/(1<<layer);
      const fade=Float32Array.from({length:scale},(_,i)=>smooth(i/scale));
      // Interpolate the grid vertically once per scan line.
      const row=new Float32Array(stride);
      for (let y=0;y<height;y++) {
        const top=Math.floor(y/scale)*stride,dy=fade[y%scale];
        for (let j=0;j<stride;j++) row[j]=mix(grid[top+j],grid[top+j+stride],dy);
        for (let x=0;x<width;x++) {
          const left=Math.floor(x/scale),i=y*width+x;
          field[i]=field[i]+(mix(row[left],row[left+1],fade[x%scale])-.5)*weight;
        }
      }
    }
    for (let i=0;i<field.length;i++) {
      const x=(i%width+.5)/width-.5,y=(Math.floor(i/width)+.5)/height-.5;
      field[i]=Math.max(0,Math.min(1,field[i]+.72-1.55*(x*x+y*y)));
    }
    return field;
  }

  const field=heights(207);
  function landAt(level) {
    let n=0;
    for (const h of field) if (h>level/100) n++;
    return Math.round(100*n/field.length);
  }

  // The main thread draws just the moving coast. The printer also uses this
  // geometry in a worker, where the much denser relief can be drawn in advance.
  function cartography(field,width,height) {
    // Linear interpolation of each crossing, resolving saddles at the cell centre.
    // Land is lifted a little on the page so that steep slopes bunch the ink.
    function isoline(z,segment) {
      const path=new Path2D();
      const lift=(z-.5)*17;
      for (let y=0;y<height-1;y++) for(let x=0;x<width-1;x++) {
        const i=x+y*width;
        const a=field[i], b=field[i+1], c=field[i+width+1], d=field[i+width];
        const bits=(a>z)+2*(b>z)+4*(c>z)+8*(d>z);
        if (!bits||bits===15) continue;
        const points=[];
        if ((a>z)!==(b>z)) points.push([x+(z-a)/(b-a),y]);
        if ((b>z)!==(c>z)) points.push([x+1,y+(z-b)/(c-b)]);
        if ((c>z)!==(d>z)) points.push([x+(z-d)/(c-d),y+1]);
        if ((d>z)!==(a>z)) points.push([x,y+(z-a)/(d-a)]);
        if (points.length===4 && ((a+b+c+d)*.25>z)===(a>z)) points.push(points.shift());
        for (let k=0;k<points.length;k+=2) {
          path.moveTo(points[k][0],points[k][1]-lift);
          path.lineTo(points[k+1][0],points[k+1][1]-lift);
          if(segment)segment(points[k][0],points[k][1]-lift,points[k+1][0],points[k+1][1]-lift);
        }
      }
      return path;
    }

    function locate(g,view) {
      const {w,h,x,y,r}=view;
      g.setTransform(g.canvas.width/w,0,0,g.canvas.height/h,0,0);
      g.translate(x,y);g.rotate(-.36);
      g.scale(r/39,r/39);g.translate(-59.5,-35);
      g.lineCap='round';
    }

    let layers;
    function print(g,view,level) {
      layers??=Array.from({length:140},(_,i)=>isoline((i+30)/170));
      const s=view.r/39;
      g.resetTransform();
      g.fillStyle='#f3efe5';g.fillRect(0,0,g.canvas.width,g.canvas.height);
      locate(g,view);
      layers.forEach((line,index)=>{
        const z=(index+30)/170, above=z>level/100;
        if (!above && index%3) return;
        g.strokeStyle=above?'#181713':'#595848';
        g.globalAlpha=above?.9:Math.max(0,.29-(level/100-z)*1.7);
        if(g.globalAlpha===0) return;
        g.lineWidth=(above?(index%6?.68:1.23):.6)*Math.min(1,view.r/255)/s;
        g.stroke(line);
      });
      g.globalAlpha=1;
    }
    return {print,locate,isoline};
  }

  // A self-contained worker also runs when index.html is opened via file://.
  function printer(cartography) {
    let geometry,canvas,g;
    self.onmessage=({data})=>{
      if(data.field){
        geometry=cartography(data.field,data.width,data.height);
        return;
      }
      const {view,level,revision}=data;
      if(!canvas||canvas.width!==view.pw||canvas.height!==view.ph){
        canvas=new OffscreenCanvas(view.pw,view.ph);
        g=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
      }
      geometry.print(g,view,level);
      const bitmap=canvas.transferToImageBitmap();
      self.postMessage({bitmap,level,revision},[bitmap]);
    };
  }

  function relief(g,geometry) {
    let worker,busy=false,revision=0,view,drawn,target,limit;
    const plates=new Map();
    function fallback(){
      worker?.terminate();worker=null;
      for(const bitmap of plates.values())bitmap.close();
      plates.clear();
      if(view)geometry.print(g,view,target);
      drawn=target;
    }
    if(typeof Worker!=='undefined'&&typeof OffscreenCanvas!=='undefined'){
      const code='('+printer.toString()+')('+cartography.toString()+')';
      const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
      try{
        worker=new Worker(url);
        worker.onerror=fallback;
        worker.onmessage=({data})=>{
          busy=false;
          if(data.revision!==revision||!worker){data.bitmap.close();pump();return}
          plates.set(data.level,data.bitmap);
          showNearest();pump();
        };
        worker.postMessage({field,width,height});
      }catch{fallback()}
      finally{URL.revokeObjectURL(url)}
    }

    // Prefer the actual tide, then its neighbours for forward and reverse
    // scrubbing. Only one request can be outstanding during a fast dial drag.
    function pump(){
      if(!worker||busy||!view)return;
      const order=[0,1,-1,2,-2].map(n=>n+target).filter(n=>n>=20&&n<=88).slice(0,limit);
      for(const [n,bitmap] of plates){
        if(order.includes(n))continue;
        plates.delete(n);bitmap.close();
      }
      const level=order.find(n=>!plates.has(n));
      if(level===undefined)return;
      busy=true;
      worker.postMessage({view,level,revision});
    }
    function showNearest(){
      if(drawn===target)return;
      let best=drawn;
      for(const n of plates.keys()){
        if(best===undefined||Math.abs(target-n)<Math.abs(target-best))best=n;
      }
      if(best!==drawn){
        g.drawImage(plates.get(best),0,0,g.canvas.width,g.canvas.height);
        drawn=best;
      }
    }
    return (size,level,visible)=>{
      if(size!==view){
        revision++;view=size;drawn=target=undefined;
        for(const bitmap of plates.values())bitmap.close();
        plates.clear();
        limit=Math.max(3,Math.min(5,Math.floor(1e7/(size.pw*size.ph))));
      }
      if(!worker){
        if(visible&&drawn!==level){geometry.print(g,view,level);drawn=level}
        return;
      }
      if(target===level)return;
      target=level;showNearest();pump();
    };
  }

  function chart() {
    const root=document.createElement('div');
    root.id='chart';
    document.getElementById('lens').before(root);
    function layer(id,alpha=true){
      const sheet=document.createElement('canvas');sheet.id=id;
      root.append(sheet);
      return sheet.getContext('2d',{alpha});
    }
    const g=layer('paper',false),shore=layer('shore'),finish=layer('finish');
    const shade=document.createElement('div');
    shade.id='shade';root.append(shade);
    const geometry=cartography(field,width,height);
    const prepare=relief(g,geometry);
    const tooth=document.createElement('canvas');
    tooth.width=tooth.height=196;
    const c=tooth.getContext('2d'), grain=c.createImageData(196,196), rng=random(11);
    for(let j=0;j<grain.data.length;j+=4) {
      const l=Math.floor(80*rng()+85);
      grain.data.set([l,l,l,Math.floor(35*rng())],j);
    }
    c.putImageData(grain,0,0);
    const pattern=finish.createPattern(tooth,'repeat');

    let current,size,previous,outer;
    function resize(view){
      const {w,h,x,y,r,dpr,mobile}=view;
      current=view;
      const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
      size={w,h,x,y,r,pw,ph};
      previous=undefined;
      for(const context of [g,shore,finish]){
        context.canvas.width=pw;context.canvas.height=ph;
      }
      const ivory='#f3efe5';
      g.fillStyle=ivory;g.fillRect(0,0,pw,ph);
      finish.scale(pw/w,ph/h);
      // Retain only a ghost of the submerged contours under the type.
      const mist=mobile?finish.createLinearGradient(0,y+.7*r,0,h*.65):
        finish.createLinearGradient(x-.64*r,0,w*.34,0);
      mist.addColorStop(0,'#f3efe500');mist.addColorStop(1,ivory);
      finish.fillStyle=mist;finish.fillRect(0,0,w,h);
      const shadow=finish.createRadialGradient(x,y+.07*r,r*.85,x,y+.1*r,r*1.19);
      shadow.addColorStop(0,'#17161800');shadow.addColorStop(.43,'#16151380');shadow.addColorStop(1,'#14131200');
      finish.fillStyle=shadow;finish.fillRect(0,0,w,h);
      finish.fillStyle=pattern;finish.fillRect(0,0,w,h);
      // The opening travels by scaling a single soft-edged hole. Its centre
      // stays on the optical axis and the last pixel clears the far corner.
      const origin=x+'px '+y+'px';
      shade.style.transformOrigin=origin;
      shade.style.background='radial-gradient(circle at '+origin+', transparent '+r*.725+'px,#060607 '+r*.865+'px)';
      outer=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))/(r*.725);
    }

    return (view,water,reveal,opacity=1)=>{
      if(view!==current)resize(view);
      prepare(size,Math.round(water),reveal>0);
      root.style.opacity=Math.min(1,reveal*7)*opacity;
      if(!reveal)return;
      const flood=smooth(Math.min(1,Math.max(0,(reveal-.4)/.6)));
      shade.hidden=flood===1;
      if(!shade.hidden)shade.style.transform='scale('+mix(1,outer,flood)+')';
      if(previous===water)return;
      previous=water;
      shore.resetTransform();shore.clearRect(0,0,size.pw,size.ph);
      geometry.locate(shore,view);
      const coast=geometry.isoline(water/100);
      shore.lineWidth=3.6*39/view.r;
      shore.strokeStyle='#f3efe5';shore.stroke(coast);
      shore.lineWidth=1.55*39/view.r;
      shore.strokeStyle='#f32a0d';shore.stroke(coast);
    };
  }
  // Trace the longest connected run inside the glass, in barrel radii.
  // Use the same crossings, relief lift and rotation as the red shoreline.
  const tracer=cartography(field,width,height);
  function coast(level){
    const nodes=new Map(),cos=Math.cos(-.36),sin=Math.sin(-.36);
    function end(x,y){
      const key=Math.round(x*100000)+Math.round(y*100000)*20000000;
      if(nodes.has(key))return nodes.get(key);
      x=(x-59.5)/39;y=(y-35)/39;
      const node={x:x*cos-y*sin,y:x*sin+y*cos,links:[],seen:false};
      nodes.set(key,node);
      return node;
    }
    tracer.isoline(level/100,(x,y,u,v)=>{
      const a=end(x,y),b=end(u,v);
      if(Math.hypot(a.x,a.y)<.62&&Math.hypot(b.x,b.y)<.62){
        a.links.push(b);b.links.push(a);
      }
    });
    let longest=[];
    function walk(node){
      const points=[];
      while(node&&!node.seen){
        node.seen=true;points.push(node);
        node=node.links.find(n=>!n.seen);
      }
      if(points.length>longest.length)longest=points;
    }
    for(const node of nodes.values())if(node.links.length===1)walk(node);
    for(const node of nodes.values())if(node.links.length===2)walk(node);
    if(longest.length<7)return null;
    if(longest[0].x>longest.at(-1).x)longest.reverse();
    return longest.map(({x,y})=>[x,y]);
  }
  return {chart,landAt,random,coast};
})();
