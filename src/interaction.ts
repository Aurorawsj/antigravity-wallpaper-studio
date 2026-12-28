// All pointer effects stay inside the MCP app. No system-wide event hooks.
export function bindMotion(root: HTMLElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = root.querySelector<HTMLElement>('.stage-pane');
  const image = stage?.querySelector<HTMLImageElement>('.stage-img');
  if (!stage || !image) return;
  const live = (image.dataset.assetSrc || '').includes('preset-live-');
  const expand = stage.querySelector<HTMLButtonElement>('.expand');
  if (expand) expand.onclick = () => {
    const dialog = document.createElement('dialog');
    dialog.className = 'immersive';
    const copy = image.cloneNode() as HTMLImageElement;
    copy.className = 'scene-image';
    copy.style.opacity = '1';
    const close = document.createElement('button');
    close.textContent = '退出预览  ×';
    close.onclick = () => dialog.close();
    dialog.append(copy, close);
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
    attach(dialog,copy);
  };
  if (live) attach(stage,image);
  function attach(box: HTMLElement, img: HTMLImageElement) {
    if (box.querySelector('canvas')) return;
    const canvas = document.createElement('canvas');
    box.append(canvas);
    const ctx = canvas.getContext('2d')!;
    const id = img.dataset.assetSrc || '';
    const water = /tide|ink|rain|crater/.test(id);
    const petals = /sakura|pearl|sun/.test(id);
    const color = petals ? '255,158,172' : /lantern|orbit|dawn/.test(id) ? '255,191,101' : /woods|polar|silk/.test(id) ? '124,255,217' : '179,217,255';
    let x=0,y=0,px=0,py=0,last=0,frame=0,inside=false,w=0,h=0;
    let particles: {x:number;y:number;dx:number;dy:number;birth:number;size:number}[]=[];
    function draw(t:number) {
      frame=0;
      if (!box.isConnected || reduced.matches) return;
      const dt=Math.min(40,t-last || 16); last=t;
      px+=(x-px)*(1-Math.exp(-dt/68)); py+=(y-py)*(1-Math.exp(-dt/68));
      ctx.clearRect(0,0,w,h);
      if(inside){
        img.style.transform=`scale(1.052) translate(${(0.5-px/w)*4}%,${(0.5-py/h)*4}%)`;
        const glow=ctx.createRadialGradient(px,py,0,px,py,Math.max(65,w*.16));
        glow.addColorStop(0,`rgba(${color},.36)`);glow.addColorStop(1,`rgba(${color},0)`);
        ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
      }
      particles=particles.filter(p=>t-p.birth<1300);
      for(const p of particles){
        const a=Math.max(0,(t-p.birth)/1300);
        ctx.save();ctx.translate(p.x+p.dx*a,p.y+p.dy*a+(petals?90*a*a:0));
        ctx.globalAlpha=(1-a)**2;ctx.fillStyle=`rgb(${color})`;ctx.strokeStyle='white';
        if(water){
          ctx.beginPath();ctx.ellipse(0,0,4+a*125,2+a*51,0,0,Math.PI*2);ctx.stroke();
        } else if(petals){
          ctx.rotate(a*6+p.size);ctx.beginPath();ctx.ellipse(0,0,p.size*2,p.size,0,0,Math.PI*2);ctx.fill();
        } else {
          ctx.shadowBlur=8;ctx.shadowColor=ctx.fillStyle;ctx.beginPath();ctx.arc(0,0,p.size*(1-a),0,Math.PI*2);ctx.fill();
          ctx.fillStyle='#fff';ctx.fillRect(-.6,-.6,1.2,1.2);
        }
        ctx.restore();
      }
      if(particles.length || (inside && Math.hypot(x-px,y-py)>.4))frame=requestAnimationFrame(draw);
    }
    function move(e:PointerEvent) {
      if(reduced.matches)return;
      const bounds=box.getBoundingClientRect();
      if(w!==bounds.width || h!==bounds.height){
        w=bounds.width;h=bounds.height;
        const dpr=Math.min(2,devicePixelRatio);
        canvas.width=Math.max(1,Math.round(w*dpr));
        canvas.height=Math.max(1,Math.round(h*dpr));
        ctx.setTransform(dpr,0,0,dpr,0,0);
      }
      x=e.clientX-bounds.left;y=e.clientY-bounds.top;
      if(!inside){px=x;py=y;inside=true;}
      const now=performance.now();
      if(now-(particles.at(-1)?.birth ?? -200)>(water?92:14))particles.push({x,y,birth:now,dx:(Math.random()-.5)*86,dy:-Math.random()*84,size:1+Math.random()*3});
      if(!frame)frame=requestAnimationFrame(draw);
    }
    box.onpointermove=move;
    box.onpointerdown=move;
    box.onpointerleave=()=>{inside=false;img.style.transform='';if(!frame)frame=requestAnimationFrame(draw);};
  }
  root.querySelectorAll<HTMLElement>('[data-id^="preset-live-"]').forEach(card=>{
    card.onpointermove=e=>{
      if(reduced.matches)return;
      const rect=card.getBoundingClientRect();
      card.style.setProperty('--x',((e.clientX-rect.left)/rect.width*100)+'%');
      card.style.setProperty('--y',((e.clientY-rect.top)/rect.height*100)+'%');
    };
  });
}
