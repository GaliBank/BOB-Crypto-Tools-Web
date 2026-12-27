'use strict';
(()=>{
 const A=BobAPI,C=A.CHAINS;
 const $=s=>document.querySelector(s),root=$('#app');
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('bob.web.4.'+key))??fallback}catch{return fallback}};
 let storageIssue=false;
 const save=(key,value)=>{try{localStorage.setItem('bob.web.4.'+key,JSON.stringify(value))}catch{storageIssue=true}};
 const safeArray=(key)=>{const a=read(key,[]);return Array.isArray(a)?a:[]};
 const fmtUSD=n=>typeof n==='number'&&Number.isFinite(n)?(n!==0&&Math.abs(n)<0.000001?'$'+n.toExponential(3):n!==0&&Math.abs(n)<.01?'$'+n.toFixed(7):n.toLocaleString('en-US',{style:'currency',currency:'USD'})):'—';
 const pct=n=>typeof n==='number'&&Number.isFinite(n)?(n>=0?'+':'')+n.toFixed(2)+'%':'—';
 const group=(s,limit=6)=>{if(typeof s!=='string'||!/^\d+(\.\d+)?$/.test(s))return '—';const [i,f='']=s.split('.');return i.replace(/\B(?=(\d{3})+(?!\d))/g,',')+(f?'.'+f.slice(0,limit)+(f.length>limit?'…':''):'')};
 const date=t=>new Date(t).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'});
 const link=(url,label)=>'<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+escape(label)+'</a>';
 const panel=(s,extra='')=>'<section class="panel '+extra+'">'+s+'</section>';
 const stat=(l,v)=>'<div class="stat"><span class="caption">'+escape(l)+'</span><strong>'+escape(v)+'</strong></div>';
 const title=(t,d)=>'<div class="heading"><h1>'+escape(t)+'</h1><p class="muted">'+escape(d)+'</p></div>';
 const chainLabel=c=>'<span class="chain '+c+'"><span class="chain-icon">'+(c==='bsc'?'◆':'≋')+'</span>'+C[c].name+'</span>';
 const notice=t=>'<p class="notice">'+escape(t)+'</p>';
 const btn=(action,text,cls='secondary',disabled=false,extra='')=>'<button type="button" class="'+cls+'" data-action="'+action+'" '+(disabled?'disabled ':'')+extra+'>'+escape(text)+'</button>';
 const selector=(id,value)=>'<label for="'+id+'">Network</label><select id="'+id+'"><option value="bsc" '+(value==='bsc'?'selected':'')+'>BNB Smart Chain</option><option value="solana" '+(value==='solana'?'selected':'')+'>Solana</option></select>';
 let watches=safeArray('watches').filter(w=>C[w.c]&&A.valid(w.c,w.a)&&typeof w.id==='string').slice(0,10);
 let history=safeArray('history').filter(p=>C[p.c]&&Number.isFinite(p.price)&&p.price>0&&Number.isFinite(p.date)).slice(-200);
 let activity=safeArray('activity').filter(a=>typeof a.message==='string'&&Number.isFinite(a.date)).slice(0,50);
 let quotes={},majors=[],marketErrors=new Set(),majorError=false,loading=false,lastCheck=null,watchBusy=new Set(),watchError=new Set(),checkingAll=false;
 let walletChain='bsc',walletInput='',walletError='',scanChain='bsc',scanAddress='',scanError='',scanResult=null,scanning=false;
 let historyRevision=0,scanRevision=0,installEvent=null;
 const page=()=>['home','markets','wallets','scanner','bob'].includes(location.hash.slice(1))?location.hash.slice(1):'home';
 function quoteCard(c){
  const q=quotes[c],head='<div class="row between">'+chainLabel(c)+'<span class="ticker">NAT9481</span></div>';
  if(!q)return panel(head+'<div class="price">—</div><p class="muted">'+(marketErrors.has(c)?'Market data unavailable. Try refresh or view the pool.':loading?'Loading public quote…':'No quote yet.')+'</p><div class="row between">'+link('https://dexscreener.com/'+c+'/'+C[c].pool,'View pool')+link(A.explorer(c,C[c].contract,true),'Contract')+'</div>');
  return panel(head+'<div class="price">'+fmtUSD(q.price)+'</div><p class="'+(q.change>0?'positive':q.change<0?'negative':'muted')+'">'+pct(q.change)+' · 24h</p><div class="stats">'+stat('Liquidity',fmtUSD(q.liquidity))+stat('24h volume',fmtUSD(q.volume))+'</div><p class="caption">'+escape(q.source)+' · '+date(q.date)+'</p><div class="row between">'+link(q.url,'View pool')+link(A.explorer(c,C[c].contract,true),'Contract')+'</div>');
 }
 function marketCards(){return '<div class="cards">'+quoteCard('bsc')+quoteCard('solana')+'</div>'}
 function home(){return panel('<img src="./assets/bob-hero.jpg" alt="BOB robot and a luminous blue star"><div class="hero-body"><p class="eyebrow">✦ GALIBANK ECOSYSTEM</p><h1>BOB Crypto Tools</h1><p class="version">4.0 · Multichain</p><p class="muted">Public market data and on-chain insights. Free to use, no wallet connection.</p><a class="primary" href="#markets">Explore markets</a></div>','hero')+'<div class="row between"><h2>GaliBank markets</h2>'+btn('refresh',loading?'Refreshing…':'↻ Refresh','secondary',loading)+'</div>'+marketCards()+notice('Public web beta · Read-only data. No payments, account or wallet connection. Market data providers may have usage limits.')}
 function markets(){
  const both=quotes.bsc&&quotes.solana;const spread=both?(quotes.solana.price/quotes.bsc.price-1)*100:null;
  return title('Multichain markets','Read-only quotes from public market sources.')+'<div class="row between">'+btn('refresh',loading?'Refreshing…':'↻ Refresh','primary',loading)+'<p class="caption">'+(lastCheck?'Last check · '+date(lastCheck):'Awaiting quote')+'</p></div>'+marketCards()+panel('<div class="row between"><h2>Cross-chain price difference</h2><strong class="spread">'+pct(spread)+'</strong></div><p class="muted">Solana vs BSC</p><p class="caption">Indicative pool prices; excludes fees and slippage.</p>')+panel('<h2>Price history</h2><p class="caption">Actual snapshots recorded on this device when you refresh market quotes (at least one minute apart).</p>'+(history.length>=2&&['bsc','solana'].some(c=>history.filter(p=>p.c===c).length>=2)?'<canvas class="chart" id="chart" width="900" height="340" aria-label="Recorded NAT9481 price snapshots"></canvas><div class="chart-caption"><span class="legend-bsc">◆ BSC</span><span class="legend-sol">◆ Solana</span></div><p class="caption">First: '+date(history[0].date)+' · Last: '+date(history.at(-1).date)+'</p>':'<p class="muted">Collect another quote at least one minute later to start your history.</p>'))+title('Major cryptocurrencies','Public CoinGecko market data.')+panel(majors.length?majors.map(m=>'<div class="coin-row"><div class="coin-label"><span class="coin-symbol">'+escape(m.symbol)+'</span><strong>'+escape(m.name)+'</strong></div><div class="coin-values">'+fmtUSD(m.price)+'<div class="caption '+(m.change>0?'positive':m.change<0?'negative':'')+'">'+pct(m.change)+'</div></div></div>').join(''):'<p class="muted">'+(loading?'Loading market data…':majorError?'CoinGecko data temporarily unavailable.':'No quote yet.')+'</p>')+notice('Low-liquidity pools may have significant price impact. Quotes are indicative and not financial advice.');
 }
 function watchCard(w){
  const busy=watchBusy.has(w.id),err=watchError.has(w.id),b=w.balance;
  return panel('<div class="row between">'+chainLabel(w.c)+(busy?'<span class="caption">Checking…</span>':'')+'</div><p class="address">'+escape(w.a)+'</p><div class="stats">'+stat('NAT9481',group(b?.nat))+stat(C[w.c].native,group(b?.native))+'</div>'+(b?'<p class="caption">Last successful check · '+date(b.date)+'</p><details><summary>Exact balances</summary><p class="address">NAT9481: '+escape(b.nat)+'<br>'+C[w.c].native+': '+escape(b.native)+'</p></details>':'')+(err?'<p class="error">Latest check failed. Earlier balance, if shown, is stale. Check the explorer or retry later.</p>':'')+'<div class="row between">'+btn('check','Check','secondary',busy||checkingAll,'data-id="'+escape(w.id)+'"')+link(A.explorer(w.c,w.a),'Explorer')+btn('remove','Remove','danger',false,'data-id="'+escape(w.id)+'"')+'</div>');
 }
 function wallets(){
  return title('Wallet watch','Track up to 10 public addresses for free. No ownership verification or wallet connection.')+panel('<form id="wallet-form" class="form">'+selector('wallet-chain',walletChain)+'<label for="wallet-address">Public wallet address</label><input id="wallet-address" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="44" placeholder="Public wallet address" value="'+escape(walletInput)+'" required><button class="primary" '+(watches.length>=10?'disabled':'')+' type="submit">＋ Add watch</button></form><p class="error status" role="status">'+escape(walletError)+'</p>'+notice('PublicNode receives the address when you request a check. Watches and balance snapshots are saved on this device. Never enter private keys or recovery phrases.'))+'<div class="row between"><h2>Watches '+watches.length+'/10</h2>'+btn('check-all',checkingAll?'Checking…':'Check all','secondary',checkingAll||!watches.length||watchBusy.size>0)+'</div>'+(watches.length?watches.map(watchCard).join(''):panel('<p class="muted">No addresses watched. Add a public BSC or Solana address.</p>'))+'<div class="row between"><h2>Balance changes</h2>'+btn('clear-activity','Clear','secondary',!activity.length)+'</div>'+panel('<p class="caption">Changes between successful checks; not trade detection or background notifications.</p>'+(activity.length?activity.map(a=>'<div class="coin-row"><div>'+escape(a.message)+'<p class="caption">'+date(a.date)+'</p></div></div>').join(''):'<p class="muted">No changes recorded.</p>'));
 }
 function scanner(){
  let s=scanResult,body='';
  if(s){
   body=panel('<div class="row between">'+chainLabel(s.c)+link(A.explorer(s.c,s.a,true),'Explorer')+'</div><p class="address">'+escape(s.a)+'</p><div class="stats">'+stat('Total supply',group(s.meta?.supply,18))+stat('Decimals',s.meta?.decimals??'—')+'</div>'+(s.meta?'<details><summary>Exact total supply</summary><p class="address">'+escape(s.meta.supply)+'</p></details>':'<p class="error">Supply unavailable from PublicNode.</p>'))+panel('<h2>Tracked pools</h2>'+(s.pools?'<p class="caption">'+escape(s.pools.source)+'</p>'+(s.pools.pools.length?s.pools.pools.map(p=>'<div class="coin-row"><div><strong>'+escape(p.name)+'</strong><p class="caption">'+escape(p.dex)+'</p>'+link(p.url,'View pool')+'</div><div class="coin-values">'+fmtUSD(p.price)+'<p class="caption">Liquidity '+fmtUSD(p.liquidity)+'</p></div></div>').join(''):'<p class="muted">No matched pools returned.</p>'):'<p class="error">Pool provider unavailable. No pool result is not proof of no liquidity.</p>'));
  }else body=panel('<p class="muted">'+(scanning?'Inspecting public token data…':'Enter a token’s official address or use a NAT9481 shortcut.')+'</p>');
  return title('Token scanner','Inspect public token supply, decimals and tracked pools. Not a security audit.')+panel('<form id="scan-form" class="form">'+selector('scan-chain',scanChain)+'<label for="scan-address">Contract or token mint</label><input id="scan-address" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="44" value="'+escape(scanAddress)+'" placeholder="Contract or token mint" required><button class="primary" '+(scanning?'disabled':'')+' type="submit">'+(scanning?'Scanning…':'◎ Scan token')+'</button></form><div class="row between">'+btn('shortcut','NAT9481 · BSC','secondary',scanning,'data-chain="bsc"')+btn('shortcut','NAT9481 · SOL','secondary',scanning,'data-chain="solana"')+'</div><p class="error status" role="status">'+escape(scanError)+'</p>')+body+notice('Visible liquidity and metadata do not establish token safety. This scanner does not provide honeypot, owner, blacklist or audit verdicts. Verify contract addresses independently.');
 }
 function hub(){return '<img class="hub-image" src="./assets/bob-hero.jpg" alt="BOB robot and luminous blue star">'+title('BOB Crypto Tools 4.0','Powered by GaliBank')+panel('<h2>Your crypto toolkit</h2><p class="muted">Free public market data, wallet watching and token inspection for BNB Smart Chain and Solana. No account is needed.</p><a class="link-row" href="https://www.galibankonline.org/" target="_blank" rel="noopener noreferrer">Official GaliBank website</a><a class="link-row" href="https://x.com/GaliBankNAT9481" target="_blank" rel="noopener noreferrer">Project updates on X</a><a class="link-row" href="mailto:info@galibankonline.org">Contact support</a>')+panel('<h2>Help & safety</h2><details><summary>Do I need to connect a wallet?</summary><p class="muted">No. Use only a public address. Never provide a wallet recovery phrase, private key or signature.</p></details><details><summary>How do price snapshots work?</summary><p class="muted">The chart uses only recorded successful quotes, at least one minute apart; no fabricated history.</p></details><details><summary>Are wallet watches alerts?</summary><p class="muted">BOB compares your successful checks only. It does not monitor in the background or send funds.</p></details>')+panel('<h2>Privacy & local data</h2><details><summary>Privacy notice</summary><p class="muted">Watched addresses, balance snapshots, observed changes, and market snapshots are stored locally in this browser. BOB requires no account, has no analytics or advertising scripts, and does not request private keys, payment information, signatures or recovery phrases. Market requests go to DEX Screener, GeckoTerminal and CoinGecko; blockchain requests go to PublicNode. Public addresses are sent only when you request a lookup. Providers and hosting services receive ordinary network metadata, including IP addresses, and apply their own policies. External links have separate privacy practices. Clear BOB data below or use browser settings; reinstalling or clearing browser storage can delete your data. Contact info@galibankonline.org with questions.</p></details>'+btn('clear-history','Clear price history')+btn('clear-data','Delete all local data','danger'))+panel('<h2>Market & blockchain sources</h2>'+link('https://docs.dexscreener.com/api/reference','DEX Screener')+link('https://api.geckoterminal.com/docs/index.html','GeckoTerminal')+link('https://www.coingecko.com','CoinGecko')+link('https://publicnode.com','PublicNode RPC')+notice('Third-party data may be unavailable, inaccurate or rate limited. No payments, transactions or subscription are included.'))+'<footer>BOB 4.0 · Public Web Beta</footer>'}
 function chart(){
  const cv=$('#chart');if(!cv)return;const ctx=cv.getContext('2d');if(!ctx)return;
  const minD=Math.min(...history.map(p=>p.date)),maxD=Math.max(...history.map(p=>p.date));
  let min=Math.min(...history.map(p=>p.price)),max=Math.max(...history.map(p=>p.price));if(min===max){min*=.999;max*=1.001}
  const x=p=>50+(p.date-minD)/(maxD-minD||1)*800,y=p=>300-(p.price-min)/(max-min||1)*250;
  ctx.clearRect(0,0,900,340);ctx.font='20px sans-serif';ctx.fillStyle='#a9bacd';ctx.fillText(fmtUSD(max),50,34);ctx.fillText(fmtUSD(min),50,328);
  ctx.strokeStyle='#303c50';ctx.beginPath();for(let i=0;i<5;i++){const y=50+62.5*i;ctx.moveTo(50,y);ctx.lineTo(850,y)}ctx.stroke();
  for(const [c,color] of [['bsc','#e9c16e'],['solana','#67d8b6']]){const p=history.filter(v=>v.c===c).sort((a,b)=>a.date-b.date);ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=4;ctx.beginPath();p.forEach((v,i)=>i?ctx.lineTo(x(v),y(v)):ctx.moveTo(x(v),y(v)));ctx.stroke();p.forEach(v=>{ctx.beginPath();ctx.arc(x(v),y(v),4,0,Math.PI*2);ctx.fill()})}
 }
 function render(){
  const p=page();root.innerHTML=({home,markets,wallets,scanner,bob:hub})[p]()+ (storageIssue?notice('Browser storage is unavailable. Changes may not survive closing the app.'):'');
  document.querySelectorAll('[data-page]').forEach(a=>a.dataset.page===p?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));chart();
 }
 function marketRender(){if(['home','markets'].includes(page()))render()}
 async function refresh(){
  if(loading)return;loading=true;marketErrors.clear();majorError=false;const rev=historyRevision;marketRender();
  const result=await Promise.allSettled([A.quote('bsc'),A.quote('solana'),A.majors()]);
  for(const [i,c] of ['bsc','solana'].entries()){const r=result[i];if(r.status==='fulfilled'){const q=r.value;quotes[c]=q;const last=history.filter(p=>p.c===c).at(-1);if(rev===historyRevision&&(!last||q.date-last.date>=60000))history.push({c,price:q.price,date:q.date})}else{delete quotes[c];marketErrors.add(c)}}
  history=history.sort((a,b)=>a.date-b.date).slice(-200);save('history',history);majors=result[2].status==='fulfilled'?result[2].value:[];majorError=result[2].status!=='fulfilled';lastCheck=Date.now();loading=false;marketRender();
 }
 async function checkWatch(id){
  const w=watches.find(w=>w.id===id);if(!w||watchBusy.has(id))return;watchBusy.add(id);watchError.delete(id);if(page()==='wallets')render();
  try{const b=await A.wallet(w.c,w.a);const live=watches.find(w=>w.id===id);if(live){if(live.balance&&live.balance.nat!==b.nat){activity.unshift({date:b.date,message:C[w.c].short+' '+w.a.slice(0,8)+'…: NAT9481 '+group(live.balance.nat)+' → '+group(b.nat)});activity=activity.slice(0,50);save('activity',activity)}live.balance=b;save('watches',watches)}}catch{watchError.add(id)}finally{watchBusy.delete(id);if(page()==='wallets')render()}
 }
 async function checkAll(){if(checkingAll||watchBusy.size)return;checkingAll=true;render();for(const id of watches.map(w=>w.id))await checkWatch(id);checkingAll=false;if(page()==='wallets')render()}
 function addWatch(){
  const a=walletInput.trim();if(!A.valid(walletChain,a))walletError='Enter a valid public address for the selected network.';
  else if(watches.length>=10)walletError='The limit is 10 public addresses.';
  else if(watches.some(w=>w.c===walletChain&&A.match(walletChain,w.a,a)))walletError='This address is already watched.';
  else{const id=crypto.randomUUID();watches.push({id,c:walletChain,a});save('watches',watches);walletInput='';walletError='';render();checkWatch(id);return}render();
 }
 async function scan(){
  if(scanning)return;const a=scanAddress.trim(),c=scanChain;scanError='';scanResult=null;if(!A.valid(c,a)){scanError='Enter a valid token address for the selected network.';render();return}
  scanning=true;const rev=++scanRevision;render();try{const r=await A.scan(c,a);if(rev===scanRevision)scanResult=r}catch{if(rev===scanRevision)scanError='Provider unavailable. Try again.'}finally{scanning=false;if(page()==='scanner')render()}
 }
 root.addEventListener('input',e=>{if(e.target.id==='wallet-address')walletInput=e.target.value;if(e.target.id==='scan-address')scanAddress=e.target.value});
 root.addEventListener('change',e=>{if(e.target.id==='wallet-chain')walletChain=e.target.value;if(e.target.id==='scan-chain')scanChain=e.target.value});
 root.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='wallet-form')addWatch();if(e.target.id==='scan-form')scan()});
 root.addEventListener('click',e=>{
  const b=e.target.closest('button[data-action]');if(!b||b.disabled)return;const id=b.dataset.id;
  switch(b.dataset.action){
   case 'refresh':refresh();break;
   case 'check':checkWatch(id);break;
   case 'check-all':checkAll();break;
   case 'remove':watches=watches.filter(w=>w.id!==id);watchError.delete(id);save('watches',watches);render();break;
   case 'clear-activity':if(confirm('Clear local balance activity?')){activity=[];save('activity',activity);render()}break;
   case 'shortcut':scanChain=b.dataset.chain;scanAddress=C[scanChain].contract;render();scan();break;
   case 'clear-history':if(confirm('Clear locally recorded price snapshots?')){historyRevision++;history=[];save('history',history);render()}break;
   case 'clear-data':if(confirm('Delete all local watches, balance activity and price history?')){historyRevision++;history=[];watches=[];activity=[];watchError.clear();save('history',[]);save('watches',[]);save('activity',[]);render()}break;
  }
 });
 window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e});
 window.addEventListener('appinstalled',()=>{$('#install').hidden=true});
 $('#install').addEventListener('click',async()=>{if(installEvent){await installEvent.prompt();installEvent=null}else $('#install-dialog').showModal()});
 $('#close-install').addEventListener('click',()=>$('#install-dialog').close());
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)$('#install').hidden=true;
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
 render();refresh();
})();
