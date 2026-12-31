const row=(n:number,draw:(i:number)=>string)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const paints=['#cf5d47','#accad0','#fabd61','#4a7990','#efead1','#c28773','#4d596f'];
function books(x:number,y:number,n:number) {
  return row(n,i=>{
    const h=52+(i*7)%25;
    return `<g transform="translate(${x+i*18} ${y-h})"><rect width="17" height="${h}" rx="2" fill="${paints[i%7]}"/><path stroke="#fff1ce" opacity=".65" stroke-width="3" d="M3 8h11M3 ${h-7}h11"/></g>`;
  });
}
const leaves=row(12,i=>`<path d="M0 0Q-18-33 0-57Q18-36 0 0" transform="rotate(${i*16-88}) scale(${.62+(i%3)*.24})" fill="${['#296461','#4c906e','#7eaf78'][i%3]}"/>`);
const plant=`<g id="foliage">${leaves}<path d="M-29-9h58L20 34h-40Z" fill="#c76549"/><path d="M-32-11h64V0h-64Z" fill="#ffb17e"/></g>`;
const cat=`<g id="sill-cat" fill="#273146"><path d="M-54 0v-12h6v-10h9v-7h35v-20h7v6h6v5h17v-5h6v-6h6v40h-6v9Z"/>
  <path d="M-45-5h-25q-17 0-17 21v22" fill="none" stroke="#273146" stroke-width="9" stroke-linecap="round"/>
  <path d="M6-24h7m9 0h7" stroke="#ffdb91" stroke-width="3"/></g>`;

