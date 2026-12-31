// Draws a trading card. The grade comes from rules followed, never from profit.
const GRADES=[['Raw','#8d9a92'],['Refined','#8fd8ff'],['Pure','#4dff2e']];
const grade=t=>{const r=t.rules||[];if(!r.length)return null;const k=r.filter(Boolean).length/r.length;return k===1?2:k>=.6?1:0};
const BGS=[['lab','Lab'],['smoke','Smoke'],['candles','Candles'],['photo','My photo']];
let LOGO;const logo=()=>LOGO||(LOGO=new Promise(ok=>{const i=new Image;i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src='logo.jpg'}));
const rnd=s=>{let a=0;for(const c of String(s))a=a*31+c.charCodeAt(0)|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
const held=t=>{if(!t.in||!t.out||t.in===t.out)return'-';const m=Math.round((new Date(t.out)-new Date(t.in))/6e4);return m<1?Math.max(1,Math.round((new Date(t.out)-new Date(t.in))/1000))+'s':m<60?m+'m':m<1440?Math.floor(m/60)+'h '+m%60+'m':Math.round(m/1440)+'d'};
const usd=(n,d)=>(n<0?'-':'+')+'$'+Math.abs(n).toLocaleString('en-US',{minimumFractionDigits:d??(n%1?2:0),maximumFractionDigits:d??2});
async function drawCard(cv,t,o={}){
 const W=1080,H=1350,s=o.scale||1;cv.width=W*s;cv.height=H*s;const c=cv.getContext('2d');c.scale(s,s);
 await Promise.all([document.fonts.load('700 100px "Chakra Petch"'),document.fonts.load('500 40px Barlow')]).catch(()=>{});const L=await logo();
 const k=calc(t),win=k.pnl>=0,A=win?'#4dff2e':'#ff5a5f',D=win?'#0a2a08':'#310c12',R=rnd(t.id+(t.sym||'')),bg=t.bg||'lab';
 c.save();c.beginPath();c.roundRect(0,0,W,H,60);c.clip();
 let g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#030604');g.addColorStop(1,D);c.fillStyle=g;c.fillRect(0,0,W,H);
 const cover=(im,y0=.5)=>{const z=Math.max(W/im.width,H/im.height),w=im.width*z,h=im.height*z;c.drawImage(im,(W-w)/2,(H-h)*y0,w,h)};
 if(bg==='photo'&&o.photo)cover(o.photo);
 else if(bg==='smoke'){c.globalCompositeOperation='lighter';for(let i=0;i<70;i++){const p=i/70,x=W*(.5+Math.sin(p*7+R()*1.2)*.32*(1-p*.4)),y=H*(.98-p*.95),r=120+R()*230;g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,win?`rgba(60,230,40,${.05+R()*.09})`:`rgba(255,70,80,${.05+R()*.08})`);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)}c.globalCompositeOperation='source-over'}
 else if(bg==='candles'){let y=win?980:380;const n=15,w=W/n;for(let i=0;i<n;i++){const up=R()<(win?.7:.3),b=40+R()*110,y2=y+(up?-b:b);c.fillStyle=c.strokeStyle=up?'#2f9d22':'#37443b';c.globalAlpha=.8;c.lineWidth=5;c.beginPath();c.moveTo(i*w+w/2,Math.min(y,y2)-20-R()*50);c.lineTo(i*w+w/2,Math.max(y,y2)+20+R()*50);c.stroke();c.fillRect(i*w+13,Math.min(y,y2),w-26,b);y=Math.max(230,Math.min(1080,y2))}c.globalAlpha=1}
 else if(L){if(!win)c.filter='hue-rotate(238deg) saturate(1.1)';cover(L,.2);c.filter='none'}
 g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(2,5,3,.86)');g.addColorStop(.2,'rgba(2,5,3,.2)');g.addColorStop(.5,'rgba(2,5,3,.25)');g.addColorStop(.72,'rgba(2,5,3,.9)');g.addColorStop(1,'rgba(2,5,3,.97)');c.fillStyle=g;c.fillRect(0,0,W,H);
 const tx=(s,x,y,f,col,al='left',mw)=>{c.font=f;c.fillStyle=col;c.textAlign=al;c.fillText(s,x,y,mw)},F='"Chakra Petch",sans-serif',B='Barlow,sans-serif';
 tx(t.sym||'',70,122,'700 58px '+F,'#fff');const sw=c.measureText(t.sym||'').width;tx(t.side||'',92+sw,122,'500 48px '+B,'#d5e2d8');
 tx(new Date(t.out||t.in).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),W-70,120,'500 42px '+B,'#d5e2d8','right');
 const y0=win?620:330,y1=win?330:620;c.strokeStyle='#fff';c.lineWidth=8;c.shadowColor=A;c.shadowBlur=30;c.beginPath();c.moveTo(130,y0);c.bezierCurveTo(430,y0,640,y1,W-130,y1);c.stroke();c.fillStyle='#fff';for(const[x,y]of[[130,y0],[W-130,y1]]){c.beginPath();c.arc(x,y,19,0,7);c.fill()}c.shadowBlur=0;
 const sh=(s,x,y,al)=>{c.shadowColor='#000';c.shadowBlur=14;tx(s,x,y,'600 40px '+B,'#fff',al);c.shadowBlur=0},px=v=>num(v)===null?'':' '+num(v).toLocaleString('en-US',{maximumFractionDigits:5});
 sh('In'+px(t.entry),112,y0+(win?72:-44));sh('Out'+px(t.exit),W-112,y1+(win?-44:72),'right');
 const main=o.hide?(k.r!==null?(k.r>=0?'+':'')+k.r.toFixed(1)+'R':k.pts!==null?(k.pts>=0?'+':'')+k.pts.toFixed(1)+' pts':win?'Win':'Loss'):usd(k.pnl);
 c.shadowColor=A;c.shadowBlur=36;tx(main,64,1092,'700 '+(main.length>8?158:200)+'px '+F,'#fff','left',W-128);c.shadowBlur=0;
 const cell=(l,v,x)=>{tx(l,x,1176,'500 34px '+B,'#a8bcad');tx(v,x,1226,'700 42px '+F,'#fff','left',215)};
 cell('Size',(num(t.qty)||0)+(/USD/.test(t.sym)?' lots':''),70);cell('Held',held(t),270);if(!o.hide&&k.r!==null&&Math.abs(k.r)>=.05)cell('Result',(k.r>=0?'+':'')+k.r.toFixed(1)+'R',470);
 const ru=t.rules||[];if(ru.length){tx('My rules',670,1176,'500 34px '+B,'#a8bcad');ru.forEach((on,i)=>{const x=684+i*42;c.save();c.translate(x,1212);c.rotate(Math.PI/4);c.fillStyle=on?'#fff':'#ffffff3d';c.fillRect(-11,-11,22,22);c.restore()})}
 const gi=grade(t);if(L){c.save();c.beginPath();c.arc(W-108,1206,56,0,7);c.clip();c.drawImage(L,W-168,1146,120,120);c.restore()}
 tx([o.name,t.model].filter(Boolean).join('  |  '),70,1296,'500 33px '+B,'#a8bcad','left',700);if(gi!==null)tx(GRADES[gi][0],W-70,1302,'700 34px '+F,GRADES[gi][1],'right');
 c.restore();c.strokeStyle=gi===null?A:GRADES[gi][1];c.lineWidth=10;c.beginPath();c.roundRect(5,5,W-10,H-10,56);c.stroke();return cv}
