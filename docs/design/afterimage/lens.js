// A small optical assembly. All coordinates are in barrel radii.
// The three coaxial parts share a camera, but each has its own travel and rotation.
const Optics = (() => {
  const tau=2*Math.PI;
  const clamp=t=>Math.max(0,Math.min(1,t));
  const mix=(x,y,t)=>x+(y-x)*t;
  const ease=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
  const dialAngle=v=>(v-54)*Math.PI/45;

  function engraving() {
    const sheet=document.createElement('canvas');
    sheet.width=sheet.height=2048;
    const c=sheet.getContext('2d');
    c.translate(1024,1024);
    c.fillStyle='#faf6e7';
    c.textAlign='center';
    c.font='500 36px Gauge, monospace';
    for(let t=20;t<=88;t++){
      c.save();
      c.rotate(dialAngle(t));
      c.fillRect(t%5?-1:-2,-918,t%5?2:4,t%5?18:32);
      if(!(t%5)) c.fillText(String(t),0,-844);
      c.restore();
    }
    for(let i=-12;i<=12;i++){
      c.save();c.rotate(Math.PI+i*.028);
      c.fillRect(-1,-918,2,i%4?19:46);c.restore();
    }
    return sheet;
  }

  const vertex=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 pos;
  layout(location=1) in vec3 normal;
  layout(location=2) in float material;
  uniform vec2 centre,scale;
  uniform float tilt,roll,spin,travel;
  out vec3 n,world,object;
  flat out int kind;
  mat2 turn(float a){float co=cos(a),si=sin(a);return mat2(co,si,-si,co);}
  void main() {
    vec3 p=pos;
    n=normal;
    object=p;
    kind=int(material+.5);
    p.xy=turn(spin)*p.xy;
    n.xy=turn(spin)*n.xy;
    p.z+=travel;
    p.xz=turn(tilt)*p.xz;
    n.xz=turn(tilt)*n.xz;
    p.xy=turn(roll)*p.xy;
    n.xy=turn(roll)*n.xy;
    world=p;
    float w=1.-p.z/7.;
    gl_Position=vec4(p.xy*scale+centre*w,-p.z*.23,w);
  }`;

  const fragment=`#version 300 es
  precision highp float;
  in vec3 n,world,object;
  flat in int kind;
  uniform float opening,glow;
  uniform sampler2D marks;
  out vec4 color;
  const float tau=6.2831853;
  float hash(vec2 v){
    vec3 q=fract(v.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float band(float x,float c,float w){
    return 1.-smoothstep(w*.28,w,abs(x-c));
  }
  float reflection(vec3 R) {
    // White diffusion panels and two black flags, reflected in the turned edges.
    float s=0.;
    s+=1.5*band(R.x,-.54,.26)*smoothstep(-.3,.65,R.y);
    s+=.84*band(R.x,.72,.1)*smoothstep(-.6,.72,-R.y);
    s+=.51*band(R.y,-.41,.135)*(1.-smoothstep(-.4,.1,R.x));
    s+=.31*band(R.y,.80,.24);
    s+=1.2*band(R.y,.82,.027);
    s+=.46*band(R.x,-.48,.015);
    return s;
  }
  void main() {
    vec2 p=object.xy;
    float r=length(p);
    float a=atan(p.y,p.x);
    float noise=hash(gl_FragCoord.xy)-.5;
    vec3 N=normalize(n);
    vec3 V=normalize(vec3(0.,0.,7.)-world);
    vec3 L=normalize(vec3(-.55,.85,.63));
    vec3 R=reflect(-V,N);
    float spec=reflection(R);
    float ao=.58+.42*smoothstep(-.21,.07,object.z);
    float lathe=sin(r*2150.)*.025+noise*.048;
    float wave=pow(abs(cos(a+1.03)),9.);
    float sweep=.5+.5*cos(5.*a+1.1);
    float glint=pow(sweep,12.);
    float diff=max(0.,dot(L,N));
    float v=.048+.12*diff+.45*spec+.11*wave+.02*glint;
    vec3 tint=vec3(1.,.988,.964);
    vec3 pigment=vec3(0.);
    float alpha=1.;
    if(kind==1){ // satin silver
      v=.19+.34*diff+.68*spec+.34*wave+.16*glint+lathe;
    } else if(kind==2){ // blackened interior, thread grooves
      v=.028+.063*diff+.13*spec+.025*sin(600.*object.z)+.025*glint;
    } else if(kind==3){ // diamond-cut grip
      vec2 t=vec2(a*138./tau+object.z*18.,a*138./tau-object.z*18.);
      vec2 f=fract(t);
      float slope=2.*min(min(f.x,1.-f.x),min(f.y,1.-f.y));
      vec2 d=step(vec2(.5),f)*2.-1.;
      float facet=(d.x+d.y)*.12;
      v=(.075+.34*diff+.33*spec)*(.3+slope*.65+facet)+.15*smoothstep(.81,.96,slope);
    } else if(kind==4){ // scale
      float letter=texture(marks,vec2(.5)+p*vec2(.5,-.5)).a;
      v=.056+.08*diff+wave*.22+.043*glint+.43*spec+lathe;
      v=mix(v,.90,letter);
    } else if(kind==5){ // stationary bezel, index and fasteners
      float unit=tau/8.;
      float nearest=floor(a/unit)*unit+unit*.5;
      vec2 q=p-.958*vec2(cos(nearest),sin(nearest));
      float size=length(q);
      float slot=q.x*cos(2.*nearest)-q.y*sin(2.*nearest);
      v+=lathe+.18*glint;
      if(size<.027) v=.028;
      if(size<.021) v=abs(slot)<.0038?.018:.31+q.x*9.+diff*.19+wave*.23;
      if(size>.020&&size<.0225) v=.34+.42*wave;
      if(p.y>0.&&abs(p.x)<.007+(r-.92)*.12) {v=0.;pigment=vec3(.98,.13,.045);}
    } else if(kind==6){ // iris. Ten leaves share one drive collar.
      float count=10.;
      float angle=(a+.67*opening)*count/tau;
      float phase=(fract(angle+.5)-.5)*tau/count;
      float cut=(.008+.63*opening)/cos(.82*phase);
      if(r<cut) discard;
      float u=fract(angle+count*(r-cut)*(.35+.08*opening)+.5);
      float blade=floor(angle+count*(r-cut)*(.35+.08*opening)+.5);
      float shine=pow(.5+.5*cos(blade*tau/count*2.+1.42),2.4);
      float seam=smoothstep(0.,.085,u);
      v=(.043+(.054+.31*shine)*(.24+.76*u)+.09*wave)*seam;
      v+=.42*smoothstep(.984,1.,u)+.015*sin(945.*r+30.*a);
      v+=.34*band(r,cut,.006);
      v*=1.-.7*smoothstep(.52,.72,r);
    } else if(kind==7){ // clear convex element
      float fres=pow(1.-max(dot(V,N),0.),2.);
      float gl=reflection(R)*.4+fres+.05*band(R.x,-.88,.114);
      gl+=.39*band(dot(R,normalize(vec3(-.8,.55,-.1))),.6,.025)*smoothstep(0.,1.,-R.x);
      v=.78+.11*gl;
      tint=vec3(.86,.94,1.);
      alpha=min(.66,gl+.014)*(.98-.73*opening);
    } else if(kind==8){ // retaining ring
      v=.12+.16*diff+.46*spec+.25*wave+.24*glint+lathe;
      if(abs(cos(3.*a))<.05) v=.021;
      if(r<.736) v*=.48;
    } else {v+=lathe;}
    float grain=noise*(kind==7?.03:.046);
    color=vec4(max(vec3(0.),(v*ao*tint+pigment+grain)*glow),alpha);
  }`;

  function shader(gl,kind,source) {
    const result=gl.createShader(kind);
    gl.shaderSource(result,source);gl.compileShader(result);
    if(!gl.getShaderParameter(result,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(result));
    return result;
  }

  function model(gl) {
    const vertices=[],indices=[];
    // Revolve a sequence of radius / depth / surface triples around the barrel.
    function turn(profile) {
      const first=indices.length, count=240;
      for(let i=1;i<profile.length;i++){
        const [a,b]=profile[i-1], [c,d,k]=profile[i];
        const len=Math.hypot(c-a,d-b),radial=(b-d)/len,nz=(c-a)/len;
        const start=vertices.length/7;
        for(let j=0;j<=count;j++) {
          const ang=j*tau/count,x=Math.cos(ang),y=Math.sin(ang);
          // Continuous normals on the polished glass, sharp shoulders on machined parts.
          if(k===7)vertices.push(x*a,y*a,b,x*a*.43,y*a*.43,1,k,x*c,y*c,d,x*c*.43,y*c*.43,1,k);
          else vertices.push(x*a,y*a,b,radial*x,radial*y,nz,k,x*c,y*c,d,radial*x,radial*y,nz,k);
          const v=start+j*2;
          if(j<count) indices.push(v,v+1,v+3,v,v+3,v+2);
        }
      }
      return {offset:first*2,count:indices.length-first};
    }
    const rear=turn([[.69,-.32],[.69,-.20,2],[.70,-.17,1],[.718,-.16,0],[.724,-.14,1],
      [.782,-.14,8],[.79,-.142,2],[.838,-.142,0],[.85,-.164,1],[.85,-.194,0],
      [.91,-.194,1],[.915,-.215,1],[.915,-.338,3],[.90,-.35,0],[.69,-.35,2]]);
    const shutter=turn([[0,-.216],[.706,-.216,6]]);
    const rim=turn([[.668,-.076],[.668,.024,2],[.680,.043,1],[.713,.043,8],[.726,.038,0],
      [.73,.049,1],[.738,.05,0],[.747,.036,1],[.798,.036,0],[.804,.019,1],[.804,-.079,2],
      [.794,-.085,1],[.668,-.085,0]]);
    const glass=turn(Array.from({length:25},(_,i)=>[.675*i/24,.027-.098*(i/24)**2,7]));
    const body=turn([[.918,-.133],[.918,.086,2],[.93,.113,1],[.985,.113,5],
      [.997,.102,1],[1,.074,0],[1,.061,1],[.988,.055,2],[.988,.041,2],[.999,.034,0],
      [.999,-.087,3],[.99,-.096,1],[.987,-.123,0],[.976,-.133,1],[.918,-.133,0]]);
    const focus=turn([[.76,-.05],[.76,.063,2],[.766,.08,0],[.78,.095,1],[.792,.095,0],
      [.798,.095,1],[.809,.089,2],[.817,.095,1],[.901,.095,4],[.91,.088,1],[.91,-.08,2],[.763,-.08,0]]);
    const attr=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,attr);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    const ids=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ids);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    for(let i=0;i<3;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,i*12);
    }
    return {rear,shutter,rim,glass,body,focus};
  }

  function hardware(canvas,gl) {
    const prog=gl.createProgram();
    gl.attachShader(prog,shader(gl,gl.VERTEX_SHADER,vertex));
    gl.attachShader(prog,shader(gl,gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const u=Object.fromEntries('centre scale tilt roll spin travel opening glow'.split(' ').map(key=>[key,gl.getUniformLocation(prog,key)]));
    const parts=model(gl);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,engraving());gl.generateMipmap(gl.TEXTURE_2D);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    function draw(part,offset,turn) {
      gl.uniform1f(u.travel,offset);gl.uniform1f(u.spin,turn);
      gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_SHORT,part.offset);
    }
    return (view,pose)=>{
      const {w,h,dpr}=view;
      const {x,y,r,tilt,roll,aperture,light,slideGlass,slideBarrel,slideBack,angle}=pose;
      if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
        canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
        gl.viewport(0,0,canvas.width,canvas.height);
      }
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(u.centre,2*x/w-1,1-2*y/h);
      gl.uniform2f(u.scale,2*r/w,2*r/h);
      gl.uniform1f(u.tilt,tilt);gl.uniform1f(u.roll,roll);
      gl.uniform1f(u.opening,aperture);
      gl.uniform1f(u.glow,light);
      draw(parts.rear,slideBack,.8*slideBack);
      draw(parts.shutter,slideBack,.8*slideBack-aperture*.46);
      draw(parts.rim,slideGlass,slideGlass*1.3);
      draw(parts.body,slideBarrel,slideBarrel*1.8);
      draw(parts.focus,slideBarrel,angle+slideBarrel*2.5);
      draw(parts.glass,slideGlass,0);
    };
  }

  // A manual proof can be opened on a machine without GPU acceleration.
  function flat(canvas) {
    const g=canvas.getContext('2d'),marks=engraving();
    return ({w,h,dpr},pose)=>{
      const {x,y,r,aperture,slideBarrel,slideBack,angle,tilt,light}=pose;
      canvas.width=w*dpr;canvas.height=h*dpr;
      g.scale(dpr,dpr);g.globalAlpha=Math.min(light,1);
      g.translate(x,y);
      function ring(shift,radius,inner,dial){
        g.save();
        g.rotate(pose.roll);
        g.translate(-shift*r*Math.sin(tilt),0);g.scale(Math.cos(tilt),1);
        g.scale(radius,radius);
        const grad=g.createLinearGradient(-.8,-1,1,1);
        ['#aaa8a1','#111215','#545554','#1f2021','#b7b6ae','#1d1f20'].forEach((val,i)=>grad.addColorStop(i/5,val));
        g.fillStyle=grad;
        g.beginPath();g.arc(0,0,1,0,tau);g.arc(0,0,inner,0,tau,true);g.fill('evenodd');
        if(!dial&&radius===r*.86){
          g.save();g.clip('evenodd');
          g.fillStyle='#1b1b1e';g.beginPath();g.arc(0,0,.79,0,tau);g.fill();
          for(let k=0;k<10;k++){
            const spin=k*tau/10;
            g.save();g.rotate(spin+aperture*.42);
            g.strokeStyle='#68686a';g.lineWidth=.004;
            g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(.5,-.16,1,-.8);g.stroke();g.restore();
          }
          g.restore();
        }
        for(const rad of [1,.985,.96,.925,.824,.8,inner]){
          if(rad<inner) continue;
          g.strokeStyle='#f5f2ed72';g.lineWidth=.004;
          g.beginPath();g.arc(0,0,rad,0,tau);g.stroke();
        }
        if(dial){
          g.fillStyle='#f03717';g.fillRect(-.008,-.992,.016,.065);
          g.rotate(-angle);g.drawImage(marks,-1,-1,2,2);
        }
        g.restore();
      }
      ring(slideBack,r*.86,aperture*.755);
      ring(pose.slideGlass,r*.78,.85);
      ring(slideBarrel,r,.76,true);
    };
  }
  function init(canvas) {
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
    if(!gl) return flat(canvas);
    return hardware(canvas,gl);
  }

  function pose(view,p,level) {
    const swivel=1-ease(.565,.792,p), parting=ease(.425,.56,p);
    const {w,h,x,y,r,mobile}=view;
    const spread=mobile?1.15:1.55;
    const close=ease(.45,.55,p);
    const open=ease(.765,.915,p);
    return {
      x:mix(w*.5,x,1-swivel),y:mix(h*.5,y,1-swivel),
      r:mix(r,Math.min(w*(mobile?.28:.219),h*.362),swivel)*(1+1.82*(1-close)),
      tilt:swivel*(1.04-.78*(1-parting)),
      roll:swivel*(mobile?1.13:.34)-.4*(1-parting),
      slideBarrel:spread*parting*(1-ease(.60,.75,p)),
      slideGlass:spread*parting*.21*(1-ease(.55,.71,p)),
      slideBack:-spread*parting*(1-ease(.56,.704,p)),
      aperture:open,light:ease(.422,.49,p),
      angle:dialAngle(level)-.82*(1-open)
    };
  }
  return {init,pose,flat};
})();
