(() => {
  'use strict';

  const $ = (sel, scope = document) => scope.querySelector(sel);
  const $$ = (sel, scope = document) => Array.from(scope.querySelectorAll(sel));

  const root = document.documentElement;
  const prefersReducedMotion = () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const store = {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch {
      }
    },
    remove(key) {
      try {
        localStorage.removeItem(key);
      } catch {
      }
    },
  };

  const KEYS = {
    theme: 'portfolio-theme',
    font: 'portfolio-font',
    color: 'portfolio-color',
  };

  const scrollHandlers = [];
  let scrollTicking = false;
  const runScrollHandlers = () => {
    scrollTicking = false;
    scrollHandlers.forEach((fn) => fn());
  };
  const onScroll = (fn) => scrollHandlers.push(fn);
  const requestScrollUpdate = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(runScrollHandlers);
  };

  function initTheme() {
    const btn = $('#theme-toggle-button');

    const apply = (isDark) => {
      root.classList.toggle('dark', isDark);
      root.style.colorScheme = isDark ? 'dark' : 'light';
      if (btn) btn.setAttribute('aria-pressed', String(isDark));
    };

    const saved = store.get(KEYS.theme);
    if (saved === 'dark' || saved === 'light') {
      apply(saved === 'dark');
    } else {
      apply(root.classList.contains('dark'));
    }

    if (!btn) return;
    btn.addEventListener('click', () => {
      const isDark = !root.classList.contains('dark');
      apply(isDark);
      store.set(KEYS.theme, isDark ? 'dark' : 'light');
    });
  }

  function initScrollSpy() {
    const header = $('#header');
    const items = $$('.nav-links a[href^="#"]')
      .map((link) => ({
        link,
        section: document.getElementById(link.getAttribute('href').slice(1)),
      }))
      .filter((item) => item.section);
    if (!header || !items.length) return;

    const setActive = (active) => {
      items.forEach(({ link }) => {
        const on = link === active.link;
        link.classList.toggle('active', on);
        if (on) link.setAttribute('aria-current', 'page');
        else link.removeAttribute('aria-current');
      });
    };

    const update = () => {
      const probe = header.offsetHeight + 100;
      let current = items[0];
      for (const item of items) {
        if (item.section.getBoundingClientRect().top <= probe) current = item;
      }
      const atBottom =
        window.innerHeight + window.scrollY >= root.scrollHeight - 4;
      if (atBottom) current = items[items.length - 1];
      setActive(current);
    };

    onScroll(update);
    window.addEventListener('resize', requestScrollUpdate);
    update();
  }

  function initMobileMenu() {
    const nav = $('.nav-links');
    const container = $('#header > div');
    if (!nav || !container) return;

    nav.id = nav.id || 'primary-nav';

    let btn = $('.mobile-menu-btn');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        'mobile-menu-btn p-3 rounded-lg text-xl text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors';
      btn.setAttribute('aria-label', 'فتح القائمة');
      btn.innerHTML = '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
      container.appendChild(btn);
    }
    btn.setAttribute('aria-controls', nav.id);

    const mqMobile = window.matchMedia('(max-width: 1024px)');

    const setOpen = (open) => {
      const isOpen = open && mqMobile.matches;
      nav.classList.toggle('active', isOpen);
      nav.inert = mqMobile.matches && !isOpen;
      btn.setAttribute('aria-expanded', String(isOpen));
      btn.setAttribute('aria-label', isOpen ? 'إغلاق القائمة' : 'فتح القائمة');
      const icon = $('i', btn);
      if (icon) {
        icon.classList.toggle('fa-bars', !isOpen);
        icon.classList.toggle('fa-xmark', isOpen);
      }
    };

    btn.addEventListener('click', () =>
      setOpen(!nav.classList.contains('active'))
    );
    nav.addEventListener('click', (e) => {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('active')) {
        setOpen(false);
        btn.focus();
      }
    });
    document.addEventListener('pointerdown', (e) => {
      if (
        nav.classList.contains('active') &&
        !nav.contains(e.target) &&
        !btn.contains(e.target)
      ) {
        setOpen(false);
      }
    });
    mqMobile.addEventListener('change', () => setOpen(false));

    setOpen(false);
  }

  function initPortfolioFilters() {
    const buttons = $$('.portfolio-filter');
    const items = $$('.portfolio-item');
    if (!buttons.length || !items.length) return;

    const ACTIVE = [
      'bg-linear-to-r',
      'from-primary',
      'to-secondary',
      'text-white',
      'hover:shadow-lg',
      'hover:shadow-primary/50',
    ];
    const INACTIVE = [
      'bg-white',
      'dark:bg-slate-800',
      'text-slate-600',
      'dark:text-slate-300',
      'hover:bg-slate-100',
      'dark:hover:bg-slate-700',
      'border',
      'border-slate-300',
      'dark:border-slate-700',
    ];

    const applyFilter = (filter) => {
      buttons.forEach((btn) => {
        const on = btn.dataset.filter === filter;
        btn.classList.remove(...(on ? INACTIVE : ACTIVE));
        btn.classList.add(...(on ? ACTIVE : INACTIVE));
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', String(on));
      });

      items.forEach((item) => {
        const show = filter === 'all' || item.dataset.category === filter;
        const wasHidden = item.classList.contains('hidden');
        item.classList.toggle('hidden', !show);
        if (show && wasHidden && !prefersReducedMotion()) {
          item.animate(
            [
              { opacity: 0, transform: 'scale(0.95)' },
              { opacity: 1, transform: 'scale(1)' },
            ],
            { duration: 300, easing: 'ease-out' }
          );
        }
      });
    };

    buttons.forEach((btn) =>
      btn.addEventListener('click', () => applyFilter(btn.dataset.filter))
    );
    applyFilter('all');
  }

  function initCarousel() {
    const track = $('#testimonials-carousel');
    if (!track) return;

    const viewport = track.parentElement;
    const shell = viewport.parentElement;
    const cards = $$('.testimonial-card', track);
    const prevBtn = $('#prev-testimonial');
    const nextBtn = $('#next-testimonial');
    const firstDot = $('.carousel-indicator');
    const dotsWrap = firstDot ? firstDot.parentElement : null;
    if (!cards.length) return;

    const mqLg = window.matchMedia('(min-width: 64rem)');
    const mqSm = window.matchMedia('(min-width: 40rem)');
    const AUTOPLAY_MS = 6000;

    let perView = 1;
    let index = 0;
    let timer = null;
    let dots = [];

    const getPerView = () => (mqLg.matches ? 3 : mqSm.matches ? 2 : 1);
    const maxIndex = () => Math.max(0, cards.length - perView);
    const dirSign = () =>
      getComputedStyle(root).direction === 'rtl' ? 1 : -1;

    const DOT_BASE =
      'carousel-indicator h-3 rounded-full transition-all duration-300 hover:scale-125 cursor-pointer';
    const DOT_ON = ['w-8', 'bg-accent'];
    const DOT_OFF = ['w-3', 'bg-slate-400', 'dark:bg-slate-600'];

    const setDot = (dot, on) => {
      dot.classList.remove(...(on ? DOT_OFF : DOT_ON));
      dot.classList.add(...(on ? DOT_ON : DOT_OFF));
      dot.setAttribute('aria-selected', String(on));
    };

    const buildDots = () => {
      if (!dotsWrap) return;
      dotsWrap.replaceChildren();
      dots = [];
      for (let i = 0; i <= maxIndex(); i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = DOT_BASE;
        dot.dataset.index = String(i);
        dot.setAttribute('role', 'tab');
        dot.setAttribute('aria-label', `التوصية ${i + 1}`);
        dotsWrap.appendChild(dot);
        dots.push(dot);
      }
    };

    const render = () => {
      track.style.transform = `translateX(${
        dirSign() * index * (100 / perView)
      }%)`;
      cards.forEach((card, i) => {
        const visible = i >= index && i < index + perView;
        card.inert = !visible;
        card.setAttribute('aria-hidden', String(!visible));
      });
      dots.forEach((dot, i) => setDot(dot, i === index));
    };

    const goTo = (i) => {
      const max = maxIndex();
      index = i > max ? 0 : i < 0 ? max : i;
      render();
    };

    const stop = () => {
      clearInterval(timer);
      timer = null;
    };
    const start = () => {
      stop();
      if (prefersReducedMotion() || maxIndex() === 0) return;
      timer = setInterval(() => goTo(index + 1), AUTOPLAY_MS);
    };
    const userMove = (i) => {
      goTo(i);
      start();
    };

    if (nextBtn) nextBtn.addEventListener('click', () => userMove(index + 1));
    if (prevBtn) prevBtn.addEventListener('click', () => userMove(index - 1));
    if (dotsWrap) {
      dotsWrap.addEventListener('click', (e) => {
        const dot = e.target.closest('.carousel-indicator');
        if (dot) userMove(Number(dot.dataset.index));
      });
    }

    let startX = null;
    viewport.style.touchAction = 'pan-y';
    viewport.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') startX = e.clientX;
    });
    viewport.addEventListener('pointerup', (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) < 50) return;
      userMove(index + (dx * dirSign() > 0 ? 1 : -1));
    });
    viewport.addEventListener('pointercancel', () => {
      startX = null;
    });

    shell.addEventListener('mouseenter', stop);
    shell.addEventListener('mouseleave', start);
    shell.addEventListener('focusin', stop);
    shell.addEventListener('focusout', start);
    document.addEventListener('visibilitychange', () =>
      document.hidden ? stop() : start()
    );

    const onBreakpoint = () => {
      perView = getPerView();
      index = Math.min(index, maxIndex());
      buildDots();
      render();
      start();
    };
    mqLg.addEventListener('change', onBreakpoint);
    mqSm.addEventListener('change', onBreakpoint);

    onBreakpoint();
  }

  function initCustomSelects() {
    const selects = $$('.custom-select');
    if (!selects.length) return;

    const HIGHLIGHT = ['bg-slate-100', 'dark:bg-slate-700'];
    const PLACEHOLDER = ['text-slate-500', 'dark:text-slate-400'];
    const CHOSEN = ['text-slate-800', 'dark:text-white'];

    const parts = (select) => {
      const wrapper = select.closest('.custom-select-wrapper');
      return {
        wrapper,
        list: $('.custom-options', wrapper),
        options: $$('.custom-option', wrapper),
        icon: $('i', select),
        text: $('.selected-text', select),
        input: $('input[type="hidden"]', wrapper),
      };
    };

    const isOpen = (select) => select.getAttribute('aria-expanded') === 'true';

    const highlight = (select, idx) => {
      const { options } = parts(select);
      if (!options.length) return;
      const i = (idx + options.length) % options.length;
      options.forEach((opt, n) => {
        opt.classList.toggle(HIGHLIGHT[0], n === i);
        opt.classList.toggle(HIGHLIGHT[1], n === i);
      });
      select.dataset.active = String(i);
      select.setAttribute('aria-activedescendant', options[i].id);
    };

    const close = (select) => {
      const { list, icon } = parts(select);
      list.classList.add('hidden');
      select.setAttribute('aria-expanded', 'false');
      select.removeAttribute('aria-activedescendant');
      if (icon) icon.style.transform = '';
    };

    const open = (select) => {
      selects.forEach((s) => s !== select && close(s));
      const { list, icon, options } = parts(select);
      list.classList.remove('hidden');
      select.setAttribute('aria-expanded', 'true');
      if (icon) icon.style.transform = 'rotate(180deg)';
      const selected = options.findIndex(
        (o) => o.getAttribute('aria-selected') === 'true'
      );
      highlight(select, selected >= 0 ? selected : 0);
    };

    const choose = (select, option) => {
      const { options, text, input } = parts(select);
      options.forEach((o) =>
        o.setAttribute('aria-selected', String(o === option))
      );
      options.forEach((o) => o.classList.toggle('font-bold', o === option));
      text.textContent = option.dataset.value;
      text.classList.remove(...PLACEHOLDER);
      text.classList.add(...CHOSEN);
      if (input) input.value = option.dataset.value;
      close(select);
    };

    selects.forEach((select, sIdx) => {
      const { wrapper, options, text } = parts(select);
      const name = select.dataset.name || `select-${sIdx}`;

      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      wrapper.appendChild(input);

      const placeholder = text.textContent;
      select.dataset.placeholder = placeholder;

      options.forEach((opt, i) => {
        opt.id = `${name}-option-${i}`;
        opt.setAttribute('aria-selected', 'false');
      });

      select.addEventListener('click', () =>
        isOpen(select) ? close(select) : open(select)
      );

      wrapper.addEventListener('click', (e) => {
        const opt = e.target.closest('.custom-option');
        if (opt) choose(select, opt);
      });

      select.addEventListener('keydown', (e) => {
        const active = Number(select.dataset.active || 0);
        switch (e.key) {
          case 'Enter':
          case ' ':
            e.preventDefault();
            if (!isOpen(select)) open(select);
            else choose(select, options[active]);
            break;
          case 'ArrowDown':
            e.preventDefault();
            if (!isOpen(select)) open(select);
            else highlight(select, active + 1);
            break;
          case 'ArrowUp':
            e.preventDefault();
            if (!isOpen(select)) open(select);
            else highlight(select, active - 1);
            break;
          case 'Escape':
            if (isOpen(select)) {
              e.preventDefault();
              close(select);
            }
            break;
          case 'Tab':
            close(select);
            break;
          default:
        }
      });

      const form = select.closest('form');
      if (form) {
        form.addEventListener('reset', () => {
          input.value = '';
          text.textContent = placeholder;
          text.classList.remove(...CHOSEN);
          text.classList.add(...PLACEHOLDER);
          options.forEach((o) => {
            o.setAttribute('aria-selected', 'false');
            o.classList.remove('font-bold');
          });
          close(select);
        });
      }
    });

    document.addEventListener('pointerdown', (e) => {
      selects.forEach((select) => {
        if (!select.closest('.custom-select-wrapper').contains(e.target)) {
          close(select);
        }
      });
    });
  }

  const FONTS = ['alexandria', 'tajawal', 'cairo'];
  const DEFAULT_FONT = 'tajawal';

  const COLORS = [
    { name: 'نيلي بنفسجي', primary: '#6366f1', secondary: '#8b5cf6', accent: '#a855f7' },
    { name: 'زمردي', primary: '#10b981', secondary: '#14b8a6', accent: '#06b6d4' },
    { name: 'وردي', primary: '#f43f5e', secondary: '#ec4899', accent: '#f97316' },
    { name: 'سماوي', primary: '#0ea5e9', secondary: '#3b82f6', accent: '#6366f1' },
    { name: 'كهرماني', primary: '#f59e0b', secondary: '#f97316', accent: '#ef4444' },
    { name: 'بنفسجي فوشيا', primary: '#8b5cf6', secondary: '#d946ef', accent: '#ec4899' },
    { name: 'أخضر فيروزي', primary: '#14b8a6', secondary: '#22c55e', accent: '#84cc16' },
    { name: 'أزرق ملكي', primary: '#2563eb', secondary: '#4f46e5', accent: '#7c3aed' },
  ];
  const COLOR_VARS = ['--color-primary', '--color-secondary', '--color-accent'];

  function initSettings() {
    const toggle = $('#settings-toggle');
    const sidebar = $('#settings-sidebar');
    if (!toggle || !sidebar) return;
    const closeBtn = $('#close-settings');
    const resetBtn = $('#reset-settings');
    const grid = $('#theme-colors-grid');
    const fontButtons = $$('.font-option');
    const metaTheme = $('meta[name="theme-color"]');

    const RING = ['ring-2', 'ring-primary'];
    const SWATCH_RING = [
      'ring-2',
      'ring-primary',
      'ring-offset-2',
      'ring-offset-white',
      'dark:ring-offset-slate-900',
    ];

    const applyFont = (font) => {
      document.body.classList.remove(...FONTS.map((f) => `font-${f}`));
      document.body.classList.add(`font-${font}`);
      fontButtons.forEach((btn) => {
        const on = btn.dataset.font === font;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-checked', String(on));
        RING.forEach((c) => btn.classList.toggle(c, on));
      });
    };

    const swatches = [];
    if (grid) {
      grid.setAttribute('role', 'radiogroup');
      COLORS.forEach((color, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.index = String(i);
        b.title = color.name;
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-label', color.name);
        b.className =
          'color-swatch w-full h-12 rounded-xl flex items-center justify-center transition-all duration-300 hover:scale-110';
        b.style.backgroundImage = `linear-gradient(135deg, ${color.primary}, ${color.secondary}, ${color.accent})`;
        b.innerHTML =
          '<i class="fa-solid fa-check text-white text-sm opacity-0 transition-opacity" aria-hidden="true"></i>';
        grid.appendChild(b);
        swatches.push(b);
      });
    }

    const applyColor = (index) => {
      const color = COLORS[index] ? COLORS[index] : COLORS[0];
      const i = COLORS.indexOf(color);
      const values = [color.primary, color.secondary, color.accent];

      if (i === 0) {
        COLOR_VARS.forEach((v) => root.style.removeProperty(v));
      } else {
        COLOR_VARS.forEach((v, n) => root.style.setProperty(v, values[n]));
      }
      if (metaTheme) metaTheme.setAttribute('content', color.primary);

      swatches.forEach((sw, n) => {
        const on = n === i;
        sw.setAttribute('aria-checked', String(on));
        SWATCH_RING.forEach((c) => sw.classList.toggle(c, on));
        const icon = $('i', sw);
        icon.classList.toggle('opacity-100', on);
        icon.classList.toggle('opacity-0', !on);
      });
      return i;
    };

    fontButtons.forEach((btn) =>
      btn.addEventListener('click', () => {
        applyFont(btn.dataset.font);
        store.set(KEYS.font, btn.dataset.font);
      })
    );

    swatches.forEach((sw) =>
      sw.addEventListener('click', () => {
        const i = applyColor(Number(sw.dataset.index));
        if (i === 0) store.remove(KEYS.color);
        else store.set(KEYS.color, String(i));
      })
    );

    resetBtn?.addEventListener('click', () => {
      store.remove(KEYS.font);
      store.remove(KEYS.color);
      applyFont(DEFAULT_FONT);
      applyColor(0);
    });

    const setOpen = (open, restoreFocus = true) => {
      sidebar.classList.toggle('translate-x-full', !open);
      sidebar.setAttribute('aria-hidden', String(!open));
      sidebar.inert = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.style.right = open ? '20rem' : '';
      if (open) closeBtn?.focus({ preventScroll: true });
      else if (restoreFocus) toggle.focus({ preventScroll: true });
    };
    const isOpen = () => !sidebar.classList.contains('translate-x-full');

    toggle.addEventListener('click', () => setOpen(!isOpen()));
    closeBtn?.addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) setOpen(false);
    });
    document.addEventListener('pointerdown', (e) => {
      if (isOpen() && !sidebar.contains(e.target) && !toggle.contains(e.target)) {
        setOpen(false, false);
      }
    });

    const savedFont = store.get(KEYS.font);
    applyFont(FONTS.includes(savedFont) ? savedFont : DEFAULT_FONT);

    const savedColor = Number(store.get(KEYS.color));
    applyColor(Number.isInteger(savedColor) ? savedColor : 0);

    setOpen(false, false);
  }

  function initScrollToTop() {
    const btn = $('#scroll-to-top');
    if (!btn) return;
    const SHOW_AFTER = 400;

    const update = () => {
      const show = window.scrollY > SHOW_AFTER;
      btn.classList.toggle('opacity-0', !show);
      btn.classList.toggle('invisible', !show);
      btn.classList.toggle('opacity-100', show);
      btn.classList.toggle('visible', show);
    };

    btn.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    });

    onScroll(update);
    update();
  }

  function init() {
    initTheme();
    initScrollSpy();
    initMobileMenu();
    initPortfolioFilters();
    initCarousel();
    initCustomSelects();
    initSettings();
    initScrollToTop();

    window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();