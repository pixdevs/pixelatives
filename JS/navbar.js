const toggle = document.querySelector('nav button');
const links = document.querySelector('#links');
const header = document.querySelector('header');
const items = [...links.children];
const targets = items.map(item => document.querySelector(item.hash));

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  links.classList.toggle('open', open);
}

toggle.addEventListener('click', () => setMenu(!links.classList.contains('open')));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('focusin', event => {
  if (!toggle.contains(event.target) && !links.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && links.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
window.matchMedia('(max-width: 800px)').addEventListener('change', () => setMenu(false));

function highlight() {
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const top = header.offsetHeight;
  let current = targets.findLastIndex(target => target.getBoundingClientRect().top <= top + 8);
  if (atBottom) {
    // On tall displays, multiple section links can scroll to the same position.
    const linked = items.findIndex(item => item.hash === location.hash);
    current = linked >= 0 && targets[linked].getBoundingClientRect().top >= top - 2
      ? linked : items.length - 1;
  }
  items.forEach((item, index) => {
    if (index === current) item.setAttribute('aria-current', 'location');
    else item.removeAttribute('aria-current');
  });
}

window.addEventListener('scroll', highlight, {passive: true});
window.addEventListener('resize', highlight);
window.addEventListener('hashchange', highlight);
highlight();
