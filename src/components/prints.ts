// Drawn in landscape coordinates. The same scenes appear in the album and the desk display.
export type Scene = 'sea'|'city'|'train'|'pines';
const hills = `<path fill="#ffe5bf" d="M0 175 91 119l60 32 99-84 95 79 73-31 108 50 82-58 92 59V300H0z"/>
<path fill="#ef9279" d="M0 138 93 193l78-38 64 20 91-54 141 68 68-50 124 63 41-23V350H0z"/>
<path fill="#9e5370" d="m0 238 178-56 181 79 181-72 160 37v214H0z"/>`;

function city() {
  return Array.from({length:13},(_,i)=>{
    const height=95+(i*103)%190;
    const windows=Array.from({length:Math.floor(height/20)-1},(_,j)=>
      [9,25,41].map(x=>(i*2+j+x)%7<3?`<rect x="${x}" y="${j*20+12}" width="8" height="11"/>`:'').join('')).join('');
    return `<g transform="translate(${i*55-5} ${440-height})"><rect width="57" height="${height}" fill="${i%2?'#18265d':'#33438b'}"/>
    <path d="M8 0v-8h15V0m22 0v-33" stroke="#232c66" stroke-width="3" fill="#18265d"/><g fill="#ffc979">${windows}</g></g>`;
  }).join('');
}
function trees() {
  return [0,1].map(row=>Array.from({length:19},(_,i)=>{
    const s=0.42+(i*37%65)/100;
    return `<path transform="translate(${i*41-13} ${row?460:395}) scale(${s})" fill="${row?'#103340':'#235e61'}"
      d="M-55 0 -20-76h-21l35-84h-15l21-86 29 86H9l37 84H25L55 0Z"/>`;
  }).join('')).join('');
}
const art = {
  sea:`<rect width="700" height="440" fill="#75c4f7"/><circle cx="484" cy="132" r="70" fill="#fff5cc"/>
    <path fill="#fff9ec" d="M0 176Q89 60 180 137q62-153 144 14 42-28 119 25zm450 4q40-52 94-36 81-110 156-36v72z"/>
    <path fill="#427eb7" d="m0 162 198 31 173 57 199-25 130-40v255H0z"/><path fill="#277db6" d="M0 243h700v197H0z"/>
    <path fill="#45b5d1" d="M0 243h700v20L0 387z"/>
    <path stroke="#fff2c2" stroke-width="5" d="M371 258h174m-143 22h113m-75 27h55m13 34h55m-96 34h52m74 13h61M306 279h47"/>
    <path d="M0 205 120 169l96 45 90 131 66 33H0Z" fill="#264359"/>
    <path d="M0 247q73-136 199-60l71 80-106-32-77 64-87 9z" fill="#498671"/>
    <path d="m144 190 11-108h29l12 108z" fill="#fff6e7"/><path d="M146 94V68l24-22 23 22v26zm4 30h39l3 24h-45z" fill="#e55641"/>
    <path d="M154 72h31v16h-31z" fill="#ffe395"/><path d="M55 112q16-2 22 8 6-10 22-8m206-28q13-2 19 6 4-9 21-8" fill="none" stroke="#233763" stroke-width="4"/>
    <path fill="#fff8e3" d="m355 319 40-74v74zm47 0v-46l23 46zm174 25 27-64v64zm35 0v-38l21 38z"/>
    <path fill="#193757" d="M350 325h78l-13 12h-52zm220 27h70l-15 10h-44zM0 315l103-33 93 6 82 54 168 98H0z"/>`,
  city:`<rect width="700" height="440" fill="#435abe"/><circle cx="477" cy="104" r="58" fill="#ffe4aa"/>
    <circle cx="455" cy="84" r="51" fill="#435abe"/>
    ${Array.from({length:58},(_,i)=>`<circle fill="#fff" cx="${i*197%700}" cy="${i*113%227}" r="${i%3+0.6}"/>`).join('')}
    <path d="M0 284 85 191l69 23 105-35 171 64 112-54 158 65v186H0z" fill="#6475cc"/>${city()}
    <path d="M0 38Q285 236 700 64M0 68Q450 217 700 81" fill="none" stroke="#172043" stroke-width="4"/>`,
  train:`<rect width="700" height="440" fill="#ffb196"/><circle cx="274" cy="112" r="79" fill="#ffe4a6"/>${hills}
    <path fill="#422d54" d="M0 273h700v14H0zm35 0h33v167H35zm195 0h33v167h-33zm195 0h33v167h-33zm195 0h33v167h-33z"/>
    ${[0,1,2].map(i=>`<g transform="translate(${75+154*i} 210)"><rect width="151" height="58" rx="10" fill="#ffc155"/>
      <path d="M0 41h151v8H0z" fill="#ff7838"/><path d="M12 10h23v21H12zm35 0h23v21H47zm35 0h23v21H82zm35 0h23v21h-23z" fill="#4a3a6e"/>
      <path d="M12 58h38m58 0h35" stroke="#2e2240" stroke-width="10"/></g>`).join('')}
    <path d="M0 300q200 119 376 59 122-63 324-48v129H0z" fill="#4c2a51"/>`,
  pines:`<rect width="700" height="440" fill="#addec4"/><circle cx="350" cy="114" r="71" fill="#fff2c5"/>
    ${hills.replace('#ffe5bf','#87b79d').replace('#ef9279','#549589').replace('#9e5370','#397678')}${trees()}`,
};
export const print = (scene:Scene,alt:string) =>
  `<svg class="art" role="img" aria-label="${alt}" viewBox="0 0 700 440" xmlns="http://www.w3.org/2000/svg">${art[scene]}</svg>`;

export const desk = `<svg viewBox="0 0 560 340" class="desk" role="img" aria-label="Illustrated setup with a laptop on a stand, a lamp and a notebook">
  <rect width="560" height="340" rx="20" fill="#cadbff"/>
  <circle cx="123" cy="152" r="86" fill="#ffeabc"/>
  <g stroke="#1a335b" stroke-width="6" stroke-linejoin="round">
    <path d="M0 270h560v70H0" stroke="none" fill="#93aedd"/>
    <path d="M71 268h64m-34-3L65 135l62-50 27 28" fill="none"/>
    <path d="M119 142q8-57 51-42l17 37z" fill="#f88348"/>
    <path d="m280 263 22-69h20l24 69z" fill="#617ab6"/>
    <rect x="191" y="65" width="240" height="150" fill="#1a335b" rx="10"/>
    <path d="M175 213h273v8H175z" fill="#fff"/>
    <path d="M40 270h480" fill="none"/>
    <path d="M169 275h93l28 29H187z" fill="#fffdf3"/>
  </g>
  <svg x="200" y="73" width="222" height="134" viewBox="0 0 700 440">${art.sea}</svg>
  <g fill="#1a335b" font-family="monospace" font-size="14" text-anchor="middle">
    <text x="98" y="42">Desk lamp</text><text x="309" y="42">Laptop</text><text x="404" y="253">Stand</text>
  </g>
</svg>`;
