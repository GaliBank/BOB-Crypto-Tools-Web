const assert=require('node:assert/strict');
const {test}=require('node:test');
const A=require('../api.js'),C=A.CHAINS;
const mock=fn=>{global.fetch=async (url,options)=>({ok:true,json:async()=>fn(new URL(url),options?.body?JSON.parse(options.body):null)})};
test('address validation and exact balances',()=>{
 assert(A.valid('bsc',C.bsc.contract));assert(A.valid('solana',C.solana.contract));assert(!A.valid('solana','invalid'));assert(!A.valid('bsc','0x123'));
 assert(A.valid('solana','11111111111111111111111111111111'));assert.equal(A.units('999999999999999999999999999999999999',18),'999999999999999999.999999999999999999');assert.equal(A.units('0x0',18),'0');assert.throws(()=>A.units(2**54,9));
});
test('validated BSC fallback and Solana quotes',async()=>{
 mock(u=>{const c=u.pathname.includes('/solana/')?'solana':'bsc';if(u.hostname.includes('dexscreener'))return c==='bsc'?{pairs:[]}:{pairs:[{chainId:c,pairAddress:C[c].pool,baseToken:{address:C[c].contract},priceUsd:'0.00000000007767',liquidity:{usd:448.67},volume:{h24:4.69},priceChange:{h24:.74}}]};
 return {data:{attributes:{address:C[c].pool,base_token_price_usd:'0.00000000007865',reserve_in_usd:'2596.01',volume_usd:{h24:'0'},price_change_percentage:{h24:'0'}},relationships:{base_token:{data:{id:c+'_'+C[c].contract}}}}}
 });
 const b=await A.quote('bsc'),s=await A.quote('solana');assert.equal(b.source,'GeckoTerminal');assert.equal(b.volume,0);assert.equal(s.source,'DEX Screener');assert.equal(s.price,0.00000000007767);
 mock(()=>({data:{attributes:{address:C.bsc.pool,base_token_price_usd:'1'},relationships:{base_token:{data:{id:'bsc_wrong'}}}}}));await assert.rejects(A.quote('bsc'));
});
test('BSC and SOL wallet checks and token scanner',async()=>{
 mock((u,b)=>{
  const c=u.hostname.includes('solana')||u.pathname.includes('/solana/')?'solana':'bsc';
  if(u.hostname.includes('dexscreener'))return [{chainId:c,pairAddress:C[c].pool,baseToken:{address:C[c].contract,symbol:'NAT9481'},quoteToken:{address:C[c].pool,symbol:C[c].native},priceUsd:'0.00000000007767',liquidity:{usd:448.67},dexId:'dex'}];
  let result;
  if(b.method==='eth_getBalance')result='0xde0b6b3a7640000';
  if(b.method==='eth_call'){let d=b.params[0].data;result=d==='0x313ce567'?'0x12':'0x'+(123456789012345678901234n).toString(16)}
  if(b.method==='getBalance')result={value:1000000000};
  if(b.method==='getTokenAccountsByOwner')result={value:[{account:{data:{parsed:{info:{tokenAmount:{amount:'1000000',decimals:5}}}}}}]};
  if(b.method==='getTokenSupply')result={value:{amount:'100000000000000',decimals:5}};
  return {jsonrpc:'2.0',id:1,result};
 });
 const b=await A.wallet('bsc',C.bsc.contract),s=await A.wallet('solana',C.solana.contract);assert.equal(b.native,'1');assert.equal(b.nat,'123456.789012345678901234');assert.equal(s.native,'1');assert.equal(s.nat,'10');
 const bs=await A.scan('bsc',C.bsc.contract),ss=await A.scan('solana',C.solana.contract);assert.equal(bs.meta.decimals,18);assert.equal(ss.meta.supply,'1000000000');assert.equal(bs.pools.pools.length,1);assert.equal(ss.pools.pools[0].name,'NAT9481 / SOL');
});
test('provider errors do not become zero balances or false audit results',async()=>{
 mock(()=>({error:{message:'unavailable'}}));
 await assert.rejects(A.wallet('bsc',C.bsc.contract));const r=await A.scan('solana',C.solana.contract);assert.equal(r.meta,null);assert.equal(r.pools,null);
});
