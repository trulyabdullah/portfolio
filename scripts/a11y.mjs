import AxeBuilder from '@axe-core/playwright';
import { chromium } from 'playwright';
import { existsSync, readdirSync } from 'node:fs';
import { candidate } from './candidate.mjs';
const installed=existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe');
const browser=await chromium.launch({channel:installed?'chrome':undefined});
let server;
let failures=0;
try {
  if (process.argv.includes('--candidate')) server=await candidate();
  const context=await browser.newContext({baseURL:server?.url??'http://localhost:8787',reducedMotion:'reduce',colorScheme:'light'});
  const page=await context.newPage();
  const paths=server?readdirSync('.wrangler/rc/production/dist',{recursive:true})
    .filter(name=>name.endsWith('.html'))
    .map(name=>name==='404.html'?'/not-a-page/':'/'+name.replaceAll('\\','/').replace(/index\.html$/,'')):process.argv.slice(2);
  for(const path of paths.length?paths:['/','/projects/','/about/','/hire/','/room/','/lab/','/lab/terrain/','/lab/pathfinding/','/lab/pocket-remote/','/guestbook/','/community/','/privacy/','/search/','/not-a-page/']){
    const response=await page.goto(path);
    if(response.status()!==(path==='/not-a-page/'?404:200)) throw Error('Unexpected status '+path);
    await page.waitForSelector('#find',{state:'attached'});
    await page.evaluate(()=>document.fonts.ready);
    const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    const issues=scan.violations.filter(v=>v.impact==='serious'||v.impact==='critical');
    failures+=issues.length;
    console.log(path,issues.length?issues.map(v=>[v.id,v.nodes.length,v.nodes[0].target.join(' '),v.nodes[0].failureSummary.slice(-145)]):'pass');
  }
} finally {await browser.close();await server?.stop();}
if(failures) process.exitCode=1;
