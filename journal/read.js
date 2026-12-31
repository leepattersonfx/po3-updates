// Reads a trade from a screenshot, on the student's own device. The reader is only downloaded the first time it is used.
const LIB='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/';
let OCR=null;
const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(new Error('The screenshot reader could not be downloaded'));document.head.append(s)});
const NAMES=[[/micro\s*e-?mini\s*nasdaq|micro\s*nasdaq/i,'MNQ'],[/e-?mini\s*nasdaq|nasdaq[\s-]*100/i,'NQ'],[/micro\s*e-?mini\s*s\s*&?\s*p/i,'MES'],[/e-?mini\s*s\s*&?\s*p/i,'ES'],[/micro\s*gold/i,'MGC'],[/gold\s*futures/i,'GC'],[/gold\s*spot|gold\s*\/\s*u\.?s/i,'XAUUSD']];
function findSym(s){for(let w of s.toUpperCase().split(/[\s,|()\[\]:]+/)){if(w.length<2)continue;if(/^[I1L\/|]/.test(w)&&PV[sym(w.slice(1))])w=w.slice(1);const k=sym(w.replace(/^\W+|[^A-Z0-9!]+$/g,''));if(PV[k]&&(w.startsWith(k)||/^CON/.test(w)||w[0]==='/'))return k}for(const[r,k]of NAMES)if(r.test(s))return k;return null}
const NUMS=/[-+(]?\s?[$£€]?\s?[-+(]?\d[\d,]*(?:\.\d+)?\)?/g;
const numsIn=s=>(s.match(NUMS)||[]).map(x=>({t:x,v:num(x)})).filter(x=>x.v!==null);
const DT=/(\d{4}[.\-/]\d{1,2}[.\-/]\d{1,2}|\d{1,2}[/\-.]\d{1,2}[/\-.]\d{2,4})[,\s]+(\d{1,2}:\d{2}(?::\d{2})?)\s*([ap]\.?m\.?)?/gi;
function dates(s){const out=[];for(const m of s.matchAll(DT)){let[,d,t,a]=m,p=d.split(/[.\-/]/).map(Number),y,mo,da;if(d.match(/^\d{4}/))[y,mo,da]=p;else{[mo,da,y]=p;if(mo>12)[mo,da]=[da,mo];if(y<100)y+=2000}let[h,mi,se]=t.split(':').map(Number);if(a){const pm=/p/i.test(a);if(pm&&h<12)h+=12;if(!pm&&h===12)h=0}const x=new Date(y,mo-1,da,h,mi,se||0);if(!isNaN(x)&&mo<13&&da<32&&x<Date.now()+864e5)out.push(x.toISOString())}return out}
const HEADS=[].concat(...Object.values(COLS)),flat=s=>s.toLowerCase().replace(/&/g,'n').replace(/[^a-z]/g,'');
// A table of trades: find the heading row, then put each word below under the nearest heading.
function table(lines){for(let i=0;i<lines.length-1;i++){const W=lines[i].words,cols=[];for(let a=0;a<W.length;a++){let hit=0;for(let n=3;n>0&&!hit;n--){const g=W.slice(a,a+n);if(g.length<n)continue;const k=flat(g.map(w=>w.t).join(''));if(HEADS.includes(k)||/^p[il]{1,2}$/.test(k)){cols.push({k,x0:g[0].x0,x1:g[n-1].x1});hit=n}}if(hit)a+=hit-1;else cols.push({k:'x',x0:W[a].x0,x1:W[a].x1})}
  for(const c of cols)if(/^p[il1]{1,2}$/.test(c.k))c.k='pnl';const real=cols.filter(c=>c.k!=='x');if(real.length<4)continue;const q=s=>'"'+s.replace(/"/g,'')+'"',rows=[];
  for(const l of lines.slice(i+1)){const r=cols.map(()=>[]);for(const w of l.words){let b=0,bd=1e9;cols.forEach((c,j)=>{const d=Math.min(Math.abs(w.x0-c.x0),Math.abs(w.x1-c.x1),Math.abs((w.x0+w.x1-c.x0-c.x1)/2));if(d<bd){bd=d;b=j}});r[b].push(w.t)}const si=cols.findIndex(c=>COLS.sym.includes(c.k)),v=r.map(c=>c.join(' '));if(si>=0)v[si]=findSym(v[si])||v[si];rows.push(v)}
  const t=parseCSV([cols.map(c=>c.k).join(','),...rows.map(r=>r.map(q).join(','))].join('\n')).trades.filter(t=>PV[t.sym]);if(t.length)return t}return[]}
const LAB={entry:/\b(entry|avg\.?\s*entry|open)\s*(price|px)?\b|\bprice\s*in\b|\bavg\.?\s*price\b/i,exit:/\b(exit|close|closing|avg\.?\s*exit)\s*(price|px)?\b|\bprice\s*out\b/i,stop:/\bstop(\s*loss)?(\s*(price|level))?\b|\bs\s*\/\s*l\b|\bsl\b/i,pnl:/\b(net\s*|realized\s*|closed\s*|total\s*)?(p\s*[&n]\s*l|pnl|p\s*\/\s*l|profit(?!\s*(factor|level|target)))\b/i,qty:/\b(size|qty|quantity|contracts|lots?|volume)\b/i,fees:/\b(fees?|commissions?)\b/i};
// A TradingView long or short tool: the labels give distances, the price scale gives the prices.
function chart(lines,txt,all){const g=re=>{const m=all.match(re);return m?num(m[1]):null},N='\\s*[:;.]?\\s*(-?\\d[\\d,]*\\.?\\d*)';const T=g(new RegExp('target'+N,'i')),S=g(new RegExp('stop'+N,'i'));if(!T||!S||!/%/.test(all))return null;
 const ps=[...new Set([].concat(...lines.map(l=>l.words.map(w=>/^[\d,]+\.?\d*$/.test(w.t)?num(w.t):null))).filter(v=>v!==null&&v>Math.max(T,S)))],eq=(a,b)=>Math.abs(a-b)<=Math.max(.011,b*.004);let hit=null;
 for(const e of ps)for(const a of ps)for(const d of[1,-1])if(eq((a-e)*d,T)){const c=ps.find(x=>eq((e-x)*d,S));if(c!==undefined||!hit)hit={entry:e,stop:c??Math.round((e-S*d)*1e5)/1e5,side:d>0?'Buy':'Sell',target:a,d,sure:c!==undefined}}
 if(!hit)return{qty:g(new RegExp('q[tl]y'+N,'i'))};
 const m=all.match(/closed\s*p\s*[&n8]?\s*l\s*[:;.]?\s*([-−–]?\s*\d[\d,]*\.?\d*)/i),pl=m?num(m[1].replace(/[−–]/,'-').replace(/\s/g,'')):null;
 return{entry:hit.entry,stop:hit.stop,side:hit.side,qty:g(new RegExp('q[tl]y'+N,'i')),exit:pl!==null&&Math.abs(pl)<=Math.max(T,S)*1.02?Math.round((hit.entry+pl*hit.d)*1e5)/1e5:null}}
function readLines(lines){const txt=lines.map(l=>l.words.map(w=>w.t).join(' ')),all=txt.join('\n'),many=table(lines);if(many.length)return many;
 const t={sym:findSym(all),side:null,qty:null,entry:null,exit:null,stop:null,pnl:null,fees:null,in:null,out:null};
 const ch=chart(lines,txt,all);if(ch)return[{...t,...ch}];
 const b=(all.match(/\b(buy|long|bought)\b/gi)||[]).length,s=(all.match(/\b(sell|short|sold)\b/gi)||[]).length;if(b!==s)t.side=b>s?'Buy':'Sell';
 const price=v=>v!==null&&v>=10;
 // "buy 0.50" and "4300.12 -> 4310.50", as phone platforms show them
 for(const l of txt){const m=l.match(/\b(buy|sell|long|short)\b\s*(\d+(?:\.\d+)?)\b/i);if(m&&!t.qty&&+m[2]<1000){t.qty=+m[2];t.side=/buy|long/i.test(m[1])?'Buy':'Sell'}
  const a=l.replace(DT,' ').match(/(\d[\d,]*\.?\d*)\s*(?:->|=>|→|—>|–>|-+>|>+|—|–|~|\bto\b|»|-)\s*(\d[\d,]*\.?\d*)/);if(a&&t.entry===null){const x=num(a[1]),y=num(a[2]);if(price(x)&&price(y)&&Math.abs(x-y)/x<.1){t.entry=x;t.exit=y}}}
 for(let i=0;i<txt.length;i++)for(const k in LAB){if(t[k]!==null)continue;const m=txt[i].match(LAB[k]);if(!m)continue;const same=txt[i].slice(m.index+m[0].length).replace(DT,' ');if(/^\s*(time|date)/i.test(same))continue;
  let c=numsIn(same);if(!c.length&&txt[i+1]){const ws=lines[i].words,n=lines[i+1].words;let at=0,x=0;for(const w of ws){if(at<=m.index)x=w.x0;at+=w.t.length+1}const near=n.filter(w=>numsIn(w.t).length&&!/:/.test(w.t)).sort((p,q)=>Math.abs(p.x0-x)-Math.abs(q.x0-x))[0];if(near&&Math.abs(near.x0-x)<(lines[i].h||20)*6)c=numsIn(near.t)}
  c=c.map(x=>x.v);const ok=k==='pnl'?c:k==='qty'?c.filter(v=>v>0&&v<1000):k==='fees'?c.map(Math.abs):c.filter(price);if(ok.length)t[k]=ok[0]}
 if(t.pnl===null){const m=all.match(/[-+]\s?[$£€]\s?\d[\d,]*(?:\.\d+)?|\([$£€]\s?\d[\d,]*(?:\.\d+)?\)|[$£€]\s?[-+]\d[\d,]*(?:\.\d+)?/);if(m)t.pnl=num(m[0])}
 if(t.qty!==null)t.qty=Math.abs(t.qty);const d=dates(all).sort();if(d.length){t.out=d[d.length-1];if(d.length>1)t.in=d[0]}
 if(!t.side&&t.pnl&&t.entry&&t.exit&&t.entry!==t.exit)t.side=(t.exit>t.entry)===(t.pnl>0)?'Buy':'Sell';
 return[t]}
// Dark screenshots are flipped to dark text on white, and small ones enlarged.
async function prep(file,mode=0){const u=URL.createObjectURL(file),i=new Image;await new Promise((ok,no)=>{i.onload=ok;i.onerror=()=>no(new Error('That picture could not be opened'));i.src=u});const z=Math.min(3,Math.max(.5,2000/i.width)),c=document.createElement('canvas');c.width=i.width*z;c.height=Math.min(i.height*z,5000);const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(i,0,0,i.width*z,i.height*z);URL.revokeObjectURL(u);
 const W=c.width,Hh=c.height,d=g.getImageData(0,0,W,Hh),p=d.data,Y=new Float32Array(W*Hh);let sum=0;for(let k=0;k<Y.length;k++)sum+=(p[k*4]+p[k*4+1]+p[k*4+2])/3;const dark=sum/Y.length<118;
 for(let k=0,q=0;k<Y.length;k++,q+=4){const hi=Math.max(p[q],p[q+1],p[q+2]),lo=Math.min(p[q],p[q+1],p[q+2]);Y[k]=mode?(mode===1?255-lo:lo):dark?255-hi:lo}
 if(!mode)for(let k=0;k<Y.length;k++){const y=Math.max(0,Math.min(255,(Y[k]-128)*1.35+128));p[k*4]=p[k*4+1]=p[k*4+2]=y}
 else for(let k=0;k<Y.length;k++)p[k*4]=p[k*4+1]=p[k*4+2]=mode===1?Math.max(0,Math.min(255,(Y[k]-55)*2.6)):Math.max(0,Math.min(255,(Y[k]-40)*2));
 g.putImageData(d,0,0);return c}
async function readShot(file,tell){if(!OCR)OCR=(async()=>{if(!self.Tesseract)await script(LIB+'tesseract.min.js');const w=await Tesseract.createWorker('eng',1,{...(self.PO3OCR||{}),logger:m=>{if(m.status==='recognizing text')tell.f?.('Reading your screenshot, '+Math.round(m.progress*100)+'%')}});await w.setParameters({tessedit_pageseg_mode:'11',preserve_interword_spaces:'1'});return w})().catch(e=>{OCR=null;throw e});
 const w=await OCR,seen=[];let best=null,bs=-1;
 // First pass as it is. If prices are missing, look again for light text on coloured labels, then dark text.
 for(const mode of[0,1,2]){const{data}=await w.recognize(await prep(file,mode));
  for(const x of data.words||[]){const t=x.text.trim(),b=x.bbox;if(!/[a-z0-9]/i.test(t.replace(/^[—–\-→>»]+$/,'a'))||(b.y1-b.y0)>4*(b.x1-b.x0)||(b.y1-b.y0)>160||(b.x1-b.x0)>(b.y1-b.y0)*1.5*(t.length+1)||x.confidence<=(mode?30:25))continue;const o={t,x0:b.x0,x1:b.x1,y:(b.y0+b.y1)/2,h:b.y1-b.y0};o.c=/[a-z0-9]/i.test(t)?x.confidence:0;const hit=seen.filter(s=>Math.abs(s.y-o.y)<Math.max(s.h,o.h)*.6&&Math.min(s.x1,o.x1)-Math.max(s.x0,o.x0)>.3*Math.min(s.x1-s.x0,o.x1-o.x0));if(hit.some(s=>s.c>=o.c-2))continue;for(const h of hit)seen.splice(seen.indexOf(h),1);seen.push(o)}
  const ws=seen.slice().sort((a,b)=>a.y-b.y),lines=[];for(const x of ws){const l=lines.find(l=>Math.abs(l.y-x.y)<Math.max(l.h,x.h)*.5);if(l){l.words.push(x);l.y=(l.y*(l.words.length-1)+x.y)/l.words.length}else lines.push({y:x.y,h:x.h,words:[x]})}
  lines.sort((a,b)=>a.y-b.y).forEach(l=>l.words.sort((a,b)=>a.x0-b.x0));self.PO3TXT=lines.map(l=>l.words.map(w=>w.t).join(' '));
  const r=readLines(lines),sc=r.length*20+['sym','side','qty','entry','exit','pnl'].filter(k=>r[0]&&r[0][k]!==null&&r[0][k]!==undefined).length;if(sc>bs){bs=sc;best=r}
  if(r.length>1||(r[0]&&r[0].sym&&r[0].entry!==null&&r[0].exit!==null&&r[0].side&&r[0].qty))break}
 return best}
