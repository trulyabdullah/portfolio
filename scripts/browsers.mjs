import { chromium,firefox,webkit } from 'playwright';
import {expect} from '@playwright/test';
import {existsSync} from 'node:fs';
import {candidate} from './candidate.mjs';

const installed=existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe');
const server=await candidate();
const pages=['/','/projects/','/hire/','/room/','/projects/portfolio/','/lab/','/lab/terrain/','/remote/','/guestbook/','/community/','/wrapped/2026/','/blog/the-spare-card/','/missing-page/'];
const results=[];
try {
  for (const engine of [chromium,firefox,webkit]){
    if (process.argv[2] && process.argv[2]!==engine.name()) continue;
    const browser=await engine.launch({channel:installed && engine===chromium?'chrome':undefined});
    try {
      console.log(engine.name(),browser.version());
      const page=await browser.newPage({baseURL:server.url,hasTouch:true,reducedMotion:'reduce',colorScheme:'light'});
      const errors=[];
      page.setDefaultTimeout(12000);
      page.on('pageerror',e=>errors.push(e.name));
      await page.route('https://challenges.cloudflare.com/**',r=>r.abort());
      await page.route('**/api/**',r=>r.fulfill({status:429,headers:{'Retry-After':'60'},json:{error:{code:'rate_limited',message:'Try again later.'}}}));
      for (const path of pages){
        const response=await page.goto(path);
        expect(response.status(),path).toBe(path==='/missing-page/'?404:200);
        await page.locator('#find').waitFor();
        await page.evaluate(()=>document.fonts.ready);
        for (const [width,height] of [[360,800],[390,844],[844,390],[768,1024],[1440,900],[640,400]]) {
          await page.setViewportSize({width,height});
          const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
          expect(overflow,engine.name()+' '+path+' '+width).toBeLessThanOrEqual(1);
        }
        if(path==='/hire/'){
          await expect(page.locator('main a[href^="mailto:"]').first()).toBeVisible();
          const pdf=await page.request.get('/resume.pdf');
          expect((await pdf.body()).subarray(0,5).toString()).toBe('%PDF-');
        }
        if(path==='/remote/'){
          // A fresh scan may change only the fragment in a tab that is still open.
          for (const digit of ['1','2']) {
            const response=page.waitForResponse(server.url+'/api/pair/claim');
            await page.evaluate(n=>{location.hash='00000000-0000-0000-0000-000000000000.'+n.repeat(64);},digit);
            expect((await response).status()).toBe(429);
            expect(new URL(page.url()).hash.length).toBe(0);
            await expect(page.locator('#remote-status')).toContainText('Ask for a new invitation');
            await expect(page.locator('#controls')).toBeHidden();
          }
        }
        if(path==='/guestbook/'){
          await expect(page.locator('[data-feed] button')).toHaveText('Try again');
          await page.fill('textarea','Offline check');
          await page.locator('[data-compose] button').click();
          await expect(page.locator('.delivery')).toContainText('Verification unavailable');
          await expect(page.locator('textarea')).toHaveValue('Offline check');
        }
        if(path==='/community/'){
          await expect(page.locator('[data-board-status]')).toContainText('unavailable');
          await expect(page.locator('[data-place]')).toBeDisabled();
          await expect(page.locator('[data-map-status]')).toContainText('unavailable');
        }
        if(path==='/projects/portfolio/'){
          await expect(page.locator('[data-vote]').first()).toBeDisabled();
          await expect(page.locator('.delivery')).toContainText('unavailable');
        }
        if(path==='/room/'){
          await page.setViewportSize({width:360,height:800});
          await page.locator('.s-lamp').tap();
          await expect(page.locator('.studio')).toHaveClass(/evening/);
          await page.locator('.s-camera').tap();
          await expect(page).toHaveURL(/#gallery$/);
          await page.goBack();
          await expect(page).toHaveURL('/room/');
          await page.locator('.s-monitor').tap();
          await expect(page).toHaveURL('/projects/');
          await page.goBack();
          await expect(page.locator('.studio')).toBeVisible();
        }
      }
      await page.goto('/');
      await page.keyboard.press('Tab');
      // Focus the skip link explicitly on browsers that skip links by default.
      if(!await page.locator('.skip').evaluate(e=>document.activeElement===e)) await page.locator('.skip').focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/#main$/);
      await page.keyboard.press('Control+k');
      await expect(page.locator('#commands')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(page.locator('#palette')).not.toBeVisible();
      await page.goto('/room/');
      await page.locator('.play-pad').focus();
      for(const key of ['Up','Up','Right','Down','Left','Up']) await page.keyboard.press('Arrow'+key);
      await expect(page.locator('#normal-theme')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(page.locator('#normal-theme')).toBeHidden();
      expect(errors).toEqual([]);
      console.log(engine.name(),'passed',pages.length,'routes, six viewports, keyboard, touch, history, quota and verification outages');
    } catch(error){
      results.push(engine.name());
      console.error(engine.name(),error.message.slice(0,540),error.stack?.split('\n').filter(s=>s.includes('browsers.mjs')).slice(-1));
    } finally { await browser.close(); }
  }
} finally {await server.stop();}
if(results.length)process.exitCode=1;
