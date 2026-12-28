'use strict';
const BobCore=(()=>{
 const finite=n=>typeof n==='number'&&Number.isFinite(n);
 const locale=lang=>lang==='it'?'it-IT':'en-US';
 // Small nonzero prices are displayed in decimal notation (up to 6 significant digits).
 const money=(n,lang='en')=>!finite(n)?'—':n!==0&&Math.abs(n)<1?'$'+n.toLocaleString(locale(lang),{useGrouping:false,maximumSignificantDigits:6}):n.toLocaleString(locale(lang),{style:'currency',currency:'USD'});
 const percent=(n,lang='en')=>finite(n)?(n>=0?'+':'')+n.toLocaleString(locale(lang),{minimumFractionDigits:2,maximumFractionDigits:2})+'%':'—';
 const spread=(b,s)=>finite(b)&&finite(s)&&b>0&&s>0?(s/b-1)*100:null;
 const stale=(q,now=Date.now())=>!q||!finite(q.date)||now-q.date>300000||q.date>now+1000;
 function range(points,period,now=Date.now()){
  const span={ '1h':3600000,'24h':86400000,'7d':604800000,all:Infinity}[period]??Infinity;
  return points.filter(p=>finite(p.date)&&finite(p.price)&&p.price>0&&p.date<=now+1000&&p.date>=now-span).sort((a,b)=>a.date-b.date);
 }
 function calculate(raw,price,mode){
  // Strict decimal input; accept decimal comma OR dot, never thousands separators/exponents.
  if(typeof raw!=='string'||!/^\d{1,24}(?:[.,]\d{1,18})?$/.test(raw.trim())||!finite(price)||price<=0)return null;
  const n=Number(raw.replace(',','.'));const result=mode==='usd'?n/price:n*price;return finite(result)?result:null;
 }
 const amount=(n,lang='en')=>finite(n)?n.toLocaleString(locale(lang),{maximumSignificantDigits:10}):'—';
 return {money,percent,spread,stale,range,calculate,amount};
})();
if(typeof module!=='undefined')module.exports=BobCore;
