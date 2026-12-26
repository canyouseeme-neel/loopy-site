(() => {
  'use strict';

  const touchViewport = matchMedia('(pointer: coarse) and (hover: none) and (max-width: 1440px) and (max-height: 1440px)');
  if (!touchViewport.matches) return;

  const root = document.documentElement;
  const button = document.querySelector('.menu-toggle');
  const phoneMenu = matchMedia('(max-width: 600px)');
  const visualViewport = window.visualViewport;
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = 'mobile.css';
  let handlers;
  let frame;

  function updateDensity() {
    frame = undefined;
    const pixelRatio = devicePixelRatio * (visualViewport?.scale || 1);
    // The shared renderer measures the field's layout size. Paint into a
    // smaller field and scale it back around the same centre after painting.
    root.style.setProperty('--touch-orbit-magnification', Math.max(1, pixelRatio / 1.6));
  }

  function queueDensityUpdate() {
    if (frame === undefined) frame = requestAnimationFrame(updateDensity);
  }

  function revealMenu() {
    // The existing menu script still owns open, close, focus and Escape.
    button.hidden = false;
  }

  function applyTouchLayout() {
    if (!touchViewport.matches) {
      if (!handlers) return;
      handlers.abort();
      handlers = undefined;
      cancelAnimationFrame(frame);
      frame = undefined;
      if (button.getAttribute('aria-expanded') === 'true') button.click();
      button.hidden = !phoneMenu.matches;
      root.removeAttribute('data-touch-opening');
      root.style.removeProperty('--touch-orbit-magnification');
      window.dispatchEvent(new Event('resize'));
      return;
    }

    if (handlers || !stylesheet.sheet) return;
    handlers = new AbortController();
    const options = { signal: handlers.signal, passive: true };
    updateDensity();
    root.setAttribute('data-touch-opening', '');
    revealMenu();
    phoneMenu.addEventListener('change', revealMenu, options);
    window.addEventListener('resize', queueDensityUpdate, options);
    visualViewport?.addEventListener('resize', queueDensityUpdate, options);
    // Refresh the shared navbar's sample position after the CSS is applied.
    window.dispatchEvent(new Event('resize'));
  }

  stylesheet.addEventListener('load', applyTouchLayout, { once: true });
  touchViewport.addEventListener('change', applyTouchLayout);
  document.head.append(stylesheet);
})();
