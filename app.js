'use strict';
(()=>{
 const A=BobAPI,F=BobCore,C=A.CHAINS;
 const $=s=>document.querySelector(s),root=$('#app');
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const prefix='bob.web.4.'; // Keep version 4.0 user data.
 const read=(key,d)=>{try{return JSON.parse(localStorage.getItem(prefix+key))??d}catch{return d}};
 let storageIssue=false;
 const save=(key,value)=>{try{localStorage.setItem(prefix+key,JSON.stringify(value))}catch{storageIssue=true}};
 const arr=k=>{const a=read(k,[]);return Array.isArray(a)?a:[]};
 let lang=read('language','en')==='it'?'it':'en',auto=read('auto',true)!==false;
 const t=(en,it)=>lang==='it'?it:en, usd=n=>F.money(n,lang),pct=n=>F.percent(n,lang);
 const date=d=>new Date(d).toLocaleString(lang==='it'?'it-IT':'en-GB',{dateStyle:'medium',timeStyle:'short'});
 const group=(s,limit=6)=>{if(typeof s!=='string'||!/^[0-9]+(\.[0-9]+)?$/.test(s))return '—';const [i,f='']=s.split('.');return i.replace(/\B(?=(\d{3})+(?!\d))/g,t(',','.'))+(f?t('.',',')+f.slice(0,limit)+(f.length>limit?'…':''):'')};
 const link=(u,l,cls='')=>'<a class="'+cls+'" href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(l)+'</a>';
 const panel=(s,cls='')=>'<section class="panel '+cls+'">'+s+'</section>';
 const stat=(l,v)=>'<div class="stat"><span class="caption">'+esc(l)+'</span><strong>'+esc(v)+'</strong></div>';
 const title=(s,d)=>'<div class="heading"><h1>'+esc(s)+'</h1><p class="muted">'+esc(d)+'</p></div>';
 const chain=c=>'<span class="chain '+c+'"><span class="chain-icon" aria-hidden="true">'+(c==='bsc'?'◆':'≋')+'</span>'+C[c].name+'</span>';
 const notice=s=>'<p class="notice">'+esc(s)+'</p>';
 const btn=(a,s,cls='secondary',disabled=false,extra='')=>'<button type="button" class="'+cls+'" data-action="'+a+'" '+(disabled?'disabled ':'')+extra+'>'+esc(s)+'</button>';
 const selector=(id,v)=>'<label for="'+id+'">'+t('Network','Rete')+'</label><select id="'+id+'"><option value="bsc" '+(v==='bsc'?'selected':'')+'>BNB Smart Chain</option><option value="solana" '+(v==='solana'?'selected':'')+'>Solana</option></select>';
 const addr=(c,a,token=false)=>A.explorer(c,a,token);
 const cleanW=w=>w&&C[w.c]&&A.valid(w.c,w.a)&&typeof w.id==='string';
 let watches=arr('watches').filter(cleanW).slice(0,10),history=arr('history').filter(p=>p&&C[p.c]&&Number.isFinite(p.price)&&p.price>0&&Number.isFinite(p.date)).slice(-10080);
 let activity=arr('activity').filter(a=>a&&typeof a.message==='string'&&Number.isFinite(a.date)).slice(0,50);
 let favorites=arr('favorites').filter(x=>x&&C[x.c]&&A.valid(x.c,x.a)).slice(0,20);
 let majorFav=arr('majorFav').filter(s=>A.coins.some(c=>c[1]===s)),onlyFav=false;
 let quotes={},majors=[],marketErrors=new Set(),majorError=false,loading=false,lastCheck=null,lastStart=0;
 let watchBusy=new Set(),watchError=new Set(),checkingAll=false, walletChain='bsc',walletInput='',walletName='',walletError='';
 let solPoolCache=[];
 function rememberSolPools(rows){
  for(const p of rows||[]){
   if(p.c!=='solana'||p.cached||!(p.price>0)||!Number.isFinite(p.date))continue;
   const old=solPoolCache.find(x=>x.id===p.id);
   if(!old||p.date>=old.date)solPoolCache=[...solPoolCache.filter(x=>x.id!==p.id),p];
  }
 }
 let scanChain='bsc',scanAddress='',scanError='',scanResult=null,scanning=false,historyRevision=0,scanRevision=0,installEvent=null;
 let securityRun=0,securityBusy=false,securityResult=null,securityError='',ownershipResult=null,ownershipError=false;
 let period='24h',chartMode='usd',calcChain='bsc',calcMode='nat',calcInput='1000000000';
 const page=()=>['home','markets','wallets','scanner','bob'].includes(location.hash.slice(1))?location.hash.slice(1):'home';
 const favorite=(c,a)=>favorites.some(f=>f.c===c&&A.match(c,f.a,a));
 const labelRefresh=()=>loading?t('Refreshing…','Aggiornamento…'):t('↻ Refresh','↻ Aggiorna');
 const quoteUsable=c=>quotes[c]&&!F.stale(quotes[c]);
 const spreadValue=()=>quoteUsable('bsc')&&quoteUsable('solana')?F.spread(quotes.bsc.price,quotes.solana.price):null;
 const marketNote=()=>notice(t('Prices are indicative, not executable quotes. Low liquidity can cause significant price impact.','Prezzi indicativi, non quotazioni eseguibili. La bassa liquidità può causare un impatto rilevante sul prezzo.'));
 const poolData=spec=>quotes[spec.c]?.pools?.find(p=>p.id===spec.id);
 const freshPools=()=>A.POOLS.map(poolData).filter(p=>p&&p.price>0&&!F.stale(p));
 function marketStatus(){
  const n=freshPools().length, stale=Object.values(quotes).some(q=>F.stale(q));
  const status=loading?t('Updating','Aggiornamento'):!navigator.onLine?t('Offline','Offline'):stale?t('Quotes stale','Quotazioni datate'):n===3?t('3/3 pool quotes received','3/3 quotazioni pool ricevute'):n>0?t('Partial data','Dati parziali')+' · '+n+'/3':t('No current quotes','Nessuna quotazione attuale');
  return '<div class="market-status"><span><span class="dot '+(n===3&&!stale&&!loading&&navigator.onLine?'ok':'warn')+'"></span>'+status+'</span><span class="caption">'+(lastCheck?date(lastCheck):'—')+'</span>'+btn('auto',auto?'Auto ON':'Auto OFF','secondary',false,'aria-pressed="'+auto+'"')+'</div>';
 }
 function quoteCard(spec){
  const c=spec.c,q=poolData(spec),fresh=q?.price>0&&!F.stale(q);
  const reference=quotes[c]?.reference===spec.id;
  const head='<div class="row between">'+chain(c)+'<span class="ticker">NAT9481</span></div><h2>'+esc(spec.label)+(spec.fee?' · '+esc(spec.fee):'')+'</h2><p class="caption">'+esc('NAT9481 / '+(c==='bsc'?'WBNB':'wSOL'))+(reference?' · '+t('Price reference','Riferimento prezzo'):'')+'</p>';
  const links='<div class="row between">'+link(q?.url||'https://www.geckoterminal.com/'+c+'/pools/'+spec.address,t('View pool','Apri pool'))+link(addr(c,C[c].contract,true),t('Contract','Contratto'))+'</div>';
  if(!fresh)return panel(head+'<div class="price">—</div><p class="muted">'+(loading?t('Loading public quote…','Caricamento…'):q?.price?t('Quote stale. Refresh to update.','Quotazione datata. Aggiorna per verificare.'):t('Market data unavailable. Try refresh or view the pool.','Dati non disponibili. Riprova o apri la pool.'))+'</p>'+links);
  return panel(head+'<div class="price">'+usd(q.price)+'</div><p class="'+(q.change>0?'positive':q.change<0?'negative':'muted')+'">'+pct(q.change)+' · 24h</p><div class="stats">'+stat(t('Liquidity','Liquidità'),usd(q.liquidity))+stat(t('24h volume','Volume 24h'),usd(q.volume))+'</div><p class="caption">'+esc(q.source)+' · '+t('Fetched','Rilevato')+' '+date(q.date)+'</p>'+links);
 }
 function totals(){
  const p=freshPools(),metric=k=>{const a=p.filter(x=>x[k]!=null);return {n:a.length,v:a.length?a.reduce((s,x)=>s+x[k],0):null}};
  const liq=metric('liquidity'),vol=metric('volume'),summary=(m)=>usd(m.v)+' · '+m.n+'/3';
  return panel('<h2>'+t('Combined tracked pools','Totale pool monitorate')+'</h2><div class="stats">'+stat(t('Reported liquidity','Liquidità rilevata'),summary(liq))+stat(t('Reported 24h volume','Volume 24h rilevato'),summary(vol))+'</div><p class="caption">'+t('USD sum of the three distinct pools; partial when any pool is missing. Not circulating supply or locked liquidity.','Somma in USD delle tre pool distinte; parziale se mancano dati. Non indica offerta circolante o liquidità bloccata.')+'</p>');
 }
 const marketCards=()=>totals()+'<div class="cards">'+A.POOLS.map(quoteCard).join('')+'</div>';
 function spreadCard(){const sp=spreadValue(),b=quotes.bsc?.referenceLabel||'PancakeSwap V3',sol=quotes.solana?.referenceLabel||'Raydium CLMM';return panel('<div class="row between"><div><h2>'+t('Cross-chain price difference','Differenza di prezzo cross-chain')+'</h2><p class="caption">'+esc(sol)+' vs '+esc(b)+'</p></div><strong class="spread">'+pct(sp)+'</strong></div><p class="caption">'+t('Indicative difference against BSC; excludes fees, slippage and bridge costs. Solana uses CLMM with CPMM as fallback.','Differenza indicativa rispetto a BSC; non include commissioni, slippage e costi del bridge. Solana usa CLMM con CPMM come riserva.')+'</p>','spread-panel')}
 function home(){return panel('<img src="./assets/bob-hero.jpg" alt="'+t('BOB robot and a luminous blue star','Robot BOB e la stella blu')+'"><div class="hero-body"><p class="eyebrow">✦ GALIBANK ECOSYSTEM</p><h1>BOB Crypto Tools</h1><p class="version">4.3.2 · Security Edition</p><p class="muted">'+t('Public market data and on-chain insights. Free to use, no wallet connection.','Mercati pubblici e dati on-chain. Gratuito, senza collegare wallet.')+'</p><a class="primary" href="#markets">'+t('Explore markets','Esplora mercati')+'</a></div>','hero')+spreadCard()+'<div class="section-head"><h2>'+t('GaliBank markets','Mercati GaliBank')+'</h2>'+btn('refresh',labelRefresh(),'secondary',loading)+'</div>'+marketStatus()+marketCards()+panel('<h2>'+t('Quick access','Accesso rapido')+'</h2><div class="quick-grid"><a href="#wallets">▣ '+t('Wallet watch','Controllo wallet')+'</a><a href="#scanner">◎ '+t('Token scanner','Scanner token')+'</a>'+link('https://www.galibankonline.org/mission-1000','✦ Mission 1000')+link('https://www.galibankonline.org/galibank-security-center','◇ Security Center')+'</div>')+marketNote()}
 function calc(){
  return panel('<h2>'+t('NAT9481 calculator','Calcolatrice NAT9481')+'</h2>'+selector('calc-chain',calcChain)+'<label for="calc-mode">'+t('Convert','Converti')+'</label><select id="calc-mode"><option value="nat" '+(calcMode==='nat'?'selected':'')+'>NAT9481 → USD</option><option value="usd" '+(calcMode==='usd'?'selected':'')+'>USD → NAT9481</option></select><label for="calc-input">'+t('Amount (no thousands separators)','Quantità (senza separatori delle migliaia)')+'</label><input id="calc-input" inputmode="decimal" maxlength="43" value="'+esc(calcInput)+'"><div class="calc-result" aria-live="polite" id="calc-result"></div><p class="caption">'+t('Estimate at the latest fresh pool quote. No swaps or fees.','Stima alla quotazione recente della pool. Nessuno swap o commissione.')+'</p>');
 }
 function calcRender(){const el=$('#calc-result');if(!el)return;const q=quoteUsable(calcChain)?quotes[calcChain]:null,v=F.calculate(calcInput,q?.price,calcMode);
  el.innerHTML='<span class="caption">'+(q?esc(q.referenceLabel)+' · '+esc(q.source)+' · '+date(q.date):t('Fresh quote unavailable','Quotazione recente non disponibile'))+'</span><strong>'+esc(v===null?'—':calcMode==='nat'?usd(v):F.amount(v,lang)+' NAT9481')+'</strong>';
 }
 const options=(action,items,current)=>'<div class="segment">'+items.map(([id,label])=>btn(action,label,'',false,'data-value="'+id+'" aria-pressed="'+(current===id)+'"')).join('')+'</div>';
 const historyData=()=>F.range(history,period);
 function chartPanel(){
  const h=historyData(),has=['bsc','solana'].some(c=>h.filter(p=>p.c===c).length>=2);
  return panel('<h2>'+t('Price history','Storico prezzo')+'</h2>'+options('period',[['1h','1h'],['24h','24h'],['7d','7d'],['all',t('All','Tutto')]],period)+options('chart-mode',[['usd','USD'],['pct',t('Change %','Variazione %')]],chartMode)+(has?'<canvas class="chart" id="chart" width="900" height="340" role="img" aria-label="'+t('Recorded NAT9481 price snapshots','Rilevazioni prezzo NAT9481')+'"></canvas><div class="chart-caption"><span class="legend-bsc">◆ BSC</span><span class="legend-sol">◆ Solana</span></div><p class="caption">'+date(h[0].date)+' — '+date(h.at(-1).date)+'</p>':'<p class="muted">'+t('At least two successful quotes for the same chain are needed in this range.','Servono almeno due quotazioni riuscite della stessa rete in questo intervallo.')+'</p>')+'<p class="caption">'+t('Local observations only, not exchange candle history. In % mode each chain starts at its first observation in the selected range. From 4.2 Solana uses CLMM when available, so changing reference pools can affect comparisons.','Solo rilevazioni locali, non candele storiche di exchange. In modalità % ogni rete parte dalla prima rilevazione dell’intervallo. Dalla 4.2 Solana usa CLMM se disponibile: il cambio di pool può influire sul confronto.')+'</p>');
 }
 function majorPanel(){const m=majors.filter(m=>!onlyFav||majorFav.includes(m.symbol)).sort((a,b)=>Number(majorFav.includes(b.symbol))-Number(majorFav.includes(a.symbol)));
 return panel('<div class="row between"><h2>'+t('Major cryptocurrencies','Principali criptovalute')+'</h2>'+btn('major-filter',onlyFav?t('★ Favorites','★ Preferiti'):t('All','Tutte'),'secondary',false,'aria-pressed="'+onlyFav+'"')+'</div><p class="caption">CoinGecko</p>'+(m.length?m.map(m=>'<div class="coin-row"><div class="coin-label"><span class="coin-symbol">'+esc(m.symbol)+'</span><strong>'+esc(m.name)+'</strong></div><div class="coin-values">'+usd(m.price)+'<div class="caption '+(m.change>0?'positive':m.change<0?'negative':'')+'">'+pct(m.change)+'</div></div>'+btn('major-star',majorFav.includes(m.symbol)?'★':'☆','star',false,'data-symbol="'+esc(m.symbol)+'" aria-label="'+t('Toggle favorite','Modifica preferito')+' '+esc(m.symbol)+'" aria-pressed="'+majorFav.includes(m.symbol)+'"')+'</div>').join(''):'<p class="muted">'+(loading?t('Loading…','Caricamento…'):majorError?t('CoinGecko unavailable.','CoinGecko non disponibile.'):onlyFav?t('No favorites yet. Select All to add one.','Nessun preferito. Seleziona Tutte per aggiungerne uno.'):t('No quote yet.','Nessuna quotazione.'))+'</p>'))}
 function markets(){return title(t('Multichain markets','Mercati multichain'),t('Read-only quotes from public market sources.','Quotazioni in sola lettura da fonti pubbliche.'))+'<div class="row between">'+btn('refresh',labelRefresh(),'primary',loading)+'</div>'+marketStatus()+spreadCard()+marketCards()+'<div class="tool-grid">'+chartPanel()+calc()+'</div>'+majorPanel()+marketNote()}
 function watchCard(w){
  const b=w.balance,busy=watchBusy.has(w.id),err=watchError.has(w.id),val=b&&quoteUsable(w.c)?F.calculate(b.nat,quotes[w.c].price,'nat'):null;
  return panel('<div class="row between">'+chain(w.c)+(busy?'<span class="caption">'+t('Checking…','Verifica…')+'</span>':'')+'</div>'+(w.label?'<div class="wallet-title">'+esc(w.label)+'</div>':'')+'<p class="address">'+esc(w.a)+'</p><div class="stats">'+stat('NAT9481',group(b?.nat))+stat(C[w.c].native,group(b?.native))+stat(t('Last NAT balance estimate','Stima ultimo saldo NAT'),usd(val))+'</div>'+(b?'<p class="caption">'+t('Last successful check','Ultimo controllo riuscito')+' · '+date(b.date)+'</p><details><summary>'+t('Exact balances','Saldi esatti')+'</summary><p class="address">NAT9481: '+esc(b.nat)+'<br>'+C[w.c].native+': '+esc(b.native)+'</p></details>':'')+(err?'<p class="error">'+t('Latest check failed. Earlier balance is stale.','Ultimo controllo fallito. Il saldo precedente è datato.')+'</p>':'')+'<div class="row between">'+btn('check',t('Check','Controlla'),'secondary',busy||checkingAll,'data-id="'+esc(w.id)+'"')+link(addr(w.c,w.a),'Explorer')+btn('rename',t('Rename','Rinomina'),'secondary',false,'data-id="'+esc(w.id)+'"')+btn('remove',t('Remove','Rimuovi'),'danger',false,'data-id="'+esc(w.id)+'"')+'</div>');
 }
 function wallets(){return title(t('Wallet watch','Controllo wallet'),t('Track up to 10 public addresses. No wallet connection.','Controlla fino a 10 indirizzi pubblici. Nessun collegamento wallet.'))+panel('<form id="wallet-form" class="form">'+selector('wallet-chain',walletChain)+'<label for="wallet-address">'+t('Public wallet address','Indirizzo pubblico wallet')+'</label><input id="wallet-address" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="44" value="'+esc(walletInput)+'" required><label for="wallet-name">'+t('Local name (optional)','Nome locale (facoltativo)')+'</label><input id="wallet-name" maxlength="40" value="'+esc(walletName)+'"><button class="primary" '+(watches.length>=10?'disabled':'')+' type="submit">'+t('＋ Add watch','＋ Aggiungi wallet')+'</button></form><p class="error status" role="status">'+esc(walletError)+'</p>'+notice(t('PublicNode and the public BNB Chain or Solana RPC providers receive the public address on request. Names and balances stay on this device. Never enter private keys or recovery phrases.','PublicNode e gli RPC pubblici di BNB Chain o Solana ricevono l’indirizzo pubblico su richiesta. Nomi e saldi restano sul dispositivo. Non inserire chiavi private o frasi di recupero.')))+ '<div class="row between"><h2>'+t('Watches','Wallet')+' '+watches.length+'/10</h2>'+btn('check-all',checkingAll?t('Checking…','Verifica…'):t('Check all','Controlla tutti'),'secondary',checkingAll||!watches.length||watchBusy.size>0)+'</div>'+(watches.length?watches.map(watchCard).join(''):panel('<p class="muted">'+t('No watched addresses.','Nessun indirizzo monitorato.')+'</p>'))+'<div class="row between"><h2>'+t('Balance changes','Variazioni saldo')+'</h2>'+btn('clear-activity',t('Clear','Cancella'),'secondary',!activity.length)+'</div>'+panel('<p class="caption">'+t('Differences between successful checks, not trade detection or background alerts.','Differenze tra controlli riusciti, non rilevamento operazioni o notifiche in background.')+'</p>'+(activity.length?activity.map(a=>'<div class="coin-row"><div>'+esc(a.message)+'<p class="caption">'+date(a.date)+'</p></div></div>').join(''):'<p class="muted">'+t('No changes recorded.','Nessuna variazione registrata.')+'</p>'))}
 function resetSecurity(){securityRun++;securityBusy=false;securityResult=null;securityError='';ownershipResult=null;ownershipError=false}
 const secLabels={danger:['Danger','Pericolo'],warning:['Caution','Attenzione'],info:['Information','Informazione'],notice:['Notice','Nota'],neutralized:['Neutralized','Neutralized'],safe:['No finding','Nessun rilievo'],unknown:['Unknown','Sconosciuto'],not_tested:['Not tested','Non testato']};
 const secLabel=k=>t(...(secLabels[k]||secLabels.unknown));
 const secColor=k=>({danger:'negative',warning:'ticker',info:'muted',notice:'muted',neutralized:'muted',safe:'positive',unknown:'muted',not_tested:'muted'})[k]||'muted';
 const secFlagNames={mint_or_burn_function:['Mint / Burn','Mint / Burn'],has_owner_functionality:['Owner Privileges Mechanism','Meccanismo privilegi owner'],is_proxy:['Proxy Contract','Contratto proxy'],is_open_source:['Source Available','Sorgente disponibile'],tax_can_be_modified:['Modifiable Tax','Tasse modificabili'],has_tax_functionality:['Tax Mechanism','Meccanismo tasse'],has_blacklist_or_whitelist_functionality:['Blacklist / Whitelist','Blacklist / Whitelist'],has_pause_functionality:['Pause Mechanism','Meccanismo pausa']};
 const secFlagLabel=f=>secFlagNames[f.key]?t(...secFlagNames[f.key]):f.label;
 const boolText=v=>v===true?t('Succeeded','Riuscita'):v===false?t('Failed','Fallita'):t('Not simulated','Non simulata');
 const taxText=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v.toLocaleString(lang==='it'?'it-IT':'en-GB',{maximumFractionDigits:4})+'%':'—';
 function secErrorText(k){switch(k){
  case 'not_configured':return t('Tok(In) backend is not configured. Ownership can still be checked below.','Backend Tok(In) non configurato. La verifica owner resta disponibile qui sotto.');
  case 'public_disabled':return t('Tok(In) public scans are not enabled for this token.','Scansioni pubbliche Tok(In) non abilitate per questo token.');
  case 'daily_limit':case 'monthly_limit':case 'burst_limit':case 'client_limit':case 'provider_limit':case 'provider_cooldown':return t('Scan quota or rate limit reached. Try later or open Tok(In).','Limite scansioni raggiunto. Riprova più tardi o apri Tok(In).');
  case 'provider_auth':return t('Provider key unavailable or expired.','Chiave del fornitore non disponibile o scaduta.');
  case 'not_token':return t('Provider did not recognize this token. This is not a safety verdict.','Token non riconosciuto dal fornitore. Non è un verdetto di sicurezza.');
  default:return t('Tok(In) data unavailable. No security verdict received.','Dati Tok(In) non disponibili. Nessun verdetto ricevuto.');
 }}
 function securityPanel(s){
  if(s.c!=='bsc')return panel('<h2>'+t('Security checks','Controlli di sicurezza')+'</h2><p class="muted">'+t('Tok(In) currently covers EVM networks, not Solana. Public Solana metadata and pools remain available.','Tok(In) supporta reti EVM, non Solana. Metadati e pool pubblici Solana restano disponibili.')+'</p>');
  const q=securityResult,o=ownershipResult,zero='0x'+'0'.repeat(40),bothZero=o?.owner===zero&&o?.getOwner===zero;
  let body='<p class="caption">'+t('Optional read-only requests. Token address is sent to Dedaub via BOB’s backend. No wallet or signing.','Richieste facoltative in sola lettura. Indirizzo token inviato a Dedaub tramite il backend BOB. Nessun wallet o firma.')+'</p>';
  if(securityError)body+='<p class="error" role="status">'+esc(secErrorText(securityError))+'</p>';
  if(q){
   const reasons=Array.isArray(q.reasons)?q.reasons:[],active=q.flags.filter(f=>['danger','warning','info','neutralized'].includes(f.status)),rest=q.flags.filter(f=>!['danger','warning','info','neutralized'].includes(f.status));
   const flags=items=>items.map(f=>'<div class="coin-row"><div><strong>'+esc(secFlagLabel(f))+'</strong></div><strong class="'+secColor(f.status)+'">'+esc(secLabel(f.status))+'</strong></div>').join('');
   const count=k=>q.flags.filter(f=>f.status===k).length;
   body+='<div class="row between"><strong>Tok(In) by Dedaub</strong><strong class="'+secColor(q.verdict)+'">'+esc(q.verdict==='safe'?t('No active danger/warning verdict','Nessun verdetto pericolo/allerta'):secLabel(q.verdict))+'</strong></div>'+
    '<div class="stats">'+stat(t('Danger / caution','Pericolo / attenzione'),count('danger')+' / '+count('warning'))+stat(t('Info / unknown','Info / sconosciuti'),count('info')+' / '+count('unknown'))+stat(t('Passed checks','Controlli senza rilievi'),count('safe')+' / '+q.flags.length)+(count('neutralized')?stat('Neutralized',count('neutralized')):'')+stat(t('Simulated buy / sell','Acquisto / vendita simulati'),boolText(q.canBuy)+' / '+boolText(q.canSell))+'</div>'+
    '<p class="caption">'+t('API fetched','Risposta API ricevuta')+' '+date(q.fetchedAt)+(q.cached?' · '+t('Cached report','Report in cache'):'')+' · '+(q.providerScannedAt?t('Provider scan','Scansione fornitore')+' '+date(q.providerScannedAt):t('Actual scan time not returned','Ora effettiva scansione non restituita'))+'</p>';
   if(q.dominantPool)body+='<div class="stats">'+stat(t('Dominant pool buy tax','Tassa acquisto pool principale'),taxText(q.dominantPool.buyTax))+stat(t('Dominant pool sell tax','Tassa vendita pool principale'),taxText(q.dominantPool.sellTax))+'</div>';
   if(reasons.length)body+='<details><summary>'+t('Verdict reasons','Motivazioni verdetto')+'</summary><p class="caption">'+esc(reasons.join(' · '))+'</p></details>';
   body+='<h3>'+t('Reported flags','Segnalazioni rilevate')+'</h3>'+(active.length?flags(active):'<p class="muted">'+t('No active flags in this report.','Nessuna segnalazione attiva nel report.')+'</p>')+'<details><summary>'+t('Other checks (including unknown)','Altri controlli (inclusi sconosciuti)')+' · '+rest.length+'</summary>'+flags(rest)+'</details>';
  }
  body+='<h3>'+t('Independent ownership read','Verifica indipendente owner')+'</h3>';
  if(o){body+='<p class="caption">'+t('Public BSC RPC · fixed block','RPC pubblico BSC · blocco fissato')+' '+esc(o.block)+' · '+date(o.date)+'</p><p class="address">owner(): '+esc(o.owner??t('Unavailable','Non disponibile'))+'<br>getOwner(): '+esc(o.getOwner??t('Unavailable','Non disponibile'))+'</p>';
   if(bothZero)body+='<p class="positive">'+t('Both getters return the zero address.','Entrambi i getter restituiscono l’indirizzo zero.')+'</p>';
   if(bothZero&&A.match('bsc',s.a,C.bsc.contract))body+=notice(t('For the original NAT9481 BSC source reviewed by GaliBank, mint and ownership changes are onlyOwner-gated; the observed zero owner makes those paths inaccessible in normal transactions, assuming the source matches deployed code. This is not an audit; provider flags above are unchanged. Bridge and Solana authorities are separate.','Nel sorgente originale NAT9481 BSC esaminato da GaliBank, mint e modifica proprietà sono onlyOwner; l’owner zero osservato rende tali percorsi inaccessibili in transazioni normali, se il sorgente corrisponde al codice distribuito. Non è un audit; le segnalazioni del fornitore non vengono modificate. Bridge e autorità Solana sono separati.'));
  }else if(ownershipError)body+='<p class="error">'+t('Ownership read unavailable. No inference about privileges.','Lettura owner non disponibile. Nessuna deduzione sui privilegi.')+'</p>';
  else body+='<p class="muted">'+t('Not checked.','Non verificato.')+'</p>';
  body+=notice(t('Owner getters alone cannot exclude other roles. Provider flags and simulations can be incomplete or stale. No safety guarantee.','I getter owner non escludono altri ruoli. Segnalazioni e simulazioni possono essere incomplete o datate. Nessuna garanzia di sicurezza.'));
  return panel('<div class="row between"><h2>'+t('Token security','Sicurezza token')+'</h2>'+link('https://tokin.dedaub.com/',t('Open Tok(In)','Apri Tok(In)'))+'</div>'+btn('security-scan',securityBusy?t('Checking…','Verifica…'):t('◎ Run security checks','◎ Esegui controlli sicurezza'),'primary',securityBusy)+body,'security-panel');
 }
 async function runSecurity(){
  if(!scanResult||scanResult.c!=='bsc'||securityBusy)return;const a=scanResult.a,run=++securityRun;
  securityBusy=true;securityResult=null;securityError='';ownershipResult=null;ownershipError=false;render();
  const current=()=>run===securityRun&&scanResult?.c==='bsc'&&A.match('bsc',scanResult.a,a);
  const update=()=>{if(current()&&page()==='scanner')render()};
  await Promise.allSettled([
   Promise.resolve().then(()=>A.security(a)).then(v=>{if(current())securityResult=v},e=>{if(current())securityError=e?.message||'provider_unavailable'}).finally(update),
   Promise.resolve().then(()=>A.ownership(a)).then(v=>{if(current())ownershipResult=v},()=>{if(current())ownershipError=true}).finally(update)
  ]);
  if(current()){securityBusy=false;update()}
 }
 function scanner(){
  const s=scanResult;
  const body=s?panel('<div class="row between">'+chain(s.c)+btn('favorite',favorite(s.c,s.a)?'★':'☆','star',false,'aria-label="'+t('Toggle token favorite','Modifica token preferito')+'" aria-pressed="'+favorite(s.c,s.a)+'"')+'</div><p class="address">'+esc(s.a)+'</p><div class="stats">'+stat(t('On-chain total supply','Offerta totale on-chain'),group(s.meta?.supply,18))+stat(t('Decimals','Decimali'),s.meta?.decimals??'—')+'</div>'+(s.meta?'<details><summary>'+t('Exact total supply','Offerta totale esatta')+'</summary><p class="address">'+esc(s.meta.supply)+'</p></details>':'<p class="error">'+t('Supply unavailable from public RPC providers.','Offerta non disponibile dagli RPC pubblici.')+'</p>')+(s.meta?.source?'<p class="caption">'+esc(s.meta.source)+' · '+esc(s.meta.method)+(s.meta.slot!==null?' · slot '+esc(s.meta.slot):'')+' · '+date(s.meta.date)+'</p>':'')+link(addr(s.c,s.a,true),'Explorer')+notice(t('Chain supply is not global circulating supply. Do not sum bridged balances without reconciliation.','L’offerta della rete non è l’offerta globale circolante. Non sommare i saldi del bridge senza riconciliazione.')))+panel('<h2>'+t('Tracked pools','Pool rilevate')+'</h2>'+(s.pools?'<p class="caption">'+esc(s.pools.source)+' · '+s.pools.pools.length+' / '+(s.pools.expected??8)+'</p>'+(s.pools.pools.length?s.pools.pools.map(p=>'<div class="coin-row"><div><strong>'+esc(p.name)+'</strong><p class="caption">'+esc(p.dex)+'</p>'+(p.date?'<p class="caption">'+(p.cached?t('Cached observation · not a new quote','Dato in cache · non una nuova quotazione'):t('Fetched','Ricevuto'))+' · '+date(p.date)+'</p>':'')+link(p.url,t('View pool','Apri pool'))+'</div><div class="coin-values">'+usd(p.price)+'<p class="caption">'+t('Liquidity','Liquidità')+' '+usd(p.liquidity)+'</p><p class="caption">'+t('24h volume','Volume 24h')+' '+usd(p.volume)+'</p></div></div>').join(''):'<p class="muted">'+t('No matched pools returned.','Nessuna pool corrispondente.')+'</p>'):'<p class="error">'+t('Provider unavailable. This is not proof of no liquidity.','Fornitore non disponibile. Non è prova di assenza di liquidità.')+'</p>')):panel('<p class="muted">'+(scanning?t('Inspecting public data…','Analisi dati pubblici…'):t('Enter an official token address or use a NAT9481 shortcut.','Inserisci un indirizzo token ufficiale o usa una scorciatoia NAT9481.'))+'</p>');
  const fav=panel('<h2>'+t('Saved tokens','Token preferiti')+' · '+favorites.length+'/20</h2>'+(favorites.length?favorites.map((f,i)=>'<div class="coin-row"><div><strong>'+C[f.c].short+'</strong><p class="address">'+esc(f.a)+'</p></div>'+btn('scan-fav',t('Scan','Scansiona'),'secondary',scanning,'data-index="'+i+'"')+btn('remove-fav','×','danger',false,'aria-label="'+t('Remove favorite','Rimuovi preferito')+'" data-index="'+i+'"')+'</div>').join(''):'<p class="muted">'+t('Star a scanner result to save its public address locally.','Usa la stella sul risultato dello scanner per salvare localmente l’indirizzo pubblico.')+'</p>'));
  return title(t('Token scanner','Scanner token'),t('Public metadata, pools and optional BSC security checks; not an audit.','Metadati, pool e controlli di sicurezza BSC facoltativi; non un audit.'))+panel('<form id="scan-form" class="form">'+selector('scan-chain',scanChain)+'<label for="scan-address">'+t('Contract or token mint','Contratto o mint token')+'</label><input id="scan-address" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="44" value="'+esc(scanAddress)+'" required><button class="primary" '+(scanning?'disabled':'')+' type="submit">'+(scanning?t('Scanning…','Analisi…'):t('◎ Scan token','◎ Scansiona token'))+'</button></form><div class="row between">'+btn('shortcut','NAT9481 · BSC','secondary',scanning,'data-chain="bsc"')+btn('shortcut','NAT9481 · SOL','secondary',scanning,'data-chain="solana"')+'</div><p class="error status" role="status">'+esc(scanError)+'</p>')+body+(s?securityPanel(s):'')+fav+notice(t('Liquidity, static checks and simulations do not guarantee safety or future tradability. Verify contract addresses independently.','Liquidità, analisi statica e simulazioni non garantiscono sicurezza o futura negoziabilità. Verifica gli indirizzi in modo indipendente.'))
 }
 function hub(){return '<img class="hub-image" src="./assets/bob-hero.jpg" alt="BOB">'+title('BOB Crypto Tools 4.3.2',t('Powered by GaliBank','Sviluppato da GaliBank'))+panel('<h2>'+t('Community & transparency','Community e trasparenza')+'</h2>'+link('https://www.galibankonline.org/',t('Official GaliBank website','Sito ufficiale GaliBank'),'link-row')+link('https://www.galibankonline.org/mission-1000','Mission 1000','link-row')+link('https://www.galibankonline.org/galibank-security-center','Security Center','link-row')+link('https://coinvote.cc/coin/GaliBank','Coinvote · NAT9481','link-row')+link('https://coinranking.com/coin/fc5rhp08M+galibank-nat9481','Coinranking · NAT9481','link-row')+link('https://web3.okx.com/it/token/bsc/'+C.bsc.contract,'OKX Web3 · BSC','link-row')+link('https://web3.okx.com/it/token/solana/'+C.solana.contract,'OKX Web3 · Solana','link-row')+link('https://x.com/GaliBankNAT9481',t('Project updates on X','Aggiornamenti su X'),'link-row')+'<a class="link-row" href="mailto:info@galibankonline.org">'+t('Contact support','Contatta supporto')+'</a>')+panel('<h2>'+t('Settings','Impostazioni')+'</h2><div class="row between"><span>'+t('Language','Lingua')+'</span>'+btn('language',t('Italiano','English'))+'</div><div class="row between"><span>'+t('Auto-refresh every 2 minutes','Aggiorna ogni 2 minuti')+'</span>'+btn('auto',auto?'ON':'OFF','secondary',false,'aria-pressed="'+auto+'"')+'</div><p class="caption">'+t('Only while this app is open and visible. No background service.','Solo mentre l’app è aperta e visibile. Nessun servizio in background.')+'</p>')+panel('<h2>'+t('Privacy & local data','Privacy e dati locali')+'</h2><details><summary>'+t('Privacy notice','Informativa privacy')+'</summary><p class="muted">'+t('Addresses, labels, favorites, balance snapshots and prices are stored locally. Requests go to DEX Screener, GeckoTerminal, CoinGecko, PublicNode and public BNB Chain or Solana RPC endpoints, which receive normal network metadata and public addresses on lookups. Optional BSC security scans use our Cloudflare adapter and Tok(In) by Dedaub; the adapter reuses token reports for up to six hours. Expired reports and pseudonymous quota counters older than 32 days are removed on the next uncached request. No user account, analytics, wallet connection, payment or user secret keys. External sites have separate policies.','Indirizzi, etichette, preferiti, saldi e prezzi sono salvati localmente. Le richieste vanno a DEX Screener, GeckoTerminal, CoinGecko, PublicNode e gli endpoint RPC pubblici di BNB Chain o Solana, che ricevono normali metadati di rete e indirizzi pubblici durante i controlli. Le scansioni BSC facoltative usano il nostro adapter Cloudflare e Tok(In) di Dedaub; l’adapter riutilizza i report per un massimo di sei ore. I report scaduti e i contatori pseudonimi più vecchi di 32 giorni vengono eliminati alla successiva richiesta non in cache. Nessun account utente, analytics, collegamento wallet, pagamento o chiavi segrete dell’utente. I siti esterni hanno politiche proprie.')+'</p></details>'+btn('clear-history',t('Clear price history','Cancella storico prezzi'))+btn('clear-data',t('Delete all local data','Elimina tutti i dati locali'),'danger'))+panel('<h2>'+t('Data providers','Fornitori dati')+'</h2>'+link('https://docs.dexscreener.com/api/reference','DEX Screener')+link('https://api.geckoterminal.com/docs/index.html','GeckoTerminal')+link('https://www.coingecko.com','CoinGecko')+link('https://publicnode.com','PublicNode RPC')+link('https://www.onfinality.io/en/networks/solana','OnFinality RPC')+link('https://tokin.dedaub.com/','Tok(In) by Dedaub')+notice(t('Public providers can limit or interrupt access. No paid services, orders, financial advice or subscriptions.','I fornitori pubblici possono limitare o interrompere l’accesso. Nessun servizio a pagamento, ordine, consulenza finanziaria o abbonamento.')))+'<footer>BOB 4.3.2 · Security Edition</footer>'}
 function chart(){
  const cv=$('#chart');if(!cv)return;const ctx=cv.getContext('2d');if(!ctx)return;
  const h=historyData(),base={};for(const p of h)if(!base[p.c])base[p.c]=p.price;
  const data=h.map(p=>({...p,v:chartMode==='pct'?(p.price/base[p.c]-1)*100:p.price}));
  const minD=data[0].date,maxD=data.at(-1).date;let min=Math.min(...data.map(p=>p.v)),max=Math.max(...data.map(p=>p.v));
  if(min===max){const pad=Math.abs(min)*.001||.1;min-=pad;max+=pad}
  const x=p=>50+(p.date-minD)/(maxD-minD||1)*800,y=p=>300-(p.v-min)/(max-min||1)*250;
  ctx.clearRect(0,0,900,340);ctx.font='20px sans-serif';ctx.fillStyle='#a9bacd';ctx.fillText(chartMode==='pct'?pct(max):usd(max),50,34);ctx.fillText(chartMode==='pct'?pct(min):usd(min),50,328);
  ctx.strokeStyle='#303c50';ctx.beginPath();for(let i=0;i<5;i++){const y=50+62.5*i;ctx.moveTo(50,y);ctx.lineTo(850,y)}ctx.stroke();
  for(const [c,color] of [['bsc','#e9c16e'],['solana','#67d8b6']]){const p=data.filter(v=>v.c===c);ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=3;ctx.beginPath();p.forEach((v,i)=>i?ctx.lineTo(x(v),y(v)):ctx.moveTo(x(v),y(v)));ctx.stroke();if(p.length<=180)p.forEach(v=>{ctx.beginPath();ctx.arc(x(v),y(v),3,0,Math.PI*2);ctx.fill()})}
 }
 function chrome(){document.documentElement.lang=lang;$('#language').textContent=t('IT','EN');$('#language').setAttribute('aria-label',t('Change language','Cambia lingua'));$('#install').textContent=t('Install','Installa');
  const tabs={home:'Home',markets:t('Markets','Mercati'),wallets:'Wallet',scanner:'Scanner',bob:'BOB'};
  document.querySelectorAll('[data-page]').forEach(a=>{a.querySelector('.tabtext').textContent=tabs[a.dataset.page];a.dataset.page===page()?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  $('#install-title').textContent=t('Install BOB','Installa BOB');$('#install-ios').textContent=t('On iPhone, open in Safari → Share → Add to Home Screen; enable Open as Web App if offered.','Su iPhone: Safari → Condividi → Aggiungi alla schermata Home; attiva Apri come app web se disponibile.');$('#install-other').textContent=t('On Android or desktop, use the browser installation menu if available.','Su Android o computer, usa il menu di installazione del browser se disponibile.');$('#close-install').textContent=t('Done','Fatto');
 }
 function render(){
  const active=document.activeElement,focusId=active?.id,selection=active instanceof HTMLInputElement?[active.selectionStart,active.selectionEnd]:null;
  root.innerHTML=({home,markets,wallets,scanner,bob:hub})[page()]()+ (storageIssue?notice(t('Local storage unavailable. Changes may not survive closing the app.','Archivio locale non disponibile. Le modifiche potrebbero non essere conservate.')):'');
  chrome();chart();calcRender();
  if(focusId&&root.querySelector('#'+CSS.escape(focusId))){const el=$('#'+CSS.escape(focusId));el.focus({preventScroll:true});if(selection&&el instanceof HTMLInputElement&&selection[0]!=null)el.setSelectionRange(...selection)}
 }
 function marketRender(){if(['home','markets','wallets'].includes(page()))render()}
 async function refresh(){
  if(loading||document.hidden||!navigator.onLine)return;lastStart=Date.now();loading=true;marketErrors.clear();majorError=false;const rev=historyRevision;marketRender();
  const result=await Promise.allSettled([A.quote('bsc'),A.quote('solana'),A.majors()]);
  for(const [i,c] of ['bsc','solana'].entries()){const r=result[i];if(r.status==='fulfilled'){const q=r.value;quotes[c]=q;if(c==="solana")rememberSolPools(q.pools);const last=history.filter(p=>p.c===c).at(-1);if(rev===historyRevision&&(!last||q.date-last.date>=60000))history.push({c,price:q.price,date:q.date,reference:q.reference})}else{delete quotes[c];marketErrors.add(c)}}
  history=history.sort((a,b)=>a.date-b.date).slice(-10080);save('history',history);majors=result[2].status==='fulfilled'?result[2].value:[];majorError=result[2].status!=='fulfilled';lastCheck=Date.now();loading=false;marketRender();
 }
 async function checkWatch(id){
  const w=watches.find(w=>w.id===id);if(!w||watchBusy.has(id))return;watchBusy.add(id);watchError.delete(id);if(page()==='wallets')render();
  try{const b=await A.wallet(w.c,w.a),live=watches.find(w=>w.id===id);if(live){for(const [k,symbol] of [['nat','NAT9481'],['native',C[w.c].native]])if(live.balance&&live.balance[k]!==b[k])activity.unshift({date:b.date,message:C[w.c].short+' '+w.a.slice(0,8)+'…: '+symbol+' '+live.balance[k]+' → '+b[k]});activity=activity.slice(0,50);save('activity',activity);live.balance=b;save('watches',watches)}}catch{watchError.add(id)}finally{watchBusy.delete(id);if(page()==='wallets')render()}
 }
 async function checkAll(){if(checkingAll||watchBusy.size)return;checkingAll=true;render();for(const id of watches.map(w=>w.id))await checkWatch(id);checkingAll=false;if(page()==='wallets')render()}
 function addWatch(){const a=walletInput.trim();if(!A.valid(walletChain,a))walletError=t('Enter a valid public address.','Inserisci un indirizzo pubblico valido.');
  else if(watches.length>=10)walletError=t('The limit is 10 addresses.','Limite di 10 indirizzi.');
  else if(watches.some(w=>w.c===walletChain&&A.match(walletChain,w.a,a)))walletError=t('Address already watched.','Indirizzo già monitorato.');
  else{const id=crypto.randomUUID();watches.push({id,c:walletChain,a,label:walletName.trim().slice(0,40)});save('watches',watches);walletInput='';walletName='';walletError='';render();checkWatch(id);return}render()
 }
 async function scan(){if(scanning)return;const a=scanAddress.trim(),c=scanChain;scanError='';scanResult=null;resetSecurity();if(!A.valid(c,a)){scanError=t('Enter a valid token address.','Inserisci un indirizzo token valido.');render();return}
  scanning=true;const rev=++scanRevision;render();try{const r=await A.scan(c,a,solPoolCache);if(rev===scanRevision){scanResult=r;if(c==="solana"&&A.match(c,a,C.solana.contract))rememberSolPools(r.pools?.pools)}}catch{if(rev===scanRevision)scanError=t('Provider unavailable. Try again.','Fornitore non disponibile. Riprova.')}finally{scanning=false;if(page()==='scanner')render()}
 }
 function language(){lang=t('it','en');save('language',lang);render()}
 function maybeRefresh(){if(auto&&!document.hidden&&navigator.onLine&&Date.now()-lastStart>=120000)refresh();else if(!document.hidden&&['home','markets','wallets'].includes(page())){calcRender();if(!root.contains(document.activeElement))marketRender()}}
 root.addEventListener('input',e=>{const id=e.target.id;if(id==='wallet-address')walletInput=e.target.value;if(id==='wallet-name')walletName=e.target.value;if(id==='scan-address')scanAddress=e.target.value;if(id==='calc-input'){calcInput=e.target.value;calcRender()}});
 root.addEventListener('change',e=>{const id=e.target.id;if(id==='wallet-chain')walletChain=e.target.value;if(id==='scan-chain')scanChain=e.target.value;if(id==='calc-chain'){calcChain=e.target.value;calcRender()}if(id==='calc-mode'){calcMode=e.target.value;calcRender()}});
 root.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='wallet-form')addWatch();if(e.target.id==='scan-form')scan()});
 root.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(!b||b.disabled)return;const id=b.dataset.id;
  switch(b.dataset.action){
   case 'language':language();break;
   case 'auto':auto=!auto;save('auto',auto);render();if(auto)maybeRefresh();break;
   case 'refresh':refresh();break;
   case 'period':period=b.dataset.value;render();break;
   case 'chart-mode':chartMode=b.dataset.value;render();break;
   case 'major-star':{const s=b.dataset.symbol;majorFav=majorFav.includes(s)?majorFav.filter(x=>x!==s):[...majorFav,s];save('majorFav',majorFav);render();break}
   case 'major-filter':onlyFav=!onlyFav;render();break;
   case 'check':checkWatch(id);break;
   case 'check-all':checkAll();break;
   case 'rename':{const w=watches.find(w=>w.id===id);if(w){const s=prompt(t('Local wallet name','Nome locale del wallet'),w.label||'');if(s!==null){w.label=s.trim().slice(0,40);save('watches',watches);render()}}break}
   case 'remove':watches=watches.filter(w=>w.id!==id);watchError.delete(id);save('watches',watches);render();break;
   case 'clear-activity':if(confirm(t('Clear local balance activity?','Cancellare le variazioni locali?'))){activity=[];save('activity',activity);render()}break;
   case 'shortcut':scanChain=b.dataset.chain;scanAddress=C[scanChain].contract;scan();break;
   case 'security-scan':runSecurity();break;
   case 'favorite':if(scanResult){const {c,a}=scanResult;if(favorite(c,a))favorites=favorites.filter(f=>!(f.c===c&&A.match(c,f.a,a)));else if(favorites.length<20)favorites.push({c,a});else{scanError=t('Maximum 20 favorites.','Massimo 20 preferiti.')}save('favorites',favorites);render()}break;
   case 'remove-fav':favorites.splice(Number(b.dataset.index),1);save('favorites',favorites);render();break;
   case 'scan-fav':{const f=favorites[Number(b.dataset.index)];if(f){scanChain=f.c;scanAddress=f.a;scan()}break}
   case 'clear-history':if(confirm(t('Clear recorded price snapshots?','Cancellare lo storico prezzi locale?'))){historyRevision++;history=[];save('history',history);render()}break;
   case 'clear-data':if(confirm(t('Delete watches, activity, favorites and price history?','Eliminare wallet, variazioni, preferiti e storico prezzi?'))){historyRevision++;scanRevision++;solPoolCache=[];history=[];watches=[];activity=[];favorites=[];majorFav=[];scanResult=null;resetSecurity();watchError.clear();for(const k of ['history','watches','activity','favorites','majorFav'])save(k,[]);render()}break;
  }
 });
 window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)});
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e});
 window.addEventListener('appinstalled',()=>{$('#install').hidden=true});
 $('#language').addEventListener('click',language);
 $('#install').addEventListener('click',async()=>{if(installEvent){await installEvent.prompt();installEvent=null}else $('#install-dialog').showModal()});
 $('#close-install').addEventListener('click',()=>$('#install-dialog').close());
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)$('#install').hidden=true;
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
 document.addEventListener('visibilitychange',maybeRefresh);window.addEventListener('online',maybeRefresh);window.addEventListener('offline',marketRender);
 setInterval(maybeRefresh,30000);render();refresh();
})();
