// Theme selection for every page. Loaded in <head> so the theme is applied
// before the first paint; the switcher is built once the page is parsed.
(() => {
  'use strict';
  const KEY = 'webconChangelogTheme';
  const root = document.documentElement;
  const dark = matchMedia('(prefers-color-scheme: dark)');

  // First Sunday of Advent: the fourth Sunday before 25 December.
  function firstAdvent(year) {
    const christmas = new Date(year, 11, 25);
    const back = christmas.getDay() === 0 ? 28 : christmas.getDay() + 21;
    return new Date(year, 11, 25 - back);
  }

  // Seasonal themes are offered only in their season (visitor's local date).
  function seasonal(today = new Date()) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const year = day.getFullYear();
    const xmasStart = firstAdvent(year);
    const xmasEnd = new Date(year, 11, 26);
    if (day >= xmasStart && day <= xmasEnd) return ['xmas'];
    const newYear = (day.getMonth() === 11 && day.getDate() >= 27) || (day.getMonth() === 0 && day.getDate() === 1);
    return newYear ? ['newyear'] : [];
  }

  const THEMES = [
    { id: 'light', label: 'Light', group: 'Mode', colors: ['#f5f7fa', '#143d62'] },
    { id: 'dark', label: 'Dark', group: 'Mode', colors: ['#0f1620', '#2f7fc1'] },
    { id: 'system', label: 'System', group: 'Mode', colors: ['#f5f7fa', '#0f1620'] },
    { id: 'neon', label: 'Neon sunset', group: 'Fun', colors: ['#476186', '#a577a6', '#fdac8f', '#febc5c'] },
    { id: 'xmas', label: 'Christmas', group: 'Fun', seasonal: true, colors: ['#0f3d2e', '#b8322a', '#f3d36b', '#fbf7f0'] },
    { id: 'newyear', label: "New Year's Eve", group: 'Fun', seasonal: true, colors: ['#070912', '#f5c542', '#ff6fb5', '#6fd3ff'] },
  ];

  function available() {
    const season = seasonal();
    return THEMES.filter((t) => !t.seasonal || season.includes(t.id));
  }

  // ?theme=<id> in the URL chooses the theme (and keeps it, like a choice in
  // the theme menu). Seasonal themes work this way all year.
  function stored() {
    const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('theme');
    if (THEMES.some((t) => t.id === asked)) {
      try {
        if (available().some((t) => t.id === asked)) localStorage.setItem(KEY, asked);
      } catch (e) {}
      return asked;
    }
    let value = null;
    try {
      value = localStorage.getItem(KEY);
    } catch (e) {}
    return available().some((t) => t.id === value) ? value : 'system';
  }

  function apply(choice) {
    root.dataset.theme = choice === 'system' ? (dark.matches ? 'dark' : 'light') : choice;
    root.dataset.themeChoice = choice;
  }

  apply(stored());
  dark.addEventListener('change', () => {
    if (root.dataset.themeChoice === 'system') apply('system');
  });

  const ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21a9 9 0 1 1 9-9c0 2.5-2 3.5-3.5 3.5H15a2 2 0 0 0-1.5 3.3c.4.5.5 1 .5 1.2 0 .6-.9 1-2 1z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/><circle cx="17" cy="11" r="1"/></svg>';

  function build(slot) {
    const wrapper = document.createElement('div');
    wrapper.className = 'theme-switcher';
    const button = document.createElement('button');
    button.type = 'button';
    button.innerHTML = ICON;
    button.setAttribute('aria-label', 'Colour theme');
    button.setAttribute('title', 'Colour theme');
    button.setAttribute('aria-haspopup', 'true');
    button.setAttribute('aria-expanded', 'false');
    const menu = document.createElement('div');
    menu.className = 'theme-menu ' + (slot.dataset.themeSlot === 'up' ? 'up' : 'down');
    menu.setAttribute('role', 'menu');
    menu.hidden = true;
    let group = null;
    for (const theme of available()) {
      if (theme.group !== group) {
        if (group) menu.insertAdjacentHTML('beforeend', '<div class="theme-separator"></div>');
        const heading = document.createElement('div');
        heading.className = 'theme-group';
        heading.textContent = theme.group;
        menu.append(heading);
        group = theme.group;
      }
      const item = document.createElement('button');
      item.type = 'button';
      item.setAttribute('role', 'menuitemradio');
      item.dataset.theme = theme.id;
      const swatch = document.createElement('span');
      swatch.className = 'theme-swatch';
      for (const color of theme.colors) {
        const bar = document.createElement('i');
        bar.style.background = color;
        swatch.append(bar);
      }
      const label = document.createElement('span');
      label.textContent = theme.label;
      item.append(swatch, label);
      item.addEventListener('click', () => {
        apply(theme.id);
        try {
          localStorage.setItem(KEY, theme.id);
        } catch (e) {}
        sync();
        close();
      });
      menu.append(item);
    }
    function sync() {
      for (const item of menu.querySelectorAll('[data-theme]'))
        item.setAttribute('aria-checked', String(item.dataset.theme === root.dataset.themeChoice));
    }
    function close() {
      menu.hidden = true;
      button.setAttribute('aria-expanded', 'false');
    }
    button.addEventListener('click', () => {
      const opening = menu.hidden;
      sync();
      menu.hidden = !opening;
      button.setAttribute('aria-expanded', String(opening));
    });
    document.addEventListener('pointerdown', (e) => {
      if (!wrapper.contains(e.target)) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !menu.hidden) {
        close();
        button.focus();
      }
    });
    wrapper.append(button, menu);
    slot.append(wrapper);
  }

  // The scene background ends at the top edge of the fixed footer bar, whose
  // height differs between overview pages, entry pages and screen widths.
  function trackFooter() {
    const footer = document.querySelector('nav.pager, .webcon-nav');
    const set = () => root.style.setProperty('--scene-footer', (footer ? footer.offsetHeight : 0) + 'px');
    set();
    if (footer && 'ResizeObserver' in window) new ResizeObserver(set).observe(footer);
  }

  // Sticky page header: its height for sticky table headings and jump targets,
  // and a slimmer header once the page is scrolled (with hysteresis, because
  // the header shrinking moves the content).
  function trackHeader() {
    const header = document.querySelector('body > header');
    if (!header) return;
    // Lines that collapse get their height as --line-h, so CSS can animate it.
    const lines = header.querySelectorAll(':scope > p, #subtitle');
    const set = () => {
      root.style.setProperty('--header-h', header.offsetHeight + 'px');
      lines.forEach((line) => line.style.setProperty('--line-h', line.scrollHeight + 'px'));
    };
    set();
    if ('ResizeObserver' in window) new ResizeObserver(set).observe(header, { box: 'border-box' });
    // The tool buttons switch from a column to a row: animate that jump by
    // moving them from their old to their new place (FLIP).
    const tools = header.querySelector('.header-tools');
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const toggle = (on) => {
      const items = tools && !still.matches ? [...tools.children] : [];
      const before = items.map((item) => item.getBoundingClientRect());
      root.classList.toggle('scrolled', on);
      items.forEach((item, i) => {
        const after = item.getBoundingClientRect();
        const dx = before[i].left - after.left;
        const dy = before[i].top - after.top;
        if (dx || dy) {
          item.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
            duration: 250,
            easing: 'ease',
          });
        }
      });
    };
    // The shrinking header makes the page shorter. On a page just a little
    // taller than the window that pulled the scroll position back below the
    // threshold, the header grew again, and so on. A spacer at the end takes
    // over the height the header gives up, so the page keeps its length.
    const spacer = document.createElement('div');
    spacer.className = 'header-spacer';
    spacer.setAttribute('aria-hidden', 'true');
    document.body.append(spacer);
    const compactHeight = () => {
      // Without transitions both ways: back to full size before they return,
      // otherwise the header would animate from the measured compact size.
      // The spacer holds the page length meanwhile, or the browser would clamp
      // the scroll position to the briefly shorter page.
      const full = header.offsetHeight;
      spacer.style.transition = 'none';
      spacer.style.height = full + 'px';
      root.classList.add('measure-header', 'scrolled');
      const height = header.offsetHeight;
      root.classList.remove('scrolled');
      void header.offsetHeight;
      root.classList.remove('measure-header');
      spacer.style.height = '0px';
      void header.offsetHeight;
      spacer.style.transition = '';
      return height;
    };
    // The compact height is measured while the header is at rest (start,
    // resize), never during an animation: measuring switches transitions off
    // and would make a running animation jump to its end.
    let scrolled = false;
    let compact = 0;
    let busyUntil = 0;
    const remeasure = () => {
      if (!scrolled && performance.now() > busyUntil) compact = compactHeight();
    };
    // After the header has settled, the spacer keeps only the part that is
    // on screen: below the window it is not needed, and it would leave room to
    // scroll into after the page got shorter (e.g. the disclaimer closed).
    const trim = () => {
      if (!scrolled || performance.now() < busyUntil) return;
      const content = document.documentElement.scrollHeight - spacer.offsetHeight;
      const visible = Math.max(0, Math.ceil(window.scrollY + window.innerHeight - content));
      if (visible < spacer.offsetHeight) {
        spacer.style.transition = 'none';
        spacer.style.height = visible + 'px';
      }
    };
    const update = () => {
      const y = window.scrollY;
      if (!scrolled && y > 60) scrolled = true;
      else if (scrolled && y < 8) scrolled = false;
      else return trim();
      // Shrinking: the spacer takes the full difference at once (the page is
      // never shorter, not even mid-animation); growing back: it shrinks along.
      if (scrolled) {
        if (!compact) compact = compactHeight();
        spacer.style.transition = 'none';
        spacer.style.height = Math.max(0, header.offsetHeight - compact) + 'px';
      } else {
        spacer.style.transition = '';
        spacer.style.height = '0px';
      }
      busyUntil = performance.now() + 320;
      toggle(scrolled);
    };
    remeasure();
    update();
    addEventListener('scroll', update, { passive: true });
    let resizing = 0;
    addEventListener('resize', () => {
      clearTimeout(resizing);
      resizing = setTimeout(() => (scrolled ? (compact = 0) : remeasure()), 150);
    });
    if (document.fonts) document.fonts.ready.then(remeasure);
  }

  // Container for the animated parts of the Neon sunset scene (shown by CSS
  // only in that theme). Decorative, so hidden from assistive technology.
  function addSceneEffects() {
    if (document.querySelector('.scene-fx')) return;
    const fx = document.createElement('div');
    fx.className = 'scene-fx';
    fx.setAttribute('aria-hidden', 'true');
    // Sun, sea, up to seven palms (trunk with the crown as child), dusk and
    // birds; the generated CSS places and animates them.
    // Drawing order: sun, sea (waves, surf, reflection), palms, dusk over all
    // of them (so moving and static palms darken alike), birds.
    let html =
      '<span class="fx-sun"><i></i></span><span class="fx-waves-a"></span>' +
      '<span class="fx-waves-b"></span><span class="fx-foam"></span><span class="fx-glitter"></span>';
    for (let n = 1; n <= 7; n++) html += `<span class="fx-palm-${n}"><i></i></span>`;
    fx.innerHTML = html + '<span class="fx-dusk"></span><span class="fx-birds"><i></i><i></i><i></i></span>';
    document.body.prepend(fx);
  }

  // Phones: while a panel covers the page (filter sheet, entry outline, year
  // or build menu), the page behind it does not scroll.
  function lockScrollUnderPanels() {
    const panels = ['filterSheet', 'nav-outline', 'nav-menu']
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (!panels.length) return;
    // The entry outline and menus are bottom sheets up to 640px; the filter
    // sheet only opens on narrow screens anyway.
    const phone = matchMedia('(max-width: 640px)');
    const covers = (panel) =>
      panel.id === 'filterSheet' ? panel.classList.contains('open') : phone.matches && !panel.hidden;
    const update = () => document.documentElement.classList.toggle('panel-open', panels.some(covers));
    const watch = new MutationObserver(update);
    for (const panel of panels) watch.observe(panel, { attributes: true, attributeFilter: ['class', 'hidden'] });
    phone.addEventListener('change', update);
  }

  // Phones: the bottom sheets (filters, entry outline, year/build menu) close
  // when pulled down by their top area (grip and heading). A drag that starts
  // in a list, in a form field or while the sheet is scrolled is left alone.
  function swipeToClose() {
    const sheets = [
      ['filterSheet', (el) => el.classList.contains('open'), () => document.getElementById('filterDone')],
      ['nav-outline', (el) => !el.hidden, () => document.getElementById('nav-outline-close')],
      ['nav-menu', (el) => !el.hidden, (el) => el.querySelector('.menu-head button')],
    ];
    // The filter sheet opens only on narrow screens; the entry panels are
    // sheets up to 640px (popups above that).
    const filterWidth = matchMedia('(max-width: 820px)');
    const navWidth = matchMedia('(max-width: 640px)');
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    for (const [id, isOpen, closer] of sheets) {
      const el = document.getElementById(id);
      if (!el) continue;
      let start = null;
      let dy = 0;
      const reset = () => {
        el.style.transition = '';
        el.style.transform = '';
      };
      el.addEventListener(
        'touchstart',
        (e) => {
          start = null;
          const narrow = id === 'filterSheet' ? filterWidth : navWidth;
          if (!narrow.matches || !isOpen(el) || e.touches.length !== 1 || el.scrollTop > 0) return;
          const touch = e.touches[0];
          const top = el.getBoundingClientRect().top;
          const inList = e.target.closest('.menu-list, .outline-list, .choices');
          const control = e.target.closest('input, select, textarea, button, a, summary');
          if (touch.clientY - top > 64 || inList || control) return;
          start = { y: touch.clientY, t: e.timeStamp };
          dy = 0;
        },
        { passive: true },
      );
      el.addEventListener(
        'touchmove',
        (e) => {
          if (!start) return;
          dy = Math.max(0, e.touches[0].clientY - start.y);
          if (dy < 4) return;
          e.preventDefault();
          el.style.transition = 'none';
          el.style.transform = `translateY(${dy}px)`;
        },
        { passive: false },
      );
      const end = (e) => {
        if (!start) return;
        const fast = dy > 30 && dy / Math.max(1, e.timeStamp - start.t) > 0.5;
        start = null;
        if (dy > 90 || fast) {
          const button = closer(el);
          if (still.matches || !button) {
            reset();
            if (button) button.click();
            return;
          }
          el.style.transition = 'transform 0.18s ease-in';
          el.style.transform = 'translateY(100%)';
          setTimeout(() => {
            button.click();
            reset();
          }, 180);
        } else if (dy) {
          el.style.transition = 'transform 0.2s ease-out';
          el.style.transform = '';
          setTimeout(reset, 220);
        }
      };
      el.addEventListener('touchend', end);
      el.addEventListener('touchcancel', end);
    }
  }

  // Back-to-top button: shown once the page is scrolled, scrolls up with an
  // ease-in-out curve (speeds up, slows down before the top).
  function backToTop() {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'to-top';
    button.setAttribute('aria-label', 'Back to top');
    button.title = 'Back to top';
    button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 14l6-6 6 6"/></svg>';
    document.body.append(button);
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    const stop = () => cancelAnimationFrame(frame);
    // Only worth it on long pages: shown after half a screen of scrolling.
    const show = () => button.classList.toggle('visible', window.scrollY > Math.max(300, window.innerHeight * 0.5));
    show();
    addEventListener('scroll', show, { passive: true });
    for (const type of ['wheel', 'touchstart', 'keydown']) addEventListener(type, stop, { passive: true });
    button.addEventListener('click', () => {
      stop();
      const start = window.scrollY;
      if (still.matches || !start) return window.scrollTo(0, 0);
      const duration = Math.min(1500, 700 + Math.min(start, 2600) * 0.3);
      const t0 = performance.now();
      // cubic-bezier(0.5, 0, 0.1, 1): picks up speed, then a long, strong
      // braking phase before the top.
      const bezier = (a, b, u) => 3 * a * u * (1 - u) * (1 - u) + 3 * b * u * u * (1 - u) + u * u * u;
      const ease = (x) => {
        let lo = 0,
          hi = 1,
          u = x;
        for (let i = 0; i < 20; i++) {
          u = (lo + hi) / 2;
          if (bezier(0.5, 0.1, u) < x) lo = u;
          else hi = u;
        }
        return bezier(0, 1, u);
      };
      // Far down in a long list the browser cannot paint thousands of pixels
      // per frame and shows empty areas. The animation therefore covers at
      // most 2600px: the first 500 from where it starts, the last 2100 to the
      // top; the stretch in between is skipped at full speed.
      const span = Math.min(start, 2600);
      const position = (left) => (left > 2100 ? start - (span - left) : left);
      const step = (now) => {
        const x = Math.min(1, (now - t0) / duration);
        window.scrollTo({ top: Math.round(position(span * (1 - ease(x)))), behavior: 'instant' });
        if (x < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    backToTop();
    swipeToClose();
    document.querySelectorAll('[data-theme-slot]').forEach(build);
    trackFooter();
    trackHeader();
    addSceneEffects();
    lockScrollUnderPanels();
  });

  // Exposed for tests.
  window.webconTheme = { firstAdvent, seasonal };
})();
