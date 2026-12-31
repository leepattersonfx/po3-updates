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
// A chart with a position on it: the price scale gives the prices, the drawn long or short box gives entry, stop and target, and the running P&L confirms the size.
const PX=/\d{1,3}(?:,\d{3})+(?:\.\d{1,5})?|\d+\.\d{1,5}/;
function fromName(n){const s=String(n||'').toUpperCase().match(/(?:^|[^A-Z0-9])([A-Z0-9]{2,8}?)(?:[FGHJKMNQUVXZ]20\d\d|[FGHJKMNQUVXZ]\d{1,2}|1!|\d!)?(?=[_\s-])/);return s&&PV[s[1]]?s[1]:null}
async function onChart(file,w,words,txt){
 const i=await createImageBitmap(file),W=i.width,H=i.height,z0=Math.min(3,Math.max(.5,2000/W)),ax=words.filter(o=>PX.test(o.t)&&o.x0/z0>W*.8).map(o=>o.x0/z0).sort((a,b)=>a-b);if(ax.length<4)return null;const X=ax[ax.length>>1];
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);const D=g.getImageData(0,0,W,H).data,at=(x,y)=>{const k=(Math.round(y)*W+Math.round(x))*4;return[D[k],D[k+1],D[k+2]]},far=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]),Math.abs(a[2]-b[2]));
 const look=async(x,y,cw,ch,white,psm)=>{x=Math.max(0,Math.round(x));y=Math.max(0,Math.round(y));cw=Math.min(W-x,Math.round(cw));ch=Math.min(H-y,Math.round(ch));const z=3,c=document.createElement('canvas');c.width=cw*z;c.height=ch*z;const q=c.getContext('2d',{willReadFrequently:true});q.imageSmoothingQuality='high';q.drawImage(i,x,y,cw,ch,0,0,cw*z,ch*z);const d=q.getImageData(0,0,c.width,c.height),p=d.data;for(let k=0;k<p.length;k+=4){const lo=Math.min(p[k],p[k+1],p[k+2]),v=white?255-Math.max(0,Math.min(255,(lo-150)*2.6)):Math.max(0,Math.min(255,(lo-60)*2.5));p[k]=p[k+1]=p[k+2]=v}q.putImageData(d,0,0);await w.setParameters({tessedit_pageseg_mode:psm});const{data}=await w.recognize(c);return data.lines.map(l=>({t:l.text.trim(),y:(l.bbox.y0+l.bbox.y1)/2/z+y,c:l.confidence}))};
 try{
 const P=l=>l.map(o=>{const m=o.t.match(PX);return m&&o.c>40?{v:num(m[0]),y:o.y,live:/ask|bid/i.test(o.t)}:null}).filter(Boolean),a=P(await look(X-42,0,W-X+42,H*.97,false,'11')),lab=P(await look(X-42,0,W-X+42,H*.97,true,'11')),all=[...a,...lab];if(all.length<5)return null;
 // straight line from height on the chart to price; labels that were pushed aside don't count
 let fit=null,most=0;for(const p of all)for(const q of all){if(q.y-p.y<60||p.v<=q.v)continue;const m=(q.v-p.v)/(q.y-p.y),n=all.filter(o=>Math.abs(p.y+(o.v-p.v)/m-o.y)<2.5).length;if(n>most){most=n;fit={y:v=>p.y+(v-p.v)/m,v:y=>p.v+(y-p.y)*m,m:Math.abs(m)}}}if(!fit||most<4)return null;
 const vals=[...new Set(all.map(o=>o.v))],near=(y,tol=4)=>{const c=vals.map(v=>[v,Math.abs(fit.y(v)-y)]).sort((p,q)=>p[1]-q[1])[0];return c&&c[1]<=tol?c[0]:null},R=Math.floor(X-14);
 // the box: two differently shaded blocks that meet at the entry and end at the same right edge
 let box=null;for(const e of new Set(lab.map(o=>o.v))){const y=Math.round(fit.y(e));if(y<40||y>H-60)continue;const ed=yy=>{const s=[];for(let x=R-3;x>W*.05;x--)if(far(at(x+2,yy),at(x-1,yy))>9&&far(at(x+2,yy),at(x+12,yy))<5&&far(at(x-1,yy),at(x-9,yy))<5)s.push(x);return s},up=ed(y-9),dn=ed(y+9);
  const x1=up.find(x=>dn.some(k=>Math.abs(k-x)<3));if(!x1||far(at(x1-5,y-9),at(x1-5,y+9))<10)continue;const run=d=>{let k=y+d*5,miss=0;while(k>30&&k<H-30&&miss<4){miss=far(at(x1-5,k),at(x1+6,k))>7?0:miss+1;k+=d}return k-d*miss};
  const left=yy=>{const c=at(x1-5,yy);let l=x1;for(let x=x1-1,gap=0;x>W*.03&&gap<45;x--)if(far(at(x,yy),c)<6){l=x;gap=0}else gap++;return l},t=run(-1),b=run(1);if(y-t<8||b-y<8)continue;const xs=[left(y-9),left(y-14),left(y+9),left(y+14)].sort((p,q)=>p-q);box={e,top:near(t),bot:near(b),x0:xs[1],ok:xs[2]-xs[1]<6||xs[1]-xs[0]<6,sz:x1-xs[1],x1,t,b};if(box.top!==null&&box.bot!==null)break}
 if(!box||box.sz<20)return null;const{e}=box,near2=async v=>v===null?'':(await look(W*.25,fit.y(v)-13,X-20-W*.25,26,true,'11')).concat(await look(W*.25,fit.y(v)-13,X-20-W*.25,26,false,'11')).map(o=>o.t).join('  ');
 const te=await near2(e),tt=await near2(box.top),tb=await near2(box.bot),money=s=>{const m=s.match(/(\d[\d,]*\.\d\d)\s*u[s5]/i);return m?num(m[1]):null},cnt=s=>{const m=s.match(/(?:^|[^\d.,])[-−–]?(\d{1,3})\s*[|l\s]*\s*(?:[-+*]\s*\d[\d,]*[.-]\d\d|buy|sell|limit|stop)/i);return m?+m[1]:null};
 const t={sym:fromName(file.name)||findSym(txt[0]||''),side:null,qty:null,entry:e,exit:null,stop:null,pnl:null,fees:null,in:null,out:null};
 let sd=0;if(/(^|[^\d])[-−–]\s?\d{1,3}\s+[-+*]?\d/.test(te)||/\bsell\b/i.test(te)||/buy\s*(limit|stop)/i.test(tb+tt))sd=-1;else if(/\bbuy\b/i.test(te)||/sell\s*(limit|stop)/i.test(tb+tt))sd=1;const d1=box.top===null?0:box.top-e,d2=box.bot===null?0:e-box.bot;if(!sd)sd=d1>=d2?1:-1;
 t.side=sd>0?'Buy':'Sell';t.stop=sd>0?box.bot:box.top;const tgt=sd>0?box.top:box.bot;
 // running P&L = distance x size x point value, so each one checks the others
 const bid=lab.filter(o=>o.live).map(o=>o.v),now=bid.length?bid:vals.filter(v=>v!==e&&v!==t.stop&&v!==tgt),m0=money(te),mt=money(sd>0?tt:tb);let q=cnt(te)||cnt(tb)||cnt(tt),px=null;
 const pick=(m,vs)=>{if(m===null)return null;let hit=null;for(const v of vs)for(const[k,s]of t.sym?[[PV[t.sym],t.sym]]:[[2,'MNQ'],[20,'NQ'],[10,'MGC']])for(let n=1;n<=60;n++)if(Math.abs(Math.abs(v-e)*n*k-m)<.6){const c={v,n,s,w:(n===q?0:1)};if(!hit||c.w<hit.w||(c.w===hit.w&&c.n<hit.n))hit=c}return hit};
 const h0=pick(m0,now),h1=tgt===null?null:pick(mt,[tgt]),h=h0||h1;if(h){q=h.n;t.sym=t.sym||h.s}if(h0)px=h0.v;else if(bid.length)px=sd>0?Math.min(...bid):Math.max(...bid);t.qty=q;
 // TradingView shades the box darker up to the candle that reached the target or stop
 const done=(yy,d)=>{const f=y=>{const c1=at(box.x1-5,y),n={};for(let x=box.x0+2;x<box.x0+30&&x<box.x1-8;x++){const k=at(x,y).join();n[k]=(n[k]||0)+1}const top=Object.entries(n).filter(([k])=>Math.max(...k.split(','))>60).sort((a,b)=>b[1]-a[1])[0];if(!top||top[1]<3)return null;const c0=top[0].split(',').map(Number);if(far(c0,c1)<10)return null;let l=null;for(let x=box.x0+2;x<box.x1-5;x++)if(far(at(x,y),c0)<5)l=x;return l},a=f(yy+d*7),b=f(yy+d*12);return a&&b&&Math.abs(a-b)<5&&a<box.x1-8?Math.max(a,b):null};
 const hu=done(box.t,1),hd2=done(box.b,-1),hx=hu&&!hd2?hu:hd2&&!hu?hd2:null;if(hx){t.exit=hu?box.top:box.bot;t.hit=t.exit===t.stop?'stop':'target'}
 // time: the clock along the bottom, the box's left edge, and the date in TradingView's heading
 const hd=txt.join(' ').match(/([A-Z][a-z]{2})\s+(\d{1,2}),?\s+(20\d\d)\s+(\d{1,2}):(\d\d)\s*UTC\s*([-+−–]?\d{1,2})?(?::(\d\d))?/);if(hd&&box.ok){const mo='JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(hd[1])/3,off=(num((hd[6]||'0').replace(/[−–]/,'-'))||0)*60,ck=words.filter(o=>/^\d\d:\d\d$/.test(o.t)&&o.y/z0>H*.85).map(o=>({x:(o.x0+o.x1)/2/z0,m:+o.t.slice(0,2)*60+ +o.t.slice(3)}));
  let bf=null,bn=0;for(const p of ck)for(const r of ck){if(r.x-p.x<40||r.m<=p.m)continue;const k=(r.m-p.m)/(r.x-p.x),n=ck.filter(o=>Math.abs(p.m+(o.x-p.x)*k-o.m)<1.2).length;if(n>bn){bn=n;bf=x=>p.m+(x-p.x)*k}}
  if(bf&&bn>3&&mo>=0){const m=Math.round(bf(box.x0)),nowm=+hd[4]*60+ +hd[5];if(m>=0&&m<=nowm+1)t.in=new Date(Date.UTC(+hd[3],mo,+hd[2],0,m-off)).toISOString();const o=Math.round(bf(hx||0));if(hx&&t.in&&o>=m&&o<=nowm+1)t.out=new Date(Date.UTC(+hd[3],mo,+hd[2],0,o-off)).toISOString()}}
 t.exits=[['Hit target',tgt],['At screenshot',px],['Hit stop',t.stop]].filter(o=>o[1]!==null);return t
 }finally{await w.setParameters({tessedit_pageseg_mode:'11'})}}
