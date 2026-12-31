import { shell } from './shell.ts';
import { notes,rank } from './rank.ts';

export function mount(container:HTMLElement,options:URLSearchParams) {
  const ui=shell(container,options),matches=ui.get('.matches');
  ui.change=()=>{
    const {terms,postings,results}=rank(ui.value('q'),ui.number('weight'));
    ui.result.textContent=postings.join(' / ')||'Enter a word to look it up.';
    matches.replaceChildren();
    function highlighted(tag:string,text:string) {
      const node=document.createElement(tag);
      for (const word of text.split(/([\p{L}\p{N}]+)/u)) {
        if (!terms.includes(word.toLowerCase())) node.append(word);
        else {
          const mark=document.createElement('mark');
          mark.textContent=word;
          node.append(mark);
        }
      }
      return node;
    }
    if (terms.length && !results.length) matches.textContent='No results. Try “moon” or “light”.';
    for (const {id,score,parts} of results) {
      const article=document.createElement('article'),note=notes[id]!;
      const detail=document.createElement('small');
      detail.textContent=parts.join(' + ')+' = '+score;
      article.append(highlighted('h3','#'+(id+1)+' '+note.title),highlighted('p',note.body),detail);
      matches.append(article);
    }
  };
  ui.get('[data-empty]').addEventListener('click',()=>{
    ui.field('q').value='';
    ui.field('q').dispatchEvent(new Event('input'));
    ui.field('q').focus();
  },{signal:ui.signal});
  return ui.run();
}
