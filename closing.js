(() => {
  'use strict';

  const closing = document.querySelector('.closing');
  const stage = closing.querySelector('.closing-stage');
  const philosophy = closing.querySelector('.vision');
  const signup = closing.querySelector('.early-access');
  const signupTitle = signup.querySelector('h2');
  const anchor = closing.querySelector('.closing-signup-anchor');
  const shell = document.querySelector('.site-shell');
  const backdrop = shell.querySelector('.closing-backdrop');
  const media = backdrop.querySelector('.closing-media');
  const video = media.querySelector('video');
  const root = document.documentElement;
  const stickyScreen = matchMedia('(min-height: 560px) and (prefers-reduced-motion: no-preference)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const clamp = (value) => Math.max(0, Math.min(1, value));

  let start = 0;
  let distance = 1;
  let footerStart = 0;
  let clearDistance = 1;
  let near = false;
  let visible = false;
  let sticky = false;
  let frame = null;
  let autoplayBlocked = false;
  let lastProgress;
  let lastBlur;

  function measure() {
    const header = parseFloat(getComputedStyle(root).getPropertyValue('--header'));
    const box = closing.getBoundingClientRect();
    const stageHeight = stage.offsetHeight;
    start = box.top + scrollY - header;
    distance = Math.max(1, closing.offsetHeight - stageHeight);
    footerStart = sticky ? start + distance : box.bottom + scrollY - stageHeight - header;
    clearDistance = Math.min(380, stageHeight * .55);
    shell.style.setProperty('--backdrop-top', (box.top - shell.getBoundingClientRect().top) + 'px');
  }

  function draw() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    const progress = clamp((scrollY - start) / distance);
    const span = (from, to) => clamp((progress - from) / (to - from));
    const clear = span(.35, .65);
    const footerClear = clamp((scrollY - footerStart) / clearDistance);
    const blur = ((sticky ? 40 - clear * 32 : 18) * (1 - footerClear)).toFixed(2) + 'px';
    if (blur !== lastBlur) {
      backdrop.style.setProperty('--closing-blur', blur);
      lastBlur = blur;
    }
    if (!sticky) return;
    if (progress === lastProgress) return;
    lastProgress = progress;
    const outgoing = span(.2, .45);
    const copy = span(.25, .49);
    const incoming = span(.56, .8);
    const css = closing.style;

    css.setProperty('--closing-shade', (.74 - clear * .19).toFixed(3));
    css.setProperty('--closing-vision', (1 - outgoing).toFixed(3));
    css.setProperty('--closing-vision-y', (-32 * outgoing).toFixed(2) + 'px');
    css.setProperty('--closing-copy', (1 - copy).toFixed(3));
    css.setProperty('--closing-signup', incoming.toFixed(3));
    css.setProperty('--closing-signup-y', (20 * (1 - incoming)).toFixed(2) + 'px');

    const signupUsable = incoming >= .94;
    if (!signupUsable && signup.contains(document.activeElement)) closing.focus({ preventScroll: true });
    signup.inert = !signupUsable;
    philosophy.inert = copy >= 1;
  }

  function requestDraw() {
    if (near && frame === null) frame = requestAnimationFrame(draw);
  }

  function syncVideo() {
    const motionAllowed = !motion.matches && !root.hasAttribute('data-motion-paused') && !connection?.saveData;
    if (near && motionAllowed && !video.hasAttribute('src')) {
      video.src = video.canPlayType('video/webm; codecs=vp9') ? video.dataset.webm : video.dataset.src;
      video.preload = 'metadata';
    }
    if (visible && motionAllowed && !document.hidden && !autoplayBlocked) {
      video.play()?.catch(error => {
        if (error.name !== 'AbortError') autoplayBlocked = true;
      });
    } else {
      video.pause();
    }
    if (motion.matches || connection?.saveData) shell.removeAttribute('data-video-ready');
    shell.toggleAttribute('data-cutout-active', motionAllowed && shell.hasAttribute('data-video-ready'));
  }

  function syncLayout() {
    const canShare = 'IntersectionObserver' in window && !motion.matches && !connection?.saveData;
    shell.toggleAttribute('data-shared-media', canShare);
    const next = 'IntersectionObserver' in window && stickyScreen.matches && !root.hasAttribute('data-motion-paused');
    if (sticky !== next) {
      sticky = next;
      lastProgress = undefined;
      closing.toggleAttribute('data-closing-sticky', sticky);
      signup.removeAttribute('id');
      anchor.removeAttribute('id');
      (sticky ? anchor : signup).id = 'early-access';
      if (!sticky) {
        closing.removeAttribute('style');
        philosophy.inert = false;
        signup.inert = false;
      }
    }
    measure();
    draw();
  }

  function landOnSignup() {
    if (!['#early-access', '#early-access-form'].includes(location.hash)) return;
    if (sticky) {
      measure();
      window.scrollTo({ top: start + distance, behavior: 'instant' });
      draw();
    }
    signupTitle.focus({ preventScroll: true });
  }

  signupTitle.tabIndex = -1;
  video.autoplay = false;
  video.addEventListener('playing', () => {
    shell.setAttribute('data-video-ready', '');
    shell.toggleAttribute('data-cutout-active', !motion.matches && !root.hasAttribute('data-motion-paused') && !connection?.saveData);
  });
  video.addEventListener('error', () => {
    shell.removeAttribute('data-video-ready');
    shell.removeAttribute('data-cutout-active');
    if (video.getAttribute('src') === video.dataset.webm) {
      autoplayBlocked = false;
      video.src = video.dataset.src;
      syncVideo();
    }
  });
  syncLayout();

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (near) { measure(); requestDraw(); }
      syncVideo();
    }, { rootMargin: '650px 0px' }).observe(backdrop);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncVideo();
    }).observe(media);
  }
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => { measure(); requestDraw(); }).observe(document.body);
  }
  window.addEventListener('scroll', requestDraw, { passive: true });
  window.addEventListener('resize', syncLayout);
  window.addEventListener('hashchange', landOnSignup);
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href="#early-access"], a[href="#early-access-form"]');
    if (link?.hash === location.hash) requestAnimationFrame(landOnSignup);
  });
  document.addEventListener('visibilitychange', syncVideo);
  new MutationObserver(() => { syncLayout(); syncVideo(); }).observe(root, {
    attributes: true, attributeFilter: ['data-motion-paused']
  });
  motion.addEventListener('change', () => { syncLayout(); syncVideo(); });
  connection?.addEventListener('change', () => { syncLayout(); syncVideo(); });
  window.addEventListener('load', landOnSignup, { once: true });
})();
