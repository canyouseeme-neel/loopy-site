(() => {
  'use strict';

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.getElementById('motion-toggle');
  const root = document.documentElement;
  const motionDisabled = () => reduced.matches || toggle.getAttribute('aria-pressed') === 'true';

  const orbit = document.querySelector('.orbital');
  const syncOrbit = setupOrbit(orbit);

  function setupOrbit(element) {
    const canvas = element.querySelector('.orbit-drawing');
    const surface = element.querySelector('.orbit-canvas');
    const field = canvas.parentElement;
    const desktop = matchMedia('(hover: hover) and (pointer: fine)');
    if (!window.Path2D || !window.IntersectionObserver || !window.ResizeObserver) return () => {};
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    const radians = Math.PI / 180;
    const core = surface.querySelector('.orbit-center circle:last-child');
    const gx = Number(core.getAttribute('cx'));
    const gy = Number(core.getAttribute('cy'));
    let paths;
    let visible = false;
    let hovered = false;
    let bounds;
    let request;
    let lastFrame;
    let elapsed = 0;
    let highlight = 0;
    let densityQuery;
    const renderPadding = .125;

    function cachePaths() {
      // Use the same fixed ellipses and base transforms as the SVG fallback.
      return [...element.querySelectorAll('.orbit-path')].map((group) => {
        const ellipse = group.querySelector('ellipse');
        const number = (attr) => Number(ellipse.getAttribute(attr));
        const angle = Number(ellipse.getAttribute('transform').match(/rotate\(([-.0-9]+)/)[1]) * radians;
        const path = new Path2D();
        path.ellipse(number('cx'), number('cy'), number('rx'), number('ry'), angle, 0, Math.PI * 2);
        return {
          path,
          accent: ellipse.classList.contains('orbit-accent'),
          opacity: Number(ellipse.getAttribute('opacity') || .43),
          color: ellipse.getAttribute('stroke'),
          period: parseFloat(group.style.getPropertyValue('--period')) * 1000,
          phase: -parseFloat(group.style.getPropertyValue('--phase')) * 1000,
          swing: parseFloat(group.style.getPropertyValue('--swing')) * radians
        };
      });
    }
    function sizeCanvas() {
      const density = devicePixelRatio * (window.visualViewport?.scale || 1);
      const width = Math.round(bounds.width * density);
      const height = Math.round(bounds.height * density);
      if (canvas.width === width && canvas.height === height) return false;
      canvas.width = width;
      canvas.height = height;
      return true;
    }
    function draw() {
      const sx = canvas.width / (800 * (1 + renderPadding * 2));
      const sy = canvas.height / (358 * (1 + renderPadding * 2));
      const offsetX = 800 * renderPadding * sx;
      const offsetY = 358 * renderPadding * sy;
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = .92;
      for (const orbit of paths) {
        const phase = (elapsed + orbit.phase) / orbit.period * Math.PI * 2;
        const turn = (Math.sin(phase) * .86 + Math.sin(2 * phase + orbit.phase / orbit.period * Math.PI * 2) * .14) * orbit.swing;
        const scale = 1 + Math.cos(phase + .55) * .011;
        ctx.setTransform(sx, 0, 0, sy, offsetX, offsetY);
        ctx.translate(gx, gy);
        ctx.rotate(turn);
        ctx.scale(scale, scale);
        ctx.translate(-gx, 51 - gy);
        ctx.scale(1, .7);
        ctx.globalAlpha = orbit.opacity + (orbit.accent ? highlight * .12 : 0);
        ctx.strokeStyle = orbit.color;
        ctx.stroke(orbit.path);
      }
    }
    function frame(timestamp) {
      if (lastFrame === undefined || timestamp - lastFrame >= 30) {
        const delta = lastFrame === undefined ? 0 : Math.min(64, timestamp - lastFrame);
        lastFrame = timestamp;
        elapsed += delta;
        const target = Number(hovered && desktop.matches);
        const step = delta / 400;
        highlight = target > highlight ? Math.min(target, highlight + step) : Math.max(target, highlight - step);
        draw();
      }
      request = requestAnimationFrame(frame);
    }
    function sync() {
      const enabled = !motionDisabled() && visible && !document.hidden && bounds?.width > 0;
      if (!enabled) {
        cancelAnimationFrame(request);
        request = undefined;
        lastFrame = undefined;
        if (reduced.matches) {
          surface.removeAttribute('data-drawing');
          canvas.hidden = true;
        } else if (visible && bounds?.width && paths && sizeCanvas()) {
          draw();
        }
        return;
      }
      paths ||= cachePaths();
      if (sizeCanvas() || canvas.hidden) draw();
      canvas.hidden = false;
      surface.setAttribute('data-drawing', '');
      if (request === undefined) request = requestAnimationFrame(frame);
    }

    new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .12;
      if (!visible) hovered = false;
      sync();
    }, { threshold: .12 }).observe(surface);
    new ResizeObserver(([entry]) => {
      bounds = entry.contentRect;
      sync();
    }).observe(field);

    function watchDensity() {
      densityQuery?.removeEventListener('change', watchDensity);
      densityQuery = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
      densityQuery.addEventListener('change', watchDensity);
      sync();
    }
    watchDensity();
    window.visualViewport?.addEventListener('resize', sync);
    surface.addEventListener('pointerenter', (event) => {
      hovered = event.pointerType === 'mouse';
    });
    surface.addEventListener('pointerleave', () => { hovered = false; });
    document.addEventListener('visibilitychange', sync);
    return sync;
  }

  /* Keep the lens and dot on the same clock over the fixed artwork. */
  const ribbon = document.getElementById('ribbon');
  const frame = ribbon.parentElement;
  const staticSignal = document.getElementById('static-signal');
  const signal = document.getElementById('method-signal');
  const lens = document.getElementById('method-lens');
  const rows = [...document.querySelectorAll('.loop-stages li')];
  const markers = [...document.getElementById('stations').children];
  const duration = 18000;
  const stageLength = 1450;
  const startAt = .125;
  const stageTimes = [startAt, .34, .625, .84, 0].map((position) => ((position - startAt + 1) % 1) * duration);
  // Equal-distance samples of #track, starting and ending at Ask.
  // These use the SVG viewBox coordinates so resize only changes their scale.
  const curve = [
    [608.55, 47.44], [630.41, 46.11], [652.3, 46.4], [674.04, 48.94], [695.3, 54.13], [715.57, 62.38],
    [734.08, 74.03], [749.81, 89.21], [761.62, 107.59], [768.72, 128.26], [771, 150], [768.72, 171.74],
    [761.62, 192.41], [749.81, 210.79], [734.08, 225.97], [715.57, 237.62], [695.31, 245.87], [674.04, 251.06],
    [652.3, 253.6], [630.41, 253.89], [608.55, 252.57], [586.87, 249.48], [565.56, 244.44], [544.84, 237.38],
    [524.84, 228.45], [505.66, 217.89], [487.27, 205.99], [469.61, 193.05], [452.57, 179.28], [436.07, 164.89],
    [420, 150], [403.94, 135.11], [387.43, 120.72], [370.39, 106.95], [352.73, 94.01], [334.34, 82.11],
    [315.16, 71.55], [295.16, 62.62], [274.44, 55.56], [253.13, 50.52], [231.45, 47.44], [209.59, 46.11],
    [187.7, 46.4], [165.96, 48.94], [144.7, 54.13], [124.43, 62.38], [105.92, 74.03], [90.19, 89.21],
    [78.38, 107.59], [71.28, 128.26], [69, 150], [71.27, 171.74], [78.38, 192.41], [90.19, 210.79],
    [105.92, 225.97], [124.43, 237.62], [144.69, 245.87], [165.96, 251.06], [187.7, 253.6], [209.59, 253.89],
    [231.45, 252.56], [253.13, 249.48], [274.44, 244.44], [295.16, 237.38], [315.16, 228.45], [334.34, 217.89],
    [352.73, 205.99], [370.39, 193.05], [387.43, 179.28], [403.94, 164.89], [420, 150], [436.07, 135.11],
    [452.57, 120.72], [469.61, 106.95], [487.27, 94.01], [505.66, 82.11], [524.84, 71.55], [544.84, 62.62],
    [565.56, 55.56], [586.87, 50.52], [608.55, 47.44]
  ];

  let timeline;
  let lensTimeline;
  let visible = false;
  let bounds;
  let stageFrame;
  let active = -1;

  function keyframes() {
    const xScale = bounds.width / 840;
    const yScale = bounds.height / 300;
    return curve.map(([x, y]) => ({
      transform: `translate3d(${(x * xScale).toFixed(2)}px, ${(y * yScale).toFixed(2)}px, 0)`
    }));
  }

  function lensKeyframes() {
    const frameBox = frame.getBoundingClientRect();
    return markers.flatMap((marker, index) => {
      const label = marker.querySelector('text');
      const box = label.getBoundingClientRect();
      const size = label.getBBox();
      const x = box.left + box.width / 2 - frameBox.left;
      const y = box.top + box.height / 2 - frameBox.top;
      const width = Math.max(37, size.width * bounds.width / 840 * 1.15 + 18);
      const height = Math.max(24, size.height * bounds.height / 300 * 1.15 + 10);
      const transform = `translate3d(${x}px, ${y}px, 0) scale(${width / 72}, ${height / 32})`;
      const offset = stageTimes[index] / duration;
      const hold = (stageTimes[index] + stageLength) / duration;
      const frames = [{ offset, transform }, { offset: hold, transform, easing: 'cubic-bezier(.38, 0, .25, 1)' }];
      // Ask closes the loop at the same position and scale at which it began.
      if (index === 0) frames.push({ offset: 1, transform });
      return frames;
    }).sort((a, b) => a.offset - b.offset);
  }

  function activateStage(index) {
    if (index === active) return;
    if (active >= 0) {
      markers[active].removeAttribute('data-active');
      rows[active].removeAttribute('data-active');
    }
    active = index;
    if (active >= 0) {
      markers[active].setAttribute('data-active', '');
      rows[active].setAttribute('data-active', '');
    }
  }
  function syncStage() {
    const time = (Number(timeline.currentTime) || 0) % duration;
    activateStage(stageTimes.findIndex(start => time >= start && time < start + stageLength));
    stageFrame = requestAnimationFrame(syncStage);
  }
  function syncSignal() {
    cancelAnimationFrame(stageFrame);
    const disabled = motionDisabled();
    lens.hidden = disabled || !timeline;
    if (disabled || document.hidden || !visible || !bounds?.width) {
      if (timeline?.playState === 'running') {
        const time = timeline.currentTime;
        timeline.pause();
        lensTimeline.pause();
        lensTimeline.currentTime = time;
      }
      if (disabled) activateStage(-1);
      return;
    }
    if (!timeline) {
      staticSignal.setAttribute('hidden', '');
      signal.hidden = false;
      const timing = { duration, iterations: Infinity, fill: 'both' };
      timeline = new Animation(new KeyframeEffect(signal, keyframes(), timing), document.timeline);
      lensTimeline = new Animation(new KeyframeEffect(lens, lensKeyframes(), timing), document.timeline);
    }
    if (timeline.playState !== 'running') {
      const start = document.timeline.currentTime - (timeline.currentTime ?? 0);
      timeline.startTime = start;
      lensTimeline.startTime = start;
    }
    lens.hidden = false;
    syncStage();
  }
  function refreshSignalGeometry() {
    if (timeline && bounds?.width) {
      timeline.effect.setKeyframes(keyframes());
      lensTimeline.effect.setKeyframes(lensKeyframes());
    }
    syncSignal();
  }
  if ('IntersectionObserver' in window && 'ResizeObserver' in window && typeof signal.animate === 'function') {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncSignal();
    }).observe(frame);
    new ResizeObserver(([entry]) => {
      bounds = entry.contentRect;
      refreshSignalGeometry();
    }).observe(frame);
    document.fonts?.ready.then(refreshSignalGeometry);
    document.addEventListener('visibilitychange', syncSignal);
  }

  /* CSS phases stay in place while the artwork is offscreen or the tab is hidden. */
  const network = document.querySelector('.network-art');
  if (network && 'IntersectionObserver' in window) {
    let networkVisible = false;
    network.querySelectorAll('.why-nodes circle').forEach((node, index) => {
      node.style.setProperty('--node-cycle', (4.3 + (index * 7 % 29) / 10) + 's');
      node.style.setProperty('--node-phase', -(index * 13 % 47) / 10 + 's');
    });
    function syncNetwork() {
      network.toggleAttribute('data-network-active', networkVisible && !document.hidden);
    }
    new IntersectionObserver(([entry]) => {
      networkVisible = entry.isIntersecting;
      syncNetwork();
    }).observe(network);
    document.addEventListener('visibilitychange', syncNetwork);
    network.setAttribute('data-network-ready', '');
    root.setAttribute('data-network-motion', '');
  }
  function updatePreference() {
    root.toggleAttribute('data-motion-paused', motionDisabled());
    toggle.hidden = reduced.matches;
    syncOrbit();
    syncSignal();
  }
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-pressed', String(!motionDisabled()));
    updatePreference();
  });
  reduced.addEventListener('change', updatePreference);
  updatePreference();
  root.setAttribute('data-shift-scenes', '');
})();
