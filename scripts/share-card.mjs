import {chromium} from 'playwright';
import {existsSync,readFileSync} from 'node:fs';
import {roomArt} from '../src/components/room.ts';

const installed=existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe');
const browser=await chromium.launch({channel:installed?'chrome':undefined});
try {
  const page=await browser.newPage({viewport:{width:1200,height:630}});
  const styles=readFileSync('src/styles/effects.css','utf8');
  await page.setContent(`<!doctype html><style>${styles}
    body{margin:0;overflow:hidden;background:#f9f8f2;color:#17202e;font-family:Arial,sans-serif}
    main{padding:116px 0 0 74px}
    .studio{position:absolute;top:108px;left:580px;width:715px;transform:rotate(4deg);box-shadow:0 30px 50px #14214124}
    b{font-size:24px;letter-spacing:-1px;color:#234cc3} h1{font-size:108px;line-height:.95;letter-spacing:-7px;margin:58px 0 30px}
    i{font:italic 122px/.9 Georgia,serif;color:#234cc3} p{font-size:32px;margin:0;letter-spacing:-1px}
  </style><main><b>✳ &nbsp; trulyabdullah</b><h1>Abdullah<br><i>Ansari.</i></h1>
    <p>Full-stack developer</p><div class="studio">${roomArt()}</div></main>`);
  await page.screenshot({path:'public/share.png'});
} finally {await browser.close();}
