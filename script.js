(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const boot = $('#boot');
  window.addEventListener('load', () => {
    window.setTimeout(() => boot?.classList.add('hide'), reduced ? 0 : 450);
  }, {once:true});

  const progress = $('#progress');
  const fine = window.matchMedia('(pointer:fine)').matches;
  const supportsScrollTimeline = !!(
    window.CSS &&
    typeof CSS.supports === 'function' &&
    CSS.supports('animation-timeline: scroll(root block)')
  );
  const parallax = fine && !reduced ? $('[data-speed]') : [];
  let scrollUpdateTimer = 0;

  const updateScrollEffects = () => {
    const y = window.scrollY;

    if (progress && !supportsScrollTimeline) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progress.style.transform = `scaleX(${ratio})`;
    }

    parallax.forEach(el => {
      const speed = Number(el.dataset.speed || 0);
      el.style.transform = `translate3d(0, ${y * speed * -.16}px, 0)`;
    });

    scrollUpdateTimer = 0;
  };

  const scheduleScrollEffects = () => {
    if (scrollUpdateTimer) return;
    scrollUpdateTimer = window.setTimeout(updateScrollEffects, 16);
  };

  if ((progress && !supportsScrollTimeline) || parallax.length) {
    window.addEventListener('scroll', scheduleScrollEffects, {passive:true});
    window.addEventListener('resize', scheduleScrollEffects, {passive:true});
    updateScrollEffects();
  }

  const menuBtn = $('#menuBtn');
  const mobileNav = $('#mobileNav');
  const toggleMenu = (open) => {
    if (!menuBtn || !mobileNav) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'بستن منو' : 'باز کردن منو');
    mobileNav.setAttribute('aria-hidden', String(!open));
    mobileNav.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
  };
  menuBtn?.addEventListener('click', () => {
    if (mobileNav) toggleMenu(!mobileNav.classList.contains('open'));
  });
  $$('.mobile-nav a').forEach(a => a.addEventListener('click', () => toggleMenu(false)));

  const supportsViewTimeline = !!(
    window.CSS &&
    typeof CSS.supports === 'function' &&
    CSS.supports('animation-timeline: view()') &&
    CSS.supports('animation-range: entry 0% cover 35%')
  );

  if (!reduced && supportsViewTimeline) {
    document.documentElement.classList.add('native-scroll-reveal');
  } else if (!reduced && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('io-scroll-reveal');
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      });
    }, {threshold:.1, rootMargin:'0px 0px -10% 0px'});

    $('.reveal:not(.hero .reveal)').forEach(el => revealObserver.observe(el));
  }

  const cursorDot = $('#cursorDot');
  const cursorRing = $('#cursorRing');

  if (fine && !reduced && cursorDot && cursorRing) {
    document.body.classList.add('cursor-ready');
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    let cursorFrame = 0;

    const updateCursorRing = () => {
      const dx = x - rx;
      const dy = y - ry;
      if (Math.abs(dx) < .15 && Math.abs(dy) < .15) {
        rx = x;
        ry = y;
      } else {
        rx += dx * .17;
        ry += dy * .17;
      }

      cursorRing.style.left = rx + 'px';
      cursorRing.style.top = ry + 'px';

      if (Math.abs(x - rx) < .15 && Math.abs(y - ry) < .15) {
        cursorFrame = 0;
      } else {
        cursorFrame = requestAnimationFrame(updateCursorRing);
      }
    };

    addEventListener('pointermove', e => {
      x = e.clientX;
      y = e.clientY;
      cursorDot.style.left = x + 'px';
      cursorDot.style.top = y + 'px';
      if (!cursorFrame) cursorFrame = requestAnimationFrame(updateCursorRing);
    }, {passive:true});

    $$('a,button').forEach(el => {
      el.addEventListener('mouseenter', () => {
        cursorRing.style.width = '50px';
        cursorRing.style.height = '50px';
        cursorRing.style.borderColor = 'rgba(154,240,191,.8)';
      });
      el.addEventListener('mouseleave', () => {
        cursorRing.style.width = '29px';
        cursorRing.style.height = '29px';
        cursorRing.style.borderColor = 'rgba(154,240,191,.4)';
      });
    });
  }

  if (fine && !reduced) {
    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * .08;
        const dy = (e.clientY - (r.top + r.height / 2)) * .08;
        el.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0)';
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });


  }

  const anchors = $$('a[href^="#"]');
  anchors.forEach(a => {
    a.addEventListener('click', e => {
      const target = $(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({behavior: reduced ? 'auto' : 'smooth', block:'start'});
    });
  });

  const stats = $$('[data-count]');
  const seenStats = new WeakSet();
  const statsObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting || seenStats.has(entry.target)) return;
      seenStats.add(entry.target);
      const node = entry.target;
      const target = Number(node.dataset.count);
      if (reduced) {
        node.textContent = String(target);
        return;
      }
      const start = performance.now();
      const duration = 900;
      const tick = now => {
        const p = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - p, 3);
        node.textContent = String(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, {threshold:.65});
  stats.forEach(s => statsObserver.observe(s));

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && mobileNav?.classList.contains('open')) {
      toggleMenu(false);
      menuBtn?.focus();
    }
  });
})();