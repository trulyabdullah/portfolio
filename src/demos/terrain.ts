import { shell } from './shell.ts';
import { heights,width,height } from './algorithms.ts';

export function mount(container:HTMLElement,options:URLSearchParams) {
  const ui=shell(container,options),ctx=ui.canvas.getContext('2d')!;
  ui.canvas.width=width;
  ui.canvas.height=height;
  const swatches=[[30,77,126],[37,126,165],[102,190,194],[245,222,159],[161,195,111],[77,152,98],[45,112,91],[62,88,87],[173,151,125],[247,238,211]];
  const image=ctx.createImageData(width,height);
  const pixels=new Uint32Array(image.data.buffer);
  // Cache 25 lighting levels per colour in the canvas's native byte order.
  const colours=new Uint32Array(swatches.length*25);
  const bytes=new Uint8ClampedArray(colours.buffer);
  swatches.forEach((rgb,i)=>{
    for (let step=0;step<25;step++) {
      const start=(i*25+step)*4;
      for (let c=0;c<3;c++) bytes[start+c]=rgb[c]!*(.88+step/100);
      bytes[start+3]=255;
    }
  });
  let field:Float32Array;
  ui.change=key=>{
    if (key!=='water') field=heights(ui.number('seed'));
    const water=ui.number('water')/100;
    let land=0;
    for (let i=0;i<field.length;i++) {
      const h=field[i]!;
      const d=h-water;
      if (d>0) land++;
      const level=d<=0 ? d<-.18?0:d<-.05?1:2 : d<.027?3:Math.min(9,4+Math.floor(d*11));
      const shade=Math.max(0,Math.min(24,Math.round(12+(h-(field[i-width]??h))*200)));
      pixels[i]=colours[level*25+shade]!;
    }
    ctx.putImageData(image,0,0);
    const percent=Math.round(100*land/field.length);
    ui.result.textContent=`${percent}% land · ${100-percent}% water`;
    ui.canvas.setAttribute('aria-label','Island map, '+ui.result.textContent);
  };
  return ui.run();
}
