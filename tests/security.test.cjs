const {test}=require('node:test'),assert=require('node:assert/strict');
const A=require('../api.js');const a=A.CHAINS.bsc.contract,zero='0x'+'0'.repeat(40);
const url='https://bob-security-43.example.workers.dev';
const response=(body,ok=true)=>({ok,json:async()=>body});
test('BSC owner getters pinned to one block, no write methods',async()=>{
 let calls=[];global.fetch=async(u,o)=>{const b=JSON.parse(o.body);calls.push(b);return response({result:b.method==='eth_blockNumber'?'0x123':'0x'+'0'.repeat(64)})};
 const r=await A.ownership(a);assert.equal(r.owner,zero);assert.equal(r.getOwner,zero);assert.equal(r.block,'291');assert.deepEqual(calls.map(x=>x.method),['eth_blockNumber','eth_call','eth_call']);assert(calls.slice(1).every(x=>x.params[1]==='0x123'));assert.deepEqual(calls.slice(1).map(x=>x.params[0].data),['0x8da5cb5b','0x893d20e8']);
});
test('missing or malformed owner response never becomes renounced',async()=>{
 global.fetch=async(u,o)=>{const b=JSON.parse(o.body);return response({result:b.method==='eth_blockNumber'?'0x10':b.params[0].data==='0x8da5cb5b'?'0x0':'0x'+'0'.repeat(64)})};
 const r=await A.ownership(a);assert.equal(r.owner,null);assert.equal(r.getOwner,zero);
});
test('security backend configuration is HTTPS workers.dev and never uses an API key',async()=>{
 for(const x of ['','http://x.workers.dev','https://workers.dev','https://x.workers.dev/a','https://evil.com','https://x.workers.dev?api_key=x','https://u@x.workers.dev'])assert.equal(A.securityEndpoint(x),null);
 let hits=0;global.fetch=async(u,o)=>{hits++;assert.equal(u,url+'/v1/scan/'+a);assert.equal(o.headers['X-API-Key'],undefined);return response({ok:true,cached:true,result:{version:1,chain:'bsc',address:a,verdict:'warning',flags:[{key:'mint_or_burn_function',label:'Mint / Burn',status:'warning'},{key:'new',label:'Unknown',status:'new'}],fetchedAt:Date.now()}})};
 const result=await A.security(a,url);assert.equal(result.verdict,'warning');assert.equal(result.flags[1].status,'unknown');assert(result.cached);assert.equal(hits,1);
 await assert.rejects(A.security(a,''),/not_configured/);await assert.rejects(A.security(A.CHAINS.solana.contract,url),/invalid_address/);assert.equal(hits,1);
});
test('security rejects wrong address and reports quota failures without a verdict',async()=>{
 global.fetch=async()=>response({ok:true,result:{version:1,chain:'bsc',address:zero,verdict:'safe',flags:[{key:'x',label:'x',status:'safe'}],fetchedAt:Date.now()}});await assert.rejects(A.security(a,url),/invalid_response/);
 global.fetch=async()=>response({ok:false,code:'daily_limit'},false);await assert.rejects(A.security(a,url),/daily_limit/);
});
