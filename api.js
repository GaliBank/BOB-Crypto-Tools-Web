'use strict';
const BobAPI=(()=>{
 const CHAINS={
  bsc:{name:'BNB Smart Chain',short:'BSC',native:'BNB',contract:'0x87032b5ae73f494068fd5d74fb1c8e271d9c27eb',pool:'0x271ec1badb0e239fcc38b318466014c7eb7e8227',decimals:18,rpc:'https://bsc-rpc.publicnode.com',explorer:'https://bscscan.com'},
  solana:{name:'Solana',short:'SOL',native:'SOL',contract:'9nKygEazM3b8hRRkyaTxsece2QSMyF1ejHxkJn1ku9V4',pool:'B7npMM4MAip2E6q19xzPLdf27ZM2K9zt4oVVaiD1h9Hh',decimals:5,rpc:'https://solana-rpc.publicnode.com',explorer:'https://solscan.io'}
 };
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
  const res=await fetch(url,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json','Accept':'application/json'}:{'Accept':'application/json'},body:body?JSON.stringify(body):undefined,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
  if(!res.ok)throw Error('Provider unavailable ('+res.status+')');
  return res.json();
 }
 async function rpc(c,method,params){
  const r=await fetchJSON(CHAINS[c].rpc,{jsonrpc:'2.0',id:1,method,params});
  if(r.error||r.result==null)throw Error('RPC unavailable');
  return r.result;
 }
 function poolLink(c,p,source){return source==='GeckoTerminal'?'https://www.geckoterminal.com/'+c+'/pools/'+p:'https://dexscreener.com/'+c+'/'+p}
 function related(p,field){return p?.relationships?.[field]?.data?.id?.split('_').slice(1).join('_')||''}
 async function quote(c){
  const chain=CHAINS[c];
  try{
   const r=await fetchJSON('https://api.dexscreener.com/latest/dex/pairs/'+c+'/'+chain.pool);
   const p=r.pairs?.find(p=>p.chainId===c&&match(c,p.pairAddress,chain.pool)&&match(c,p.baseToken?.address,chain.contract));
   const price=num(p?.priceUsd);if(p&&price>0)return {c,price,liquidity:num(p.liquidity?.usd),volume:num(p.volume?.h24),change:num(p.priceChange?.h24),source:'DEX Screener',url:poolLink(c,chain.pool),date:Date.now()};
  }catch{}
  const r=await fetchJSON('https://api.geckoterminal.com/api/v2/networks/'+c+'/pools/'+chain.pool);
  const p=r.data,a=p?.attributes;const base=match(c,related(p,'base_token'),chain.contract),other=match(c,related(p,'quote_token'),chain.contract);
  const price=num(a?.[base?'base_token_price_usd':'quote_token_price_usd']);
  if(!a||!(base||other)||!(price>0)||!match(c,a.address,chain.pool))throw Error('No matching pool quote');
  return {c,price,liquidity:num(a.reserve_in_usd),volume:num(a.volume_usd?.h24),change:base?num(a.price_change_percentage?.h24):null,source:'GeckoTerminal',url:poolLink(c,chain.pool,'GeckoTerminal'),date:Date.now()};
 }
 async function majors(){const r=await fetchJSON('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,binancecoin,solana&vs_currencies=usd&include_24hr_change=true');return coins.map(([id,symbol,name])=>({symbol,name,price:num(r[id]?.usd),change:num(r[id]?.usd_24h_change)}))}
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
 async function supply(c,a){
  if(c==='bsc'){
   const [s,d]=await Promise.all([rpc(c,'eth_call',[{to:a,data:'0x18160ddd'},'latest']),rpc(c,'eth_call',[{to:a,data:'0x313ce567'},'latest'])]);
   const decimals=Number(uint(d));return {supply:units(s,decimals),decimals};
  }
  const r=(await rpc(c,'getTokenSupply',[a,{commitment:'confirmed'}])).value;
  return {supply:units(r.amount,r.decimals),decimals:r.decimals};
 }
 async function scanPools(c,a){
  try{
   const r=await fetchJSON('https://api.dexscreener.com/token-pairs/v1/'+c+'/'+a);
   const p=r.filter(p=>p.chainId===c&&valid(c,p.pairAddress)&&(match(c,p.baseToken?.address,a)||match(c,p.quoteToken?.address,a))).map(p=>({name:(p.baseToken?.symbol||'?')+' / '+(p.quoteToken?.symbol||'?'),dex:p.dexId||'DEX',price:match(c,p.baseToken?.address,a)?num(p.priceUsd):null,liquidity:num(p.liquidity?.usd),volume:num(p.volume?.h24),url:poolLink(c,p.pairAddress)}));
   if(p.length)return {pools:p.sort((a,b)=>(b.liquidity||0)-(a.liquidity||0)).slice(0,8),source:'DEX Screener'};
  }catch{}
  const r=await fetchJSON('https://api.geckoterminal.com/api/v2/networks/'+c+'/tokens/'+a+'/pools');
  if(!Array.isArray(r.data))throw Error('Unsupported response');
  const p=r.data.filter(p=>valid(c,p.attributes?.address)&&(match(c,related(p,'base_token'),a)||match(c,related(p,'quote_token'),a))).map(p=>({name:p.attributes.name||'Pool',dex:'GeckoTerminal',price:num(p.attributes[match(c,related(p,'base_token'),a)?'base_token_price_usd':'quote_token_price_usd']),liquidity:num(p.attributes.reserve_in_usd),volume:num(p.attributes.volume_usd?.h24),url:poolLink(c,p.attributes.address,'GeckoTerminal')}));
  return {pools:p.sort((a,b)=>(b.liquidity||0)-(a.liquidity||0)).slice(0,8),source:'GeckoTerminal'};
 }
 async function scan(c,a){if(!valid(c,a))throw Error('Enter a valid token address');const [meta,pools]=await Promise.allSettled([supply(c,a),scanPools(c,a)]);return {c,a,meta:meta.status==='fulfilled'?meta.value:null,pools:pools.status==='fulfilled'?pools.value:null}}
 return {CHAINS,coins,match,valid,units,quote,majors,wallet,scan,explorer};
})();
if(typeof module!=='undefined')module.exports=BobAPI;
