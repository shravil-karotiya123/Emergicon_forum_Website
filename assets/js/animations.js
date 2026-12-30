/**
 * EMERGICON — Animations & Interaction Engine (Human-Designed Editorial Edition)
 * Department of Computer Science & Engineering (Data Science)
 * GSAP 3 & ScrollTrigger Controllers, Magnetic Buttons & Smooth Section Reveals
 */

(function () {
  'use strict';

  function initScrollAnimations() {
    if (typeof gsap === 'undefined') return;

    if (typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
    }

    // Navbar state on scroll (passive + rAF-throttled)
    const navbar = document.getElementById('main-navbar');
    if (navbar) {
      let lastScrolled = null;
      let scrollTicking = false;
      const syncNavbar = () => {
        scrollTicking = false;
        const isScrolled = window.scrollY > 40;
        if (isScrolled !== lastScrolled) {
          lastScrolled = isScrolled;
          navbar.classList.toggle('scrolled', isScrolled);
        }
      };
      syncNavbar();
      window.addEventListener('scroll', () => {
        if (!scrollTicking) {
          scrollTicking = true;
          requestAnimationFrame(syncNavbar);
        }
      }, { passive: true });
    }

    // Staggered Editorial Section Reveals
    if (typeof ScrollTrigger !== 'undefined') {
      const sections = document.querySelectorAll('section');
      sections.forEach((sec) => {
        const header = sec.querySelector('.section-header-editorial');
        if (header) {
          gsap.from(header, {
            y: 25,
            opacity: 0,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sec,
              start: 'top 85%',
              toggleActions: 'play none none none'
            }
          });
        }

        const cards = sec.querySelectorAll(
          '.about-narrative, .about-visual-card, .pillar-card-refined, .team-exec-card, .committee-card, .club-bento-card, .event-feature-card, .event-compact-card, .gallery-section-wrap, .faculty-card-refined, .contact-info-panel, .contact-form-card'
        );
        if (cards.length > 0) {
          gsap.from(cards, {
            y: 30,
            opacity: 0,
            duration: 0.7,
            stagger: 0.07,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: sec,
              start: 'top 80%',
              toggleActions: 'play none none none'
            }
          });
        }
      });
    }

    // Magnetic Buttons
    initMagneticButtons();
  }

  // Magnetic Hover Physics (desktop only, cached rect avoids layout thrash)
  function initMagneticButtons() {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    const btns = document.querySelectorAll('.btn-primary, .btn-outline');
    btns.forEach((btn) => {
      let rect = null;
      btn.addEventListener('mouseenter', () => {
        rect = btn.getBoundingClientRect();
        btn.style.willChange = 'transform';
      });

      btn.addEventListener('mousemove', (e) => {
        if (!rect) return;
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        btn.style.transform = `translate3d(${(x * 0.12).toFixed(1)}px, ${(y * 0.12).toFixed(1)}px, 0)`;
      }, { passive: true });

      btn.addEventListener('mouseleave', () => {
        rect = null;
        btn.style.transform = '';
        btn.style.willChange = '';
      });
    });
  }

  window.EmergiconAnimations = {
    initScrollAnimations: initScrollAnimations
  };
})();
