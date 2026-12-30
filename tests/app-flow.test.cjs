const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const A=require('../api.js'), F=require('../core.js');
const {randomUUID}=require('node:crypto');
test('application flows with mocked DOM and API; retains 4.0 data',async()=>{
 const p='bob.web.4.', storage=new Map(), addr=A.CHAINS.bsc.contract;
 const read=k=>JSON.parse(storage.get(p+k));
 const put=(k,v)=>storage.set(p+k,JSON.stringify(v));
 const now=Date.now();
 put('watches',[{id:'old',c:'bsc',a:addr,balance:{nat:'42',native:'1',date:now-120000}}]);
 put('history',[{c:'bsc',date:now-120000,price:.000000000075}]);
 const events={},windowEvents={},nodes={};
 function node(id){return nodes[id]??=( {innerHTML:'',textContent:'',id,
    addEventListener:(type,fn)=>{events[id+':'+type]=fn},
    setAttribute(){},removeAttribute(){},querySelector(){return node('tabtext')},
    contains(){return false},getContext(){return new Proxy({}, {get:()=>()=>{},set:()=>true})} } )}
 const root=node('app'),location={hash:'#home'};
 const document={hidden:false,activeElement:null,documentElement:{},querySelector:sel=>{
   const id=sel.slice(1);
   if(id==='chart'||id==='calc-result')return root.innerHTML.includes('id="'+id+'"')?node(id):null;
   return node(id)
 },querySelectorAll:()=>[],addEventListener(){}};
 let broken=false,securityHits=0;
 const mock={...A,
  quote:async c=>{if(broken)throw Error('offline');const pools=A.POOLS.filter(p=>p.c===c).map(p=>({...p,price:c==='bsc'?.00000000007865:.00000000007767,liquidity:2000,volume:12,change:1,url:A.explorer(c,A.CHAINS[c].contract,true),source:'Mock',date:Date.now()}));return {...pools[0],reference:pools[0].id,referenceLabel:pools[0].label,pools}},
  majors:async()=>A.coins.map(([,symbol,name])=>({symbol,name,price:123,change:1})),
  wallet:async()=>({nat:'43',native:'2',date:Date.now()}),
  ownership:async()=>({owner:'0x'+'0'.repeat(40),getOwner:'0x'+'0'.repeat(40),block:'123',date:Date.now()}),
  security:async()=>{securityHits++;return {verdict:'warning',flags:[{key:'mint_or_burn_function',label:'Mint / Burn',status:'warning'},{key:'has_owner_functionality',label:'Owner Privileges Mechanism',status:'info'}],canBuy:true,canSell:null,dominantPool:{buyTax:0,sellTax:0},fetchedAt:Date.now(),cached:true}},
  scan:async(c,a)=>({c,a,meta:{supply:'1000',decimals:5},pools:{source:'Mock',pools:[{name:'NAT / SOL',dex:'Mock',url:A.explorer(c,a,true),price:.00000000007767,liquidity:10,volume:2}]}})
 };
 const context={BobAPI:mock,BobCore:F,document,location,navigator:{onLine:true},
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},
  window:{addEventListener:(type,fn)=>windowEvents[type]=fn,scrollTo(){}},
  matchMedia:()=>({matches:false}),setInterval(){},crypto:{randomUUID},
  confirm:()=>true,prompt:()=> 'Ledger',HTMLInputElement:class{}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../app.js'),'utf8'),context);
 const tick=()=>new Promise(r=>setImmediate(r));
 const go=tab=>{location.hash='#'+tab;windowEvents.hashchange()};
 const action=(action,extra={})=>events['app:click']({target:{closest:()=>({dataset:{action,...extra}})}});
 const set=(type,id,value)=>events['app:'+type]({target:{id,value}});
 await tick();
 assert.match(root.innerHTML,/\$0\.00000000007865/);
 assert.match(root.innerHTML,/-1\.25%/);assert.match(root.innerHTML,/3\/3 pool quotes received/);assert.match(root.innerHTML,/Raydium CPMM/);assert.match(root.innerHTML,/6,000.00/);
 assert.equal(read('history').length,3);
 go('markets');
 assert.match(node('calc-result').innerHTML,/\$0\.07865/);
 set('change','calc-mode','usd');set('input','calc-input','1');
 assert.match(node('calc-result').innerHTML,/NAT9481/);
 action('major-star',{symbol:'BTC'});action('major-filter');
 assert.deepEqual(read('majorFav'),['BTC']);
 action('chart-mode',{value:'pct'});action('period',{value:'1h'});
 go('wallets');assert.match(root.innerHTML,/Watches 1\/10/);
 action('rename',{id:'old'});assert.equal(read('watches')[0].label,'Ledger');
 action('check',{id:'old'});await tick();
 assert.equal(read('watches')[0].balance.nat,'43');
 assert.equal(read('activity').length,2);
 set('change','wallet-chain','solana');set('input','wallet-address',A.CHAINS.solana.contract);set('input','wallet-name','Test SOL');
 events['app:submit']({target:{id:'wallet-form'},preventDefault(){}});
 await tick();assert.equal(read('watches').length,2);
 go('scanner');action('shortcut',{chain:'bsc'});await tick();assert.equal(securityHits,0);action('security-scan');await tick();assert.equal(securityHits,1);assert.match(root.innerHTML,/Mint \/ Burn/);assert.match(root.innerHTML,/Both getters return the zero address/);assert.match(root.innerHTML,/provider flags above are unchanged/);
 action('shortcut',{chain:'solana'});await tick();assert.match(root.innerHTML,/not Solana/);assert.doesNotMatch(root.innerHTML,/Both getters return/);assert.equal(securityHits,1);
 assert.match(root.innerHTML,/1000|1,000/);
 action('favorite');assert.equal(read('favorites')[0].a,A.CHAINS.solana.contract);
 events['language:click']();assert.equal(document.documentElement.lang,'it');
 assert.match(root.innerHTML,/Token preferiti/);
 go('bob');assert.match(root.innerHTML,/Mission 1000/);action('auto');assert.equal(read('auto'),false);
 go('markets');broken=true;action('refresh');await tick();
 assert.match(root.innerHTML,/Nessuna quotazione attuale/);assert.match(root.innerHTML,/class="spread">—/);
 go('bob');action('clear-data');assert.equal(read('watches').length,0);assert.equal(read('favorites').length,0);assert.equal(read('history').length,0);
});
