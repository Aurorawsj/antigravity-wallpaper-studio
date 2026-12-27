import fs from 'node:fs';
const subjects=[
 ['sage-breeze','竹海萤光','#006269','#b2e35c','#013d49','#eaf98c'],
 ['qinglv-ink','漓江帆影','#1099bc','#ffeeb7','#005172','#ff6647'],
 ['dunhuang-sand','大漠飞天','#952656','#ffbd46','#6f193e','#fff197'],
 ['ink-wash','樱映朱塔','#642979','#ffa69e','#371543','#fff0ba'],
 ['porcelain-mist','江南灯市','#123286','#ff7774','#111343','#ffbb4c'],
 ['zen-ripples','锦鲤荷塘','#026294','#23dfbf','#004657','#ff7049'],
 ['window-sunlight','海上明灯','#006cca','#72e6ff','#113870','#ffd564'],
 ['mobius-gold','金阙云宫','#384496','#ff7e38','#36174c','#ffdc78']
];
let random=7;
const rnd=()=> (random=Math.imul(random,1664525)+1013904223>>>0)/4294967296;
const r=x=>Math.round(x*rnd());
const many=(num,fn)=>Array.from({length:num},(_,i)=>fn(i)).join('');
const anim=(a,b,d,delay=0,type='translate')=>`<animateTransform attributeName="transform" type="${type}" values="${a};${b};${a}" dur="${d}s" begin="-${delay}s" repeatCount="indefinite"/>`;
for (const [j,[id,name,sky,light,deep,accent]] of subjects.entries()){
 const grad=(key,a,b)=>`<linearGradient id="${key}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
 let svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1920" height="1080" viewBox="0 0 1600 900"><title>${name}</title><defs>
 ${grad('sky',sky,light)}${grad('water',light,deep)}${grad('hill',deep,sky)}${grad('red','#ffdd80','#ef3729')}
 <radialGradient id="sun"><stop stop-color="#fff8da"/><stop offset="1" stop-color="${accent}"/></radialGradient>
 <radialGradient id="glow"><stop stop-color="#fffed8"/><stop offset=".17" stop-color="${accent}"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient>
 <g id="roof"><path d="M-110 12Q-70 15 0 -32Q70 15 110 12Q55 38 0 25Q-55 38 -110 12" fill="${deep}"/><path d="M-112 10Q-55 32 0 19Q55 32 112 10" stroke="#ffbf54" stroke-width="4" fill="none"/><path fill="${deep}" d="M-66 22h132v58H-66z"/>${many(8,i=>`<path d="M${i*15-56} 32h9v34h-9Z" fill="url(#red)"/>`)}<path d="M-80 72H80" stroke="#fc7131" stroke-width="6"/></g>
 <g id="bird"><path d="M-24 -7Q-8 -8 0 0Q8 -8 24 -7Q6 -2 0 5Q-6 -2 -24 -7" fill="${deep}">${anim('1 1','1 -.5',3,0,'scale')}</path></g></defs>
 <rect width="1600" height="900" fill="url(#sky)"/>`;
 const sx=[1120,1110,1030,880,530,630,480,820][j];
 if(j!==5)svg+=`<circle cx="${sx}" cy="280" r="340" fill="url(#glow)" opacity=".5"/><circle cx="${sx}" cy="280" r="${[90,104,169,180,104,0,92,191][j]}" fill="url(#sun)"/>`;
 svg+=many(52,i=>`<path fill="#fff7d4" opacity=".${r(2)+1}" d="M${r(1780)-130} ${70+r(410)}q${r(90)} -${r(17)} ${70+r(280)} 0z">${anim('-70 0','75 0',32+r(36),i)}</path>`);
 if(j!==5){
 for(let k=0;k<5;k++){
 const points=many(196,i=>{
 const a=i/14+j*2+k*4;
 const y=440+k*66+(j===2?100*Math.sin(a*.52):j===1? -235*Math.pow(Math.abs(Math.sin(a)),8)+60*Math.sin(a/2)+r(17):80*Math.sin(a*.6)+42*Math.sin(a*1.6)+10*Math.cos(a*5)+r(13));
 return 'L'+(i*10-160)+' '+Math.round(y);
 });
 svg+=`<path d="M-160 930${points}V930Z" fill="${j===2?['#f39830','#ed6330','#cc392f','#962542','#48193d'][k]:'url(#hill)'}" opacity="${j===2?1:.23+k*.14}">${anim('-35 0','42 0',65-k*8,k*4)}</path>`;
 }
 svg+='<g>'+anim('-210 32','760 -46',60,9)+many(8,i=>`<use xlink:href="#bird" x="${210+i*49}" y="${160+Math.abs(i-3)*22+r(28)}"/>`)+'</g>';
 }
 if([1,4,6].includes(j)){
 svg+='<path d="M0 557H1600V900H0Z" fill="url(#water)"/>';
 svg+=many(270,i=>`<path stroke="${i%3?'#fff1b5':deep}" stroke-width="${1+r(4)}" opacity=".${r(5)+1}" d="M${i%2?sx+r(280)-140:r(1600)} ${560+r(340)}h${4+r(125)}">${anim('-24 0','24 0',5+r(7),i)}</path>`);
 }
 if(j===0){
 svg+=many(18,i=>`<g transform="translate(${r(1600)} 930) rotate(${r(30)-15}) scale(${.5+rnd()})" opacity="${.36+i*.035}"><g>${anim('-1','1',6+r(7),i,'rotate')}${many(9,k=>`<rect x="-14" y="-${153*k+150}" width="28" height="148" rx="7" fill="${deep}"/><path d="M-10 -${153*k+138}v121" stroke="#86d761" opacity=".55" stroke-width="4"/>`)}${many(5,k=>`<g transform="translate(0 -${170+r(820)}) scale(${k%2?-1:1} 1)"><path d="M0 0Q65 -76 205 -85" stroke="${deep}" stroke-width="4" fill="none"/>${many(8,h=>`<path transform="translate(${h*24} ${-h*11}) rotate(${r(100)-62})" fill="${h%2?'#075954':'#138664'}" d="M0 0Q64 -41 114 6Q52 -10 0 0"/>`)}</g>`)}</g></g>`);
 }
 if(j===1)svg+='<g>'+anim('-220 3','180 -4',40)+'<path d="M547 643h241l-54 38H589z" fill="#092d46"/><path d="M669 642V332" stroke="#5d2520" stroke-width="6"/><path d="M661 352L547 596L661 623ZM680 391Q792 491 766 595L680 621Z" fill="#ed3b21"/>'+many(9,i=>`<path d="M${655-i*12} ${382+i*26}l${i*12} ${i*2}" stroke="#ffbc53" stroke-width="4"/>`)+'</g>';
 if(j===2)svg+=many(7,i=>`<g transform="translate(${180+i*207} ${120+r(294)}) scale(${.35+rnd()*.85})"><g>${anim('0 -30','0 50',10+i,i)}<path d="M-13 84h26v19h-26Z" fill="${deep}"/><path d="M-13 76Q-114 -40 0 -83Q114 -40 13 76Z" fill="${i%2?'#bc2050':'#118495'}"/><path d="M-7 75Q-62 -40 0 -83Q62 -40 7 75Z" fill="#ffe688"/><path d="M-2 75Q-22 -40 0 -83Q22 -40 2 75Z" fill="#f97326"/></g></g>`);
 if([3,4,7].includes(j)){
 const tower=(x,y,size,levels)=>`<g transform="translate(${x} ${y}) scale(${size})"><path d="M0 0v-110" stroke="${deep}" stroke-width="6"/>${many(levels,k=>`<use xlink:href="#roof" transform="translate(0 ${k*72}) scale(${1+k*.15} 1)"/>`)}</g>`;
 if(j===3)svg+=tower(1100,207,1.35,6);
 if(j===4)svg+=many(11,i=>tower(i*160,485-r(28),.9,1))+tower(1200,202,1.08,5);
 if(j===7)svg+=tower(820,240,1.6,4)+tower(360,362,1.33,3)+tower(1300,362,1.33,3)+many(9,i=>tower(i*200,620,1.2,2));
 if(j===3)svg+=many(180,i=>`<circle cx="${r(750)}" cy="${r(350)-80-i*.48}" r="${r(40)+12}" fill="${['#b42063','#ec5081','#ffacc5','#fb739f'][i%4]}"/>`);
 if(j===4)svg+=many(32,i=>`<g transform="translate(${r(1600)} 0) scale(${.4+rnd()})"><g>${anim('0 580','0 34',32+r(38),i)}<circle r="59" fill="url(#glow)"/><rect x="-12" y="-22" width="24" height="33" rx="7" fill="url(#red)"/></g></g>`);
 }
 if(j===5){
 svg+=many(50,i=>`<g transform="translate(${r(1600)} ${r(900)})"><path fill="${['#016761','#148d61','#65c867','#b7df62'][i%4]}" opacity=".65" d="M0 0l58 -35A68 68 0 1 1 40 -55Z">${anim('-30','50',22,i,'rotate')}</path></g>`);
 svg+=many(6,i=>`<g transform="translate(${290+i%3*470} ${240+Math.floor(i/3)*400}) rotate(${i*71})"><g>${anim('-64 0','116 0',16+i,3*i)}<path fill="#ffeacb" d="M-65 0Q10 -62 94 -23Q131 0 94 23Q10 62 -65 0"/><path fill="#ff471d" d="M-69 0Q-33 -22 -4 -25Q-35 0 30 32Q-5 36 -69 0M46 -34Q65 -2 41 34Q125 35 108 -15Q88 -40 46 -34"/><path fill="#fff1d6" d="M-55 0Q-105 -61 -142 -44Q-108 -14 -107 0Q-109 20 -142 47Q-105 57 -55 0">${anim('-13 -55 0','13 -55 0',2,i,'rotate')}</path><circle cx="96" cy="-18" r="4"/><circle cx="96" cy="18" r="4"/></g></g>`);
 }
 if(j===6)svg+='<path d="M1600 426L1210 540L980 700L1600 820Z" fill="#064254"/><path fill="#fff6dc" d="M1190 202h76l40 366h-168Z"/><path fill="#e63827" d="M1179 278h96l9 72h-116ZM1158 430h134l8 64h-150Z"/><path d="M1177 217V137H1280V217ZM1150 137l78-56 77 56Z" fill="#103457"/><path d="M1190 154h74v46h-74Z" fill="#ffe56c"/><path d="M1220 170L50 0L50 360Z" fill="#fffec1" opacity=".38">'+anim('-7 1220 170','12 1220 170',9,0,'rotate')+'</path>';
 svg+=many(68,i=>`<g transform="translate(${r(1600)} 0)"><g>${anim('0 964','100 -74',27+r(45),r(40))}${j===3?'<ellipse rx="9" ry="5" fill="#ffbbd0">'+anim('0','360',5,i,'rotate')+'</ellipse>':`<circle r="${3+r(12)}" fill="url(#glow)"/>`}</g></g>`);
 fs.writeFileSync('assets/preset-anim-'+id+'.svg',svg+'</svg>');
}
