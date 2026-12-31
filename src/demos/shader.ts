import { shell } from './shell.ts';

const vertex='attribute vec2 point; void main(){gl_Position=vec4(point,0.,1.);}';
const fragment=`
precision mediump float;
uniform float time, scale;
uniform vec3 colour;
void main(){
  vec2 p=(gl_FragCoord.xy-vec2(300.,165.))/330.;
  float a=length(p-vec2(-.38,.16));
  float b=length(p-vec2(.42,-.13));
  float wave=.5+.25*sin(a*scale*5.-time)+.25*sin(b*scale*5.+time*2.);
  vec3 base=mix(vec3(.075,.095,.22),colour,wave);
  gl_FragColor=vec4(mix(base,vec3(1.,.94,.74),smoothstep(.72,1.,wave)),1.);
}`;
function tint(angle:number) {
  return [0,2.094,4.189].map(phase=>.62+.36*Math.cos(angle-phase));
}
function program(gl:WebGLRenderingContext) {
  const pipeline=gl.createProgram()!;
  const buffer=gl.createBuffer();
  const dispose=()=>{ gl.useProgram(null); gl.deleteBuffer(buffer); gl.deleteProgram(pipeline); };
  try {
    for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const) {
      const shader=gl.createShader(type)!;
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      gl.attachShader(pipeline,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(pipeline);
    if (!gl.getProgramParameter(pipeline,gl.LINK_STATUS)) throw Error('Shader unavailable');
    gl.useProgram(pipeline);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const position=gl.getAttribLocation(pipeline,'point');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
    const location=(name:string)=>gl.getUniformLocation(pipeline,name);
    const time=location('time'),scale=location('scale'),colour=location('colour');
    return {dispose,draw(t:number,s:number,rgb:number[]){
      gl.uniform1f(time,t);
      gl.uniform1f(scale,s);
      gl.uniform3fv(colour,rgb);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }};
  } catch(error) { dispose(); throw error; }
}

function approximation(canvas:HTMLCanvasElement) {
  canvas.width=180;
  canvas.height=99;
  const ctx=canvas.getContext('2d')!,image=ctx.createImageData(180,99);
  const a=new Float32Array(180*99),b=a.slice();
  for (let i=0;i<a.length;i++) {
    const x=(i%180-89.5)/99,y=(49-Math.floor(i/180))/99;
    a[i]=Math.hypot(x+.38,y-.16)*5;
    b[i]=Math.hypot(x-.42,y+.13)*5;
  }
  const low=[.075,.095,.22],high=[1,.94,.74];
  return (t:number,s:number,rgb:number[])=>{
    for (let i=0;i<a.length;i++) {
      const f=.5+.25*Math.sin(a[i]!*s-t)+.25*Math.sin(b[i]!*s+2*t);
      const light=Math.max(0,(f-.72)/.28);
      for (let c=0;c<3;c++) image.data[i*4+c]=255*((low[c]!*(1-f)+rgb[c]!*f)*(1-light)+light*high[c]!);
      image.data[i*4+3]=255;
    }
    ctx.putImageData(image,0,0);
  };
}
export function mount(container:HTMLElement,options:URLSearchParams) {
  const ui=shell(container,options),{signal}=ui;
  const canvas=ui.canvas;
  let gpu:ReturnType<typeof program>|undefined;
  let cpu:ReturnType<typeof approximation>|undefined;
  try {
    const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
    if (gl) gpu=program(gl);
  } catch { /* The same controls can drive a smaller 2D canvas. */ }
  function draw() {
    const render=gpu?.draw??cpu!;
    render(ui.number('time')*Math.PI/180,ui.number('scale'),tint(ui.number('colour')*Math.PI/180));
    ui.result.textContent=(gpu?'WebGL':'CPU approximation')+' · phase '+ui.value('time')+'°';
  }
  function fallback() {
    if (cpu) return;
    ui.stop();
    gpu?.dispose();
    gpu=undefined;
    const copy=canvas.cloneNode(false) as HTMLCanvasElement;
    canvas.replaceWith(copy);
    cpu=approximation(copy);
    draw();
  }
  if (!gpu) fallback();
  canvas.addEventListener('webglcontextlost',fallback,{signal});
  signal.addEventListener('abort',()=>{
    gpu?.dispose();
    const blank=canvas.cloneNode(false) as HTMLCanvasElement;
    blank.width=600;
    blank.height=330;
    ui.get('canvas').replaceWith(blank);
  });
  ui.get('[data-sunset]').addEventListener('click',()=>{
    ui.stop();
    ui.field('time').value='140';
    ui.field('colour').value='12';
    ui.field('scale').value='8';
    ui.sync();
    draw();
  },{signal});
  ui.change=draw;
  ui.tick=()=>{
    ui.field('time').value=String((ui.number('time')+2)%360);
    ui.sync();
    draw();
  };
  return ui.run();
}
