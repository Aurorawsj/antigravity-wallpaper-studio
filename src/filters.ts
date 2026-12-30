export const labels = {
  all: '全部', zen: '国风建筑', live: '互动', dark_tone: '深色壁纸', light_tone: '浅色壁纸',
  static: '静态', animated: '动态', rich: '浓郁重彩', cosmos: '星空极光', nature: '山海自然', favorites: '收藏', recent: '最近', custom: '我的',
};
export type GalleryFilter = keyof typeof labels;
export const defaults = Object.keys(labels) as GalleryFilter[];

export function normalizeOrder(value: unknown): GalleryFilter[] {
  const saved = Array.isArray(value) ? value.filter(k => defaults.includes(k)) : [];
  return [...new Set([...saved, ...defaults])];
}

export function bindSort(bar: HTMLElement, commit: (order: GalleryFilter[]) => void) {
  const chips = Array.from(bar.querySelectorAll<HTMLButtonElement>('[data-act="gfilter"]'));
  const reorder = (from: number, to: number) => {
    if (to < 0 || to >= chips.length || to === from) return;
    const moved = chips[from];
    const anchor = chips[to];
    if (from < to) anchor.after(moved); else anchor.before(moved);
    chips.splice(from, 1);
    chips.splice(to, 0, moved);
    moved.focus({preventScroll:true});
    moved.scrollIntoView({block:'nearest', inline:'nearest'});
    commit(chips.map(chip => chip.dataset.v as GalleryFilter));
  };
  for (const chip of chips) {
    chip.onkeydown = e => {
      if (!e.altKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const from = chips.indexOf(chip);
      reorder(from, from + (e.key === 'ArrowRight' ? 1 : -1));
    };
    chip.onpointerdown = start => {
      if (start.button !== 0 || !start.isPrimary) return;
      const from = chips.indexOf(chip);
      const id = start.pointerId;
      const rect = chip.getBoundingClientRect();
      let to = from, frame = 0, drag = false;
      let x = start.clientX, y = start.clientY;
      const clear = () => {
        for (const c of chips) c.classList.remove('drop-before','drop-after');
      };
      function track() {
        frame = 0;
        if (!bar.isConnected) return;
        const area = bar.getBoundingClientRect();
        const prev = bar.scrollLeft;
        if (x < area.left + 22) bar.scrollLeft -= 8;
        if (x > area.right - 22) bar.scrollLeft += 8;
        if (prev !== bar.scrollLeft) frame = requestAnimationFrame(track);
        chip.style.transform = '';
        const origin = chip.getBoundingClientRect();
        chip.style.transform = 'translate(' + (x-start.clientX + rect.left-origin.left) + 'px,' + (y-start.clientY) + 'px)';
        clear();
        to = from;
        if (x < area.left - 25 || x > area.right + 25 || y < area.top - 24 || y > area.bottom + 24) return;
        let best = Infinity;
        chips.forEach((c,i) => {
          const r = i === from ? origin : c.getBoundingClientRect();
          const dx = Math.max(0,r.left-x,x-r.right);
          const dy = Math.max(0,r.top-y,y-r.bottom);
          const dist = dx + dy * 4;
          if (dist < best) { best = dist; to = i; }
        });
        if (to !== from) chips[to].classList.add(to < from ? 'drop-before' : 'drop-after');
      }
      function finish(apply: boolean) {
        chip.onpointermove = chip.onpointerup = chip.onpointercancel = chip.onlostpointercapture = null;
        document.removeEventListener('keydown',escape);
        cancelAnimationFrame(frame);
        if (chip.hasPointerCapture(id)) chip.releasePointerCapture(id);
        if (!drag) return;
        chip.style.transform = '';
        chip.classList.remove('sorting');
        clear();
        const stop = (e: MouseEvent) => { e.stopImmediatePropagation(); e.preventDefault(); };
        chip.addEventListener('click',stop,true);
        setTimeout(()=>chip.removeEventListener('click',stop,true),0);
        if (apply) reorder(from,to);
      }
      function escape(e: KeyboardEvent) { if (e.key === 'Escape') finish(false); }
      chip.setPointerCapture(id);
      document.addEventListener('keydown',escape);
      chip.onpointermove = e => {
        if (e.pointerId !== id) return;
        x = e.clientX; y = e.clientY;
        if (!drag && Math.hypot(x-start.clientX,y-start.clientY) < 6) return;
        drag = true;
        chip.classList.add('sorting');
        if (!frame) frame = requestAnimationFrame(track);
      };
      chip.onpointerup = e => {
        if (e.pointerId !== id) return;
        if (drag) { x=e.clientX; y=e.clientY; cancelAnimationFrame(frame); track(); }
        finish(true);
      };
      chip.onpointercancel = chip.onlostpointercapture = () => finish(false);
    };
  }
}
