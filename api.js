'use strict';
const BobAPI=(()=>{
 const CHAINS={
  bsc:{name:'BNB Smart Chain',short:'BSC',native:'BNB',contract:'0x87032b5ae73f494068fd5d74fb1c8e271d9c27eb',pool:'0x271ec1badb0e239fcc38b318466014c7eb7e8227',decimals:18,rpc:'https://bsc-rpc.publicnode.com',rpcFallback:'https://bsc-dataseed.bnbchain.org',wrapped:'0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c',explorer:'https://bscscan.com'},
  solana:{name:'Solana',short:'SOL',native:'SOL',contract:'9nKygEazM3b8hRRkyaTxsece2QSMyF1ejHxkJn1ku9V4',pool:'B7npMM4MAip2E6q19xzPLdf27ZM2K9zt4oVVaiD1h9Hh',decimals:5,rpc:'https://solana-rpc.publicnode.com',rpcFallback:'https://api.mainnet.solana.com',wrapped:'So11111111111111111111111111111111111111112',explorer:'https://solscan.io'}
 };
 const POOLS=[
  {id:'bsc-v3',c:'bsc',address:CHAINS.bsc.pool,label:'PancakeSwap V3',fee:'0.25%'},
  {id:'sol-clmm',c:'solana',address:'BQvg1mqRoyUX4cLtJTjYzfKxhgsVn7ETsgrrcJm3Qqfc',label:'Raydium CLMM',fee:'0.25%'},
  {id:'sol-cpmm',c:'solana',address:CHAINS.solana.pool,label:'Raydium CPMM',fee:null}
 ];
 const ALPH='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
 const coins=[['bitcoin','BTC','Bitcoin'],['ethereum','ETH','Ethereum'],['binancecoin','BNB','BNB'],['solana','SOL','Solana']];
 const match=(chain,a,b)=>typeof a==='string'&&typeof b==='string'&&(chain==='bsc'?a.toLowerCase()===b.toLowerCase():a===b);
 function valid(chain,a){
  if(typeof a!=='string')return false;
  if(chain==='bsc')return /^0x[0-9a-f]{40}$/i.test(a)&&a.startsWith('0x');
  if(chain!=='solana'||a.length<32||a.length>44)return false;
  let n=0n;for(const c of a){const i=ALPH.indexOf(c);if(i<0)return false;n=n*58n+BigInt(i)}
  let bytes=0;while(n){bytes++;n>>=8n}return bytes+(a.match(/^1*/)?.[0].length||0)===32;
 }
 function num(v){return (typeof v==='string'&&v.trim()!==''||typeof v==='number')&&Number.isFinite(Number(v))?Number(v):null}
 function uint(v){
  if(typeof v==='number'&&!Number.isSafeInteger(v))throw Error('Unsupported numeric response');
  if(typeof v==='bigint'&&v>=0n)return v;
  if(typeof v==='number'&&Number.isSafeInteger(v)&&v>=0)return BigInt(v);
  if(typeof v==='string'&&/^(?:0x[0-9a-f]+|[0-9]+)$/i.test(v))return BigInt(v);
  throw Error('Unsupported integer response');
 }
 function units(v,d){const n=uint(v);if(!Number.isInteger(d)||d<0||d>255)throw Error('Invalid decimals');if(d===0)return n.toString();const den=10n**BigInt(d);const f=(n%den).toString().padStart(d,'0').replace(/0+$/,'');return (n/den).toString()+(f?'.'+f:'')}
 function explorer(c,a,token=false){if(!valid(c,a))throw Error('Invalid address');return CHAINS[c].explorer+(token?'/token/':c==='bsc'?'/address/':'/account/')+a}
 async function fetchJSON(url,body){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8500);
  try{
   const res=await fetch(url,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json','Accept':'application/json'}:{'Accept':'application/json'},body:body?JSON.stringify(body):undefined,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});
   if(!res.ok)throw Error('Provider unavailable ('+res.status+')');
   return await res.json();
  }finally{clearTimeout(timer)}
 }
 async function rpc(c,method,params){
  // Read only; alternate public RPC is attempted only if the first fails.
  for(const endpoint of [CHAINS[c].rpc,CHAINS[c].rpcFallback]){
   try{const r=await fetchJSON(endpoint,{jsonrpc:'2.0',id:1,method,params});if(r.error||r.result==null)throw Error('RPC unavailable');return r.result}catch{}
  }
  throw Error('RPC providers unavailable');
 }
 function poolLink(c,p,source){return source==='GeckoTerminal'?'https://www.geckoterminal.com/'+c+'/pools/'+p:'https://dexscreener.com/'+c+'/'+p}
 function related(p,field){return p?.relationships?.[field]?.data?.id?.split('_').slice(1).join('_')||''}
 function nonnegative(v){const n=num(v);return n!==null&&n>=0?n:null}
 function positive(v){const n=num(v);return n!==null&&n>0?n:null}
 function poolMatch(c,base,other,contract,wrapped){
  return (match(c,base,contract)&&match(c,other,wrapped))||(match(c,other,contract)&&match(c,base,wrapped));
 }
 function dexPool(p,spec){
  const c=spec.c,chain=CHAINS[c],base=p?.baseToken?.address,other=p?.quoteToken?.address;
  if(p?.chainId!==c||!match(c,p.pairAddress,spec.address)||!poolMatch(c,base,other,chain.contract,chain.wrapped))return null;
  const isBase=match(c,base,chain.contract),baseUSD=positive(p.priceUsd),ratio=positive(p.priceNative);
  // DEX Screener priceUsd is the base token's USD price.
  const price=isBase?baseUSD:baseUSD!==null&&ratio!==null?positive(baseUSD/ratio):null;
  if(price===null)return null;
  return {...spec,price,liquidity:nonnegative(p.liquidity?.usd),volume:nonnegative(p.volume?.h24),change:isBase?num(p.priceChange?.h24):null,source:'DEX Screener',url:poolLink(c,spec.address),date:Date.now()};
 }
 function geckoPool(p,spec){
  const c=spec.c,chain=CHAINS[c],a=p?.attributes,base=related(p,'base_token'),other=related(p,'quote_token');
  if(!a||!match(c,a.address,spec.address)||!poolMatch(c,base,other,chain.contract,chain.wrapped))return null;
  const isBase=match(c,base,chain.contract),price=positive(a[isBase?'base_token_price_usd':'quote_token_price_usd']);
  if(price===null)return null;
  return {...spec,price,liquidity:nonnegative(a.reserve_in_usd),volume:nonnegative(a.volume_usd?.h24),change:isBase?num(a.price_change_percentage?.h24):null,source:'GeckoTerminal',url:poolLink(c,spec.address,'GeckoTerminal'),date:Date.now()};
 }
 const dexTokenURL=(c,a)=>'https://api.dexscreener.com/token-pairs/v1/'+c+'/'+a;
 const geckoTokenURL=(c,a)=>'https://api.geckoterminal.com/api/v2/networks/'+c+'/tokens/'+a+'/pools';
 const dexDirectURL=(c,a)=>'https://api.dexscreener.com/latest/dex/pairs/'+c+'/'+a;
 const geckoDirectURL=(c,a)=>'https://api.geckoterminal.com/api/v2/networks/'+c+'/pools/'+a;
 const get=async url=>{try{return await fetchJSON(url)}catch{return null}};
 const dexRows=r=>Array.isArray(r)?r:Array.isArray(r?.pairs)?r.pairs:[];
 const geckoRows=r=>Array.isArray(r?.data)?r.data:r?.data?[r.data]:[];
 const completeness=p=>p?1+Number(p.liquidity!==null)+Number(p.volume!==null):0;
 const choose=(...ps)=>ps.filter(Boolean).sort((a,b)=>completeness(b)-completeness(a))[0]||null;
 function fromLists(spec,d,g){return choose(...dexRows(d).map(p=>dexPool(p,spec)),...geckoRows(g).map(p=>geckoPool(p,spec)))}
 let solQuotePending=null;
 function quote(c){
  if(c!=='solana')return fetchQuote(c);
  if(!solQuotePending)solQuotePending=fetchQuote(c).finally(()=>{solQuotePending=null});
  return solQuotePending;
 }
 async function fetchQuote(c){
  if(!CHAINS[c])throw Error('Unsupported chain');
  const specs=POOLS.filter(p=>p.c===c),a=CHAINS[c].contract;
  // Token-pool discovery is independent of the exact-pair endpoint. Both sources
  // are queried concurrently so one can fill gaps even if the other fails.
  const [d,g]=await Promise.all([get(dexTokenURL(c,a)),get(geckoTokenURL(c,a))]);
  const pools=await Promise.all(specs.map(async spec=>{
   let q=fromLists(spec,d,g);
   if(completeness(q)<3){
    const [dd,gg]=await Promise.all([get(dexDirectURL(c,spec.address)),get(geckoDirectURL(c,spec.address))]);
    q=choose(q,fromLists(spec,dd,gg));
   }
   return q||{...spec,price:null,liquidity:null,volume:null,change:null,source:null,url:poolLink(c,spec.address,'GeckoTerminal'),date:null};
  }));
  // Fixed chain reference: BSC V3, Solana CLMM (CPMM only when CLMM unavailable).
  const available=pools.filter(p=>p.price>0),ref=available[0];
  if(!ref)throw Error('No matching pool quote');
  const sum=key=>{const values=pools.map(p=>p[key]).filter(v=>v!==null);return values.length?values.reduce((a,b)=>a+b,0):null};
  return {c,price:ref.price,change:ref.change,source:ref.source,url:ref.url,date:ref.date,reference:ref.id,referenceLabel:ref.label,pools,
   liquidity:sum('liquidity'),volume:sum('volume'),available:available.length,expected:specs.length,
   liquidityCount:pools.filter(p=>p.liquidity!==null).length,volumeCount:pools.filter(p=>p.volume!==null).length};
 }
 async function majors(){const r=await fetchJSON('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,binancecoin,solana&vs_currencies=usd&include_24hr_change=true');return coins.map(([id,symbol,name])=>({symbol,name,price:positive(r[id]?.usd),change:num(r[id]?.usd_24h_change)}))}
 async function wallet(c,a){
  if(!valid(c,a))throw Error('Enter a valid public address');
  const chain=CHAINS[c];
  if(c==='bsc'){
   const [coin,nat]=await Promise.all([rpc(c,'eth_getBalance',[a,'latest']),rpc(c,'eth_call',[{to:chain.contract,data:'0x70a08231'+a.slice(2).toLowerCase().padStart(64,'0')},'latest'])]);
   return {nat:units(nat,18),native:units(coin,18),date:Date.now()};
  }
  const [coin,accounts]=await Promise.all([rpc(c,'getBalance',[a,{commitment:'confirmed'}]),rpc(c,'getTokenAccountsByOwner',[a,{mint:chain.contract},{encoding:'jsonParsed',commitment:'confirmed'}])]);
  if(!Array.isArray(accounts.value))throw Error('Unsupported RPC response');
  let sum=0n;for(const account of accounts.value){const t=account?.account?.data?.parsed?.info?.tokenAmount;if(t?.decimals!==chain.decimals)throw Error('Unexpected token decimals');sum+=uint(t.amount)}
  return {nat:units(sum,chain.decimals),native:units(coin.value,9),date:Date.now()};
 }

 // Fixed, read-only Helius gateway: NAT9481 Solana only. Never expose a key.
 const heliusSupplyEndpoint='https://bob-solana-432.silent-shadow-2b1d.workers.dev/v1/supply';
 async function heliusSupply(){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),23000);
  try{
   const r=await fetch(heliusSupplyEndpoint,{method:'GET',headers:{Accept:'application/json'},credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal});
   if(!r.ok)throw Error('Helius Worker unavailable');
   const v=await r.json();
   if(v?.ok!==true||v.mint!==CHAINS.solana.contract||typeof v.amount!=='string'||!/^(0|[1-9][0-9]{0,19})$/.test(v.amount)||BigInt(v.amount)>18446744073709551615n||v.decimals!==5||!Number.isSafeInteger(v.slot)||v.slot<0||!Number.isSafeInteger(v.fetchedAt)||v.fetchedAt<=0)throw Error('Invalid Helius supply');
   return {supply:units(v.amount,v.decimals),decimals:v.decimals,source:'Helius via BOB Worker',method:'getTokenSupply',date:v.fetchedAt,slot:v.slot};
  }finally{clearTimeout(timer)}
 }
 async function supply(c,a){
  if(c==='bsc'){
   const [s,d]=await Promise.all([rpc(c,'eth_call',[{to:a,data:'0x18160ddd'},'latest']),rpc(c,'eth_call',[{to:a,data:'0x313ce567'},'latest'])]);
   const decimals=Number(uint(d));return {supply:units(s,decimals),decimals};
  }
  if(match('solana',a,CHAINS.solana.contract))try{return await heliusSupply()}catch{}
  const sources=[[CHAINS.solana.rpc,'PublicNode'],[CHAINS.solana.rpcFallback,'Solana mainnet'],['https://solana.api.onfinality.io/public','OnFinality']];
  const programs=['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA','TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'];
  for(const [endpoint,source] of sources){
   for(const method of ['getTokenSupply','getAccountInfo']){
    let response;
    const options=method==='getAccountInfo'?{encoding:'jsonParsed',commitment:'finalized'}:{commitment:'finalized'};
    try{response=await fetchJSON(endpoint,{jsonrpc:'2.0',id:1,method,params:[a,options]})}catch{break}
    if(response?.error||!response?.result?.value)continue;
    const v=response.result.value;
    let amount=v.amount,decimals=v.decimals;
    if(method==='getAccountInfo'){
     const p=v.data?.parsed;
     if(!programs.includes(v.owner)||p?.type!=='mint'||p.info?.isInitialized!==true)continue;
     amount=p.info.supply;decimals=p.info.decimals;
    }
    if(typeof amount!=='string'||!/^\d+$/.test(amount)||!Number.isInteger(decimals)||decimals<0||decimals>255)continue;
    return {supply:units(amount,decimals),decimals,source,method,date:Date.now(),slot:Number.isSafeInteger(response.result.context?.slot)?response.result.context.slot:null};
   }
  }
  throw Error('Solana mint unavailable');
 }
 async function scanPools(c,a,previous=[]){
  if(c==='solana'&&match(c,a,CHAINS.solana.contract)){
   const now=Date.now(),specs=POOLS.filter(p=>p.c==='solana');
   const recent=specs.map(s=>previous.find(p=>p.id===s.id&&p.address===s.address&&p.c===s.c&&p.price>0&&Number.isFinite(p.date)&&now-p.date>=0&&now-p.date<=300000)).filter(Boolean);
   let q=null;
   const reuse=recent.length===specs.length&&recent.every(p=>now-p.date<=30000);
   if(!reuse)try{q=await quote(c)}catch{}
   const pools=specs.map(s=>{
    const fresh=q?.pools?.find(p=>p.id===s.id&&p.price>0),p=fresh||recent.find(p=>p.id===s.id&&Date.now()-p.date<=300000);
    return p?{...p,cached:!fresh,name:'NAT9481 / SOL',dex:p.label+' · '+p.source}:null;
   }).filter(Boolean);
   if(!pools.length)throw Error('No matching pool quote');
   return {expected:specs.length,pools,source:[...new Set(pools.map(p=>p.source))].join(' / ')};
  }
  if(match(c,a,CHAINS[c].contract)){
   const q=await quote(c);
   return {expected:q.expected,pools:q.pools.filter(p=>p.price>0).map(p=>({...p,name:'NAT9481 / '+(c==='bsc'?'WBNB':'SOL'),dex:p.label+' · '+p.source})),source:[...new Set(q.pools.filter(p=>p.price>0).map(p=>p.source))].join(' / ')};
  }
  try{
   const r=await fetchJSON('https://api.dexscreener.com/token-pairs/v1/'+c+'/'+a);
   const p=r.filter(p=>p.chainId===c&&valid(c,p.pairAddress)&&(match(c,p.baseToken?.address,a)||match(c,p.quoteToken?.address,a))).map(p=>({name:(p.baseToken?.symbol||'?')+' / '+(p.quoteToken?.symbol||'?'),dex:p.dexId||'DEX',price:match(c,p.baseToken?.address,a)?positive(p.priceUsd):positive(p.priceUsd)&&positive(p.priceNative)?positive(Number(p.priceUsd)/Number(p.priceNative)):null,liquidity:num(p.liquidity?.usd),volume:num(p.volume?.h24),url:poolLink(c,p.pairAddress)}));
   if(p.length)return {pools:p.sort((a,b)=>(b.liquidity||0)-(a.liquidity||0)).slice(0,8),source:'DEX Screener'};
  }catch{}
  const r=await fetchJSON('https://api.geckoterminal.com/api/v2/networks/'+c+'/tokens/'+a+'/pools');
  if(!Array.isArray(r.data))throw Error('Unsupported response');
  const p=r.data.filter(p=>valid(c,p.attributes?.address)&&(match(c,related(p,'base_token'),a)||match(c,related(p,'quote_token'),a))).map(p=>({name:p.attributes.name||'Pool',dex:'GeckoTerminal',price:num(p.attributes[match(c,related(p,'base_token'),a)?'base_token_price_usd':'quote_token_price_usd']),liquidity:num(p.attributes.reserve_in_usd),volume:num(p.attributes.volume_usd?.h24),url:poolLink(c,p.attributes.address,'GeckoTerminal')}));
  return {pools:p.sort((a,b)=>(b.liquidity||0)-(a.liquidity||0)).slice(0,8),source:'GeckoTerminal'};
 }
 async function scan(c,a,previous=[]){if(!valid(c,a))throw Error('Enter a valid token address');const [meta,pools]=await Promise.allSettled([supply(c,a),scanPools(c,a,previous)]);return {c,a,meta:meta.status==='fulfilled'?meta.value:null,pools:pools.status==='fulfilled'?pools.value:null}}
 // Read-only ownership getters at one block; no inference about other privileges.
 const decodeOwner=v=>typeof v==='string'&&/^0x0{24}[0-9a-f]{40}$/i.test(v)?'0x'+v.slice(-40).toLowerCase():null;
 async function ownership(a){
  if(!valid('bsc',a))throw Error('invalid_address');
  const block=await rpc('bsc','eth_blockNumber',[]);if(typeof block!=='string'||!/^0x[0-9a-f]+$/i.test(block))throw Error('invalid_block');
  const results=await Promise.allSettled(['0x8da5cb5b','0x893d20e8'].map(data=>rpc('bsc','eth_call',[{to:a,data},block])));
  const values=results.map(r=>r.status==='fulfilled'?decodeOwner(r.value):null);
  return {owner:values[0],getOwner:values[1],block:BigInt(block).toString(),date:Date.now()};
 }
 function securityEndpoint(base=typeof BobSecurityConfig==='undefined'?'':BobSecurityConfig.endpoint){
  try{const u=new URL(base);if(u.protocol!=='https:'||!u.hostname.endsWith('.workers.dev')||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash)return null;return u.origin}catch{return null}
 }
 async function security(a,base){
  if(!valid('bsc',a))throw Error('invalid_address');const endpoint=securityEndpoint(base);if(!endpoint)throw Error('not_configured');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000);
  try{
   const r=await fetch(endpoint+'/v1/scan/'+a.toLowerCase(),{headers:{Accept:'application/json'},credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});
   let b;try{b=await r.json()}catch{throw Error('provider_unavailable')}
   if(!r.ok||!b.ok)throw Error(typeof b.code==='string'?b.code:'provider_unavailable');
   const q=b.result;if(!q||q.version!==1||q.chain!=='bsc'||!match('bsc',q.address,a)||!['danger','warning','safe','not_tested'].includes(q.verdict)||!Array.isArray(q.flags)||!q.flags.length||q.flags.length>100||!Number.isFinite(q.fetchedAt))throw Error('invalid_response');
   const flags=q.flags.map(f=>{if(!f||typeof f.key!=='string'||typeof f.label!=='string')throw Error('invalid_response');return {...f,status:['danger','warning','info','notice','safe','unknown','neutralized'].includes(f.status)?f.status:'unknown'}});
   return {...q,flags,cached:b.cached===true};
  }finally{clearTimeout(timer)}
 }
 return {CHAINS,POOLS,coins,match,valid,units,quote,majors,wallet,scan,explorer,ownership,security,securityEndpoint};

})();
if(typeof module!=='undefined')module.exports=BobAPI;