// Coordinates share the same 1100 × 660 viewBox in both lighting schemes.
export function roomArt() {
  return `<svg class="studio-art" viewBox="0 0 1100 660" role="img" aria-labelledby="studio-title studio-description" xmlns="http://www.w3.org/2000/svg">
    <title id="studio-title">The window seat</title>
    <desc id="studio-description">A cat naps in a seaside studio. A blue desk faces a board of postcards. Books, a handheld game and a camera sit on the shelves.</desc>
    <defs>
      <linearGradient id="outside" x2="0" y2="1"><stop stop-color="var(--zenith)"/><stop offset="1" stop-color="var(--horizon)"/></linearGradient>
      <linearGradient id="timber" x2="0" y2="1"><stop stop-color="#c07654"/><stop offset="1" stop-color="#884b42"/></linearGradient>
      <radialGradient id="lamp-glow"><stop stop-color="#ffe692" stop-opacity=".86"/><stop offset="1" stop-color="#ffd76f" stop-opacity="0"/></radialGradient>
      <pattern id="planks" width="260" height="32" patternUnits="userSpaceOnUse" patternTransform="skewX(-32)"><path d="M0 0H260V32" stroke="#733f42" stroke-width="3" fill="none" opacity=".32"/></pattern>
      ${plant}${cat}
    </defs>
    <rect width="1100" height="660" fill="var(--plaster)"/>
    <path fill="var(--trim)" d="M0 492h1100v28H0z"/>
    <path fill="var(--wood)" d="M0 520h1100v140H0z"/><path fill="url(#planks)" d="M0 520h1100v140H0z"/>
    <path fill="#743e4a" opacity=".13" d="M0 0h1100v19H0zM74 83h335v293H74zM841 91h228v458H841zM470 64h219v121H470z"/>
    <g class="sunlight" fill="#fff0a1" opacity=".42"><path d="M199 114 938 520H630L85 221Z"/><path d="M47 279 576 520H387L39 357Z"/><path d="m630 520 373 140H648L390 520Z"/></g>
    <ellipse cx="583" cy="574" rx="329" ry="61" fill="#724048" opacity=".33"/>
    <ellipse cx="561" cy="570" rx="324" ry="60" fill="#427682"/>
    <ellipse cx="561" cy="570" rx="300" ry="50" fill="none" stroke="#e0b679" stroke-width="5" stroke-dasharray="12 6"/>
    <ellipse cx="561" cy="570" rx="268" ry="40" fill="none" stroke="#93b4a4" stroke-width="3"/>
    <rect x="53" y="56" width="329" height="293" rx="5" fill="#8a5145"/>
    <rect x="66" y="69" width="303" height="265" fill="url(#outside)"/>
    <circle cx="286" cy="138" r="34" fill="#fff4b8"/><circle class="moon-mask" cx="297" cy="127" r="29" fill="var(--zenith)"/>
    <g class="stars" fill="#fff6c0">${row(17,i=>`<circle cx="${90+i*83%265}" cy="${79+i*37%107}" r="${1+i%3}"/>`)}</g>
    <path d="M66 219h303v115H66Z" fill="var(--water)"/>
    <path d="M66 229h77m13 5h32m75-3h68m-92 10h62m-37 11h44m-48 11h22m-96 21h53m-85 13h31" stroke="#ffefb9" opacity=".7" stroke-width="4"/>
    <path d="M66 173h40v19h25v12h22v10h24v15H66z" fill="#568994"/><path d="M66 196h30v19h22v10h22v7H66zM369 199h-21v19h-28v8h49Z" fill="#346374"/>
    <path d="M173 258h22l-5 6h-13zM184 234v21h-13z" fill="#fff3ce"/>
    <path fill="none" stroke="#2c5369" stroke-width="3" d="M129 137q9-2 13 5 5-9 13-9m10-19q7-1 10 5 5-7 11-7"/>
    <path fill="#ffe4b4" d="M62 63h310v10H62zM62 73h9v261h-9zM211 69h12v265h-12zM68 182h300v10H68zM359 69h10v265h-10z"/>
    <path d="M210 70v265m13-265v265M70 192h290" stroke="#a36152" stroke-width="3"/>
    <rect x="36" y="329" width="361" height="23" rx="4" fill="url(#timber)"/>
    <path d="M36 330h360" stroke="#ffce91" stroke-width="7"/>
    <path d="M19 44h396" stroke="#663f44" stroke-linecap="round" stroke-width="10"/>
    <path fill="#318389" d="M27 47h99q-1 99-57 174l37 156q-55 17-89-1Z"/>
    <path d="M60 53 42 221l16 158m35-325L55 221l34 153" stroke="#80b09c" opacity=".65" stroke-width="9" fill="none"/>
    <path d="m19 211 55-3 1 16-56 5z" fill="#edaf54"/>
    <use href="#sill-cat" x="190" y="327"/><use href="#foliage" x="324" y="294"/>
    <g class="room-objects">
      <rect x="445" y="40" width="225" height="126" rx="5" fill="#8a4e41"/><rect x="453" y="48" width="209" height="110" fill="#c08360"/>
      <path d="M457 69Q554 119 657 68" fill="none" stroke="#573d46" stroke-width="3"/>
      <g transform="translate(468 66) rotate(-8)"><rect width="57" height="72" fill="#fff1cb"/><path d="M6 6h45v51H6z" fill="#709fba"/><circle cx="38" cy="20" r="8" fill="#ffe58f"/><path d="m6 49 22-23 23 22v9H6z" fill="#345a66"/></g>
      <path d="m543 81 47 6-6 49-48-6z" fill="#fbd362"/><path d="m548 100 29 4m-31 6 21 3" stroke="#a55e39" stroke-width="3"/>
      <g transform="translate(606 60) rotate(7)"><rect width="42" height="58" fill="#fff0d9"/><path d="M5 6h32v36H5z" fill="#465d82"/><path d="m7 31 13-11 9 8 8-7v21H7" fill="#d97861"/></g>
      <path d="M486 58h19v10h-19zM617 56h15v11h-15z" fill="#e7b785"/>
      <g transform="translate(738 104)"><circle r="48" fill="#663943"/><circle r="40" fill="#ffe7bd"/><path d="M0-25V0L22 10" stroke="#293951" stroke-width="6" fill="none" stroke-linecap="round"/><circle r="5" fill="#df6749"/></g>
      <path d="M737 204v29" stroke="#8a5145" stroke-width="15" stroke-linecap="round"/>
      <path d="M696 271v-15a41 41 0 0 1 82 0v15" stroke="#243450" stroke-width="14" fill="none"/>
      <path d="M692 250h18v42h-18zm72 0h18v42h-18z" fill="#243450" stroke="#243450" stroke-width="12" stroke-linejoin="round"/>
      <path d="M684 256v24m106-24v24" stroke="#f39756" stroke-width="10" stroke-linecap="round"/>
      <path d="M849 69h202v475H849z" fill="url(#timber)"/><rect x="864" y="84" width="172" height="431" fill="#583844"/>
      ${books(872,177,7)}
      <path d="m999 120 16-4 15 57-16 4z" fill="#e7c98f"/>
      ${books(873,273,4)}<use href="#foliage" transform="translate(987 246) scale(.8)"/>
      <g transform="translate(882 309)"><rect width="140" height="62" rx="13" fill="#292f48"/><rect x="26" y="6" width="88" height="50" rx="4" fill="#83cbbe"/>
        <path d="M0 12q0-12 12-12h12v62H12Q0 62 0 50Z" fill="#ed7256"/><path d="M116 0h12q12 0 12 12v38q0 12-12 12h-12Z" fill="#5d98d6"/>
        <path fill="#27344d" d="M4 27h16v5H4zM10 22h5v15h-5zM124 35h6v6h-6zM131 26h6v6h-6zM41 38h35V26h18v12h6v7H41z"/><circle cx="55" cy="20" r="8" fill="#ffef99"/></g>
      <path fill="#9781aa" d="M870 491h47v15h-47zM992 488h39v18h-39z"/><path fill="#df936a" d="M870 474h33v16h-33zM1001 469h30v18h-30z"/>
      <g transform="translate(899 431)"><path fill="#223348" d="M0 10h25L34 0h39l10 10h22v65H0z"/><path d="M0 15h105v17H0z" fill="#d4c6ab"/><circle cx="55" cy="44" r="30" fill="#182c45" stroke="#f2c287" stroke-width="5"/><circle cx="55" cy="44" r="17" fill="#477589"/><circle cx="49" cy="37" r="6" fill="#b6e3d7"/></g>
      ${[69,178,273,372,507].map(y=>`<path d="M845 ${y}h210v11H845z" fill="#db9261"/>`).join('')}
      <use href="#foliage" transform="translate(932 48) scale(.63)"/>
      <path fill="#543848" d="M294 426h28v131h-28zM765 426h28v131h-28z"/>
      <path fill="#945047" d="M643 425h137v115H643z"/><path fill="#d58955" d="M648 434h126v42H648zM648 482h126v52H648z"/>
      <path d="M700 452h22m-22 48h22" stroke="#613d43" stroke-width="7" stroke-linecap="round"/>
      <path d="M261 439v-24l44-44h462l52 44v24Z" fill="#95554b"/><path d="M261 415l44-44h462l52 44Z" fill="#f0b477"/>
      <path d="M268 416h546" stroke="#ffda91" stroke-width="5"/>
      <path d="M480 380h141l-23-15h-96z" fill="#384154"/><path d="M530 344h44v29h-44z" fill="#535468"/>
      <rect x="431" y="202" width="242" height="152" rx="11" fill="#29344b"/>
      <rect x="443" y="214" width="218" height="121" rx="4" fill="#325573"/>
      <path d="M446 309h35v-23h26v-29h31v26h30v-12h27v19h21v-11h42v56H446z" fill="#497d91"/>
      <path d="M444 320h48v-13h32v15h32v-20h56v12h48v21H444z" fill="#213e5f"/>
      <circle cx="602" cy="244" r="17" fill="#ffbe70"/>
      <path d="M454 226h39m-39 9h28m-28 9h8" stroke="#98ddc6" stroke-width="4"/>
      <path d="M475 406 486 385h129l14 21Z" fill="#fff0ca" stroke="#634950" stroke-width="3" stroke-linejoin="round"/>
      ${row(12,i=>`<path d="M${490+i*10} 389v6" stroke="#64758a" stroke-width="6"/>`)}
      <ellipse cx="657" cy="399" rx="17" ry="8" fill="#e2e4cf"/>
      <path d="M718 348h39v43h-39z" fill="#397a86"/><path d="M757 356q26 10 0 26" stroke="#397a86" fill="none" stroke-width="6"/>
      <path d="M725 354v30" stroke="#a6c9ac" stroke-width="6"/>
      <path d="M326 381 295 301l50-41" stroke="#34495b" stroke-width="10" fill="none"/>
      <path d="M302 383h63" stroke="#365468" stroke-width="12" stroke-linecap="round"/>
      <path d="M342 249q28-19 41 8l13 21-59 24-4-25Z" fill="#e07936"/><ellipse cx="368" cy="288" rx="31" ry="7" transform="rotate(-22 368 288)" fill="#fff5b6"/>
      <path d="M0 530h80v26H0zM173 533h35v21h-35z" fill="#79444c"/>
      <path d="M0 420h155q37 0 37 42v76H0z" fill="#4b7292"/><path d="M0 430h162v35H0z" fill="#e5baa1"/>
      <path d="M0 395h104q35 0 35 30H0Z" fill="#ffdfae"/><path d="M0 439h112v105H0Z" fill="#567e9b"/>
      ${row(4,i=>`<path d="M0 ${460+i*19}h111" stroke="#86abb3" stroke-width="6"/>`)}
      <path d="M445 570h164m-82 0v-84" fill="none" stroke="#263848" stroke-width="13" stroke-linecap="round"/>
      <circle cx="447" cy="580" r="10" fill="#24374f"/><circle cx="607" cy="580" r="10" fill="#24374f"/>
      <rect x="437" y="490" width="178" height="32" rx="16" fill="#274b5d"/>
      <rect x="439" y="430" width="176" height="72" rx="24" fill="#315d6c"/><rect x="445" y="429" width="164" height="61" rx="20" fill="#4a8581"/>
      <path d="M464 446h124" stroke="#80b29a" stroke-width="4" stroke-linecap="round"/>
    </g>
    <g class="night-glow"><ellipse cx="404" cy="358" rx="176" ry="152" fill="url(#lamp-glow)"/><path fill="#ffe5a5" opacity=".3" d="m340 298 53-21 110 113-151 12Z"/></g>
    <rect class="blackout" width="1100" height="660" fill="#142139" opacity="0"/>
    <g class="prank-cat" transform="translate(180 302) scale(1.7)">
      <circle r="83" fill="#ffd875"/>
      <use href="#sill-cat" x="8" y="22"/>
      <path fill="none" stroke="#283348" stroke-width="5" d="M-27-48h18l-18 16h18M1-70h24L1-49h24"/>
    </g>
  </svg>`;
}
