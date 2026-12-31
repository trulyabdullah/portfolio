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

  // Linear interpolation of each crossing, resolving saddles at the cell centre.
  // Land is lifted a little on the page so that steep slopes bunch the ink.
  function isoline(z) {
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
      }
    }
    return path;
  }

  function chart() {
    const sheet=document.createElement('canvas');
    sheet.id='paper';
    document.getElementById('lens').before(sheet);
    const g=sheet.getContext('2d',{alpha:false});
    const layers=Array.from({length:140},(_,i)=>isoline((i+30)/170));
    const tooth=document.createElement('canvas');
    tooth.width=tooth.height=196;
    const c=tooth.getContext('2d'), grain=c.createImageData(196,196), rng=random(11);
    for(let j=0;j<grain.data.length;j+=4) {
      const l=Math.floor(80*rng()+85);
      grain.data.set([l,l,l,Math.floor(35*rng())],j);
    }
    c.putImageData(grain,0,0);
    const pattern=g.createPattern(tooth,'repeat');
    let previous='';
    return (view,level,reveal)=>{
      sheet.style.opacity=Math.min(1,reveal*7);
      if(!reveal) return;
      const {w,h,x,y,r,mobile,dpr}=view;
      // Let the print emerge through the aperture before it reaches the margins.
      const flood=Math.max(0,(reveal-.48)/.52);
      const radius=r*.865+Math.hypot(w,h)*flood;
      sheet.style.maskImage=flood>.98?'none':
        'radial-gradient(circle at '+x+'px '+y+'px,black '+(radius-r*.14)+'px, transparent '+radius+'px)';
      const key=[w,h,level,dpr].join('-');
      if(key===previous) return;
      previous=key;
      sheet.width=w*dpr;sheet.height=h*dpr;
      g.scale(dpr,dpr);
      const ivory='#f3efe5';
      g.fillStyle=ivory;
      g.fillRect(0,0,w,h);
      g.save();
      g.translate(x,y);
      g.rotate(-.36);
      const s=r/39;
      g.scale(s,s);
      g.translate(-59.5,-35);
      g.lineCap='round';
      layers.forEach((line,index)=>{
        const z=(index+30)/170, above=z>level/100;
        if(!above && index%3) return;
        g.strokeStyle=above?'#181713':'#595848';
        g.globalAlpha=above?.9:Math.max(0,.29-(level/100-z)*1.7);
        if(g.globalAlpha===0) return;
        g.lineWidth=(above?(index%6?.68:1.23):.6)*Math.min(1,r/255)/s;
        g.stroke(line);
      });
      g.globalAlpha=1;
      const shore=isoline(level/100);
      g.lineWidth=3.6/s;
      g.strokeStyle=ivory;g.stroke(shore);
      g.lineWidth=1.55/s;
      g.strokeStyle='#f32a0d';g.stroke(shore);
      g.restore();
      // Retain only a ghost of the submerged contours under the type.
      const mist=mobile?g.createLinearGradient(0,y+.7*r,0,h*.65):
        g.createLinearGradient(x-.64*r,0,w*.34,0);
      mist.addColorStop(0,'#f3efe500');mist.addColorStop(1,ivory);
      g.fillStyle=mist;g.fillRect(0,0,w,h);
      const shadow=g.createRadialGradient(x,y+.07*r,r*.85,x,y+.1*r,r*1.19);
      shadow.addColorStop(0,'#17161800');shadow.addColorStop(.43,'#16151380');shadow.addColorStop(1,'#14131200');
      g.fillStyle=shadow;g.fillRect(0,0,w,h);
      g.fillStyle=pattern;g.fillRect(0,0,w,h);
    };
  }
  return {chart,landAt,random};
})();
