// Paint the view once at build time. Each palette entry becomes one SVG path,
// so switching the light only changes CSS colours and never starts a render loop.
export function coast() {
  const width = 240, height = 184;
  const pixels = Array.from({ length: height }, () => new Uint8Array(width));
  let seed = 524;
  const random = () => {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    return seed / 4294967296;
  };
  const roll = (n: number) => Math.floor(random() * n);
  function rect(x: number, y: number, w: number, h: number, c: number) {
    for (let j = Math.max(0, y); j < Math.min(height, y+h); j++)
      pixels[j]!.fill(c, Math.max(0, x), Math.max(0, x+w));
  }
  function line(x: number, y: number, a: number, b: number, c: number, size = 1) {
    const n = Math.max(1, Math.abs(a-x), Math.abs(b-y));
    for (let i = 0; i <= n; i++) {
      rect(Math.round(x+(a-x)*i/n), Math.round(y+(b-y)*i/n), size, size, c);
    }
  }
  function oval(x: number, y: number, rx: number, ry: number, c: number) {
    for (let j = -ry; j <= ry; j++) {
      const span = Math.round(rx * Math.sqrt(1 - j*j/(ry*ry)));
      rect(x-span, y+j, span*2+1, 1, c);
    }
  }

  // Sky, scattered glints, and sun.
  for (let y = 0; y < 106; y++) {
    rect(0, y, width, 1, Math.floor(y/18));
    if (y%18 < 3 && y>17) {
      for (let i = 0; i<10; i++) rect(roll(width), y, 2+roll(14), 1, Math.floor(y/18)-1);
    }
  }
  for (let i = 0; i<52; i++) rect(roll(width), roll(75), 1, 1, 6);
  oval(134, 59, 13, 13, 7);
  function cloud(x: number, y: number, scale: number) {
    const s = (v: number) => Math.round(scale*v);
    const lobes = [[1,4,7],[8,9,9],[17,9,7],[21,16,9],[28,21,10],[36,25,11],
      [43,22,10],[51,15,10],[56,8,8],[64,9,7],[71,4,5]] as const;
    for (const [a,b,r] of lobes) oval(x+s(a), y-s(b), s(r), s(r), 8);
    rect(x+s(6),y-s(14),s(50),s(15),8);
    for (const [a,b,r] of lobes) {
      oval(x+s(a+4),y-s(b-5),s(r),s(r-1),9);
      oval(x+s(a+6),y-s(b-8),s(r),s(r-2),10);
    }
    for (let i=0; i<44; i++) {
      rect(x+s(roll(100)-14), y+s(roll(9)-1), s(roll(14)+1), 1, roll(3) ? 8 : 9);
    }
  }
  cloud(40,72,0.67);
  cloud(-33,66,1.15);
  cloud(157,71,1.5);
  cloud(176,47,1.04);
  cloud(80,91,0.54);
  for (let i=0;i<44;i++) rect(roll(width),80+roll(13),2+roll(21),1, roll(2)?8:9);

  // Far ridges, a headland dotted with white houses, and the harbour.
  function ridge(base: number, amp: number, scale: number, offset: number, color: number) {
    for (let x=0; x<width; x++) {
      const y = Math.round(base+amp*(Math.sin(x/scale+offset)+0.24*Math.cos(x/8)+0.13*Math.sin(x/4))+random());
      rect(x,y,1,107-y,color);
    }
  }
  ridge(99,6,36,4,11);
  ridge(104,5,28,3,12);
  for (let y=103; y<height; y++) {
    rect(0,y,width,1,y<111 ? 13 : y<123 ? 14 : y<141 ? 15 : 16);
    for(let i=0;i<13;i++) {
      const x=roll(width);
      rect(x,y,roll(6)+1,1,Math.abs(x-134)<6+(y-103)*0.45 && roll(3) ? 7 : roll(3)?17:13);
    }
  }
  for (let x=0;x<101;x++) {
    const y = Math.round(78+0.34*x+Math.sin(x/6)*1.5+Math.sin(x/12)*2+random()*1.3);
    rect(x,y,1,111-y,18);
    if (x<77) rect(x,y+5+roll(4),1,112-y-6,19);
  }
  for (let i=0;i<40;i++) {
    const x=roll(69), y=92+Math.round(0.22*x)+roll(9);
    if (y>107) continue;
    rect(x,y,4,4,9); rect(x,y,2,4,8);
    rect(x-1,y,6,1,roll(3)?12:20); rect(x+1,y+2,1,2,12);
  }
  rect(0,111,107,2,12); rect(0,111,109,1,9);
  rect(94,97,4,14,8); rect(97,97,1,14,9); rect(93,98,6,2,20);
  rect(94,102,4,2,20); rect(95,95,2,3,19);
  for(let i=0;i<20;i++) rect(roll(98),113+roll(6),1+roll(6),1,18);

  // Keep the sails and gulls independent of the background so they can move.
  const boats = [[162,122,1],[116,112,0.52]].map(([x,y,scale]) =>
    `<g transform="translate(${x} ${y}) scale(${scale})"><g class="boat">
      <path fill="var(--p12)" d="M0 0v-14h1V0z"/>
      <path fill="var(--p8)" d="M0-13v12h-7v-2h2v-3h2v-3h2v-4zM-3 1h6v1h-6z"/>
      <path fill="var(--p9)" d="M1-11v10h5v-2H5v-3H3v-5z"/>
      <path fill="var(--p19)" d="M-7 0h14v1H-7z"/>
    </g></g>`).join('');
  const birds = [[87,43],[101,51],[77,54]].map(([x,y]) =>
    `<g transform="translate(${x} ${y})"><path class="gull" d="M-4-2h2v1h2v1h1v-1h1v-1h1v-1h2" fill="none" stroke="var(--p21)" /></g>`).join('');
  const glitter = Array.from({ length: 26 }, (_, i) =>
    `<path class="glint" fill="var(--p7)" d="M${60+i*31%121} ${115+i*13%27}h${2+i%5}v1h-${2+i%5}z"/>`).join('');

  // Power lines and weathered timber on the seafront.
  for (let k=0;k<3;k++) {
    const start=[-20,-15,2][k]!, end=[17,21,36][k]!;
    for(let x=0;x<width;x++) {
      const u=x/210;
      const y=Math.round(start*(1-u)+end*u+u*(1-u)*(64+k*7));
      rect(x,y,1,1,21);
    }
  }
  rect(207,10,5,156,22);rect(207,10,1,155,23);rect(211,10,2,156,21);
  rect(196,21,29,2,21);rect(200,36,19,2,21);
  for(const x of [198,204,216,221]) {
    rect(x,17,2,4,21);rect(x-1,18,4,1,22);
    line(x,17,238,7,21);
  }
  line(198,23,209,33,21);line(222,23,211,34,21);
  rect(202,42,6,14,21);rect(202,43,4,11,23);rect(204,43,2,11,22);
  rect(210,50,7,2,21);rect(213,49,4,4,21);
  for(let i=0;i<8;i++) rect(206,63+i*12,8,1,21);

  rect(0,145,240,4,21);rect(0,145,240,1,23);rect(0,152,240,2,21);
  for(let x=5;x<240;x+=32) {
    rect(x,143,4,30,21);rect(x,143,4,1,23);rect(x,144,1,21,22);
  }
  rect(0,165,width,19,22);rect(0,165,width,5,24);rect(0,170,width,2,21);
  for(let x=12;x<width;x+=32) line(x,165,x-3,169,22);
  for(let i=0;i<80;i++) rect(roll(width),172+roll(12),1+roll(4),1,roll(2)?21:23);

  function leaves(x: number,y: number,r: number) {
    oval(x,y,r, r,25);
    for (let i=0; i<r*6; i++) {
      const dx = roll(r*2+1)-r, dy = roll(r*2+1)-r;
      if(dx*dx+dy*dy>r*r) continue;
      const c=dy < -r*0.45?27:26;
      rect(x+dx,y+dy,2+roll(4),2+roll(3),c);
      if(!roll(3)) rect(x+dx+1,y+dy-1,2,2,c+1);
    }
  }
  for (let i=0;i<14;i++) leaves(roll(53)-5,143+roll(21),6+roll(9));
  for (let i=0;i<16;i++) leaves(196+roll(47),126+roll(45),7+roll(10));
  for (const [x,y,r] of [[4,114,16],[22,130,12],[235,94,23],[223,111,13],[219,128,15],[5,172,22],[32,181,15],[223,178,21],[195,179,10]] as const) leaves(x,y,r);
  for(let i=0;i<100;i++) {
    const x=roll(2) ? roll(47) : 192+roll(48), y=129+roll(52);
    if ((pixels[y]?.[x] ?? 0)<25) continue;
    rect(x,y,2,2,roll(3)?29:8);
  }
  line(0,3,49,16,21,3);line(17,10,28,28,21,2);
  for(const [x,y,r] of [[0,0,24],[4,23,16],[0,41,10],[36,0,18],[25,14,13],[51,7,10],[62,0,9],[34,24,7]] as const) leaves(x,y,r);

  // A cat perched on the wall, watching the sailboat.
  oval(140,167,17,1,22);
  const cat = [
    '  #          # ', '  ##        ## ', '  ###      ### ', '  ####++++#### ',
    '  +########### ', '  +############', ' +#############', ' +#############',
    ' +#############', '  +########### ', '   +#########  ', '    ########   ',
    '    ########   ', '    +#######   ', '    +########  ', '   +#########  ',
    '   +########## ', '   +########## ', '  +############', '  +############',
    ' +#############', ' +#############', ' +#############', '  ############ ',
    '   ########### ',
  ];
  cat.forEach((row,y) => [...row].forEach((p,x) => {
    if (p!==' ') rect(131+x,142+y,1,1,p==='+'?22:30);
  }));

  const paths: string[] = [];
  pixels.forEach((row,y) => {
    for(let x=0;x<width;) {
      const c=row[x]!;
      let end=x+1;
      while (row[end]===c) end++;
      paths[c]=(paths[c] ?? '')+`M${x} ${y}h${end-x}v1H${x}Z`;
      x=end;
    }
  });
  return `<svg viewBox="0 0 ${width} ${height}" aria-hidden="true" shape-rendering="crispEdges">${
    paths.map((path,i)=>`<path fill="var(--p${i})" d="${path}"/>`).join('')
  }${glitter}${boats}<g class="flock">${birds}</g>
    <path class="cat-tail" fill="var(--p30)" d="M144 164h7v1h6v-2h2v-4h3v5h-2v3h-3v1h-7v-1h-6z"/>
  </svg>`;
}