async function readShot(file,tell){if(!OCR)OCR=(async()=>{if(!self.Tesseract)await script(LIB+'tesseract.min.js');const w=await Tesseract.createWorker('eng',1,{...(self.PO3OCR||{}),logger:m=>{if(m.status==='recognizing text')tell.f?.('Reading your screenshot, '+Math.round(m.progress*100)+'%')}});await w.setParameters({tessedit_pageseg_mode:'11',preserve_interword_spaces:'1'});return w})().catch(e=>{OCR=null;throw e});
 const w=await OCR,seen=[];let best=null,bs=-1;
 // First pass as it is. If prices are missing, look again for light text on coloured labels, then dark text.
 for(const mode of[0,1,2]){const{data}=await w.recognize(await prep(file,mode));
  for(const x of data.words||[]){const t=x.text.trim(),b=x.bbox;if(!/[a-z0-9]/i.test(t.replace(/^[—–\-→>»]+$/,'a'))||(b.y1-b.y0)>4*(b.x1-b.x0)||(b.y1-b.y0)>160||(b.x1-b.x0)>(b.y1-b.y0)*1.5*(t.length+1)||x.confidence<=(mode?30:25))continue;const o={t,x0:b.x0,x1:b.x1,y:(b.y0+b.y1)/2,h:b.y1-b.y0};o.c=/[a-z0-9]/i.test(t)?x.confidence:0;const hit=seen.filter(s=>Math.abs(s.y-o.y)<Math.max(s.h,o.h)*.6&&Math.min(s.x1,o.x1)-Math.max(s.x0,o.x0)>.3*Math.min(s.x1-s.x0,o.x1-o.x0));if(hit.some(s=>s.c>=o.c-2))continue;for(const h of hit)seen.splice(seen.indexOf(h),1);seen.push(o)}
  const ws=seen.slice().sort((a,b)=>a.y-b.y),lines=[];for(const x of ws){const l=lines.find(l=>Math.abs(l.y-x.y)<Math.max(l.h,x.h)*.5);if(l){l.words.push(x);l.y=(l.y*(l.words.length-1)+x.y)/l.words.length}else lines.push({y:x.y,h:x.h,words:[x]})}
  lines.sort((a,b)=>a.y-b.y).forEach(l=>l.words.sort((a,b)=>a.x0-b.x0));self.PO3TXT=lines.map(l=>l.words.map(w=>w.t).join(' '));
  let r=readLines(lines);if(!mode&&r.length<2&&!(r[0].entry!==null&&r[0].exit!==null)){const c=await onChart(file,w,seen,self.PO3TXT).catch(e=>{console.warn(e);return null});if(c)return[c]}
  const sc=r.length*20+['sym','side','qty','entry','exit','pnl'].filter(k=>r[0]&&r[0][k]!==null&&r[0][k]!==undefined).length;if(sc>bs){bs=sc;best=r}
  if(r.length>1||(r[0]&&r[0].sym&&r[0].entry!==null&&r[0].exit!==null&&r[0].side&&r[0].qty))break}
 if(best?.[0]&&!best[0].sym&&best.length===1)best[0].sym=fromName(file.name);return best}
