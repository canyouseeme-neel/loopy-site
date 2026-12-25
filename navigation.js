(() => {
  'use strict';

  const header = document.querySelector('.site-header');
  const root = document.documentElement;
  const shiftStage = document.querySelector('.shift-stage');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const lightSurfaces = '.shift-intelligence, .gap-reasoning, .matters, .product-learn, .product-adapt, .project, .cart, .blackbook, .opportunity-learners .opportunity-card';
  const darkSurfaces = '.hero, .shift, .shift-information, .shift-capability, .gap, .introduction, .product-build, .project-workbench, .builder-journey, .methodology, .book-portfolio, .opportunity, .opportunity-card, .closing, .principles, .footer-wordmark, .site-footer';
  const fadingSurfaces = '.product-card, .project-workbench, .book-portfolio, .opportunity-card';
  const surfaces = lightSurfaces + ', ' + darkSurfaces;
  const transitionDistance = 120;
  const sampleColumns = [.22, .5, .78];
  let progress = -1;
  let light = false;
  let contrast = false;
  let floatingCentre;
  let frame;

  // Hit-test painted surfaces in stacking order, including the moving panels in the shift.
  function surfaceAt(x, y, barHeight) {
    const paintedSurface = document.elementsFromPoint(x, y).find(element => (
      element.matches(surfaces) && (
        !element.matches(fadingSurfaces) || Number(getComputedStyle(element).opacity) >= .55
      ) && (
        !element.matches('.opportunity-card, .cart') ||
        Number(getComputedStyle(element.parentElement).opacity) >= .55
      )
    ));
    if (paintedSurface?.matches('.shift')) {
      // The approved desktop stage starts below the header. Read its leading
      // edge while it is pinned, where the incoming scene actually crosses it.
      const top = shiftStage.getBoundingClientRect().top;
      if (top <= barHeight + 1) {
        const scene = document.elementsFromPoint(x, Math.max(0, top) + (y > barHeight * .6 ? 13 : 3))
          .find(element => element.matches('.shift-scene') && shiftStage.contains(element));
        return scene ?? paintedSurface;
      }
    }
    return paintedSurface;
  }

  function update() {
    frame = undefined;
    const viewport = root.clientWidth;
    const barHeight = header.offsetHeight;
    const y = Math.max(0, window.scrollY);
    const paused = reducedMotion.matches || root.hasAttribute('data-motion-paused');
    const next = paused ? Number(y >= transitionDistance) : Math.min(y / transitionDistance, 1);

    // Sample either side of the capsule centre. A boundary only changes the
    // theme once both rows agree, even when scrolling back and forth slowly.
    if (floatingCentre === undefined) {
      const style = getComputedStyle(header);
      floatingCentre = parseFloat(style.getPropertyValue('--nav-rise')) +
        parseFloat(style.getPropertyValue('--nav-float-height')) / 2;
    }
    const centre = barHeight / 2 + (floatingCentre - barHeight / 2) * next;
    const scanRow = row => sampleColumns.map(x => surfaceAt(viewport * x, row, barHeight));
    const upper = y > 0 ? scanRow(centre - 5) : [];
    const lower = y > 0 ? scanRow(centre + 5) : [];
    const isLight = surface => Boolean(surface?.matches(lightSurfaces));
    // These dark panels affect the glass tint while their enclosing section
    // still determines the wordmark, text and CTA palette.
    const prefersLightTheme = surface => isLight(surface) ||
      Boolean(surface?.matches('.book-portfolio, .project-workbench'));
    const upperLight = upper.filter(prefersLightTheme).length >= 2;
    const lowerLight = lower.filter(prefersLightTheme).length >= 2;
    const nextLight = upperLight === lowerLight ? upperLight : light;

    // The pinned ivory scene can begin beneath a dark header strip. The film
    // and split surfaces also need extra tint to keep the controls readable.
    const nextContrast = [...upper, ...lower].some(surface =>
      isLight(surface) !== nextLight ||
      surface?.matches('.closing, .footer-wordmark, .shift-intelligence')
    );

    if (nextLight !== light) {
      light = nextLight;
      header.toggleAttribute('data-nav-light', light);
    }
    if (nextContrast !== contrast) {
      contrast = nextContrast;
      header.toggleAttribute('data-nav-contrast', contrast);
    }
    if (next !== progress) {
      progress = next;
      header.style.setProperty('--nav-progress', next.toFixed(4));
      header.toggleAttribute('data-nav-glass', next >= .24);
    }
  }

  function schedule() {
    if (frame === undefined) frame = requestAnimationFrame(update);
  }

  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', () => { floatingCentre = undefined; schedule(); }, { passive: true });
  addEventListener('pageshow', schedule);
  addEventListener('load', schedule, { once: true });
  reducedMotion.addEventListener('change', schedule);
  new MutationObserver(schedule).observe(root, { attributes: true, attributeFilter: ['data-motion-paused'] });
  schedule();
})();
