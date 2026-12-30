/**
 * EMERGICON — Custom Magnetic Trailing Cursor
 * Fluid dual-layer cursor with cached magnetic rects and idle rAF sleep
 */

(function () {
  'use strict';

  // Only initialize on non-touch desktop devices
  if (window.matchMedia('(pointer: coarse)').matches) return;

  const dot = document.getElementById('cursor-dot');
  const ring = document.getElementById('cursor-ring');
  if (!dot || !ring) return;

  let mouseX = -100;
  let mouseY = -100;
  let ringX = -100;
  let ringY = -100;
  let dotX = -100;
  let dotY = -100;

  let magneticTarget = null;
  let magneticRect = null;
  let rafId = null;
  const boundElements = new WeakSet();

  function scheduleRender() {
    if (rafId === null) {
      rafId = requestAnimationFrame(render);
    }
  }

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;

    if (dotX === -100) {
      dotX = ringX = mouseX;
      dotY = ringY = mouseY;
    }
    scheduleRender();
  }, { passive: true });

  window.addEventListener('scroll', () => {
    if (magneticTarget) {
      magneticRect = magneticTarget.getBoundingClientRect();
    }
  }, { passive: true });

  window.addEventListener('resize', () => {
    if (magneticTarget) {
      magneticRect = magneticTarget.getBoundingClientRect();
    }
  }, { passive: true });

  // Track hoverable and magnetic elements (deduplicated via WeakSet)
  function attachHoverEvents() {
    const interactables = document.querySelectorAll(
      'a, button, .btn, .glass-card, .bento-item, .gallery-item, .filter-btn, .team-card, .carousel-btn, input, select'
    );

    interactables.forEach((el) => {
      if (boundElements.has(el)) return;
      boundElements.add(el);

      el.addEventListener('mouseenter', () => {
        ring.classList.add('cursor-hover');

        if (el.classList.contains('btn') || el.classList.contains('filter-btn') || el.classList.contains('nav-link') || el.classList.contains('carousel-btn')) {
          magneticTarget = el;
          magneticRect = el.getBoundingClientRect();
          scheduleRender();
        }
      });

      el.addEventListener('mouseleave', () => {
        ring.classList.remove('cursor-hover');
        if (magneticTarget === el) {
          magneticTarget = null;
          magneticRect = null;
          scheduleRender();
        }
      });
    });
  }

  // On-demand Animation Loop (sleeps once dot & ring settle)
  function render() {
    let targetX = mouseX;
    let targetY = mouseY;

    if (magneticTarget && magneticRect) {
      const elemCenterX = magneticRect.left + magneticRect.width / 2;
      const elemCenterY = magneticRect.top + magneticRect.height / 2;
      targetX = elemCenterX + (mouseX - elemCenterX) * 0.3;
      targetY = elemCenterY + (mouseY - elemCenterY) * 0.3;
    }

    dotX += (targetX - dotX) * 0.45;
    dotY += (targetY - dotY) * 0.45;

    ringX += (targetX - ringX) * 0.14;
    ringY += (targetY - ringY) * 0.14;

    dot.style.transform = `translate3d(${dotX.toFixed(1)}px, ${dotY.toFixed(1)}px, 0)`;
    ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0)`;

    const settled =
      Math.abs(targetX - dotX) < 0.15 &&
      Math.abs(targetY - dotY) < 0.15 &&
      Math.abs(targetX - ringX) < 0.15 &&
      Math.abs(targetY - ringY) < 0.15;

    if (settled) {
      dotX = ringX = targetX;
      dotY = ringY = targetY;
      dot.style.transform = `translate3d(${dotX.toFixed(1)}px, ${dotY.toFixed(1)}px, 0)`;
      ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0)`;
      rafId = null;
    } else {
      rafId = requestAnimationFrame(render);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    attachHoverEvents();
  });

  window.EmergiconCursor = {
    refresh: attachHoverEvents
  };
})();
