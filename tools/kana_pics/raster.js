const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:512,height:512}});
for(const f of fs.readdirSync('out').filter(x=>x.endsWith('.svg'))){await p.goto('file:///home/claude/kana-pics/out/'+f);await p.screenshot({path:'png/'+f.replace('.svg','.png')});}
await b.close();})();
