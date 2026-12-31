// Small, independent cover drawings keep the full interactive scene off listing pages.
const windowSeat = `<svg viewBox="0 0 360 180" aria-hidden="true">
  <defs>
    <g id="mini-coast">
      <path fill="#45265d" opacity=".15" d="M-60-50H60V62H-60z"/>
      <path fill="#fffdf6" d="M-60-55H60V57H-60z"/>
      <path fill="var(--sky)" d="M-54-49H54V39H-54z"/>
      <circle fill="#fff2b6" cx="21" cy="-21" r="12"/>
      <path fill="#fff" opacity=".7" d="M-54-30h14v-4h5v-4h8v4h6v4h9v3h-42zm59 17h26v-2h6v-5h8v4h9v6H5z"/>
      <path fill="var(--ocean)" d="M-54 0H54V39H-54z"/>
      <path fill="none" stroke="#ffeebc" stroke-width="2" d="M15 4h12M9 9h9m4 1h11m-20 4h14m-8 5h10m-14 5h7m-8 5h14M0 18h6m-51 7h16m76-3h7"/>
      <path fill="#273157" d="M-54-10h15v4h6v3h9v4h13v4h-43zm87 48h21V25h-6v-4h-4v5h-5v5h-6z"/>
      <path fill="#fff" d="M-39-17h5V0h-5z"/>
      <path fill="#e85244" d="M-40-19h7v4h-7zm1 8h5v3h-5z"/>
      <path stroke="#283458" stroke-width="1.4" fill="none" d="m-8-21 4 2 4-2m0-6 4 2 4-2"/>
      <path stroke="#b3afac" stroke-width="1.5" d="M-19 48h38"/>
    </g>
  </defs>
  <g transform="translate(99 94)"><use class="left-print" href="#mini-coast" transform="rotate(-13)"/></g>
  <g transform="translate(262 94)"><use class="right-print" href="#mini-coast" transform="rotate(13)"/></g>
  <g transform="translate(180 84)"><use class="center-print" href="#mini-coast"/>
    <path fill="#e7c996" opacity=".82" d="m-24-56 48-10 2 14-47 9z"/>
  </g>
</svg>`;

const pocketRemote = `<svg viewBox="0 0 360 180" aria-hidden="true" stroke-linejoin="round">
  <g transform="translate(206 47) rotate(6 60 43)" stroke="#152e67" stroke-width="3">
    <path d="M53 72h16l4 23h-24z" fill="#8da6ef"/>
    <rect x="36" y="92" width="50" height="5" rx="2" fill="#fff"/>
    <rect width="122" height="80" rx="8" fill="#fffdf5"/>
    <rect x="7" y="7" width="108" height="58" rx="3" fill="#315fcb"/>
    <path d="M55 72h12" stroke-linecap="round"/>
    <g stroke="none" fill="#fffef7">
      <path d="M43 20h5v5h5v5h15v-5h5v-5h5v26h-4v4H47v-4h-4z"/>
      <path class="eyes" fill="#192d67" d="M51 35h4v6h-4zm15 0h4v6h-4z"/>
      <path fill="#ffcb6f" d="M90 15h3v4h4v3h-4v4h-3v-4h-4v-3h4zM27 45h3v4h4v3h-4v4h-3v-4h-4v-3h4z"/>
    </g>
  </g>
  <g transform="translate(52 29) rotate(-13 35 59)" stroke="#152e67" stroke-width="3">
    <rect x="-4" y="4" width="76" height="124" rx="14" fill="#82a2f4"/>
    <rect width="76" height="124" rx="14" fill="#fffef6"/>
    <rect x="9" y="11" width="58" height="45" rx="6" fill="#1e3673"/>
    <path fill="#ffcf72" stroke="none" d="M40 17 24 36h11l-3 15 20-22H40z"/>
    <path fill="#2d4d94" d="M18 69h8v8h8v8h-8v8h-8v-8h-8v-8h8z"/>
    <circle cx="61" cy="75" r="6" fill="#ff7655"/><circle cx="48" cy="86" r="6" fill="#ffb45e"/>
    <path d="M23 107h10m7 0h10" stroke-linecap="round"/>
  </g>
  <g class="signal" stroke="#1f55bb" stroke-width="4" stroke-linecap="round" fill="none">
    <path d="M149 78q9 6 5 16"/><path d="M158 67q20 13 10 35"/><path d="M169 55q30 21 15 52"/>
  </g>
</svg>`;

