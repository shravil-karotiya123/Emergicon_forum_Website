/**
 * EMERGICON — Calibrated Ambient Starfield & Nebula Canvas
 * Optimized for smooth 60fps UI: throttled draw rate, no per-star save/restore,
 * mobile density cap, visibilitychange pause, and reduced-motion support.
 */

(function () {
  'use strict';

  const canvas = document.getElementById('space-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d', { alpha: true });
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isCoarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  let width = 0;
  let height = 0;
  let stars = [];
  let rafId = null;
  let isRunning = false;
  let lastFrameTime = 0;
  let resizeTimer = null;

  const FRAME_INTERVAL = isCoarsePointer ? 48 : 33; // ~20fps mobile / ~30fps desktop (stars drift slowly)

  class Star {
    constructor() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.size = Math.random() * 1.4 + 0.3;
      this.baseAlpha = Math.random() * 0.45 + 0.15;
      this.alpha = this.baseAlpha;
      this.speed = (Math.random() * 0.18 + 0.05) * (isCoarsePointer ? 1.8 : 1.4);
      this.twinkleSpeed = Math.random() * 0.015 + 0.005;
      this.twinkleOffset = Math.random() * Math.PI * 2;
    }

    update(time) {
      this.y -= this.speed;
      if (this.y < -5) {
        this.y = height + 5;
        this.x = Math.random() * width;
      }
      this.alpha = this.baseAlpha + Math.sin(time * this.twinkleSpeed + this.twinkleOffset) * 0.12;
    }
  }

  function configureSize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;

    const isMobile = width <= 768 || isCoarsePointer;
    const divisor = isMobile ? 16000 : 9500;
    const maxStars = isMobile ? 55 : 140;
    const targetCount = Math.min(maxStars, Math.max(24, Math.floor((width * height) / divisor)));

    if (stars.length > targetCount) {
      stars.length = targetCount;
    } else {
      while (stars.length < targetCount) {
        stars.push(new Star());
      }
    }
  }

  function drawFrame(time) {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#FFFFFF';
    const t = time * 0.05;

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      if (!prefersReducedMotion) {
        s.update(t);
      }
      ctx.globalAlpha = Math.max(0.08, Math.min(0.65, s.alpha));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function loop(currentTime) {
    if (!isRunning) return;
    if (currentTime - lastFrameTime >= FRAME_INTERVAL) {
      lastFrameTime = currentTime;
      drawFrame(currentTime);
    }
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (prefersReducedMotion || document.hidden || isRunning) return;
    isRunning = true;
    lastFrameTime = 0;
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    isRunning = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  window.addEventListener('resize', () => {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      configureSize();
      if (prefersReducedMotion) drawFrame(0);
    }, 200);
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop();
    } else {
      start();
    }
  });

  configureSize();
  drawFrame(0);
  start();
})();
