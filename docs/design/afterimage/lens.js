// A small optical assembly. All coordinates are in barrel radii.
// The coaxial parts share a camera, but each has its own travel and rotation.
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
  uniform float tilt,roll,spin,travel,unwind,thickness,fan;
  uniform vec2 sockets,spindle;
  out vec3 n,world,object;
  flat out int kind;
  mat2 turn(float a){float co=cos(a),si=sin(a);return mat2(co,si,-si,co);}
  void main() {
    vec3 p=pos;
    n=normal;
    object=p;
    kind=int(material+.5);
    // Local blade coordinates run from the pivot to the curved tip.
    // Neighboring leaves sit on opposite sides of the same guide.
    if(kind>=11&&kind<=20){
      float i=float(kind-11),t=pos.x;
      float edge=sin(3.14159*pow(t,.81));
      float width=.045+.133*edge-.041*t;
      vec2 blade=vec2(.038-.909*t,-edge*.254+pos.y*width);
      float hinge=fan*(.84+.06*cos(i*1.885));
      p.xy=turn(.62831853*i)*(vec2(.865,0.)+turn(-hinge)*blade);
      p.z=-.159+.004*i+.012*pos.y+fan*.055*t;
    }else if(kind>=22&&kind<=24){
      p.z=-.12+(pos.z+.12)*fan;
    }else if(kind==21){
      // Flexible printed circuit unwinds between the two moving sockets.
      float t=pos.x,b=sin(3.14159265*t);
      float a=-1.57+(t-.5)*1.36+.119*pos.y;
      float lift=.786+fan*b*(.39+.065*cos(6.28*t));
      p=vec3(lift*vec2(cos(a),sin(a)),mix(sockets.x,sockets.y,t)+.07*b*pos.y);
    }
    p.xy=turn(spin)*p.xy+spindle;
    n.xy=turn(spin)*n.xy;
    // Cut the collar at six o'clock. Its neutral radius keeps its arc
    // length while the curvature falls all the way to zero.
    if(unwind>0.){
      float theta=atan(pos.x,pos.y);
      float k=1.-unwind,a=k*theta;
      float edge=(length(pos.xy)-.88)*thickness;
      vec2 axis=k<.0005?vec2(theta,0.):vec2(sin(a),cos(a)-1.)/k;
      p.xy=.88*axis+vec2(0.,.88*k)+edge*vec2(sin(a),cos(a));
      n.xy=turn(theta*unwind)*n.xy;
      p.z*=k;
    }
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
  uniform float opening,glow,blink,unwind,fan;
  uniform vec2 centre,scale,resolution;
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
    // Eyelid edges are printed with the same dropout as the ink. The fully
    // open position is outside the housing, so no mask survives the turn.
    float coverage=1.;
    if(blink<1.){
      vec2 q=(gl_FragCoord.xy*2./resolution-1.-centre)/scale;
      q.y-=q.x*(.136-.027*q.x)*(1.-blink);
      float top=q.y>0.? .322 : .287;
      vec2 gap=vec2(.998,top)+blink*vec2(.53,1.08);
      float boundary=length(q/gap)+.2*noise*(1.-blink);
      coverage=1.-smoothstep(.64+blink*.13,1.03,boundary);
      if(coverage<.008) discard;
    }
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
      v=.028+.063*diff+.13*spec+.025*sin(600.*object.z-a*3.)+.025*glint;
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
      v=mix(v,.90,letter*(1.-smoothstep(0.,.35,unwind)));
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
      if(unwind<.28&&p.y>0.&&abs(p.x)<.007+(r-.92)*.12) {v=0.;pigment=vec3(.98,.13,.045);}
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
      alpha=1.-smoothstep(0.,.23,fan);
    } else if(kind==7){ // clear convex element
      float fres=pow(1.-max(dot(V,N),0.),2.);
      float gl=reflection(R)*.4+fres+.05*band(R.x,-.88,.114);
      gl+=.39*band(dot(R,normalize(vec3(-.8,.55,-.1))),.6,.025)*smoothstep(0.,1.,-R.x);
      v=.78+.11*gl;
      // Two reflected lobes, displaced by curvature and angle of incidence.
      float rim=band(r,.657,.018);
      float film=band(R.x+.24*R.y,-.38,.096)*smoothstep(.1,.66,r);
      gl+=.28*rim+.18*film;
      tint=mix(vec3(.86,.94,1.),vec3(.46,.84,.88),film+rim*.67);
      tint+=vec3(.16,.043,.08)*band(R.y,.55,.16);
      alpha=min(.66,gl+.014)*(.98-.73*opening);
    } else if(kind==8){ // retaining ring
      v=.12+.16*diff+.46*spec+.25*wave+.24*glint+lathe;
      if(abs(cos(3.*a))<.05) v=.021;
      if(r<.736) v*=.48;
    } else if(kind==9){ // champagne coating on the drive train
      v=.20+.35*diff+.82*spec+.3*wave+.18*glint+lathe;
      tint=vec3(1.,.86,.67);
      v+=.06*sin(r*660.);
    } else if(kind==10){ // phosphate-black lugs and etched grooves
      v=.064+.143*diff+.32*spec+.15*wave+lathe+.045*cos(a*240.);
      if(r>.788&&r<.802) v+=.16*band(cos(a*108.),.0,.52);
    } else if(kind>=11&&kind<=20){
      float edge=abs(p.y);
      v=.078+.22*pow(.5+.5*cos(float(kind)*1.257+world.y*2.),3.)
        +.18*smoothstep(.18,.98,p.y)+.022*cos(p.x*770.)+.016*sin(p.y*350.);
      v*=1.-.6*smoothstep(.83,.985,edge);
      v+=.81*smoothstep(.961,.998,edge);
      v+=.2*band(p.y,-.78,.018);
      tint=vec3(.91,.95,1.);
    } else if(kind==21){
      float trace=abs(fract(p.y*3.5+.5)-.5);
      float terminal=step(.407,abs(p.x-.5));
      v=.39+.15*sin(p.x*14.)+.105*cos(p.y*116.);
      v+=.37*(1.-smoothstep(.14,.21,trace));
      tint=vec3(1.,.46,.15);
      if(terminal>.5){
        v=trace>.346?.07:.94;
        tint=vec3(1.,.81,.49);
      }
      if(abs(p.y)>.93)v=.97;
    } else if(kind==25){
      // The die sits inside the ceramic package. Resolve the photosite
      // matrix only when it is large enough to sample without moiré.
      vec2 cell=object.xy*85.;
      float detail=1.-smoothstep(.32,.88,length(fwidth(cell)));
      vec2 s=fract(cell)-.5;
      float trace=1.-smoothstep(.31,.48,max(abs(s.x),abs(s.y)));
      float sheen=band(p.x-.42*p.y+world.x*.23,.46,.49);
      float edge=band(p.x-.42*p.y+world.x*.23,.78,.05);
      pigment=mix(vec3(.026,.05,.081),vec3(.16,.42,.44),sheen);
      pigment+=vec3(.21,.07,.015)*edge+.089*spec;
      pigment*=.86+detail*(trace-.5)*.49;
      v=0.;
    } else if(kind==26){
      v=.043+.11*diff+.16*spec+.035*cos(p.y*237.);
      tint=vec3(.78,.86,.89);
    } else if(kind==27){
      v=.27+.41*diff+.53*spec+.19*wave;
      tint=vec3(1.,.66,.28);
    } else if(kind==28){
      v=.22+.35*diff+.41*spec+.11*cos(p.y*318.);
      tint=vec3(1.,.44,.18);
    } else if(kind>=22){
      v=.09+.23*diff+.84*spec+.14*wave;
      if(kind==23)tint=vec3(1.,.79,.52);
      if(kind==24)v+=.13+.14*cos(object.z*513.);
    } else {v+=lathe;}
    if(kind>=11&&kind<=24)alpha=smoothstep(0.,.18,fan);
    if(kind>=25)alpha=smoothstep(.04,.3,fan);
    float grain=noise*(kind==7?.03:.046);
    color=vec4(max(vec3(0.),(v*ao*tint+pigment+grain)*glow),alpha*coverage);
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
    function turn(profile,split=false) {
      const first=indices.length, count=240;
      for(let i=1;i<profile.length;i++){
        const [a,b]=profile[i-1], [c,d,k]=profile[i];
        const len=Math.hypot(c-a,d-b),radial=(b-d)/len,nz=(c-a)/len;
        const start=vertices.length/7;
        for(let j=0;j<=count;j++) {
          const ang=j*tau/count-(split?Math.PI/2:0);
          const x=split&&(j===0||j===count)?(j===0?1e-6:-1e-6):Math.cos(ang),y=Math.sin(ang);
          // Continuous normals on the polished glass, sharp shoulders on machined parts.
          if(k===7)vertices.push(x*a,y*a,b,x*a*.43,y*a*.43,1,k,x*c,y*c,d,x*c*.43,y*c*.43,1,k);
          else vertices.push(x*a,y*a,b,radial*x,radial*y,nz,k,x*c,y*c,d,radial*x,radial*y,nz,k);
          const v=start+j*2;
          if(j<count) indices.push(v,v+1,v+3,v,v+3,v+2);
        }
      }
      return {offset:first*4,count:indices.length-first};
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
      [.999,-.087,3],[.99,-.096,1],[.987,-.123,0],[.976,-.133,1],[.918,-.133,0]],true);
    const focus=turn([[.76,-.05],[.76,.063,2],[.766,.08,0],[.78,.095,1],[.792,.095,0],
      [.798,.095,1],[.809,.089,2],[.817,.095,1],[.901,.095,4],[.91,.088,1],[.91,-.08,2],[.763,-.08,0]],true);
    // A second profile generator for the perforated cam and its 10 captive pins.
    // It can turn short sectors as well as complete circles about a local axis.
    function assembly(build) {
      const first=indices.length;
      function cut(profile,{x=0,y=0,from=0,length=tau,steps=120}={}){
        for(let i=1;i<profile.length;i++){
          const [a,b]=profile[i-1],[c,d,m]=profile[i];
          const size=Math.hypot(c-a,d-b),nr=(b-d)/size,nz=(c-a)/size;
          const start=vertices.length/7;
          for(let j=0;j<=steps;j++){
            const t=from+length*j/steps,cs=Math.cos(t),sn=Math.sin(t);
            vertices.push(x+cs*a,y+sn*a,b,nr*cs,nr*sn,nz,m,x+cs*c,y+sn*c,d,nr*cs,nr*sn,nz,m);
            const v=start+2*j;
            if(j<steps)indices.push(v,v+1,v+3,v,v+3,v+2);
          }
        }
      }
      build(cut);
      return {offset:first*4,count:indices.length-first};
    }
    const follower=assembly(cut=>{
      // Blade pivots run in the open slots of the neighbouring collar.
      for(let k=0;k<10;k++){
        const a=k*tau/10;
        cut([[0,-.053],[.012,-.053,2],[.016,-.051,1],[.03,-.051,9],[.035,-.055,1],
          [.035,-.068,9],[.015,-.068,2],[.015,-.153,1],[.035,-.153,9],[.035,-.17,2]],
          {x:.865*Math.cos(a),y:.865*Math.sin(a),steps:20});
      }
    });
    const cam=assembly(cut=>{
      cut([[.784,-.127],[.784,-.097,2],[.79,-.089,1],[.801,-.089,9],[.804,-.092,2],
        [.808,-.089,1],[.837,-.089,9],[.841,-.094,1],[.841,-.127,2]]);
      cut([[.89,-.127],[.89,-.096,2],[.895,-.089,1],[.925,-.089,9],[.929,-.095,1],
        [.929,-.128,9],[.89,-.128,2]]);
      for(let k=0;k<10;k++){
        cut([[.835,-.127],[.835,-.09,9],[.896,-.09,9],[.896,-.127,2]],
          {from:(k+.28)*tau/10,length:.44*tau/10,steps:13});
      }
      // Teeth stand proud of the ring and cast a broken silhouette.
      for(let k=0;k<96;k++){
        cut([[.927,-.124],[.927,-.095,9],[.951,-.095,9],[.956,-.1,1],[.956,-.124,9],[.927,-.124,2]],
          {from:k*tau/96,length:.52*tau/96,steps:2});
      }
    });
    const spring=assembly(cut=>{
      cut([[.701,.054],[.701,.073,2],[.708,.078,1],[.721,.078,9],[.726,.073,1],
        [.726,.052,2]],{from:.135,length:tau-.27,steps:220});
      for(const t of [-.147,.147])cut([[.012,.056],[.012,.078,2],[.027,.078,1],[.031,.07,9],[.031,.056,2]],
        {x:.71*Math.cos(t),y:.71*Math.sin(t),steps:18});
    });
    const carrier=assembly(cut=>{
      // A three-lug bayonet with recessed sockets and a machined lip.
      cut([[.728,.026],[.728,.083,2],[.733,.091,1],[.753,.091,10],[.758,.086,1],[.758,.027,2]]);
      for(let k=0;k<3;k++){
        const t=(k+.25)*tau/3;
        cut([[.737,.051],[.737,.1,1],[.744,.11,1],[.819,.11,10],[.824,.103,1],[.824,.096,2]],
          {from:t-.38,length:.76,steps:40});
        for(let j=-1;j<=1;j++){
          const a=t+.265*j;
          cut([[0,.116],[.012,.116,2],[.016,.119,1],[.026,.119,9],[.029,.114,1],[.029,.086,2]],
            {x:.78*Math.cos(a),y:.78*Math.sin(a),steps:18});
        }
      }
    });
    // Two rails per surface. Curve and bend them in the vertex shader
    // so the ten blades and seven copper tracks share the lens projection.
    const strip=(kind,count)=>{
      const start=vertices.length/7,first=indices.length;
      for(let i=0;i<=count;i++){
        for(const side of [-1,1])vertices.push(i/count,side,0,0,0,1,kind);
        const v=start+2*i;
        if(i<count)indices.push(v,v+1,v+3,v,v+3,v+2);
      }
      return {offset:first*4,count:indices.length-first};
    };
    const blades=strip(11,40);
    for(let k=1;k<10;k++)blades.count+=strip(11+k,40).count;
    const flex=strip(21,64);
    const guides=assembly(cut=>{
      // Three stepped guide posts with threaded tips and return springs.
      for(let i=0;i<3;i++){
        const t=i*tau/3+.31,x=.954*Math.cos(t),y=.954*Math.sin(t);
        cut([[.048,-.12],[.048,-.18,22],[.04,-.192,23],[.033,-.192,23],
          [.033,-.31,22],[.034,-.324,23],[.028,-.335,23],[.015,-.335,22],
          [.015,-.606,22],[.023,-.609,23],[.023,-.63,23],[.018,-.64,22],
          [.018,-.714,24],[.012,-.722,22],[0,-.722,22]],{x,y,steps:18});
        for(let j=0;j<8;j++){
          const z=-.34-.032*j;
          cut([[.019,z],[.033,z-.003,22],[.033,z-.012,23],[.019,z-.018,22]],{x,y,steps:14});
        }
      }
    });
    const contacts=assembly(cut=>{
      cut([[.638,-.214],[.638,-.11,2],[.651,-.105,1],[.77,-.105,10],[.77,-.2,2]],
        {from:.71,length:1.65,steps:56});
      for(let i=0;i<9;i++){
        const a=.82+i*.18;
        cut([[.664,-.109],[.664,-.095,1],[.677,-.087,9],[.741,-.087,9],[.748,-.105,2]],
          {from:a-.058,length:.116,steps:7});
      }
    });
    // Focus sleeve. A continuous raised thread wraps the dark inner tube.
    // A second cut leaves three open slots for the bronze sliding shoes.
    const sleeve=assembly(cut=>{
      cut([[.807,.03],[.807,-.145,2],[.824,-.152,1],[.838,-.145,10],[.838,.03,2],
        [.854,.041,1],[.853,.069,0],[.846,.077,1],[.814,.077,10],[.807,.07,1]]);
      for(let k=0;k<3;k++){
        const a=tau*k/3;
        cut([[.819,-.141],[.819,-.295,2],[.844,-.295,1],[.852,-.285,1],[.852,-.208,10],
          [.861,-.201,1],[.861,-.183,9],[.853,-.18,1],[.853,-.15,2]],
          {from:a+.12,length:tau/3-.24,steps:52});
        cut([[.799,-.231],[.799,-.25,9],[.864,-.25,9],[.864,-.211,1],[.813,-.211,9]],
          {from:a-.095,length:.19,steps:9});
        for(let j=-2;j<=2;j++){
          const t=a+.19+j*.083;
          cut([[0,.06],[.032,.06,2],[.028,.083,1],[.024,.091,9],[.013,.101,1],[0,.104,1]],
            {x:.83*Math.cos(t),y:.83*Math.sin(t),steps:10});
        }
      }
      const base=vertices.length/7;
      for(let j=0;j<=480;j++){
        const a=tau*j/120,c=Math.cos(a),s=Math.sin(a),z=.022-.036*j/120;
        vertices.push(.838*c,.838*s,z,c,s,-.7,2,.861*c,.861*s,z-.008,c,s,.65,1,
          .859*c,.859*s,z-.016,c,s,-.6,10);
        if(j<480)for(let i=0;i<2;i++){
          const v=base+3*j+i;
          indices.push(v,v+1,v+4,v,v+4,v+3);
        }
      }
    });
    // One indexed draw for the package, connector, die and its bonding pads.
    const sensor=assembly(cut=>{
      function face(x,y,w,h,z,m,chamfer=0){
        const a=w/2,b=h/2,c=chamfer;
        const loop=c?[[a-c,b],[-a+c,b],[-a,b-c],[-a,c-b],[c-a,-b],[a-c,-b],[a,c-b],[a,b-c]]:
          [[a,b],[-a,b],[-a,-b],[a,-b]];
        const start=vertices.length/7;
        for(const [u,v] of loop)vertices.push(x+u,y+v,z,0,0,1,m);
        for(let j=2;j<loop.length;j++)indices.push(start,start+j-1,start+j);
      }
      face(0,0,1.826,1.43,-.035,26,.175);
      face(0,0,1.8,1.42,-.015,9,.17);
      face(0,0,1.777,1.398,0,26,.166);
      face(0,0,1.562,1.087,.012,1,.057);
      face(0,0,1.53,1.062,.018,2,.045);
      face(0,0,1.463,.992,.022,27,.024);
      face(0,0,1.432,.961,.028,25);
      for(const side of [-1,1]){
        for(let i=0;i<44;i++){
          const u=(i-21.5)*.032;
          face(u,side*.567,.013,.097,.036,27);
          face(u,side*.522,.021,.033,.041,1);
        }
        for(let i=0;i<18;i++){
          const v=(i-8.5)*.052;
          face(side*.818,v,.088,.023,.032,i%3?27:1);
        }
        for(const end of [-1,1]){
          const x=.792*side,y=.571*end;
          cut([[0,.047],[.022,.047,2],[.026,.049,1],[.044,.049,9],[.052,.037,1],[.052,0,2]],
            {x,y,steps:16});
          face(x,y,.062,.008,.052,26);
          for(let i=0;i<6;i++)face(side*(.31+.064*i),end*.651,.046,.054,.02,i%2?2:1);
        }
        face(0,side*.65,.48,.066,.032,2);
        for(let j=0;j<12;j++)face((j-5.5)*.038,side*.65,.02,.044,.034,28);
      }
    });
    // A 12-tooth pinion drives the 96 teeth on the iris cam. Its motor
    // translates with the cam but the winding stays on the housing.
    const actuator=assembly(cut=>{
      cut([[0,-.116],[.034,-.116,1],[.034,-.008,2],[.113,-.008,10],[.129,.003,1],
        [.129,.028,10],[.108,.028,9],[.108,.234,28],[.127,.234,1],[.127,.259,10],
        [.116,.269,1],[.087,.269,2],[.069,.289,9],[.041,.289,1],[.04,.281,2],[0,.281,2]],
        {steps:32});
      for(let j=0;j<12;j++){
        const z=.036+j*.016;
        cut([[.107,z],[.114,z+.004,28],[.111,z+.012,28],[.107,z+.013,2]],{steps:24});
      }
    });
    const pinion=assembly(cut=>{
      cut([[.021,-.146],[.028,-.078,1],[.049,-.077,9],[.056,-.086,1],[.098,-.086,9],
        [.098,-.137,9],[.021,-.146,2]],{steps:32});
      for(let i=0;i<12;i++)cut([[.094,-.139],[.094,-.092,9],[.12,-.092,9],
        [.125,-.1,1],[.125,-.132,1],[.094,-.139,9]],{from:i*tau/12,length:.245,steps:3});
    });
    const attr=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,attr);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    const ids=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ids);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices),gl.STATIC_DRAW);
    for(let i=0;i<3;i++){
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,i===2?1:3,gl.FLOAT,false,28,i*12);
    }
    return {rear,shutter,rim,glass,body,focus,cam,follower,spring,carrier,blades,flex,contacts,guides,
      sleeve,sensor,actuator,pinion};
  }

  function program(gl,vs,fs){
    const prog=gl.createProgram();
    gl.attachShader(prog,shader(gl,gl.VERTEX_SHADER,vs));
    gl.attachShader(prog,shader(gl,gl.FRAGMENT_SHADER,fs));
    gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
    return prog;
  }

  // The fine strokes share the lens surface. One buffer update replaces
  // dozens of large overlapping gradient paths during the twist.
  function ribbon(gl) {
    const prog=program(gl,`#version 300 es
      layout(location=0) in vec3 point;
      uniform vec2 size;
      out float alpha,across;
      void main(){
        vec2 p=point.xy/size;
        gl_Position=vec4(2.*p.x-1.,1.-2.*p.y,0.,1.);
        across=p.x;
        alpha=point.z;
      }`,`#version 300 es
      precision highp float;
      in float alpha,across;
      uniform sampler2D ink;
      uniform float light;
      out vec4 color;
      void main(){
        vec3 tint=texture(ink,vec2(across,.5)).rgb;
        color=vec4(mix(vec3(.157,.125,.106),tint,light),alpha);
      }`);
    const size=gl.getUniformLocation(prog,'size'),brightness=gl.getUniformLocation(prog,'light');
    const vao=gl.createVertexArray(),vbo=gl.createBuffer(),texture=gl.createTexture();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);
    gl.bindVertexArray(null);
    gl.useProgram(prog);
    gl.uniform1i(gl.getUniformLocation(prog,'ink'),1);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE0);
    let palette;
    return ({w,h},points,count,strip,colors,light)=>{
      if(!count)return;
      if(palette!==colors){
        palette=colors;
        gl.activeTexture(gl.TEXTURE1);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,colors);
        gl.activeTexture(gl.TEXTURE0);
      }
      gl.disable(gl.DEPTH_TEST);gl.useProgram(prog);gl.bindVertexArray(vao);
      gl.uniform2f(size,w,h);gl.uniform1f(brightness,light);
      gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
      gl.bufferData(gl.ARRAY_BUFFER,points,gl.STREAM_DRAW,0,count);
      for(let i=0;i<count/3;i+=strip)gl.drawArrays(gl.TRIANGLE_STRIP,i,strip);
      gl.bindVertexArray(null);gl.enable(gl.DEPTH_TEST);
    };
  }

  function hardware(canvas,gl) {
    const ink=ribbon(gl);
    const prog=program(gl,vertex,fragment);
    gl.useProgram(prog);
    const u=Object.fromEntries('centre scale tilt roll spin travel opening glow blink resolution unwind thickness fan sockets spindle'.split(' ').map(key=>[key,gl.getUniformLocation(prog,key)]));
    const parts=model(gl);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,engraving());gl.generateMipmap(gl.TEXTURE_2D);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    function draw(part,offset,turn) {
      gl.uniform1f(u.travel,offset);gl.uniform1f(u.spin,turn);
      gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_INT,part.offset);
    }
    return (view,pose)=>{
      const {w,h}=view;
      // The extreme close-up shades almost every pixel twice. Limit that
      // surface only. The print, sights and the mechanism keep full detail.
      const dpr=pose.macro?Math.min(view.dpr,1.08,1550/Math.max(w,h)):view.dpr;
      const {aperture,light,slideGlass,slideBarrel,slideBack,angle}=pose;
      function place(part){
        gl.uniform2f(u.centre,2*part.x/w-1,1-2*part.y/h);
        gl.uniform2f(u.scale,2*part.r/w,2*part.r/h);
        gl.uniform1f(u.tilt,part.tilt);gl.uniform1f(u.roll,part.roll);
        gl.uniform1f(u.unwind,part.unwind||0);
        gl.uniform1f(u.thickness,part.thickness??1);
      }
      if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
        canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
        gl.viewport(0,0,canvas.width,canvas.height);
      }
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog);
      place(pose.core||pose);
      gl.uniform1f(u.opening,aperture);
      gl.uniform1f(u.glow,light);
      gl.uniform1f(u.blink,pose.blink);
      gl.uniform2f(u.resolution,canvas.width,canvas.height);
      draw(parts.rear,slideBack,pose.turnBack);
      gl.uniform1f(u.fan,pose.fan||0);
      if(!(pose.fan>=.23))draw(parts.shutter,slideBack,pose.turnBack-aperture*.46);
      if(pose.fan>0){
        draw(parts.sensor,pose.slideSensor,pose.turnSensor);
        draw(parts.sleeve,pose.slideSleeve,pose.turnSleeve);
        gl.uniform2f(u.sockets,pose.slideCam-.09,pose.slideLock+.06);
        draw(parts.contacts,slideBack-.15*(1-pose.fan),0);
        draw(parts.guides,slideBarrel,pose.turnBarrel);
        gl.uniform2f(u.spindle,pose.ax,pose.ay);
        draw(parts.actuator,pose.slideCam,0);
        draw(parts.pinion,pose.slideCam,-8*pose.turnCam);
        gl.uniform2f(u.spindle,0,0);
        draw(parts.blades,pose.slideLeaves,pose.turnBack);
        draw(parts.flex,0,0);
      }
      draw(parts.follower,pose.slideLeaves??slideBack,pose.turnBack);
      draw(parts.cam,pose.slideCam,pose.turnCam);
      draw(parts.rim,slideGlass,pose.turnGlass);
      draw(parts.spring,pose.slideSpring,pose.turnSpring);
      draw(parts.carrier,pose.slideLock,pose.turnLock);
      if(pose.core){
        draw(parts.glass,slideGlass,0);
        place(pose);
      }
      draw(parts.body,slideBarrel,pose.turnBarrel);
      draw(parts.focus,slideBarrel,angle+slideBarrel*2.5);
      if(!pose.core)draw(parts.glass,slideGlass,0);
      return ink;
    };
  }

  // A manual proof can be opened on a machine without GPU acceleration.
  function flat(canvas) {
    const g=canvas.getContext('2d'),marks=engraving();
    return ({w,h,dpr},pose)=>{
      const {aperture,slideBarrel,slideBack,angle,light}=pose;
      let {x,y,r,tilt,roll}=pose.core||pose;
      pose.orthographic=true;
      canvas.width=w*dpr;canvas.height=h*dpr;
      g.scale(dpr,dpr);g.globalAlpha=Math.min(light,1);
      g.translate(x,y);
      if(pose.blink<1){
        const b=pose.blink;
        g.beginPath();g.ellipse(0,0,r*(.94+.6*b),r*(.31+b),-.13,0,tau);g.clip();
      }
      function ring(shift,radius,inner,dial){
        g.save();
        g.rotate(-roll);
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
          g.save();g.rotate(-pose.turnBarrel);
          g.fillStyle='#f03717';g.fillRect(-.008,-.992,.016,.065);g.restore();
          g.rotate(-angle-slideBarrel*2.5);g.drawImage(marks,-1,-1,2,2);
        }
        g.restore();
      }
      if(pose.fan>0){
        g.save();g.globalAlpha*=pose.fan;
        g.rotate(-roll);g.translate(-pose.slideSensor*r*Math.sin(tilt),0);
        g.scale(Math.cos(tilt)*r,r);g.rotate(-pose.turnSensor);
        g.fillStyle='#24252a';g.fillRect(-.9,-.7,1.8,1.4);
        g.strokeStyle='#b9905b';g.lineWidth=.02;g.strokeRect(-.9,-.7,1.8,1.4);
        g.fillStyle='#15434c';g.fillRect(-.72,-.48,1.44,.96);
        for(let i=-18;i<19;i++){
          g.fillStyle='#d0a474';
          for(const y of [-.62,.52])g.fillRect(.038*i,y,.017,.1);
        }
        g.restore();
        ring(pose.slideSleeve,r*.86,.94);
      }
      ring(slideBack-.051,r*.86,Math.max(aperture*.755,(pose.fan||0)*.78));
      ring(pose.slideCam-.09,r*.942,.865);
      ring(pose.slideGlass+.043,r*.78,.85);
      ring(pose.slideSpring+.078,r*.72,.96);
      ring(pose.slideLock+.119,r*.79,.942);
      if(pose.core){
        g.setTransform(dpr,0,0,dpr,0,0);
        if(pose.unwind>0){
          const surface=g.createLinearGradient(0,0,h*.6,h);
          surface.addColorStop(0,'#9f9f99');surface.addColorStop(.6,'#353536');surface.addColorStop(1,'#696763');
          for(const [outer,inner,fill] of [[1,.76,surface],[.993,.93,'#282828'],[.91,.78,'#141415']]){
            g.beginPath();
            for(let j=0;j<=120;j++)g.lineTo(...collar(pose,tau*(j/120-.5),outer,.11));
            for(let j=120;j>=0;j--)g.lineTo(...collar(pose,tau*(j/120-.5),inner,.11));
            g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle='#c0bfb4';g.lineWidth=.7;g.stroke();
          }
          return;
        }
        ({r,tilt,roll}=pose);g.translate(pose.x,pose.y);
      }
      ring(slideBarrel+.113,r,.76,true);
    };
  }
  function init(canvas) {
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
    if(!gl) return flat(canvas);
    return hardware(canvas,gl);
  }

  function opticsAt(view,p,level) {
    const {w,h,x,y,r,mobile,px,py,iw}=view;
    const open=ease(.765,.915,p);
    const swivel=1-ease(.585,.792,p);
    const zoom=1+4.45*ease(.225,.414,p);
    const pan=ease(.244,.413,p);
    const parting=ease(.433,.565,p);
    const spread=mobile?1.22:1.61;
    const front=spread*parting*(1-ease(.608,.75,p));
    const back=-spread*parting*(1-ease(.56,.707,p));
    const middle=spread*.075*parting*(1-ease(.556,.707,p));
    const cam=-spread*.51*ease(.451,.575,p)*(1-ease(.576,.71,p));
    const lock=spread*.57*ease(.448,.57,p)*(1-ease(.605,.733,p));
    const spring=spread*.325*ease(.452,.58,p)*(1-ease(.594,.716,p));
    const extract=ease(.39,.56,p);
    const exploded=Math.min(w*(mobile?.312:.21),h*.349);
    const exitR=mobile?w*.89:h*.918;
    const irisR=mix(.059*iw*zoom,exitR,ease(.313,.417,p));
    const travel=mix(irisR,exploded,extract);
    const release=ease(.34,.51,p);
    return {
      x:mix(mix(px,w*.5,pan),x,1-swivel),
      y:mix(mix(py,h*.5,pan),y,1-swivel),
      zoom,pan,blink:ease(.315,.379,p),r:mix(r,travel,swivel),
      tilt:swivel*1.054*ease(.385,.562,p),
      roll:swivel*mix(-.21,mobile?1.17:.29,ease(.39,.56,p)),
      slideBarrel:front,slideGlass:middle,slideBack:back,slideCam:cam,slideLock:lock,slideSpring:spring,
      turnBarrel:front*1.8,turnBack:back*.8-.6*(1-release),turnGlass:middle*3.4,
      turnCam:cam*1.71+.16*open,turnLock:-lock*1.86+.4*(1-release),
      turnSpring:spring*3.98-.62*(1-release),
      aperture:open+.14*(1-ease(.33,.41,p))+.078*parting*swivel,
      light:mix(.54,1,ease(.27,.355,p)),angle:dialAngle(level)-.82*(1-open)
    };
  }

  // The iris match and the tide use the original camera track. In between,
  // pull straight back, wait for a selection, turn at the handle, then rack
  // the six parts apart. All grips are projected from this same pose.
  function pose(view,p,level) {
    if(p<=.417||p>=.768)return opticsAt(view,p,level);
    const rack=ease(.54,.608,p);
    const phase=mix(.417,.58,rack)+(.768-.58)*ease(.622,.768,p);
    const result=opticsAt(view,phase,level);
    // Tip the diaphragm out of the rear housing. A second, shorter
    // cam movement opens the individual leaves while the glass is held.
    result.fan=ease(.558,.614,p)*(1-ease(.638,.693,p));
    result.slideLeaves=mix(result.slideBack,result.slideCam-.09,.46*result.fan);
    const draw=ease(.564,.615,p)*(1-ease(.634,.695,p));
    result.slideSensor=result.slideBack-.36-1.24*draw;
    result.turnSensor=-.31*(1-draw);
    result.slideSleeve=result.slideBarrel-.245-.251*result.fan;
    result.turnSleeve=1.56*result.fan+result.turnBarrel;
    const start=opticsAt(view,.417,level);
    result.pickup=start.roll;
    if(p<.608){
      const {w,h,mobile}=view;
      const held=Math.min(w*.294,h*.308);
      // Leave the print at the centre of the glass. The grips follow the
      // same projection as the barrel when it comes back from the margin.
      const margin=ease(.417,.438,p)*(1-ease(.461,.505,p));
      result.x+=mobile?0:w*.209*margin;
      result.y-=mobile?h*.16*margin:0;
      const end=opticsAt(view,.58,level);
      result.r=mix(mix(start.r,held,ease(.417,.438,p)),end.r,rack);
      result.r=mix(result.r,Math.min(w*(mobile?.382:.219),h*(mobile?.206:.344)),margin);
      result.tilt=mix(start.tilt,end.tilt,rack);
      result.roll=mix(start.roll,end.roll,ease(.512,.564,p));
    }
    // Keep both opposing grips on screen, even at the widest diagonal.
    // Leave the macro framing alone once the selection releases.
    const {w,h,mobile}=view;
    const room=mobile?Math.min(w*.274,h*.219):Math.min(w*.185,h*.247);
    const wide=ease(.54,.6,p)*(1-ease(.649,.731,p));
    result.x-=(mobile?.02:.054)*w*wide;
    result.y+=(mobile?.066:0)*h*wide;
    result.ax=1.045*Math.cos(1.22);
    result.ay=1.045*Math.sin(1.22);
    const close=mobile?w*.251:Math.min(w*.249,h*.302);
    result.r=mix(result.r,room,wide);
    const rejoin=(mobile?ease(.637,.673,p):ease(.659,.699,p))*(1-ease(.711,.768,p));
    result.r=mix(result.r,close,rejoin);
    return result;
  }

  function project(pose,a,d,z) {
    const {x,y,r,tilt,roll}=pose;
    const ux=d*Math.cos(a),dy=d*Math.sin(a);
    const dx=ux*Math.cos(tilt)-z*Math.sin(tilt);
    const f=pose.orthographic?r:r/(1-(z*Math.cos(tilt)+ux*Math.sin(tilt))/7);
    return [x+f*(dx*Math.cos(roll)-dy*Math.sin(roll)),y-f*(dx*Math.sin(roll)+dy*Math.cos(roll))];
  }
  // Screen-space twin of the vertex deformation. The tools hold the two
  // physical ends of the split even when the ring is tilted in perspective.
  function collar(pose,theta,radius=.88,z=.1){
    const k=1-pose.unwind,a=theta*k,edge=(radius-.88)*pose.thickness;
    const x=.88*(k<.0005?theta:Math.sin(a)/k)+edge*Math.sin(a);
    const y=.88*(k+(k<.0005?0:(Math.cos(a)-1)/k))+edge*Math.cos(a);
    return project(pose,Math.atan2(y,x),Math.hypot(x,y),z*k+pose.slideBarrel);
  }
  return {init,pose,flat,project,collar};
})();
