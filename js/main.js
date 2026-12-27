// 滚动时标出当前栏目；导航压在深色首屏上时换成深色玻璃
const links = [...document.querySelectorAll('nav a')];
const parts = links.map(a => document.querySelector(a.hash));
const lang = document.querySelector('.lang a');   // 切换语言时停在同一个栏目
const hero = document.querySelector('.hero');
const nav = document.querySelector('nav');

function mark() {
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  let now = -1;
  parts.forEach((el, i) => { if (el.getBoundingClientRect().top < innerHeight * 0.35) now = i; });
  if (atEnd) now = links.length - 1;
  links.forEach((a, i) => i === now ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  lang.hash = now < 0 ? '' : links[now].hash;
  const r = nav.getBoundingClientRect();
  document.body.classList.toggle('on-dark', hero.getBoundingClientRect().bottom > r.top + r.height / 2);
}

addEventListener('scroll', mark, { passive: true });
addEventListener('resize', mark);
mark();
