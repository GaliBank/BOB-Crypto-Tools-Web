const assert=require('node:assert/strict');
const {test}=require('node:test');
const A=require('../api.js'),C=A.CHAINS;
const mock=fn=>{global.fetch=async (url,options)=>({ok:true,json:async()=>fn(new URL(url),options?.body?JSON.parse(options.body):null)})};
test('address validation and exact balances',()=>{
 assert(A.valid('bsc',C.bsc.contract));assert(A.valid('solana',C.solana.contract));assert(!A.valid('solana','invalid'));assert(!A.valid('bsc','0x123'));
 assert(A.valid('solana','11111111111111111111111111111111'));assert.equal(A.units('999999999999999999999999999999999999',18),'999999999999999999.999999999999999999');assert.equal(A.units('0x0',18),'0');assert.throws(()=>A.units(2**54,9));
});
const [bv,cl,cp]=A.POOLS;
const d=(spec,price='0.00000000007767',liquidity=100,volume=0)=>({chainId:spec.c,pairAddress:spec.address,baseToken:{address:C[spec.c].contract,symbol:'NAT9481'},quoteToken:{address:C[spec.c].wrapped,symbol:C[spec.c].native},priceUsd:price,liquidity:{usd:liquidity},volume:{h24:volume},priceChange:{h24:1}});
const g=(spec,price='0.00000000007865',liquidity='2596.01',volume='0')=>({attributes:{address:spec.address,base_token_price_usd:price,reserve_in_usd:liquidity,volume_usd:{h24:volume},price_change_percentage:{h24:'0'}},relationships:{base_token:{data:{id:spec.c+'_'+C[spec.c].contract}},quote_token:{data:{id:spec.c+'_'+C[spec.c].wrapped}}}});
test('three distinct matching pools, fallback, reference and sums',async()=>{
 mock(u=>{const c=u.pathname.includes('/solana/')?'solana':'bsc';if(u.hostname.includes('dexscreener'))return c==='bsc'?[]:[d(cl,'0.00000000007767',482,0),d(cp,'0.00000000007655',442,3)];
 return c==='bsc'?{data:[g(bv)]}:{data:[g(cl),g(cp)]};
 });
 const b=await A.quote('bsc'),s=await A.quote('solana');assert.equal(b.source,'GeckoTerminal');assert.equal(b.volume,0);assert.equal(s.source,'DEX Screener');assert.equal(s.price,0.00000000007767);assert.equal(s.reference,'sol-clmm');assert.equal(s.available,2);assert.equal(s.liquidity,924);assert.equal(s.volume,3);assert.equal(s.pools[1].address,cp.address);
});
test('direct fallback finds missing CLMM and validates reversed token orientation',async()=>{
 const p=d(cl,'60',480,0);[p.baseToken,p.quoteToken]=[p.quoteToken,p.baseToken];p.priceNative='800000000000';
 mock(u=>u.hostname.includes('dexscreener')?(u.pathname.includes(cl.address)?{pairs:[p]}:u.pathname.includes('token-pairs')?[d(cp)]:[]):{data:[]});
 const q=await A.quote('solana');assert.equal(q.available,2);assert.equal(q.price,60/800000000000);assert.equal(q.reference,'sol-clmm');assert.equal(q.change,null);
});
test('partial data and exact zero preserved; CPMM fallback; reject wrong pair',async()=>{
 const wrong=d(cl);wrong.quoteToken.address=C.solana.contract;
 mock(u=>u.hostname.includes('dexscreener')?[wrong,d(cp,'0.00000000007767',null,0)]:{data:[]});
 const s=await A.quote('solana');assert.equal(s.reference,'sol-cpmm');assert.equal(s.available,1);assert.equal(s.liquidity,null);assert.equal(s.volume,0);assert.equal(s.pools[0].price,null);assert.equal(s.liquidityCount,0);assert.equal(s.volumeCount,1);
 mock(()=>({data:g(cp)}));await assert.rejects(A.quote('bsc'));
});
test('Gecko reverse and direct endpoint',async()=>{
 const p=g(bv);[p.relationships.base_token,p.relationships.quote_token]=[p.relationships.quote_token,p.relationships.base_token];p.attributes.quote_token_price_usd='0.00000000007865';p.attributes.base_token_price_usd='600';
 mock(u=>u.hostname.includes('geckoterminal')&&u.pathname.endsWith(bv.address)?{data:p}:{data:[]});
 const q=await A.quote('bsc');assert.equal(q.price,.00000000007865);assert.equal(q.change,null);
});
test('RPC fallback is used for read-only supply',async()=>{
 mock((u,b)=>u.hostname.includes('publicnode')?{error:{message:'unavailable'}}:b?{result:{value:{amount:'1000000',decimals:5}}}:{data:[]});
 const s=await A.scan('solana',C.solana.contract);assert.equal(s.meta.supply,'10');
});
test('BSC and SOL wallet checks and token scanner',async()=>{
 mock((u,b)=>{
  const c=u.hostname.includes('solana')||u.pathname.includes('/solana/')?'solana':'bsc';
  if(u.hostname.includes('dexscreener'))return [{chainId:c,pairAddress:C[c].pool,baseToken:{address:C[c].contract,symbol:'NAT9481'},quoteToken:{address:C[c].wrapped,symbol:C[c].native},priceUsd:'0.00000000007767',liquidity:{usd:448.67},dexId:'dex'}];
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
