import fs from 'node:fs';
const scenes = [
 ['polar','北境光幕','dark','aurora','#09233f','#56f5d0'],
 ['sakura','花信风','light','petals','#fff4ee','#bd4866','sakura-sky'],
 ['orbit','土星来信','dark','planet','#141229','#ffb887'],
 ['ink','烟雨远岫','light','hills','#eaf5ef','#20766e'],
 ['meteor','星落长夜','dark','stars','#081830','#7ed8ff','starry-coast'],
 ['tide','潮汐来信','light','sea','#edfafa','#147f96','turquoise-beach'],
 ['silk','孔雀丝绒','dark','silk','#071421','#43ddd4'],
 ['dawn','鹤归云海','light','birds','#faf3e3','#bc5e34','cloud-sea'],
 ['lantern','山灯浮金','dark','fire','#28102e','#ffb251','crimson-fuji'],
 ['snow','初雪来时','light','snow','#ecf5ff','#4273b1','winter-tree'],
 ['crater','蓝月潮生','dark','moon','#08162d','#75b7ff'],
 ['pearl','珠光折扇','light','silk','#ffefe6','#c06c82'],
 ['rain','雨夜疾驰','dark','rain','#230b18','#ff5266','supercar-tail'],
 ['sun','日出松间','light','hills','#fff2d9','#c2643f'],
 ['woods','萤火入林','dark','motes','#071b1c','#baff88','mist-pines'],
 ['halo','晨星轨道','light','planet','#f4eaf6','#8a68cf']
];
let seed=79283;
const r=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
const n=x=>+x.toFixed(2);
const many=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
const motion=(type,values,dur,delay=0)=>`<animateTransform attributeName="transform" type="${type}" values="${values}" dur="${dur}s" begin="-${delay}s" repeatCount="indefinite"/>`;
const pulse=(t,i)=>`<animate attributeName="opacity" values=".08;.94;.08" dur="${t}s" begin="-${i}s" repeatCount="indefinite"/>`;
for(const [id,title,mode,kind,bg,c,photo] of scenes){
 const dark=mode==='dark', ink=dark?'#ffffff':'#253b52', glow=dark?c:'#fff';
 const gradient=(name,a,b)=>`<linearGradient id="${name}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
 let svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1920" height="1080" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><title>${title}</title><defs>
 ${gradient('sky',bg,dark?'#020611':'#fffefa')}${gradient('planet',glow,bg)}
 <radialGradient id="haze"><stop stop-color="${c}" stop-opacity=".7"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>
 <radialGradient id="spark"><stop stop-color="#fff"/><stop offset=".1" stop-color="${glow}"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
 <radialGradient id="orb" cx=".22" cy=".18" r=".85"><stop stop-color="#fff"/><stop offset=".28" stop-color="${c}"/><stop offset=".8" stop-color="${bg}"/><stop offset="1" stop-color="${dark?'#02040c':'#c6bada'}"/></radialGradient>
 <linearGradient id="veil" x2="0" y2="1"><stop stop-color="#8c67ff" stop-opacity="0"/><stop offset=".74" stop-color="${c}" stop-opacity=".19"/><stop offset="1" stop-color="${c}" stop-opacity=".94"/></linearGradient>
 </defs><path fill="url(#sky)" d="M0 0h1600v900H0z"/>`;
 if(photo)svg+=`<image width="1600" height="900" preserveAspectRatio="xMidYMid slice" xlink:href="data:image/webp;base64,${fs.readFileSync('assets/preset-'+photo+'.webp').toString('base64')}"/>`;
 else svg+=`<ellipse cx="1050" cy="330" rx="800" ry="560" fill="url(#haze)" opacity=".47"/>`;
 if(!photo||kind==='stars')svg+=many(190,i=>`<circle cx="${n(r()*1600)}" cy="${n(r()*880)}" r="${n(.4+r()*1.5)}" fill="${ink}" opacity="${n(.15+r()*.45)}">${i%8?'':pulse(3+i%6,i)}</circle>`);
 if(kind==='planet'){
   svg+='<g transform="translate(1000 372) rotate(-19)">';
   const rings=many(65,i=>`<ellipse rx="${300+i*4}" ry="${n(73+i*.94)}" fill="none" stroke="${i%4?c:ink}" stroke-width="${n(.3+r()*2)}" opacity="${n(r()*.6)}"/>`);
   svg+=rings+'<circle r="221" fill="url(#orb)"/><clipPath id="front"><rect x="-620" y="0" width="1240" height="220"/></clipPath><g clip-path="url(#front)">'+rings+'</g>';
   svg+=many(5,i=>`<circle r="${i+3}" fill="${ink}"><animateMotion path="M-460 0a460 110 0 1 0 920 0a460 110 0 1 0 -920 0" dur="${28+i*5}s" begin="-${i*7}s" repeatCount="indefinite"/></circle>`)+'</g>';
 }
 if(kind==='aurora')svg+=many(3,j=>`<g opacity="${.9-j*.2}">${motion('translate','-80 0;70 -36;-80 0',15+j*5,j*5)}${many(234,i=>{
 const x=i*8-130,y=n(305+j*92+Math.sin(i/28+j)*95+Math.cos(i/13+j)*38);
 return `<path d="M${x} ${y}l-80 -${n(210+r()*180)}" stroke="url(#veil)" stroke-width="9" opacity="${n(.24+.67*r())}"/>`
 })}</g>`);
 if(['hills','moon','aurora'].includes(kind)){
  if(kind!=='aurora')svg+=`<circle cx="${dark?1030:505}" cy="247" r="108" fill="${dark?'#edf8ff':c}" opacity=".85"/>`;
  svg+=many(6,j=>{
    const points=many(215,i=>`L${i*9-150} ${n(395+j*93+Math.sin(i/21+j*2)*91+Math.sin(i/7+3*j)*30+Math.cos(i/3+j)*14+r()*9)}`);
    return `<path d="M-150 960${points}V980Z" fill="${dark?'#030c1b':id==='sun'?'#694639':'#124f53'}" opacity="${n(.12+j*.12)}">${motion('translate','-50 0;50 0;-50 0',60-j*6,j*3)}</path>`
  });
 }
 if(kind==='silk')svg+=many(3,j=>`<g>${motion('translate','0 20;0 -75;0 20',10+j*4,j*3)}${many(85,i=>`<path d="M-40 ${120+j*170+i*2}C430 ${-240+i*9+j*40} 810 ${1140-i*8} 1660 ${160+j*210+i*1.7}" fill="none" stroke="${j===1?(dark?'#8871f1':'#d29255'):c}" opacity="${n(.12+.53*Math.sin(i/85*3.14))}" stroke-width="1.7"/>`)}</g>`);
 if(kind==='birds'||kind==='hills')svg+=many(8,i=>`<g transform="translate(${320+i*60} ${145+Math.abs(4-i)*22})"><g>${motion('translate','-840 10;1350 -90',55,19)}<path d="M-20 -6Q-8 -6 0 1Q9 -6 20 -6Q8 -4 0 5Q-9 -4 -20 -6" fill="#253648">${motion('scale','1 1;1 -.6;1 1',n(1.9+r()),i)}</path></g></g>`);
 if(kind==='sea')svg+=many(38,i=>`<ellipse cx="${n(r()*1600)}" cy="${n(r()*780)}" rx="64" ry="11" fill="none" stroke="#fff" stroke-width="2">${pulse(5+i%4,i)}<animate attributeName="rx" values="3;96" dur="${5+i%4}s" begin="-${i}s" repeatCount="indefinite"/></ellipse>`);
 if(kind==='stars')svg+=many(5,i=>`<g>${motion('translate',`${650+i*316} -20;${i*316-540} 580;${i*316-540} 580`,9+i,i*3)}<path d="M0 0l240 -124L4 3Z" fill="url(#veil)"/><circle r="11" fill="url(#spark)"/></g>`);
 if(['rain','snow','petals','fire','motes'].includes(kind))svg+=many(kind==='rain'?155:73,i=>{
   const up=kind==='fire'||kind==='motes',x=n(r()*1840-100),speed=n((kind==='rain'?.8:10)*(1+r()*1.3));
   const item=kind==='rain'?'<path d="M0 0l20 -88" stroke="#d2efff" stroke-width="1.5"/>':kind==='petals'?`<path d="M0 0Q-20 -12 -7 -25L-3 -22L0 -26Q11 -12 0 0" fill="${i%2?'#ffb6cb':'#fff1f5'}">${motion('rotate','0;360',n(4+r()*6),i)}</path>`:kind==='snow'?'<circle r="4" fill="white"/>':`<circle r="${n(8+r()*22)}" fill="url(#spark)">${pulse(3+i%5,i)}</circle>`;
   return `<g opacity="${n(.18+r()*.79)}">${motion('translate',up?`${x} 930;${x+79} 470;${x-60} -60`:`${x} -55;${x-110} 460;${x-(kind==='rain'?220:60)} 1000`,speed,n(r()*speed))}<g transform="scale(${n(.35+r())})">${item}</g></g>`
 });
 const file='assets/preset-live-'+id+'.svg';
 if(Buffer.byteLength(svg)>520000)throw Error(file);
 fs.writeFileSync(file,svg+'</svg>');
}
fs.writeFileSync('src/scenes.json',JSON.stringify(scenes.map(([id,title,mode,kind,bg,c])=>({id,title,mode,kind,bg,c})),null,2)+'\n');
