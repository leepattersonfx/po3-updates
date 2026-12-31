// Sums, imports and saving. No page code in here.
const PV={MNQ:2,NQ:20,MES:5,ES:50,MGC:10,GC:100,M2K:5,RTY:50,MYM:.5,YM:5,MCL:100,CL:1000,SIL:1000,SI:5000,XAUUSD:100,XAGUSD:5000};
const SYMS=Object.keys(PV);
const num=x=>{if(typeof x==='number')return isFinite(x)?x:null;let s=String(x??'').trim();if(!s)return null;const neg=/^\(|\)$/.test(s)||/^[^\d]*-/.test(s);s=s.replace(/[^\d.]/g,'');if(!s||isNaN(+s))return null;return neg?-s:+s};
function sym(s){s=String(s||'').toUpperCase().trim();const c=s.split(/[.\s]/).filter(p=>p&&!['CON','F','US'].includes(p));for(const p of c.length?c:[s]){const m=p.match(/^\/?([A-Z0-9]+?)[FGHJKMNQUVXZ]\d{1,2}!?$/);const q=(m?m[1]:p).replace(/[^A-Z0-9]/g,'');if(PV[q])return q;const c1=p.match(/^([A-Z0-9]+)\d!$/);if(c1&&PV[c1[1]])return c1[1];const x=SYMS.find(k=>/USD/.test(k)&&p.startsWith(k));if(x)return x}return c[0]||s}
const nyF=new Intl.DateTimeFormat('en-GB',{timeZone:'America/New_York',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function zone(iso){if(!iso)return'';const[h,m]=nyF.format(new Date(iso)).split(':').map(Number),t=h*60+m;return t>=1200?'Asia':t>=120&&t<300?'London':t>=510&&t<660?'New York AM':t>=720&&t<780?'New York lunch':t>=810&&t<960?'New York PM':'Outside killzones'}
const pad=n=>String(n).padStart(2,'0'),dayOf=d=>{d=new Date(d);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
function calc(t){const q=num(t.qty)||0,pv=num(t.pv)||PV[t.sym]||1,d=t.side==='Sell'?-1:1,e=num(t.entry),x=num(t.exit),s=num(t.stop),fee=num(t.fees)||0;
 let pnl=num(t.pnl);if(pnl===null)pnl=e!==null&&x!==null?(x-e)*d*q*pv-fee:null;
 const risk=e!==null&&s!==null&&e!==s?Math.abs(e-s)*q*pv:null;
 return{pnl:pnl===null?0:Math.round(pnl*100)/100,has:pnl!==null,r:risk&&pnl!==null?pnl/risk:null,pts:e!==null&&x!==null?(x-e)*d:null}}
function stats(ts){const p=ts.map(t=>calc(t).pnl),w=p.filter(x=>x>0),l=p.filter(x=>x<0),sum=a=>a.reduce((x,y)=>x+y,0),gw=sum(w),gl=-sum(l),rs=ts.map(t=>calc(t).r).filter(x=>x!==null);
 let peak=0,run=0,dd=0;for(const x of p){run+=x;peak=Math.max(peak,run);dd=Math.max(dd,peak-run)}
 return{n:p.length,net:sum(p),wins:w.length,losses:l.length,wr:w.length+l.length?w.length/(w.length+l.length):0,pf:gl?gw/gl:null,avg:p.length?sum(p)/p.length:0,aw:w.length?gw/w.length:0,al:l.length?-gl/l.length:0,best:p.length?Math.max(...p):0,worst:p.length?Math.min(...p):0,ar:rs.length?sum(rs)/rs.length:null,dd}}
function csvRows(txt){txt=txt.replace(/^\uFEFF/,'');const head=txt.slice(0,txt.indexOf('\n')>0?txt.indexOf('\n'):undefined),sep=[',',';','\t'].sort((a,b)=>head.split(b).length-head.split(a).length)[0];
 const out=[];let r=[],c='',q=false;for(let i=0;i<txt.length;i++){const h=txt[i];if(q){if(h==='"'){if(txt[i+1]==='"'){c+='"';i++}else q=false}else c+=h}else if(h==='"')q=true;else if(h===sep){r.push(c);c=''}else if(h==='\n'||h==='\r'){if(h==='\r'&&txt[i+1]==='\n')i++;r.push(c);c='';if(r.some(x=>x.trim()))out.push(r);r=[]}else c+=h}r.push(c);if(r.some(x=>x.trim()))out.push(r);return out}
const COLS={sym:['symbol','instrument','contractname','contract','market','ticker','product'],qty:['qty','quantity','size','volume','lots','contracts'],side:['type','side','direction','marketpos','action','buysell'],entry:['entryprice','avgentryprice','entry','openprice','pricein'],exit:['exitprice','avgexitprice','exit','closeprice','priceout'],in:['enteredat','entrytime','opentime','entrydate','opened','timein'],out:['exitedat','exittime','closetime','exitdate','closed','timeout'],pnl:['pnl','profit','netpnl','netprofit','pl','realizedpnl'],fees:['fees','commission','commissions','fee'],stop:['stoploss','stop','sl'],bp:['buyprice'],sp:['sellprice'],bt:['boughttimestamp'],st:['soldtimestamp']};
const when=s=>{s=String(s||'').trim();if(!s)return null;const m=s.match(/^(\d{4})\.(\d\d)\.(\d\d)(.*)$/);if(m)s=m[1]+'-'+m[2]+'-'+m[3]+(m[4]||'').replace(/^\s/,'T');s=s.replace(/ ([+-]\d\d:\d\d)$/,'$1');const d=new Date(s);return isNaN(d)?null:d.toISOString()};
const hash=s=>{let a=5381,b=52711;for(let i=0;i<s.length;i++){a=a*33^s.charCodeAt(i);b=b*31^s.charCodeAt(i)}return(a>>>0).toString(36)+(b>>>0).toString(36)};
function parseCSV(txt){const rows=csvRows(txt),nm=s=>s.toLowerCase().replace(/[^a-z]/g,'');let hi=rows.slice(0,15).findIndex(r=>{const n=r.map(nm);return COLS.sym.some(k=>n.includes(k))&&(n.includes('buyprice')||COLS.entry.some(k=>n.includes(k))||COLS.pnl.some(k=>n.includes(k)))});
 if(hi<0)return{trades:[],skipped:rows.length,bad:true};
 const H=rows[hi].map(nm),ix={};for(const k in COLS){ix[k]=-1;for(const n of COLS[k]){const i=H.indexOf(n);if(i>=0){ix[k]=i;break}}}
 const seen={},trades=[];let skipped=0;
 for(const r of rows.slice(hi+1)){const g=k=>ix[k]>=0?r[ix[k]]:'';const t={sym:sym(g('sym')),qty:Math.abs(num(g('qty'))||1),fees:null};
  if(ix.bp>=0){const bt=when(g('bt')),st=when(g('st')),long=!bt||!st||bt<=st;Object.assign(t,{side:long?'Buy':'Sell',entry:num(long?g('bp'):g('sp')),exit:num(long?g('sp'):g('bp')),in:long?bt:st,out:long?st:bt})}
  else Object.assign(t,{side:/sell|short|^s$/i.test(g('side').trim())?'Sell':'Buy',entry:num(g('entry')),exit:num(g('exit')),in:when(g('in')),out:when(g('out'))});
  t.pnl=num(g('pnl'));t.fees=Math.abs(num(g('fees'))||0)||null;const sl=num(g('stop'));t.stop=sl||null;t.in=t.in||t.out;t.out=t.out||t.in;t.pv=PV[t.sym]||1;
  if(!t.sym||!t.out||(t.pnl===null&&(t.entry===null||t.exit===null))){skipped++;continue}
  const k=hash([t.sym,t.side,t.qty,t.entry,t.exit,t.in,t.out,t.pnl].join('|'));seen[k]=(seen[k]||0)+1;t.id='i'+k+(seen[k]>1?'-'+seen[k]:'');t.zone=zone(t.in);t.src='import';trades.push(t)}
 return{trades,skipped}}
// ---- saving: the student's account when the database is set up, else this device only
const sb=window.PO3&&PO3.url&&window.supabase?supabase.createClient(PO3.url,PO3.key):null;
const Local={live:false,db:null,open(){return this.db||(this.db=new Promise((ok,no)=>{const r=indexedDB.open('po3journal',1);r.onupgradeneeded=()=>{r.result.createObjectStore('e');r.result.createObjectStore('i')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}))},
 async tx(s,m,f){const d=await this.open();return new Promise((ok,no)=>{const t=d.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})},
 list(){return this.tx('e','readonly',s=>s.getAll())},put(kind,id,data){return this.tx('e','readwrite',s=>s.put({kind,id,data},kind+'/'+id))},
 async putMany(a){for(const x of a)await this.put(...x)},del(kind,id){return this.tx('e','readwrite',s=>s.delete(kind+'/'+id))},
 async putImg(b){const id=crypto.randomUUID();await this.tx('i','readwrite',s=>s.put(b,id));return id},async img(id){const b=await this.tx('i','readonly',s=>s.get(id));return b?URL.createObjectURL(b):null},delImg(id){return this.tx('i','readwrite',s=>s.delete(id))}};
const Cloud={live:true,uid:null,ok(r){if(r.error)throw new Error(r.error.message);return r.data},
 async list(){const out=[];for(let i=0;;i+=1000){const d=this.ok(await sb.from('entries').select('kind,id,data').order('kind').order('id').range(i,i+999));out.push(...d);if(d.length<1000)return out}},
 put(k,i,d){return this.putMany([[k,i,d]])},
 async putMany(a){for(let i=0;i<a.length;i+=200)this.ok(await sb.from('entries').upsert(a.slice(i,i+200).map(([kind,id,data])=>({user_id:this.uid,kind,id,data,updated_at:new Date().toISOString()})),{onConflict:'user_id,kind,id'}))},
 async del(k,i){this.ok(await sb.from('entries').delete().eq('user_id',this.uid).eq('kind',k).eq('id',i))},
 async putImg(b){const p=this.uid+'/'+crypto.randomUUID()+'.jpg';this.ok(await sb.storage.from('shots').upload(p,b,{contentType:'image/jpeg'}));return p},
 async img(p){const r=await sb.storage.from('shots').createSignedUrl(p,3600);return r.error?null:r.data.signedUrl},async delImg(p){await sb.storage.from('shots').remove([p])}};
if(typeof module!=='undefined')module.exports={num,sym,zone,calc,stats,parseCSV,dayOf};
