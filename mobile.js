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
  let restoreProject;
  let restoreBook;
  const laptop = document.querySelector('#subjects .builder-stage');
  const builderMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finale = laptop.querySelector('.builder-finale em');
  const originalFinale = finale.textContent;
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

  function arrangeProjectWorkspace() {
    const workbench = document.querySelector('#project .project-workbench');
    const cart = workbench.querySelector('.cart');
    const panel = workbench.querySelector('.project-panel');
    const verify = panel.querySelector('#project-verify');
    const prove = verify.querySelector('#project-prove');
    const share = verify.querySelector('#project-share');
    const stock = verify.querySelector('.stock-controls');
    const tools = panel.querySelector('.project-tools');
    const feedback = panel.querySelector('#project-feedback');
    const fallback = panel.querySelector('noscript');
    const cartLink = panel.querySelector('.project-cart-link[href="#cart-demo"]');

    // Move the original nodes once. The existing challenge still owns every
    // stage, handler, calculation and accessible announcement.
    panel.insertBefore(prove, verify);
    panel.insertBefore(feedback, verify);
    panel.insertBefore(tools, verify);
    panel.insertBefore(cart, verify);
    verify.insertBefore(stock, share);
    cartLink.setAttribute('href', '#cart-items');

    return () => {
      workbench.insertBefore(cart, panel);
      verify.insertBefore(prove, share);
      verify.append(stock);
      panel.insertBefore(feedback, fallback);
      panel.insertBefore(tools, fallback);
      cartLink.setAttribute('href', '#cart-demo');
    };
  }

  function arrangeBlackBook() {
    const evidence = document.querySelector('#blackbook .book-evidence');
    const tabs = evidence.querySelector('.book-tabs');
    const project = evidence.querySelector('.book-project');

    evidence.insertBefore(project, tabs);
    return () => tabs.after(project);
  }

  function syncLaptopMotionMode() {
    // WebKit may keep the last composited timeline effects when the sticky
    // layout is removed. Neutralize their paint without cancelling them so
    // the timeline can resume when the cinematic layout returns.
    laptop.toggleAttribute('data-touch-builder-static', getComputedStyle(laptop).position !== 'sticky');
  }

  const builderPause = new MutationObserver(syncLaptopMotionMode);

  function applyTouchLayout() {
    if (!touchViewport.matches) {
      if (!handlers) return;
      handlers.abort();
      handlers = undefined;
      cancelAnimationFrame(frame);
      frame = undefined;
      if (button.getAttribute('aria-expanded') === 'true') button.click();
      button.hidden = !phoneMenu.matches;
      restoreProject();
      restoreBook();
      finale.textContent = originalFinale;
      root.removeAttribute('data-touch-opening');
      builderPause.disconnect();
      laptop.removeAttribute('data-touch-builder-static');
      root.style.removeProperty('--touch-orbit-magnification');
      window.dispatchEvent(new Event('resize'));
      return;
    }

    if (handlers || !stylesheet.sheet) return;
    handlers = new AbortController();
    const options = { signal: handlers.signal, passive: true };
    updateDensity();
    restoreProject = arrangeProjectWorkspace();
    restoreBook = arrangeBlackBook();
    finale.textContent = 'thought was possible.';
    root.setAttribute('data-touch-opening', '');
    revealMenu();
    phoneMenu.addEventListener('change', revealMenu, options);
    window.addEventListener('resize', queueDensityUpdate, options);
    window.addEventListener('resize', syncLaptopMotionMode, options);
    builderMotion.addEventListener('change', syncLaptopMotionMode, options);
    builderPause.observe(root, { attributes: true, attributeFilter: ['data-motion-paused'] });
    visualViewport?.addEventListener('resize', queueDensityUpdate, options);
    // Refresh the shared navbar's sample position after the CSS is applied.
    window.dispatchEvent(new Event('resize'));
  }

  stylesheet.addEventListener('load', applyTouchLayout, { once: true });
  touchViewport.addEventListener('change', applyTouchLayout);
  document.head.append(stylesheet);
})();
