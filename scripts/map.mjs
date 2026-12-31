// Rebuild with node scripts/map.mjs path/to/ne_50m_admin_0_countries.geojson
// Natural Earth 5.1.2, 1:50m, public domain. No network access at runtime.
import { readFileSync, writeFileSync } from 'node:fs';
const {features} = JSON.parse(readFileSync(process.argv[2],'utf8'));
function simplify(points) {
  const [x,y] = points[0], [a,b] = points.at(-1);
  const u = a-x, v = b-y;
  let farthest = 0.72, split = 0;
  for(let i=1;i<points.length-1;i++){
    const [px,py] = points[i];
    const t = Math.max(0,Math.min(1,((px-x)*u+(py-y)*v)/(u*u+v*v||1)));
    const distance = Math.hypot(px-x-t*u,py-y-t*v);
    if(distance>farthest) { farthest=distance; split=i; }
  }
  return split ? [...simplify(points.slice(0,split+1)).slice(0,-1),...simplify(points.slice(split))] : [[x,y],[a,b]];
}
const project = ([lon,lat]) => [Math.round(3*(180+lon)),Math.round(3*(90-lat))];
const shapes = [];
for(const {properties:p,geometry:g} of features) {
  const code = p.ISO_A2_EH;
  const polygons = g.type==='Polygon' ? [g.coordinates] : g.coordinates;
  const parts = polygons.flatMap(poly=>poly.map(ring=>simplify(ring.map(project))))
    .filter(path=>path.length>3).map(path=>'M'+path.slice(0,-1).join('L')+'Z');
  if (parts.length) shapes.push(`<path data-country="${code}" d="${parts.join('')}"/>`);
  else {
    const [x,y]=project(polygons[0][0][0]);
    shapes.push(`<circle data-country="${code}" cx="${x}" cy="${y}" r="1"/>`);
  }
}
writeFileSync('src/components/world.svg',`<svg viewBox="0 0 1080 540" aria-hidden="true" class="world" fill-rule="evenodd">
${shapes.join('\n')}
</svg>\n`);
