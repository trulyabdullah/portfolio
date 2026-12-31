export const notes=[
  {title:'Moon journal',body:'A low orbit takes less time than a high orbit.'},
  {title:'Orbit sketch',body:'Draw a curved path around the moon.'},
  {title:'Light study',body:'Draw the moon in pale blue light.'},
  {title:'Sea notes',body:'Moon light breaks across the surface of the sea.'},
];
const tokens=(text:string)=>text.toLowerCase().match(/[\p{L}\p{N}]+/gu)??[];
type Hit={title:number;body:number};
const index=new Map<string,Map<number,Hit>>();
notes.forEach((note,id)=>{
  for (const part of ['title','body'] as const) for (const term of tokens(note[part])) {
    const hits=index.get(term)??new Map<number,Hit>();
    const hit=hits.get(id)??{title:0,body:0};
    hit[part]++;
    hits.set(id,hit);
    index.set(term,hits);
  }
});
export function rank(query:string,weight:number) {
  const terms=[...new Set(tokens(query))];
  const results=new Map<number,{id:number;score:number;parts:string[]}>();
  const postings=terms.map(term=>{
    const hits=index.get(term)??new Map<number,Hit>();
    for (const [id,hit] of hits) {
      const result=results.get(id)??{id,score:0,parts:[]};
      result.score+=hit.title*weight+hit.body;
      result.parts.push(`${term} · ${hit.title} title × ${weight} + ${hit.body} body`);
      results.set(id,result);
    }
    return term+' → '+([...hits.keys()].map(id=>'#'+(id+1)).join(', ')||'∅');
  });
  return {terms,postings,results:[...results.values()].sort((a,b)=>b.score-a.score||a.id-b.id)};
}
