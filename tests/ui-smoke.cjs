/* Optional development-only smoke test: node tests/ui-smoke.cjs
   Uses locally installed Playwright + Chromium, no production dependency.
   External APIs are mocked; this does not prove live API availability. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http'), fs=require('node:fs'),path=require('node:path');
const A=require('../api.js'),C=A.CHAINS;
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 const filename=path.join(root, pathname==='/'?'index.html':pathname);
 const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.jpg':'image/jpeg'};
 if(!filename.startsWith(root+path.sep)||!fs.existsSync(filename)){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':types[path.extname(filename)]||'text/plain'});fs.createReadStream(filename).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const port=server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
 try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 let marketCalls=0,broken=false,partial=false;
 await context.route(/https:\/\/(api\.(dexscreener|geckoterminal|coingecko)\.com|(?:bsc|solana)-rpc\.publicnode\.com)/,async route=>{
  const u=new URL(route.request().url()),c=u.hostname.includes('solana')||u.pathname.includes('/solana/')?'solana':'bsc';
  const pools=A.POOLS.filter(p=>p.c===c&&(!partial||p.id!=='sol-clmm')).map(p=>({chainId:c,pairAddress:p.address,baseToken:{address:C[c].contract,symbol:'NAT9481'},quoteToken:{address:C[c].wrapped,symbol:C[c].native},dexId:'dex',priceUsd:c==='bsc'?'0.00000000007865':p.id==='sol-clmm'?'0.00000000007767':'0.00000000007655',liquidity:{usd:2000},volume:{h24:12},priceChange:{h24:1}}));
  let data;
  if(u.hostname.includes('dexscreener')){marketCalls++;data=u.pathname.includes('/pairs/')?{pairs:pools}:pools}
  else if(u.hostname.includes('coingecko'))data=Object.fromEntries(A.coins.map(([id])=>[id,{usd:123,usd_24h_change:1}]));
  else if(u.hostname.includes('geckoterminal'))data={data:[]};
  else {
   const b=route.request().postDataJSON();let result;
   if(b.method==='eth_getBalance')result='0xde0b6b3a7640000';
   if(b.method==='eth_call')result=b.params[0].data==='0x313ce567'?'0x12':'0x'+(123456789012345678901234n).toString(16);
   if(b.method==='getBalance')result={value:1000000000};
   if(b.method==='getTokenAccountsByOwner')result={value:[]};
   if(b.method==='getTokenSupply')result={value:{amount:'1000000000000',decimals:5}};
   data={jsonrpc:'2.0',id:1,result};
  }
  await route.fulfill({status:broken?503:200,json:data,headers:{'Access-Control-Allow-Origin':'*'}});
 });
 await context.addInitScript(({chain,contract})=>{
  if(!localStorage.getItem('bob.web.4.watches'))localStorage.setItem('bob.web.4.watches',JSON.stringify([{id:'old',c:chain,a:contract,balance:{nat:'42',native:'1',date:Date.now()}}]));
  if(!localStorage.getItem('bob.web.4.history'))localStorage.setItem('bob.web.4.history',JSON.stringify([{c:'bsc',date:Date.now()-120000,price:0.000000000075},{c:'solana',date:Date.now()-120000,price:0.000000000074}]));
 },{chain:'bsc',contract:C.bsc.contract});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+port);
 await page.getByText('$0.00000000007865',{exact:true}).waitFor();
 await page.getByText("3/3 pool quotes received",{exact:true}).waitFor();
 assert.equal(await page.locator(".cards .price").count(),3);
 await page.getByText("$6,000.00 · 3/3",{exact:true}).waitFor();
 await page.locator('.spread').waitFor();
 assert.equal(await page.locator('.spread').innerText(),'-1.25%');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 if(process.env.BOB_SCREENSHOT_DIR)await page.screenshot({path:process.env.BOB_SCREENSHOT_DIR+'/home-mobile.png',fullPage:true});
 await page.locator('[data-page=markets]').click();
 await page.locator('#chart').waitFor();
 await page.locator('#calc-input').fill('1000000000');
 assert.match(await page.locator('#calc-result').innerText(),/\$0.07865/);
 await page.locator('#calc-mode').selectOption('usd');await page.locator('#calc-input').fill('1');
 assert.match(await page.locator('#calc-result').innerText(),/NAT9481/);
 partial=true;await page.locator('[data-action=refresh]').click();await page.getByText('Partial data · 2/3',{exact:true}).waitFor();assert.match(await page.locator('.spread-panel').innerText(),/Raydium CPMM vs/);await page.getByText('$4,000.00 · 2/3',{exact:true}).waitFor();partial=false;await page.locator('[data-action=refresh]').click();await page.getByText('3/3 pool quotes received',{exact:true}).waitFor();
 await page.locator('[data-action=major-star][data-symbol=BTC]').click();
 await page.locator('[data-action=major-filter]').click();
 assert.equal(await page.locator('[data-action=major-star]').count(),1);
 await page.locator('[data-action=period][data-value=1h]').click();await page.locator('#chart').waitFor();
 if(process.env.BOB_SCREENSHOT_DIR)await page.screenshot({path:process.env.BOB_SCREENSHOT_DIR+'/markets-mobile.png',fullPage:true});
 await page.locator('[data-page=wallets]').click();
 assert.match(await page.locator('main').innerText(),/Watches 1\/10/);
 await page.locator('#wallet-chain').selectOption('solana');await page.locator('#wallet-address').fill(C.solana.contract);await page.locator('#wallet-name').fill('Test SOL');await page.getByRole('button',{name:'＋ Add watch'}).click();
 await page.getByText('Test SOL',{exact:true}).waitFor();
 await page.getByText('Last successful check',{exact:false}).last().waitFor();
 await page.locator('[data-page=scanner]').click();
 await page.locator('[data-action=shortcut][data-chain=solana]').click();
 await page.locator('[data-action=favorite]').waitFor();assert.match(await page.locator('main').innerText(),/Raydium CLMM/);assert.match(await page.locator('main').innerText(),/Raydium CPMM/);await page.locator('[data-action=favorite]').click();
 assert.equal(await page.locator('[data-action=scan-fav]').count(),1);
 await page.locator('#language').click();
 assert.equal(await page.locator('html').getAttribute('lang'),'it');
 await page.getByText('Token preferiti',{exact:false}).waitFor();
 await page.locator('[data-page=bob]').click();
 await page.getByText('Mission 1000',{exact:true}).waitFor();
 await page.locator('[data-action=auto]').click();
 await page.reload();await page.locator('[data-action=auto]').waitFor();
 assert.equal(await page.locator('[data-action=auto]').innerText(),'OFF');
 assert.equal(await page.locator('html').getAttribute('lang'),'it');
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('bob.web.4.favorites')).length),1);
 await page.locator('[data-page=markets]').click();await page.locator('.price').first().waitFor();
 if(process.env.BOB_SCREENSHOT_DIR){await page.setViewportSize({width:1280,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:process.env.BOB_SCREENSHOT_DIR+'/markets-desktop.png',fullPage:true})}
 // Wait for the worker and confirm the application shell remains accessible offline.
 await page.evaluate(()=>navigator.serviceWorker.ready);
 await context.setOffline(true);
 await page.reload();await page.locator('[data-page=markets]').waitFor();
 assert.equal(await page.locator('html').getAttribute('lang'),'it');
 await context.setOffline(false);
 broken=true;await page.locator('[data-action=refresh]').click();
 await page.getByText('Nessuna quotazione attuale',{exact:true}).waitFor();
 assert.equal(await page.locator('.spread').innerText(),'—');
 assert.deepEqual(errors,[]);
 console.log('PASS mobile + desktop, local 4.0 migration, quotes, history, calculator, favorites, wallets, scanner, language, offline shell, failed-provider handling; mock data only.');
 await context.close();
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
