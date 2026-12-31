import { routeGrid } from '../components/routeGrid.ts';
import { labCovers } from '../components/labCovers.ts';

function range(name:string,label:string,min:number,max:number,value:number) {
  return `<label>${label} <output data-current="${name}">${value}</output>
    <input type="range" name="${name}" min="${min}" max="${max}" value="${value}"></label>`;
}
function choice(name:string,label:string,values:Record<string,string>) {
  return `<label>${label}<select name="${name}">${Object.entries(values).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>`;
}
const seed=range('seed','Seed',1,999,42);
const tools={
  sorting:{
    prompt:'Choose a seed and step through the highlighted comparisons.',
    controls:choice('method','Algorithm',{insertion:'Insertion',merge:'Merge'})+seed+range('speed','Steps per second',1,32,12),
    explanation:'Insertion slides each bar into a sorted prefix. Merge splits the list, then compares the fronts of two sorted runs. Orange marks a comparison. A write can change a bar without increasing the count.',
  },
  particles:{
    prompt:'Drag the ring or use the arrow keys on the canvas. Step advances the sparks one frame.',
    controls:choice('force','Force',{pull:'Attract',push:'Repel'})+range('density','Particles',20,360,180)+range('trails','Trails',0,95,82),
    explanation:'Each spark accelerates towards or away from the ring. Friction slows the sparks. A translucent coat of ink fades older positions to make trails.',
  },
  terrain:{
    prompt:'Move the waterline to flood the valleys. Try a new seed for another island.',
    controls:seed+range('water','Water level',0,100,42),
    explanation:'Each point blends four nearby random heights. Smaller, finer grids add detail to the first layer. The ground slopes down toward the edges. Sand marks the shore and pale peaks mark high ground.',
  },
  shader:{
    prompt:'Shift time by hand or step through the waves one frame at a time.',
    controls:range('time','Time',0,359,25)+range('scale','Scale',1,12,5)+range('colour','Hue',0,359,210)+'<button class="text-link" data-sunset>Sunset preset</button>',
    explanation:'Two wave sources interfere. At each pixel the distances to their centres set the phase of two sine waves. Where they reinforce each other, the colour brightens. Scale sets the number of ripples.',
  },
  illusions:{
    prompt:'Compare the two shapes before moving the guide to the right.',
    controls:choice('scene','Illusion',{arrows:'Arrowheads',light:'Two windows'})+range('guide','Reveal',0,100,0),
    explanation:'The fins can make the horizontal shafts seem different in length. The guides align their endpoints. In Two windows, a dark surround makes the same grey look lighter. The bridge connects two identical swatches.',
  },
  search:{
    prompt:'Start with “orbit”. Increase the title weight from 1 to 5 and watch the first two results swap.',
    controls:'<label>Search notes<input name="q" type="search" value="orbit" autocomplete="off" maxlength="48"></label>'+range('weight','Title weight',1,8,1)+'<button class="text-link" data-empty>Clear search</button>',
    explanation:'The index lists the notes containing each word. Each distinct query word scores once per occurrence in the body and earns the title weight per occurrence in a heading. Ties keep the original order.',
  },
};

export function PlaygroundShell(id:keyof typeof tools|'pathfinding') {
  if (id==='pathfinding') return routeGrid();
  const tool=tools[id], animated=['sorting','particles','shader'].includes(id);
  return `<section data-demo="${id}" class="playground" aria-label="Interactive experiment">
    <p class="instructions">${tool.prompt}</p>
    <div class="tile" data-static>${labCovers[id]}</div>
    <noscript>Enable JavaScript to try the controls.</noscript>
    <div data-live hidden>
      ${id==='search'?'':`<canvas width="600" height="330" role="img" aria-label="${tool.prompt}" ${id==='particles'?'tabindex="0"':''}></canvas>`}
      <p class="readout" data-result></p>
      <div class="variables">${tool.controls}</div>
      <div class="route-tools">${animated?'<button data-tool="play">Play</button><button data-tool="step">Step</button>':''}
        <button data-tool="reset">Reset</button><a data-preset>Link to preset ↗</a></div>
      ${id==='search'?'<div class="matches" aria-live="polite"></div>':''}
    </div>
    <p class="principle">${tool.explanation}</p>
  </section>`;
}
