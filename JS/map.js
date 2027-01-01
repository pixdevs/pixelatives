(() => {
  const map = document.querySelector('.hubs');
  let visible = null;
  let pinned = null;

  function show(button) {
    visible?.classList.remove('visible');
    visible = button;
    visible?.classList.add('visible');
  }

  function pin(button) {
    pinned?.setAttribute('aria-pressed', 'false');
    pinned = button;
    pinned?.setAttribute('aria-pressed', 'true');
    show(pinned);
  }

  for (const button of map.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') show(button);
    });
    button.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'touch' && visible === button) show(pinned);
    });
    button.addEventListener('focus', () => {
      if (button.matches(':focus-visible')) show(button);
    });
    button.addEventListener('blur', () => pin(null));
    button.addEventListener('click', () => pin(button === pinned ? null : button));
  }

  document.addEventListener('click', event => {
    if (visible && !event.target.closest('.hubs button')) pin(null);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') pin(null);
  });
})();