const portfolio = `<svg viewBox="0 0 360 180" aria-hidden="true" stroke="#1b3973" stroke-linejoin="round">
  <g transform="rotate(-6 177 90)" stroke-width="2.5">
    <rect x="85" y="35" width="190" height="118" rx="9" fill="#7299ef"/>
    <rect x="80" y="29" width="190" height="118" rx="9" fill="#fffdf6"/>
    <path d="M80 50h190"/>
    <path d="M92 40h2m5 0h2m5 0h2" stroke-linecap="round" stroke-width="4"/>
    <path d="M99 72h44m-44 9h37m-37 16h60m-60 7h46" stroke-linecap="round" stroke-width="4"/>
    <rect x="98" y="116" width="35" height="10" rx="5" fill="#315fcb" stroke="none"/>
    <rect x="178" y="64" width="76" height="65" rx="4" fill="#83beff" stroke="none"/>
    <path fill="#ffe2a2" stroke="none" d="M231 72h11v11h-11z"/>
    <path fill="#1b3973" stroke="none" d="M178 115h76v14h-76zm20 0V89h5v5h5v3h12v-4h5v-4h5v26z"/>
    <path stroke="white" stroke-width="4" d="M207 103v5m14-5v5"/>
    <path d="M173 59h86v75h-86z" stroke-dasharray="4 3" fill="none" stroke-width="1.5"/>
    <path d="M170 56h6v6h-6zm86 0h6v6h-6zm-86 75h6v6h-6zm86 0h6v6h-6z" fill="white" stroke-width="1.5"/>
  </g>
  <path fill="#ffaf74" stroke-width="2.5" d="m246 104 40 21-17 3 9 16-9 5-9-17-10 13z"/>
</svg>`;
const pathfinding = `<svg viewBox="0 0 360 180" aria-hidden="true">
  <g transform="rotate(-5 180 90)">
    <path fill="#437769" opacity=".22" d="M71 34h226v126H71z"/>
    <path fill="#fffdf6" stroke="#18453f" stroke-width="2.5" d="M66 27h226v126H66z"/>
    <path stroke="#bfd6ca" fill="none" d="M91 27v126m25-126v126m25-126v126m25-126v126m25-126v126m25-126v126m25-126v126m25-126v126M66 52h226M66 77h226M66 102h226M66 127h226"/>
    <path fill="#27584d" d="M116 28h25v74h-25zm50 49h25v75h-25zm50-49h25v49h-25zm25 74h25v25h-25z"/>
    <path fill="none" stroke="#db6940" stroke-dasharray="1 9" stroke-width="5" stroke-linecap="round" d="M81 91h22v24h51V64h49v25h67"/>
    <path fill="#1b3745" d="M57 72h6v5h7v4h13v-4h6v-5h6v27h-5v5H62v-5h-5z"/>
    <path stroke="white" stroke-width="4" d="M68 88v6m16-6v6"/>
    <path fill="#ffcc78" stroke="#1b3745" stroke-width="2.5" stroke-linejoin="round" d="m253 75 57-26-20 54-15-16-9 8-1-13zM265 82l45-33-35 38"/>
  </g>
</svg>`;

function print(background:string,art:string) {
  return `<svg viewBox="0 0 360 180" aria-hidden="true"><rect x="-300" width="960" height="180" fill="${background}"/>${art}</svg>`;
}
const repeat=(n:number,art:(i:number)=>string)=>Array.from({length:n},(_,i)=>art(i)).join('');
const sorting=print('#ffdfba',repeat(15,i=>{
  const h=18+((i*37)%103);
  return `<rect x="${65+i*16}" y="${151-h}" width="12" height="${h}" rx="3" fill="${i===5||i===6?'#e55d3b':'#333b71'}"/>`;
}));
const particles=print('#202a51',repeat(128,i=>{
  const a=i*2.4,r=5+i*.68;
  return `<circle cx="${(180+Math.sin(a)*r*1.65).toFixed(1)}" cy="${(90+Math.cos(a)*r).toFixed(1)}" r="${i%4*.8+1}" fill="${['#8dcbff','#ffeea1','#f69889'][i%3]}"/>`;
}));
const terrain=print('#99d6df', ['#ffefb2','#b4d587','#68ae7f','#357962','#405e67','#ead1a0'].map((color,i)=>
  `<path transform="translate(180 90) scale(${1-i*.145})" fill="${color}" d="M-124 11Q-107-39-60-44T0-75Q72-84 78-34T127 35Q80 59 59 47T-24 70Q-66 73-57 42T-124 11"/>`).join(''));
const shader=print('#412456',repeat(24,i=>
  `<path d="M-90 ${15*i-98}Q80 ${i*5-150} 173 ${i*6+18}T450 ${i*7+35}" fill="none" stroke="${i%2?'#fd9992':'#ffdc97'}" stroke-width="4"/>`));
const illusions=print('#f6caca','<path d="M110 55h140m-165-20 25 20-25 20m190-40-25 20 25 20M110 125h140m-115-20-25 20 25 20m90-40 25 20-25 20" stroke="#702858" stroke-width="7" fill="none"/>');
const search=print('#c9e1fa','<path stroke="#335697" stroke-width="9" d="M83 54h151M83 88h89M83 122h124"/><circle cx="214" cy="88" r="37" fill="#ffda7c" stroke="#223560" stroke-width="8"/><path d="m241 115 35 36" stroke="#223560" stroke-width="12"/>');
export const labCovers = { sorting, particles, terrain, shader, illusions, search, 'window-seat': windowSeat, 'pocket-remote': pocketRemote, portfolio, pathfinding };
