import { random } from './random.ts';

export function bars(seed:number) {
  const next=random(seed);
  return Array.from({length:20},()=>1+Math.floor(next()*15));
}
type Operation={compare:[number,number]}|{write:[number,number]};
export function sortPlan(input:number[],method:string) {
  const data=input.slice(), operations:Operation[]=[];
  function write(index:number,value:number) {
    data[index]=value;
    operations.push({write:[index,value]});
  }
  function merge(start:number,end:number) {
    if (end-start<2) return;
    const mid=(start+end)>>1;
    merge(start,mid);
    merge(mid,end);
    const sorted:number[]=[];
    let left=start,right=mid;
    while (left<mid && right<end) {
      operations.push({compare:[left,right]});
      sorted.push(data[left]!<=data[right]! ? data[left++]! : data[right++]!);
    }
    sorted.push(...data.slice(left,mid),...data.slice(right,end));
    sorted.forEach((n,i)=>write(start+i,n));
  }
  if (method==='merge') merge(0,data.length);
  else for (let i=1;i<data.length;i++) {
    let j=i;
    while (j>0) {
      operations.push({compare:[j-1,j]});
      if (data[j-1]!<=data[j]!) break;
      const value=data[j]!;
      write(j,data[j-1]!);
      write(j-1,value);
      j--;
    }
  }
  return operations;
}

const mix=(a:number,b:number,k:number)=>a+k*(b-a);
const smooth=(t:number)=>t*t*(3-2*t);
// A phone displays each sample as a small block. Keep the five octaves
// proportional to this grid so a seed keeps the same major landforms.
export const width=120,height=66;
export function heights(seed:number) {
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
      const top=Math.floor(y/scale)*stride,dy=fade[y%scale]!;
      for (let j=0;j<stride;j++) row[j]=mix(grid[top+j]!,grid[top+j+stride]!,dy);
      for (let x=0;x<width;x++) {
        const left=Math.floor(x/scale),i=y*width+x;
        field[i]=field[i]!+(mix(row[left]!,row[left+1]!,fade[x%scale]!)-.5)*weight;
      }
    }
  }
  for (let i=0;i<field.length;i++) {
    const x=(i%width+.5)/width-.5,y=(Math.floor(i/width)+.5)/height-.5;
    field[i]=Math.max(0,Math.min(1,field[i]!+.72-1.55*(x*x+y*y)));
  }
  return field;
}
export function acceleration(dx:number,dy:number,pull:boolean) {
  const strength=(pull?1:-1)*85000/(dx*dx+dy*dy+1600);
  return [dx*strength,dy*strength] as const;
}
