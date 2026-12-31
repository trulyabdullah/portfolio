import lighthouse from 'lighthouse';
import {chromium} from 'playwright';
import {existsSync,writeFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {gzipSync} from 'node:zlib';
import {candidate} from './candidate.mjs';

const median=values=>[...values].sort((a,b)=>a-b)[1];
const server=await candidate();
const directory='.wrangler/rc/production';
const result={};
let browser;
try {
  const socket=createServer();
  await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve));
  const port=socket.address().port;
  await new Promise(resolve=>socket.close(resolve));
  const installed=existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe');
  browser=await chromium.launch({channel:installed?'chrome':undefined,args:[
    '--remote-debugging-address=127.0.0.1','--remote-debugging-port='+port,'--disable-background-networking',
  ]});
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true});
  const scripts=[];
  page.on('response',r=>{if(r.request().resourceType()==='script') scripts.push(r.body().then(data=>gzipSync(data).length));});
  const home=await page.goto(server.url+'/',{waitUntil:'networkidle'});
  if(home.status()!==200) throw Error('No homepage');
  const gzipJS=(await Promise.all(scripts)).reduce((s,n)=>s+n,0);
  result.homepageJS=gzipJS;
  console.log('Initial homepage JavaScript gzip bytes',gzipJS);
  await page.close();
  for (const path of ['/','/hire/','/projects/portfolio/']){
    const runs=[];
    for (let i=0;i<3;i++) {
      const {lhr}=await lighthouse(server.url+path,{
        port,hostname:'127.0.0.1',onlyCategories:['performance'],output:'json',logLevel:'error',
        formFactor:'mobile',maxWaitForLoad:30000,
      });
      if(lhr.runtimeError || lhr.categories.performance.score===null) throw Error(lhr.runtimeError?.code||'Incomplete audit');
      const value=id=>lhr.audits[id].numericValue;
      runs.push({score:Math.round(lhr.categories.performance.score*100),bytes:value('total-byte-weight'),
        LCP_ms:Math.round(value('largest-contentful-paint')),CLS:Number(value('cumulative-layout-shift').toFixed(4))});
      console.log(path,i+1,runs.at(-1));
    }
    result[path]={runs,median:median(runs.map(r=>r.score))};
    writeFileSync(directory+'/performance.json',JSON.stringify(result,null,2));
  }
  if (gzipJS>=75*1024||result['/'].runs.some(r=>r.bytes>=800*1024) ||
      Object.values(result).some(r=>r.median<90)) process.exitCode=1;
} finally {await browser?.close();await server.stop();}
