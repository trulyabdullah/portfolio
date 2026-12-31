export const sequence=['ArrowUp','ArrowUp','ArrowRight','ArrowDown','ArrowLeft','ArrowUp'];
export function detector() {
  let steps:string[]=[], start=0;
  function reset() { steps=[]; }
  function enter(key:string,now:number) {
    if (now-start>8000) reset();
    if (!steps.length) start=now;
    if (key===sequence[steps.length]) steps.push(key);
    else {
      reset();
      if (key===sequence[0]) { steps.push(key); start=now; }
    }
    const progress=steps.length;
    if (progress===sequence.length) reset();
    return progress;
  }
  return {reset,enter};
}

export function fall(item:{y:number;speed:number},floor:number,dt:number) {
  item.speed+=1500*dt;
  item.y+=item.speed*dt;
  if (item.y>=floor) {
    item.y=floor;
    item.speed=item.speed>50 ? -.57*item.speed : 0;
  }
}
