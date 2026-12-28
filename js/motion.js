// 动效和互动。没有这个文件时，页面照常显示，只是不会动。
// 系统开了“减弱动态效果”的人：按钮照样能用，但直接到结果，没有动画。
(() => {
  const calm = { get matches() { return document.documentElement.dataset.motion !== 'on'; } };   // 由 theme.js 判断
  const sv = document.documentElement.lang.startsWith('sv');
  const T = sv
    ? { shut: 'Sätt ihop', open: 'Ta isär', fire: 'Avfyra lasern', again: 'Börja om', n: (a, b) => `${a} av ${b} på plats`, copy: 'Kopiera', done: 'Kopierat', mail: 'Kopiera e-postadressen' }
    : { shut: 'Put it together', open: 'Take it apart', fire: 'Fire the laser', again: 'Start again', n: (a, b) => `${a} of ${b} placed`, copy: 'Copy', done: 'Copied', mail: 'Copy email address' };
  const ease = 'cubic-bezier(.32, .72, 0, 1)';
  const NS = 'http://www.w3.org/2000/svg';
  const all = (q, el = document) => [...el.querySelectorAll(q)];
  const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const wrap = (els, data) => { const g = document.createElementNS(NS, 'g'); els[0].before(g); g.append(...els); Object.assign(g.dataset, data); return g; };
  // 引线原来是一条路径，拆成一根一根，才能单独变化
  const leads = svg => { const p = svg.querySelector('.lead'); const out = p.getAttribute('d').match(/M[^M]+/g).map(d => { const c = p.cloneNode(); c.setAttribute('d', d.trim()); p.before(c); return c; }); p.remove(); return out; };
  const controls = (svg, label) => { const row = make('div', { className: 'play' }), b = make('button', { type: 'button', textContent: label }); row.append(b); svg.after(row); return [row, b]; };
  const seen = (el, share, run) => { const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); run(); } }, { threshold: share }); io.observe(el); };
  const below = el => el.getBoundingClientRect().top > innerHeight;

  /* ---------- 1. 芯片封装：拆开、合上，指到哪层亮哪层 ---------- */
  function heat(svg) {
    const k = [...svg.children].slice(1);
    if (k.length !== 47) return;   // 图改过了，就不加动效
    // 每层在图里的位置，以及合上时要移动多少
    const parts = [[13, 45, 108], [11, 13, 71], [7, 10, -26], [5, 7, -49], [3, 5, -84], [2, 3, -105], [0, 2, -125]];
    const names = all('.names text', svg), lines = leads(svg);
    k[10].classList.add('rise'); k[7].classList.add('glow');
    const layers = parts.map(([a, b, dy], i) => { const g = wrap(k.slice(a, b), { l: i }); g.style.setProperty('--dy', dy + 'px'); g.style.setProperty('--i', i); return g; });
    const [, button] = controls(svg, T.shut);
    const set = shut => { svg.classList.toggle('shut', shut); button.textContent = shut ? T.open : T.shut; pick(-1); };
    const pick = n => { svg.classList.toggle('pick', n >= 0); [layers, names, lines].forEach(s => s.forEach((el, i) => el.classList.toggle('on', i === n))); };
    const at = e => { const g = e.target.closest('[data-l]'); return g ? +g.dataset.l : names.indexOf(e.target); };
    button.onclick = () => set(!svg.classList.contains('shut'));
    svg.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && !svg.classList.contains('shut')) pick(at(e)); });
    svg.addEventListener('pointerleave', () => pick(-1));
    svg.addEventListener('click', e => { if (!svg.classList.contains('shut')) pick(at(e)); });
    // 第一次滚到这里时，从合上的样子拆开
    if (!calm.matches && below(svg)) {
      svg.classList.add('still', 'shut');
      seen(svg, .5, () => { svg.classList.remove('still'); svg.getBoundingClientRect(); svg.classList.remove('shut'); });
      addEventListener('beforeprint', () => svg.classList.remove('shut'));
    }
  }

  /* ---------- 2. 激光转移：每按一次，打下一颗 Micro-LED ---------- */
  function laser(svg) {
    const k = [...svg.children].slice(1);
    if (k.length !== 81) return;
    const P = (x, y, z) => [150 + (x - y) * .866, 412 + (x + y) * .34 - z];   // 和画图时同一套坐标
    const TOP = 222, FLOOR = 29;
    const spots = [[16, 0], [48, 0], ...[27, 54].flatMap(y => [-48, -16, 16, 48].map(x => [x, y]))];   // 接收层上的 10 个空位
    const slots = k.slice(34, 44), trail = k[44], [beam, spot] = k.slice(77, 79);
    const names = all('.names text', svg), lines = leads(svg);
    const chips = spots.map(([x, y], i) => ({ x, y, i, from: i ? TOP : 122, color: ['#34c759', '#ff3b30', '#ff3b30', '#34c759', '#0a84ff', '#ff3b30', '#ff3b30', '#34c759', '#0a84ff', '#ff3b30'][i], g: wrap(i ? k.slice(48 + (i - 1) * 3, 51 + (i - 1) * 3) : k.slice(45, 48), { chip: i }) }));
    const placed = document.createElementNS(NS, 'g'), air = placed.cloneNode(), carrier = placed.cloneNode();
    trail.before(placed, air); chips[1].g.before(carrier); carrier.append(...chips.slice(1).map(c => c.g)); air.append(trail, chips[0].g);
    k.slice(75, 79).forEach(el => el.style.pointerEvents = 'none');   // 点得到玻璃下面的芯片
    const [row, button] = controls(svg, T.fire), status = make('span', { textContent: T.n(0, 10) });
    status.setAttribute('role', 'status'); row.append(status);

    const aim = { x: 16, y: 0 };
    const drawBeam = () => {
      const [bx, by] = P(aim.x, aim.y, 238), n = v => v.toFixed(1);
      beam.setAttribute('d', `M${n(bx - 34)} 8H${n(bx + 34)}L${n(bx + 9)} ${n(by)}H${n(bx - 9)}z`);
      spot.setAttribute('cx', n(bx)); spot.setAttribute('cy', n(by));
      lines[0].setAttribute('d', `M${n(bx + 24)} 74H314`);
    };
    const tween = (ms, step) => new Promise(done => {
      if (calm.matches) { step(1); return done(); }
      const t0 = performance.now();
      requestAnimationFrame(function f(t) { const u = Math.min(1, Math.max(0, (t - t0) / ms)); step(u); u < 1 ? requestAnimationFrame(f) : done(); });
    });
    const column = (c, z) => {   // 芯片落下时身后的光柱
      const q = (a, b, h) => P(c.x + a, c.y + b, h).map(v => v.toFixed(1)).join(' ');
      return `M${[q(-10, -6.5, TOP), q(10, -6.5, TOP), q(10, -6.5, z), q(10, 6.5, z), q(-10, 6.5, z), q(-10, 6.5, TOP)].join('L')}z`;
    };
    const tint = c => {
      const id = 'fall-' + c.color.slice(1);
      if (!svg.querySelector('#' + id)) { const g = svg.querySelector('#l-fall').cloneNode(true); g.id = id; [...g.children].forEach(s => s.setAttribute('stop-color', c.color)); svg.querySelector('defs').append(g); }
      return `url(#${id})`;
    };
    const label = on => [lines[2], names[2]].forEach(el => el.classList.toggle('gone', !on));

    let left = [...chips], round = 0, landed = 0, aiming = 0;
    async function fire(c) {
      const mine = round, turn = ++aiming, from = { ...aim };
      left = left.filter(x => x !== c);
      if (!left.length) button.disabled = true;
      if (from.x !== c.x || from.y !== c.y) await tween(200, u => { if (turn !== aiming) return; const e = 1 - (1 - u) ** 3; aim.x = from.x + (c.x - from.x) * e; aim.y = from.y + (c.y - from.y) * e; drawBeam(); });
      if (mine !== round) return;
      if (!calm.matches) {
        beam.animate({ opacity: [1, .35, 1] }, 260);
        spot.animate({ transform: ['scale(1)', 'scale(2)', 'scale(1)'] }, { duration: 320, easing: 'ease-out' });
      }
      const tail = c.i ? trail.cloneNode() : trail;
      if (c.i) { tail.setAttribute('fill', tint(c)); air.append(tail, c.g); }
      const go = z => { c.g.setAttribute('transform', `translate(0 ${(c.from - z).toFixed(2)})`); tail.setAttribute('d', column(c, z + 6)); };
      await tween(620 * Math.sqrt((c.from - FLOOR) / (TOP - FLOOR)), u => go(c.from - (c.from - FLOOR) * u * u));   // 越落越快
      if (mine !== round) return;
      slots[c.i].style.opacity = 0;
      placed.insertBefore(c.g, [...placed.children].find(g => +g.dataset.chip > c.i) || null);
      status.textContent = T.n(++landed, 10);
      if (!c.i) label(false);
      if (landed === 10) { button.textContent = T.again; button.disabled = false; }
      tween(300, u => tail.style.opacity = 1 - u).then(() => { if (c.i) tail.remove(); });
      tween(420, u => go(FLOOR - 3.2 * Math.exp(-4 * u) * Math.sin(u * 9) * (1 - u)));   // 落进软层，轻轻弹一下
    }
    async function reset() {
      round++; landed = 0;
      await tween(160, u => svg.style.opacity = 1 - u);
      left = [...chips];
      air.replaceChildren(trail, chips[0].g); carrier.append(...chips.slice(1).map(c => c.g));
      chips.forEach(c => c.g.removeAttribute('transform')); slots.forEach(s => s.style.opacity = '');
      trail.style.opacity = ''; trail.setAttribute('d', column(chips[0], 128));
      Object.assign(aim, { x: 16, y: 0 }); drawBeam(); label(true);
      button.textContent = T.fire; status.textContent = T.n(0, 10);
      await tween(240, u => svg.style.opacity = u); svg.style.opacity = '';
    }
    button.onclick = () => left.length ? fire(left[0]) : landed === 10 && reset();
    carrier.addEventListener('click', e => { const c = chips[e.target.closest('[data-chip]')?.dataset.chip]; if (left.includes(c)) fire(c); });
  }

  /* ---------- 3. 滚动时，下面的内容依次浮上来，只出现一次 ---------- */
  function reveal() {
    if (calm.matches) return;
    const phone = matchMedia('(max-width: 720px)').matches;
    const els = all('section > h2, .group, footer > h2, .tile, .cards').filter(el => !el.closest('.about') && !(phone ? el.matches('.cards .tile') : el.matches('.cards')) && below(el));
    const show = (el, i) => { el.style.opacity = ''; if (!calm.matches) el.animate({ opacity: [0, 1], transform: ['translateY(28px)', 'none'] }, { duration: 700, delay: i * 70, easing: ease, fill: 'backwards' }); };
    const io = new IntersectionObserver(list => list.filter(e => e.isIntersecting).forEach((e, i) => { io.unobserve(e.target); show(e.target, i); }), { rootMargin: '0px 0px -7% 0px' });
    els.forEach(el => { el.style.opacity = 0; io.observe(el); });
    addEventListener('beforeprint', () => { io.disconnect(); els.forEach(el => el.style.opacity = ''); });
  }

  // 折线图：滚到时把两条线画出来
  function chart() {
    const lines = all('.thumb polyline');
    if (calm.matches || !lines.length || !below(lines[0])) return;
    const svg = lines[0].closest('svg'), dots = all(':scope > circle', svg);
    [...lines, ...dots].forEach(el => el.style.opacity = 0);
    const end = () => [...lines, ...dots].forEach(el => el.style.opacity = '');
    addEventListener('beforeprint', end);
    seen(svg, .7, () => {
      end();
      lines.forEach(l => { const n = l.getTotalLength(); l.animate({ strokeDasharray: [`${n} ${n}`, `${n} ${n}`], strokeDashoffset: [n, 0] }, { duration: 1100, easing: 'ease-in-out' }); });
      dots.forEach(d => d.animate({ opacity: [0, 1] }, { duration: 200, delay: 1100 * (d.cx.baseVal.value - 52) / 168, fill: 'backwards' }));
    });
  }

  /* ---------- 4. 导航：当前栏目的底色滑过去 ---------- */
  function lens() {
    const nav = document.querySelector('nav'), dot = make('i', { className: 'lens' });
    dot.setAttribute('aria-hidden', 'true'); nav.prepend(dot); nav.classList.add('has-lens');
    let last = null;
    const move = () => {
      const a = nav.querySelector('[aria-current]');
      if (!a) { dot.style.opacity = 0; last = null; return; }
      if (!last) { dot.style.transition = 'none'; }   // 第一次出现时直接到位，不从左边飞过来
      dot.style.width = a.offsetWidth + 'px'; dot.style.transform = `translateX(${a.offsetLeft}px)`;
      if (!last) { dot.getBoundingClientRect(); dot.style.transition = ''; }
      dot.style.opacity = 1; last = a;
    };
    new MutationObserver(() => { if (nav.querySelector('[aria-current]') !== last) move(); }).observe(nav, { attributes: true, attributeFilter: ['aria-current'], subtree: true });
    new ResizeObserver(() => { last = null; move(); }).observe(nav);
  }

  /* ---------- 5. 复制：BibTeX 和邮箱 ---------- */
  function copying() {
    if (!navigator.clipboard) return;
    all('details').forEach(d => {
      const pre = d.querySelector('pre'), b = make('button', { type: 'button', className: 'copy', textContent: T.copy });
      b.setAttribute('aria-live', 'polite'); pre.before(b);
      let t;
      b.onclick = async () => { await navigator.clipboard.writeText(pre.textContent); b.textContent = T.done; clearTimeout(t); t = setTimeout(() => b.textContent = T.copy, 1600); };
      d.addEventListener('toggle', () => {
        if (!d.open) return;
        b.style.left = d.querySelector('summary').offsetWidth + 10 + 'px';
        if (!calm.matches) pre.animate({ opacity: [0, 1], transform: ['translateY(-8px)', 'none'] }, { duration: 260, easing: ease });
      });
    });
    const mail = document.querySelector('footer a[href^="mailto:"]'), b = make('button', { type: 'button', className: 'copy-mail', title: T.mail });
    b.setAttribute('aria-label', T.mail);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="two" d="M9 9h10.500v10.500H9zM15 9V4.500H4.500V15H9"/><path class="tick" d="M5 12.500l4.500 4.500L19 7.500"/></svg><span role="status"></span>';
    mail.after(b);
    let t; const say = b.lastChild;
    b.onclick = async () => { await navigator.clipboard.writeText(mail.textContent.trim()); b.classList.add('done'); say.textContent = T.done; clearTimeout(t); t = setTimeout(() => { b.classList.remove('done'); say.textContent = ''; }, 1600); };
  }

  const [a, b] = all('.art');
  [() => heat(a), () => laser(b), chart, reveal, lens, copying].forEach(f => { try { f(); } catch (e) { console.error(e); } });
})();
