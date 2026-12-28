const {test}=require('node:test');
const assert=require('node:assert/strict');
const F=require('../core.js');
test('small NAT prices are readable without scientific notation',()=>{
 assert.equal(F.money(0.00000000007865),'$0.00000000007865');
 assert.equal(F.money(0.00000000007865,'it'),'$0,00000000007865');
 assert.equal(F.money(null),'—');
 assert.equal(F.money(0),'$0.00');
 assert.equal(F.money(0.07865),'$0.07865');
});
test('direction, missing quotations and freshness',()=>{
 assert.equal(F.spread(2,1.8),-9.999999999999998);
 assert.equal(F.spread(0,1),null);
 assert.equal(F.stale({date:700000},1000000),false);
 assert.equal(F.stale({date:699999},1000000),true);
 assert.equal(F.stale(null,1000000),true);
});
test('calculator validates inputs and never invents prices',()=>{
 assert.equal(F.calculate('1000000000',0.00000000007865,'nat'),0.07865);
 assert.equal(F.calculate('1,5',.5,'usd'),3);
 assert.equal(F.calculate('1,000.5',.5,'nat'),null);
 assert.equal(F.calculate('1e10',.5,'nat'),null);
 assert.equal(F.calculate('1',null,'nat'),null);
 assert.equal(F.calculate('0',1,'nat'),0);
});
test('history ranges filter actual observations',()=>{
 const now=1000000000,points=[{date:now-3600001,price:1},{date:now-100,price:2},{date:now-1,price:3},{date:now+2000,price:4},{date:now,price:0}];
 assert.deepEqual(F.range(points,'1h',now).map(x=>x.price),[2,3]);
 assert.deepEqual(F.range(points,'all',now).map(x=>x.price),[1,2,3]);
});
