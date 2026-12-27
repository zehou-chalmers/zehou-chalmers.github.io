// 滚动时在导航里标出当前栏目
const links = [...document.querySelectorAll('.bar nav a')];
const parts = links.map(a => document.querySelector(a.hash));

function mark() {
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  let now = -1;
  parts.forEach((el, i) => { if (el.getBoundingClientRect().top < innerHeight * 0.35) now = i; });
  if (atEnd) now = links.length - 1;
  links.forEach((a, i) => a.classList.toggle('on', i === now));
}

addEventListener('scroll', mark, { passive: true });
addEventListener('resize', mark);
mark();
