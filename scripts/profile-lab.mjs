import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';

// Run with npm start in another terminal. All measurements are for a local
// emulated mobile viewport. No contributions are sent.
const installed=process.platform==='win32' && existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe');
const browser=await chromium.launch({channel:installed?'chrome':undefined});
try {
  const page=await browser.newPage({
    viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2,hasTouch:true,
    reducedMotion:'no-preference',baseURL:'http://localhost:8787',
  });
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  for (const name of ['sorting','particles','terrain','shader','pathfinding','illusions','search']) {
    await page.goto('/lab/'+name+'/');
    await page.locator('[data-tool=reset]').waitFor();
    await page.locator('[data-demo]').scrollIntoViewIfNeeded();
    const sample=await page.evaluate(async()=>{
      const demo=document.querySelector('[data-demo]');
      const play=demo.querySelector('[data-tool=play]');
      const times=[];
      const now=()=>performance.now();
      if (play) {
        const frame=window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame=fn=>frame(stamp=>{
          const start=now();
          fn(stamp);
          times.push(now()-start);
        });
        play.click();
        await new Promise(resolve=>setTimeout(resolve,1800));
        if (play.textContent==='Pause') play.click();
        window.requestAnimationFrame=frame;
      } else {
        const field=demo.querySelector('input[type=range]');
        for (let i=0;i<32;i++) {
          await new Promise(resolve=>requestAnimationFrame(resolve));
          field.value=String(+field.min+(i*13)%(+field.max- +field.min+1));
          const start=now();
          field.dispatchEvent(new Event('input',{bubbles:true}));
          times.push(now()-start);
        }
      }
      if (!times.length) throw Error('No measurements');
      times.sort((a,b)=>a-b);
      return {
        unit:play?'frame callback':'slider input',samples:times.length,
        p95_ms:Number(times[Math.ceil(.95*times.length)-1].toFixed(2)),
        overflow:document.body.scrollWidth>innerWidth,
      };
    });
    console.log(name,sample);
  }
} finally { await browser.close(); }
