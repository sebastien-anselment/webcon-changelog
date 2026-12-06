// Theme selection for every page. Loaded in <head> so the theme is applied
// before the first paint; the switcher is built once the page is parsed.
(() => {
  'use strict';
  const KEY = 'webconChangelogTheme';
  const root = document.documentElement;
  const dark = matchMedia('(prefers-color-scheme: dark)');

  // Scene orientation: tall windows get the portrait scenes (class
  // scene-portrait). Around 1:1 there is some hysteresis, so resizing near a
  // square window does not flip back and forth; a switch fades the scene out
  // and in again.
  if (typeof innerWidth === 'number' && innerHeight) {
    const ratio = () => innerWidth / innerHeight;
    root.classList.toggle('scene-portrait', ratio() < 1);
    let busy = false;
    addEventListener('resize', () => {
      const portrait = root.classList.contains('scene-portrait');
      if (busy || (portrait ? ratio() < 1.15 : ratio() > 0.87)) return;
      busy = true;
      root.classList.add('scene-switching');
      setTimeout(() => {
        const now = root.classList.contains('scene-portrait');
        root.classList.toggle('scene-portrait', now ? ratio() < 1.15 : ratio() <= 0.87);
        dispatchEvent(new Event('webcon-scene-orientation'));
        requestAnimationFrame(() => root.classList.remove('scene-switching'));
        setTimeout(() => (busy = false), 320);
      }, 300);
    });
  }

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
    { id: 'neon', label: 'Neon sunset', group: 'Specials', colors: ['#476186', '#a577a6', '#fdac8f', '#febc5c'] },
    { id: 'xmas', label: 'Christmas', group: 'Specials', seasonal: true, colors: ['#0f3d2e', '#b8322a', '#f3d36b', '#fbf7f0'] },
    { id: 'newyear', label: "New Year's Eve", group: 'Specials', seasonal: true, colors: ['#070912', '#f5c542', '#ff6fb5', '#6fd3ff'] },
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

  // The "break" per scene theme: icon and name (also the title of the
  // rolled-up panel).
  const BREAKS = { neon: ['\u{1F334}', 'Sunset break'], xmas: ['\u2744\uFE0F', 'Snow break'], newyear: ['\u{1F386}', 'Firework break'] };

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
    // Scene themes: the "break" (sceneView) rolls the entry panel away to
    // show the whole scene; offered only where a page has such a panel.
    const breakLine = document.createElement('div');
    breakLine.className = 'theme-separator';
    const breakHead = document.createElement('div');
    breakHead.className = 'theme-group';
    breakHead.textContent = 'Fun';
    const brk = document.createElement('button');
    brk.type = 'button';
    brk.className = 'theme-break';
    brk.setAttribute('role', 'menuitem');
    brk.innerHTML = '<span class="theme-break-icon"></span><span></span>';
    brk.addEventListener('click', () => {
      close();
      if (window.webconTheme.playground) window.webconTheme.playground.toggle();
    });
    menu.append(breakLine, breakHead, brk);
    function sync() {
      for (const item of menu.querySelectorAll('[data-theme]'))
        item.setAttribute('aria-checked', String(item.dataset.theme === root.dataset.themeChoice));
      const pg = window.webconTheme.playground, info = BREAKS[root.dataset.theme];
      const show = Boolean(info && pg && pg.available());
      breakLine.hidden = breakHead.hidden = brk.hidden = !show;
      if (!show) return;
      brk.firstChild.textContent = info[0];
      brk.lastChild.textContent = pg.active() ? 'End break' : info[1];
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
    // Takes the place of the identical button already in the HTML.
    slot.replaceChildren(wrapper);
  }

  // The scene background ends at the top edge of the fixed footer bar, whose
  // height differs between overview pages, entry pages and screen widths.
  // The scenes end just above that bar (--scene-lift): its height plus,
  // on phones, the part of the large viewport that the browser's toolbar
  // covers (measured once per width, so the scene does not jump while the
  // toolbar slides in and out). A change (the range line appearing or going)
  // moves the scene smoothly; while the bar animates its own height
  // (class scene-bar-moving), the scene follows it frame by frame instead.
  // Every change is announced (webcon-scene-lift), so that what is pinned to
  // the scene moves along with it.
  function trackFooter() {
    const footer = document.querySelector('nav.pager, .webcon-nav');
    if (footer) {
      // Below the bar, outside it: a child would change nothing in its layout,
      // but the panels docked onto the bar must not depend on it in any way.
      const cap = document.createElement('span');
      cap.className = 'footer-cap';
      cap.setAttribute('aria-hidden', 'true');
      footer.after(cap);
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none';
    document.body.append(probe);
    let toolbar = 0, width = 0, lift = '';
    const set = () => {
      if (innerWidth !== width) {
        width = innerWidth;
        toolbar = Math.max(0, probe.offsetHeight - innerHeight);
      }
      const bar = footer ? footer.offsetHeight : 0;
      root.style.setProperty('--scene-footer', bar + 'px');
      const next = bar + toolbar + 6 + 'px';
      root.style.setProperty('--scene-lift', next);
      if (lift && next !== lift) dispatchEvent(new Event('webcon-scene-lift'));
      lift = next;
    };
    set();
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('scene-lift-ready')));
    if (footer && 'ResizeObserver' in window) new ResizeObserver(set).observe(footer);
    addEventListener('resize', set);
  }

  // Sticky page header: its height for sticky table headings and jump targets,
  // and a slimmer header once the page is scrolled (with hysteresis, because
  // the header shrinking moves the content).
  function trackHeader() {
    const header = document.querySelector('body > header');
    if (!header) return;
    // The header is fixed above a placeholder of its full height, so its
    // shrinking never changes the page length or moves the content: no
    // feedback with the scroll position, however short the page is.
    const holder = document.createElement('div');
    holder.className = 'header-placeholder';
    holder.setAttribute('aria-hidden', 'true');
    header.after(holder);
    root.classList.add('header-fixed');
    let scrolled = false;
    // Lines that collapse get their height as --line-h, so CSS can animate it.
    const lines = header.querySelectorAll(':scope > p, #subtitle');
    // Exact heights, not rounded ones: the placeholder takes exactly the
    // header's room, so nothing below moves by a fraction of a pixel when the
    // header becomes fixed. A line's cap gets a pixel to spare (scrollHeight
    // is rounded down), so it never makes the line lower than it is.
    const exact = () => header.getBoundingClientRect().height + 'px';
    const set = () => {
      root.style.setProperty('--header-h', exact());
      lines.forEach((line) => line.style.setProperty('--line-h', line.scrollHeight + 1 + 'px'));
      if (!scrolled && !busy()) root.style.setProperty('--header-full', exact());
    };
    let busyUntil = 0;
    const busy = () => performance.now() < busyUntil;
    set();
    if ('ResizeObserver' in window) new ResizeObserver(set).observe(header, { box: 'border-box' });
    // After growing back, take the full height again once the header is at rest.
    header.addEventListener('transitionend', () => {
      if (!scrolled) root.style.setProperty('--header-full', exact());
    });
    const update = () => {
      const y = window.scrollY;
      if (!scrolled && y > 60) scrolled = true;
      else if (scrolled && y < 8) scrolled = false;
      else return;
      busyUntil = performance.now() + 320;
      root.classList.toggle('scrolled', scrolled);
    };
    update();
    addEventListener('scroll', update, { passive: true });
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
    // Drawing order: sun, sea (waves, surf, reflection), birds, palms, dusk
    // over all of them (so everything darkens alike).
    let html =
      '<span class="fx-back"></span><span class="fx-sun"><i></i></span><span class="fx-clouds"></span><span class="fx-waves-a"></span>' +
      '<span class="fx-waves-b"></span><span class="fx-surf-1"></span><span class="fx-surf-2"></span><span class="fx-surf-3"></span><span class="fx-surf-4"></span><span class="fx-foam-1"></span><span class="fx-foam-2"></span><span class="fx-foam-3"></span><span class="fx-foam-4"></span><span class="fx-glitter"></span>' +
      // Birds fly over the sea, behind the palms.
      '<span class="fx-birds"><i></i><i></i><i></i></span>';
    for (let n = 1; n <= 7; n++) html += `<span class="fx-palm-${n}"><i></i></span>`;
    fx.innerHTML = html + '<span class="fx-dusk"></span>';
    document.body.prepend(fx);
    // Nearer palms (trunk base lower on screen) are drawn later, in front of
    // farther ones; whatever happens at a palm's foot (a monkey running off,
    // a coconut) is inserted right after it, so only nearer palms cover it.
    // The order depends on the layout (landscape or portrait).
    const depth = () => {
      const palms = [...fx.querySelectorAll('[class^="fx-palm-"]')];
      const base = (p) => p.offsetTop + parseFloat(getComputedStyle(p).transformOrigin.split(' ')[1] || 0);
      const sorted = palms.slice().sort((a, b) => base(a) - base(b));
      if (sorted.some((p, i) => p !== palms[i])) sorted.forEach((p) => fx.querySelector('.fx-dusk').before(p));
    };
    depth();
    addEventListener('webcon-scene-orientation', depth);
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
      // Entry panels are docked onto the top edge of the bar. They do not move
      // at all: the finger rolls them down from the top (the part above it is
      // cut off), exactly like closing them with the button. So they can
      // never get past the bar's top edge, however fast the swipe is.
      const docked = id !== 'filterSheet';
      const move = (y) => {
        if (docked) el.style.clipPath = y ? `inset(${y} 0 0 0)` : '';
        else el.style.transform = y ? `translateY(${y})` : '';
      };
      const reset = () => {
        el.getAnimations().forEach((x) => x.id === 'swipe' && x.cancel());
        el.style.transition = '';
        move('');
      };
      const frame = (y) => (docked ? { clipPath: `inset(${y}px 0px 0px 0px)` } : { transform: `translateY(${y}px)` });
      const slide = (from, to, ms, easing, then) => {
        el.style.transition = 'none';
        move(to + 'px');
        const a = el.animate([frame(from), frame(to)], { duration: ms, easing, id: 'swipe' });
        a.finished.then(then, () => {});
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
          // A swipe right after opening: the roll-up must not hide the drag.
          if (docked) el.getAnimations().forEach((x) => x.id !== 'swipe' && x.finish());
          move(dy + 'px');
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
          // From exactly where the finger left it to out of sight, with both
          // ends given: after a short flick the drag may not have been drawn
          // yet, and a transition would then start from the undragged panel
          // (and Safari would cut it off only half-way through).
          slide(dy, el.offsetHeight, 180, 'ease-in', () => {
            // Already out of sight: closing must not roll it again.
            el.dataset.swiped = '1';
            button.click();
            delete el.dataset.swiped;
            reset();
          });
        } else if (dy) {
          slide(dy, 0, 200, 'ease-out', reset);
        }
      };
      el.addEventListener('touchend', end);
      el.addEventListener('touchcancel', end);
      // A sheet always opens at its docking edge, never still moved by a drag.
      new MutationObserver(() => {
        if (!isOpen(el)) {
          start = null;
          reset();
        }
      }).observe(el, { attributes: true, attributeFilter: ['hidden', 'class'] });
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
    // Arriving at the top, phone browsers bring their address bar back in one
    // go; the window gets lower and every bar fixed to its bottom edge would
    // jump up by that height. Meanwhile they keep their place and then glide
    // to the new edge (--bar-shift, applied by CSS while .bar-shifting).
    let watchUntil = 0, width = innerWidth, height = innerHeight, shift = 0, glide = 0;
    const onResize = () => {
      const d = height - innerHeight;
      const same = innerWidth === width;
      width = innerWidth;
      height = innerHeight;
      if (!same || !d || performance.now() > watchUntil || still.matches || Math.abs(d) > 200) return;
      shift += d;
      cancelAnimationFrame(glide);
      const from = shift, t0 = performance.now(), ms = 320;
      const tick = (now) => {
        const x = Math.min(1, (now - t0) / ms);
        shift = from * Math.pow(1 - x, 3);
        root.style.setProperty('--bar-shift', shift.toFixed(2) + 'px');
        if (x < 1) glide = requestAnimationFrame(tick);
        else { shift = 0; root.classList.remove('bar-shifting'); root.style.removeProperty('--bar-shift'); }
      };
      root.style.setProperty('--bar-shift', shift + 'px');
      root.classList.add('bar-shifting');
      glide = requestAnimationFrame(tick);
    };
    addEventListener('resize', onResize);
    if (window.visualViewport) visualViewport.addEventListener('resize', onResize);
    button.addEventListener('click', () => {
      stop();
      const start = window.scrollY;
      if (still.matches || !start) return window.scrollTo(0, 0);
      // At most 1800px are actually travelled (the first 300 from the start,
      // the last 1500 to the top); a longer stretch in between is skipped while
      // moving fastest. The browser cannot paint thousands of pixels per frame.
      const span = Math.min(start, 1800);
      const position = (left) => (left > 1500 ? start - (span - left) : left);
      const duration = Math.min(1600, 450 + span * 0.65);
      // cubic-bezier(0.4, 0, 0.2, 1): gentle start, even middle, long soft stop.
      const bezier = (a, b, u) => 3 * a * u * (1 - u) * (1 - u) + 3 * b * u * u * (1 - u) + u * u * u;
      const ease = (x) => {
        let lo = 0,
          hi = 1,
          u = x;
        for (let i = 0; i < 22; i++) {
          u = (lo + hi) / 2;
          if (bezier(0.4, 0.2, u) < x) lo = u;
          else hi = u;
        }
        return bezier(0, 1, u);
      };
      const t0 = performance.now();
      watchUntil = t0 + duration + 1000;
      const step = (now) => {
        const x = Math.min(1, (now - t0) / duration);
        window.scrollTo({ top: Math.round(position(span * (1 - ease(x)))), behavior: 'instant' });
        if (x < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
  }

  // Scene themes ("playground"): the badge in the corner of an entry panel
  // rolls the panel up to its first line, so the scene behind it is free
  // (for the easter eggs, or just the view). The panel keeps its badge and
  // shows a title per theme ("Sunset break", …); the badge, Escape, a link or a
  // theme change roll it down again.
  function sceneView() {
    const themes = ['neon', 'xmas', 'newyear'];
    const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = 520, easing = 'cubic-bezier(.2,.8,.3,1)';
    let open = null;
    const onBadge = (host, x, y) => {
      const cs = getComputedStyle(host, '::after');
      if (cs.content === 'none' || cs.display === 'none') return false;
      const r = host.getBoundingClientRect(), w = parseFloat(cs.width), h = parseFloat(cs.height);
      const left = r.right - parseFloat(cs.right) - w, top = r.top + parseFloat(cs.top);
      return x >= left - 4 && x <= left + w + 4 && y >= top - 4 && y <= top + h + 4;
    };
    // The panel is clipped to a path: its own box down to height h with its
    // rounded lower corners, plus room above and to the right for the badge.
    const shape = (panel, h) => {
      const w = panel.offsetWidth, r = Math.min(parseFloat(getComputedStyle(panel).borderBottomLeftRadius) || 0, h / 2);
      return `path("M -24 -24 H ${w + 24} V 28 H ${w} V ${h - r} A ${r} ${r} 0 0 1 ${w - r} ${h} H ${r} A ${r} ${r} 0 0 1 0 ${h - r} V 28 H -24 Z")`;
    };
    const firstLine = (panel, heading) => {
      const pad = parseFloat(getComputedStyle(panel).paddingTop) || 0;
      const lh = parseFloat(getComputedStyle(heading).lineHeight) || heading.getBoundingClientRect().height;
      const next = heading.nextElementSibling, limit = next ? next.offsetTop - 4 : Infinity;
      return Math.round(Math.min(heading.offsetTop * 2 + lh + pad, limit));
    };
    function rollUp(panel) {
      const heading = panel.querySelector('h1, h2');
      if (!heading) return;
      const top = panel.getBoundingClientRect().top + scrollY - (document.querySelector('.header-placeholder')?.offsetHeight || 0) - 24;
      if (scrollY > top) window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
      const strip = firstLine(panel, heading);
      const shown = Math.min(panel.offsetHeight, innerHeight - panel.getBoundingClientRect().top);
      const title = document.createElement('div');
      title.className = 'playground-title';
      title.textContent = (BREAKS[document.documentElement.dataset.theme] || [])[1] || 'Playground mode';
      const hs = getComputedStyle(heading);
      Object.assign(title.style, { top: heading.offsetTop + 'px', left: heading.offsetLeft + 'px', right: heading.offsetLeft + 'px',
        font: hs.font, lineHeight: hs.lineHeight, color: hs.color });
      panel.append(title);
      open = { panel, heading, title };
      document.documentElement.classList.add('scene-view');
      panel.classList.add('playground');
      const end = shape(panel, strip);
      if (still()) { panel.style.clipPath = end; return; }
      panel.animate([{ clipPath: shape(panel, shown) }, { clipPath: end }], { duration, easing }).finished.then(() => {
        if (open && open.panel === panel) panel.style.clipPath = end;
      });
      heading.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duration * 0.5, fill: 'forwards' });
      title.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duration * 0.5, delay: duration * 0.35, fill: 'backwards' });
    }
    function rollDown() {
      if (!open) return;
      const { panel, heading, title } = open;
      open = null;
      document.documentElement.classList.remove('scene-view');
      const from = getComputedStyle(panel).clipPath;
      panel.getAnimations().forEach((a) => a.cancel());
      panel.style.clipPath = '';
      const done = () => { panel.classList.remove('playground'); title.remove(); heading.getAnimations().forEach((a) => a.cancel()); };
      if (still()) { done(); return; }
      const shown = Math.min(panel.offsetHeight, innerHeight - panel.getBoundingClientRect().top);
      panel.animate([{ clipPath: from }, { clipPath: shape(panel, shown) }], { duration, easing }).finished.then(done);
      title.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duration * 0.3, fill: 'forwards' });
      heading.getAnimations().forEach((a) => a.cancel());
      heading.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duration * 0.5, delay: duration * 0.2, fill: 'backwards' });
    }
    document.addEventListener('click', (e) => {
      if (!themes.includes(document.documentElement.dataset.theme)) return;
      // A tap on the rolled-up panel brings it back (phones have no badge).
      if (open && open.panel.contains(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        rollDown();
        return;
      }
      // The badge sticks out of the panel, so the click may land next to it.
      const panel = document.querySelector('main.deco');
      if (!panel || !onBadge(panel, e.clientX, e.clientY)) return;
      // Only a click on the badge itself (the panel's own box, or the open
      // page right next to it). Anything lying over the badge, such as an
      // open filter sheet or entry panel, gets its click as usual.
      const t = e.target;
      if (t !== panel && t !== document.body && t !== document.documentElement && !(t.closest && t.closest('.scene-fx'))) return;
      if (document.documentElement.classList.contains('panel-open')) return;
      if (e.target.closest && e.target.closest('header a, header button') ) return;
      e.preventDefault();
      e.stopPropagation();
      if (open) rollDown();
      else rollUp(panel);
    }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) rollDown(); });
    // A link, the theme switch or the navigation brings the content back.
    document.addEventListener('click', (e) => {
      if (open && e.target.closest('a[href], [data-theme-slot] [data-theme], .webcon-nav button')) rollDown();
    }, true);
    new MutationObserver(() => { if (open && !themes.includes(document.documentElement.dataset.theme)) rollDown(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    window.webconTheme.playground = {
      available: () => themes.includes(document.documentElement.dataset.theme) && Boolean(document.querySelector('main.deco h1, main.deco h2')),
      active: () => Boolean(open),
      toggle: () => (open ? rollDown() : rollUp(document.querySelector('main.deco'))),
    };
  }

  // Neon easter eggs. A click on the open scene (not on page content) that
  // hits a bird lets it drop something into the sea; a click on a palm crown
  // shakes it and, by turns, drops a coconut, startles a bird or sends a
  // monkey down the trunk and off across the beach. Nothing hints at them,
  // and with reduced motion they stay off.
  function sceneEggs() {
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const blocking = 'a,button,input,select,textarea,label,summary,details,[role],[tabindex],[contenteditable],img,svg,video,canvas,table';
    const onBackdrop = (target) => {
      for (let el = target; el && el !== document.documentElement; el = el.parentElement) {
        if (el.matches(blocking)) return false;
        const cs = getComputedStyle(el);
        if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.backgroundImage !== 'none') return false;
        if (el !== document.body && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return false;
      }
      return true;
    };
    const near = (el, x, y, pad) => {
      const r = el.getBoundingClientRect();
      return r.width && x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
    };
    // The crown's centre is its transform origin; the hit area an ellipse
    // around it (the fronds' tips do not count).
    const crownCentre = (palm) => {
      const crown = palm.firstElementChild;
      const [ox, oy] = getComputedStyle(crown).transformOrigin.split(' ').map(parseFloat);
      return { x: palm.offsetLeft + crown.offsetLeft + ox, y: palm.offsetTop + crown.offsetTop + oy, w: crown.offsetWidth, h: crown.offsetHeight };
    };
    const inCrown = (palm, x, y) => {
      const c = crownCentre(palm);
      return ((x - c.x) / (c.w * 0.36)) ** 2 + ((y - c.y) / (c.h * 0.3)) ** 2 <= 1;
    };
    const scene = (fx) => {
      const [w, h, horizon, shore] = getComputedStyle(fx).getPropertyValue('--scene').replace(/['"]/g, '').trim().split(/\s+/).map(Number);
      // The scene area ends --scene-lift above the bottom of the layer.
      const area = fx.clientHeight - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--scene-lift')) || 0);
      const u = Math.max(fx.clientWidth / w, area / h);
      return { u, y: (v) => area - (h - v) * u, horizon, shore, area, h, W: fx.clientWidth };
    };
    // Easter eggs that stay a while are pinned to the scene: their box is kept
    // in scene units and placed again when the window is resized (their
    // movements are in % of their own size, so they scale along).
    const pinned = new Set();
    const pin = (fx, el) => {
      const s = scene(fx), r = (n) => parseFloat(el.style[n]);
      el._scene = { X: (r('left') - s.W / 2) / s.u, Y: s.h - (s.area - r('top')) / s.u, w: r('width') / s.u, h: r('height') / s.u };
      pinned.add(el);
      return el;
    };
    const pct = (v, size) => ((v / size) * 100).toFixed(2) + '%';
    let replace = 0, lastScene = null;
    {
      const fx = document.querySelector('.scene-fx');
      if (fx && document.documentElement.dataset.theme === 'neon') lastScene = scene(fx);
    }
    const placePinned = () => {
      const fx = document.querySelector('.scene-fx');
      // While the scene switches orientation, the switch carries them over.
      if (!fx || document.documentElement.classList.contains('scene-switching')) return null;
      const s = scene(fx);
      lastScene = s;
      for (const el of pinned) {
        if (!el.isConnected) { pinned.delete(el); continue; }
        const p = el._scene;
        Object.assign(el.style, { left: px(s.W / 2 + p.X * s.u), top: px(s.y(p.Y)), width: px(p.w * s.u), height: px(p.h * s.u) });
      }
      return s;
    };
    addEventListener('resize', () => {
      cancelAnimationFrame(replace);
      replace = requestAnimationFrame(placePinned);
    });
    // The scene moves up or down with the footer bar (--scene-lift, which
    // transitions): pinned eggs are placed again on every frame until the
    // scene area has stood still for a few frames.
    let follow = 0;
    addEventListener('webcon-scene-lift', () => {
      if (follow) return;
      let area = null, still = 0;
      const step = () => {
        const s = placePinned();
        if (!s) { follow = 0; return; }
        still = area !== null && Math.abs(s.area - area) < 0.1 ? still + 1 : 0;
        area = s.area;
        follow = still < 3 ? requestAnimationFrame(step) : 0;
      };
      follow = requestAnimationFrame(step);
    });
    const trunk = (palm) =>
      getComputedStyle(palm).getPropertyValue('--trunk').replace(/['"]/g, '').trim().split(/\s+/).map((p) => p.split(',').map(Number));
    const make = (cls, css) => {
      const el = document.createElement('span');
      el.className = 'egg ' + cls;
      Object.assign(el.style, css);
      return el;
    };
    const px = (v) => v.toFixed(1) + 'px';
    const gone = (el, after) => setTimeout(() => {
      el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: 900, fill: 'forwards' }).finished.then(() => el.remove());
    }, after);
    const shake = (palm) =>
      palm.firstElementChild.animate(
        [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-3.5deg)' }, { transform: 'rotate(2.5deg)' }, { transform: 'rotate(-1deg)' }, { transform: 'rotate(0deg)' }],
        { duration: 650, easing: 'ease-out', composite: 'add' });

    // A bird drops something; it falls into the sea with a small splash.
    function poop(fx, bird) {
      const r = bird.getBoundingClientRect(), s = scene(fx);
      const size = Math.max(3.5, r.width * 0.22), x = r.left + r.width / 2, y0 = r.top + r.height * 0.6;
      const sea = s.y(s.horizon + (s.shore - s.horizon) * (0.25 + Math.random() * 0.3));
      const y1 = Math.max(sea, y0 + 30);
      const drop = make('egg-drop', { left: px(x - size / 2), top: px(y0), width: px(size), height: px(size * 1.25) });
      fx.querySelector('.fx-birds').after(drop);
      bird.animate([{ translate: '0 0' }, { translate: '0 -35%' }, { translate: '0 0' }], { duration: 380, easing: 'ease-out' });
      const fall = Math.min(1400, 300 + Math.sqrt(y1 - y0) * 34);
      drop.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${px(r.width * 0.4)},${px(y1 - y0)})` }],
        { duration: fall, easing: 'cubic-bezier(.5,0,1,.6)', fill: 'forwards' }).finished.then(() => {
        drop.remove();
        const ring = make('egg-ring', { left: px(x + r.width * 0.4 - size * 2), top: px(y1 - size * 0.6), width: px(size * 4), height: px(size * 1.2) });
        fx.querySelector('.fx-birds').after(ring);
        ring.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.6)', opacity: 0 }], { duration: 750, easing: 'ease-out' })
          .finished.then(() => ring.remove());
      });
    }

    // A coconut falls from the crown, bounces once and rolls a little.
    function coconut(fx, palm) {
      const s = scene(fx), k = s.u * (parseFloat(getComputedStyle(palm).getPropertyValue('--palm-scale')) || 1);
      const c = crownCentre(palm), t = trunk(palm), d = Math.max(8, 22 * k);
      const ground = palm.offsetTop + (t[0][1] / 100) * palm.offsetHeight - d / 2 + Math.random() * 6 * k;
      const side = Math.random() < 0.5 ? -1 : 1, dx = side * (24 + Math.random() * 26) * k, dy = ground - c.y;
      const nut = make('egg-nut', { left: px(c.x - d / 2 + side * 6 * k), top: px(c.y), width: px(d), height: px(d) });
      palm.after(pin(fx, nut));
      const fall = Math.min(1100, 260 + Math.sqrt(Math.max(dy, 1)) * 26), hop = 210, roll = 520, all = fall + 2 * hop + roll;
      const at = (ms) => ms / all, spin = side * 360;
      nut.animate([
        { offset: 0, transform: 'translate(0,0) rotate(0deg)', easing: 'cubic-bezier(.5,0,1,.6)' },
        { offset: at(fall), transform: `translate(${pct(dx * 0.2, d)},${pct(dy, d)}) rotate(${spin * 0.3}deg)`, easing: 'ease-out' },
        { offset: at(fall + hop), transform: `translate(${pct(dx * 0.5, d)},${pct(dy - 14 * k, d)}) rotate(${spin * 0.6}deg)`, easing: 'ease-in' },
        { offset: at(fall + 2 * hop), transform: `translate(${pct(dx * 0.75, d)},${pct(dy, d)}) rotate(${spin * 0.85}deg)`, easing: 'ease-out' },
        { offset: 1, transform: `translate(${pct(dx, d)},${pct(dy, d)}) rotate(${spin * 1.15}deg)` },
      ], { duration: all, fill: 'forwards' });
      const nuts = fx.querySelectorAll('.egg-nut');
      if (nuts.length > 6) nuts[0].remove();
      gone(nut, all + 7000);
    }

    // One to three birds fly up out of the crown and off the screen.
    function startle(fx, palm) {
      const s = scene(fx), k = s.u * (parseFloat(getComputedStyle(palm).getPropertyValue('--palm-scale')) || 1);
      const c = crownCentre(palm), away = c.x < fx.clientWidth / 2 ? -1 : 1;
      const n = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const size = Math.max(12, (26 + Math.random() * 8) * k);
        const bird = make('egg-bird', { left: px(c.x - size / 2), top: px(c.y - size / 2), width: px(size), height: px(size),
          animationDelay: `-${(Math.random() * 0.4).toFixed(2)}s` });
        palm.after(bird);
        const tx = away * (fx.clientWidth * (0.35 + Math.random() * 0.3)), ty = -(c.y + size * 2 + Math.random() * 80);
        const mid = `translate(${px(tx * 0.25)},${px(ty * 0.15 - 20 * k)}) rotate(${away * -8}deg)`;
        bird.animate([
          { transform: 'translate(0,0) scale(.6)', opacity: 0 },
          { offset: 0.12, transform: `translate(${px(tx * 0.04)},${px(-12 * k)}) scale(.9)`, opacity: 1 },
          { offset: 0.45, transform: mid },
          { transform: `translate(${px(tx)},${px(ty)}) rotate(${away * -14}deg) scale(1.1)`, opacity: 1 },
        ], { duration: 2200 + Math.random() * 900, delay: i * 140, easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'both' })
          .finished.then(() => bird.remove());
      }
    }

    // A monkey climbs down the trunk (it sways with the palm meanwhile) and
    // runs off along the beach.
    function monkey(fx, palm) {
      const s = scene(fx), k = s.u * (parseFloat(getComputedStyle(palm).getPropertyValue('--palm-scale')) || 1);
      const t = trunk(palm), size = Math.max(22, 66 * k);
      const climber = make('egg-monkey climb', { width: px(size), height: px(size), marginLeft: px(-size / 2), marginTop: px(-size * 0.75) });
      climber.append(document.createElement('i'));
      palm.append(climber);
      palm.dataset.monkey = '1';
      const down = t.slice().reverse().map(([x, y], i) => ({ left: x + '%', top: y + '%', opacity: i ? 1 : 0 }));
      down[1].opacity = 1;
      const climb = 1700 + palm.offsetHeight * 1.2;
      climber.animate(down, { duration: climb, easing: 'cubic-bezier(.4,.1,.7,1)', fill: 'forwards' }).finished.then(() => {
        const [bx, by] = t[0];
        const x = palm.offsetLeft + (bx / 100) * palm.offsetWidth, y = palm.offsetTop + (by / 100) * palm.offsetHeight;
        climber.remove();
        const left = x < fx.clientWidth / 2 ? Math.random() < 0.65 : Math.random() < 0.35;
        const runner = make('egg-monkey run' + (left ? ' left' : ''), { left: px(x - size / 2), top: px(y - size * 0.8), width: px(size), height: px(size) });
        runner.append(document.createElement('i'));
        palm.after(pin(fx, runner));
        const dist = left ? x + size * 2 : fx.clientWidth - x + size * 2;
        const speed = Math.max(140, 300 * s.u);
        runner.animate([
          { transform: 'translate(0,0)' },
          { offset: 0.06, transform: `translate(${pct((left ? -1 : 1) * 10 * k, size)},${pct(-12 * k, size)})` },
          { offset: 0.12, transform: `translate(${pct((left ? -1 : 1) * 22 * k, size)},${pct(4 * k, size)})` },
          { transform: `translate(${pct((left ? -1 : 1) * dist, size)},${pct(10 * k, size)})` },
        ], { duration: (dist / speed) * 1000, easing: 'linear', fill: 'forwards' }).finished.then(() => {
          runner.remove();
          delete palm.dataset.monkey;
        });
      });
    }

    // Now and then a seaplane tows a WEBCON banner across the sky, above the
    // birds and behind the palms. A click makes it fly a careful loop; the
    // banner follows the plane's path on its rope.
    let plane = null;
    const line = (el, [x0, y0], [x1, y1]) => {
      el.style.width = px(Math.hypot(x1 - x0, y1 - y0));
      el.style.transform = `translate(${px(x0)},${px(y0)}) rotate(${Math.atan2(y1 - y0, x1 - x0)}rad)`;
    };
    function flyPlane(fx, done, from) {
      if (plane) return;
      const s = scene(fx), W = fx.clientWidth;
      // from: x where the plane is wanted (it comes in from that side).
      let dir = from === undefined ? (Math.random() < 0.5 ? 1 : -1) : from < W / 2 ? 1 : -1;
      const pw = Math.max(60, 130 * s.u), ph = (pw * 52) / 120, ropeLen = pw * 0.55;
      const rope = make('egg-rope', {}), bridleA = make('egg-rope', {}), bridleB = make('egg-rope', {}), banner = make('egg-banner', { height: px(Math.max(13, 26 * s.u)), fontSize: px(Math.max(9, 15 * s.u)) });
      const el = make('egg-plane', { width: px(pw), height: px(ph) });
      banner.textContent = 'WEBCON';
      // Layers: round body, side view parts, wing from above (see the
      // generator); the propeller disc.
      const [pBody, pSide, pWing] = ['body', 'side', 'wing'].map((n) => { const b = document.createElement('b'); b.className = n; return b; });
      el.append(pBody, pSide, pWing, document.createElement('i'));
      fx.querySelector('.fx-birds').after(rope, bridleA, bridleB, banner, el);
      const bw = banner.offsetWidth, bh = banner.offsetHeight;
      // Cruising speed; turns no tighter than Rmin; the sea is the floor.
      const vc = Math.max(45, W / 26), Rmin = Math.max(30, 48 * s.u);
      let floor = s.y(s.horizon) - ph * 1.2;
      let v = vc, x = dir > 0 ? -pw : W + pw, y = s.y(s.horizon * (0.5 + Math.random() * 0.12)), th = dir > 0 ? 0 : Math.PI, t = 0, last = performance.now();
      const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
      const steerTo = (want, rate) => { const d = wrap(want - th); th += Math.max(-rate, Math.min(rate, d)); };
      const trail = [];
      let roll = 1, twist = 1, side = dir;
      const me = { el, banner, loop: 0, R: Math.max(36, 64 * s.u), steer: null };
      plane = me;
      // On a resize the flight is carried over into the new scale.
      let cur = s, rescale = false;
      const onResize = () => (rescale = true);
      addEventListener('resize', onResize);
      addEventListener('webcon-scene-lift', onResize);
      // A point on the trail, `back` pixels behind its newest point.
      const behind = (back) => {
        let i = trail.length - 1, left = back;
        while (i > 0) {
          const [x1, y1] = trail[i], [x0, y0] = trail[i - 1], d = Math.hypot(x1 - x0, y1 - y0);
          if (d >= left) return [x1 + ((x0 - x1) * left) / d, y1 + ((y0 - y1) * left) / d];
          left -= d; i--;
        }
        const [x0, y0] = trail[0] || [x, y];
        return [x0 - dir * left, y0];
      };
      const frame = (now) => {
        if (plane !== me) {
          removeEventListener('resize', onResize);
          removeEventListener('webcon-scene-lift', onResize);
          [el, banner, rope, bridleA, bridleB].forEach((n) => n.remove());
          return done();
        }
        if (me.remap) {
          const { mapX, mapY } = me.remap;
          me.remap = null;
          rescale = false;
          const map = ([px0, py0]) => [mapX(px0), mapY(py0)];
          [x, y] = map([x, y]);
          trail.forEach((p, i) => (trail[i] = map(p)));
          cur = scene(fx);
          floor = cur.y(cur.horizon) - ph * 1.2;
        }
        if (rescale && !document.documentElement.classList.contains('scene-switching')) {
          rescale = false;
          const s2 = scene(fx), f = s2.u / cur.u;
          const map = ([px0, py0]) => [s2.W / 2 + (px0 - cur.W / 2) * f, s2.area - (cur.area - py0) * f];
          [x, y] = map([x, y]);
          trail.forEach((p, i) => (trail[i] = map(p)));
          cur = s2;
          floor = s2.y(s2.horizon) - ph * 1.2;
        }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now; t += dt;
        const level = Math.cos(th) >= 0 ? 0 : Math.PI, turn = (v / Rmin) * dt;
        if (plane.loop > 0) {
          const d = Math.min(plane.loop, (v / plane.R) * dt);
          th -= dir * d; plane.loop -= d;
        } else if (y > floor && Math.sin(th) > -0.5) steerTo(Math.cos(th) >= 0 ? -0.6 : Math.PI + 0.6, turn);
        else if (y < ph && Math.sin(th) < 0.2) steerTo(Math.cos(th) >= 0 ? 0.35 : Math.PI - 0.35, turn);
        else if (plane.steer) steerTo(Math.atan2(plane.steer.y - y, plane.steer.x - x), turn);
        else if (Math.abs(wrap(level - th)) > 0.06) steerTo(level, 0.8 * dt);
        else th = level + 0.035 * Math.sin(t * 0.8) * (level ? -1 : 1);
        // Flying the other way round now (after a turn, not in a loop): the
        // pilot rolls the plane upright.
        // The roll is shown: the plane turns about its long axis (its side view
        // flips over through edge-on), the banner twists round once.
        if (plane.loop <= 0 && Math.cos(th) * dir < -0.25) { dir = -dir; roll = -1; }
        roll = Math.min(1, roll + dt * 4);
        if (twist < 1) twist = Math.min(1, twist + dt / 0.45);
        // Diving gains speed, climbing loses it; drag pulls back to cruise.
        // Full throttle while someone flies it.
        const cruise = plane.steer ? vc * 1.8 : vc;
        v = Math.max(vc * 0.55, Math.min(vc * 2.6, v + (vc * 1.3 * Math.sin(th) - 0.7 * (v - cruise)) * dt));
        x += v * Math.cos(th) * dt; y += v * Math.sin(th) * dt;
        // The rope hangs from the tail cone (sprite point 6,23 of 120x52).
        const psi = dir > 0 ? th : th - Math.PI, lx = dir * -0.45 * pw, ly = -0.06 * ph;
        const tail = [x + Math.cos(psi) * lx - Math.sin(psi) * ly, y + Math.sin(psi) * lx + Math.cos(psi) * ly];
        trail.push(tail);
        if (trail.length > 600) trail.splice(0, trail.length - 600);
        const front = behind(ropeLen + bh * 0.8), back = behind(ropeLen + bh * 0.8 + bw);
        const a = Math.atan2(front[1] - back[1], front[0] - back[0]);
        // The banner's text reads upright: when the banner comes to point the
        // other way, it twists round once.
        if (Math.cos(a) * side < -0.2) { side = -side; twist = 0; }
        const rollY = Math.sin((roll * Math.PI) / 2), bdir = twist < 0.5 ? -side : side;
        // Rolling about the long axis: the body stays round, the side view
        // parts fold through edge on, the wing turns into full view.
        el.style.transform = `translate(${px(x - pw / 2)},${px(y - ph / 2)}) rotate(${dir > 0 ? th : th - Math.PI}rad) scaleX(${dir})`;
        pSide.style.transform = `scaleY(${rollY.toFixed(3)})`;
        pWing.style.transform = `scaleY(${Math.cos((roll * Math.PI) / 2).toFixed(3)})`;
        banner.style.transform = `translate(${px((front[0] + back[0]) / 2 - bw / 2)},${px((front[1] + back[1]) / 2 - bh / 2)}) rotate(${bdir > 0 ? a : a - Math.PI}rad) scaleY(${Math.abs(Math.cos(Math.PI * twist)).toFixed(3)})`;
        // Rope to a bridle whose two lines hold the banner's top and bottom.
        const ux = Math.cos(a), uy = Math.sin(a), knot = [front[0] + ux * bh * 0.8, front[1] + uy * bh * 0.8];
        line(rope, tail, knot);
        // The lines hold the banner's corners, also while it twists round.
        const half = bh * 0.45 * Math.abs(Math.cos(Math.PI * twist));
        line(bridleA, knot, [front[0] - uy * half, front[1] + ux * half]);
        line(bridleB, knot, [front[0] + uy * half, front[1] - ux * half]);
        const gone = dir > 0 ? back[0] > cur.W + 20 : back[0] < -20;
        if (plane.loop <= 0 && !plane.steer && gone) {
          [el, banner, rope, bridleA, bridleB].forEach((n) => n.remove()); plane = null; removeEventListener('resize', onResize); removeEventListener('webcon-scene-lift', onResize); done();
          return;
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }

    // Now and then a yacht comes in from the horizon: it heads diagonally for
    // the beach, curves round until it lies parallel to the shore, slows down
    // to a stop and drops anchor. After a while it weighs anchor, gathers
    // speed, curves away and heads back to the horizon. Its course on screen
    // always follows its bow; a heading towards or away from the viewer turns
    // the side view about its upright axis (at most 45 degrees, so the hull
    // keeps its body). While it lies at anchor, a click sends someone from the
    // cabin into the sea; the swimmer comes up, swims back, climbs the ladder
    // at the stern and goes back into the cabin.
    let yacht = null;
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    // Steady speed, then slowing down evenly to a stop (arrive), or the
    // other way round (leave): fraction of the course after fraction t of
    // the time.
    const arrive = (t) => { const t1 = 0.55, v = 1 / (t1 + (1 - t1) / 2); return t < t1 ? v * t : v * t1 + v * (t - t1) - (v * (t - t1) ** 2) / (2 * (1 - t1)); };
    const leave = (t) => 1 - arrive(1 - t);
    async function sailYacht(fx, done) {
      if (yacht) return;
      const s = scene(fx), W = fx.clientWidth, dir = Math.random() < 0.5 ? 1 : -1;
      const yw = Math.max(80, 200 * s.u), yh = (yw * 60) / 160;
      const ax = W * (0.14 + Math.random() * 0.72), hy = s.y(s.horizon) + 2;
      const ay = s.y(s.horizon + (s.shore - s.horizon) * (0.28 + Math.random() * 0.14));
      const el = make('egg-yacht moving' + (dir < 0 ? ' left' : ''), { left: px(ax - yw / 2), top: px(ay - yh * 0.86), width: px(yw), height: px(yh) });
      const hull = document.createElement('b'), img = document.createElement('i');
      img.append(document.createElement('s'));
      hull.append(img);
      el.append(hull);
      fx.querySelector('.fx-glitter').after(pin(fx, el));
      const me = { el, img, dir, yw, yh, anchored: false, jumping: false };
      yacht = me;
      // Gone (the scene changed orientation): stop here.
      const off = () => yacht !== me;
      const kMin = 0.08, reach = Math.min(W * 0.28, yw * 2.2), frames = 90;
      // One frame of the course: distance d (1 = horizon, 0 = anchor line)
      // and lateral offset x from the anchor; size and height follow d.
      const frame = (offset, x, d, angle) => {
        const k = kMin + (1 - kMin) * (1 - d) ** 1.4;
        return [{ offset, transform: `translate(${pct(x, yw)},${pct((hy - ay) * (1 - (k - kMin) / (1 - kMin)), yh)}) scale(${k.toFixed(4)})`, opacity: Math.min(1, (1 - d) / 0.05) },
          { offset, transform: `perspective(${px(yw * 3)}) rotateY(${angle.toFixed(2)}deg)` }];
      };
      const course = (fn) => {
        const pos = [], turn = [];
        for (let i = 0; i <= frames; i++) { const [a, b] = fn(i / frames); pos.push(a); turn.push(b); }
        return [pos, turn];
      };
      // In: the distance closes first, the lateral run finishes last, so the
      // course bends from diagonal to parallel. Bow towards the viewer.
      let [pos, turn] = course((t) => {
        const c = arrive(t), d = (1 - c) ** 1.6, lat = 1 - (1 - c) ** 0.8;
        return frame(t, -dir * reach * (1 - lat), d, -dir * 45 * (1 - c) ** 1.3);
      });
      const inMs = 24000;
      setTimeout(() => el.classList.remove('moving'), inMs * 0.82);
      el.animate(pos, { duration: inMs, fill: 'forwards' });
      await hull.animate(turn, { duration: inMs, fill: 'forwards' }).finished;
      if (off()) return done();
      // Drops anchor at the bow: the chain runs into the water.
      // The chain hangs from the bow (in the picture's own frame, so it bobs
      // and turns with the hull).
      const chain = make('egg-chain', { left: '87%' });
      img.append(chain);
      await chain.animate([{ height: '0%' }, { height: '26%' }], { duration: 900, easing: 'cubic-bezier(.5,0,1,.6)', fill: 'forwards' }).finished;
      if (off()) return done();
      me.anchored = true;
      await wait(40000 + Math.random() * 25000);
      if (off()) return done();
      // Nobody is left in the water.
      while (me.jumping && !off()) await wait(1000);
      if (off()) return done();
      me.anchored = false;
      await chain.animate([{ height: '26%' }, { height: '0%' }], { duration: 1600, easing: 'ease-in-out', fill: 'forwards' }).finished;
      chain.remove();
      // Out: on along the shore first, then bending away. Stern towards the
      // viewer.
      el.classList.add('moving');
      [pos, turn] = course((t) => {
        const c = leave(t), d = c ** 1.6, lat = c ** 0.8;
        return frame(t, dir * reach * lat, d, dir * 45 * c ** 1.3);
      });
      el.animate(pos, { duration: 22000, fill: 'forwards' });
      await hull.animate(turn, { duration: 22000, fill: 'forwards' }).finished;
      el.remove();
      if (!off()) yacht = null;
      done();
    }

    // Someone comes out of the cabin, jumps off the stern, comes up, swims
    // back to the ladder, climbs aboard and goes back into the cabin.
    function jump(fx) {
      if (!yacht || !yacht.anchored || yacht.jumping) return;
      yacht.jumping = true;
      const { el, dir } = yacht, r = el.getBoundingClientRect(), s = scene(fx);
      const h = r.height * 0.42, w = h / 2;
      const ladder = dir > 0 ? r.left + r.width * 0.1 : r.right - r.width * 0.1;
      const deck = r.top + r.height * 0.633, water = r.top + r.height * 0.88, dx = -dir * r.width * 0.22;
      // Out of the cabin door, along the deck to the stern, and off.
      const door = dir > 0 ? r.left + r.width * 0.27 : r.right - r.width * 0.27;
      // The figure is drawn facing right; its inner picture is mirrored to
      // face the other way (the outer element carries the movement).
      const person = (cls, x, y, flip) => {
        const p = make('egg-person ' + cls, { left: px(x - w / 2), top: px(y), width: px(w), height: px(h) });
        p.append(document.createElement('i'));
        p.firstChild.style.scale = flip ? '-1 1' : '1 1';
        el.after(p);
        return p;
      };
      const jumper = person('walk', ladder, deck - h, door > ladder);
      const fall = water - deck - h * 0.35 + h;
      // Off the deck in one flight: a parabola under gravity (apex a little
      // above the deck), turning head first on the way down.
      const T = 0.95, apex = h * 0.55, drop = fall + h * 0.5;
      const sg = (Math.SQRT2 * (Math.sqrt(apex) + Math.sqrt(apex + drop))) / T, g = sg * sg, v0 = Math.sqrt(2 * g * apex);
      const flight = [];
      for (let i = 0; i <= 30; i++) {
        const q = i / 30, tt = q * T, yy = -v0 * tt + (g * tt * tt) / 2;
        flight.push({ offset: q, transform: `translate(${px(dx * q)},${px(yy)}) rotate(${(-dir * 185 * q ** 1.3).toFixed(1)}deg)`,
          opacity: q < 0.9 ? 1 : 1 - (q - 0.9) / 0.1 });
      }
      jumper.animate([{ transform: `translateX(${px(door - ladder)})`, opacity: 0 }, { offset: 0.15, opacity: 1 }, { transform: 'translateX(0)', opacity: 1 }],
        { duration: 1400, easing: 'cubic-bezier(.3,0,.9,.9)' }).finished.then(() => (jumper.className = 'egg egg-person dive', jumper.animate(flight
      , { duration: T * 1000, easing: 'linear', fill: 'forwards' }).finished)).then(async () => {
        jumper.remove();
        const sx = ladder + dx, d = Math.max(2.5, 4 * s.u);
        for (let i = 0; i < 10; i++) {
          const drop = make('egg-splash', { left: px(sx - d / 2), top: px(water - d / 2), width: px(d), height: px(d) });
          el.after(drop);
          const vx = (Math.random() - 0.5) * h * 1.6, vy = h * (0.5 + Math.random() * 0.9);
          drop.animate([
            { transform: 'translate(0,0)', easing: 'cubic-bezier(.2,.7,.4,1)' },
            { offset: 0.45, transform: `translate(${px(vx * 0.55)},${px(-vy)})`, easing: 'cubic-bezier(.6,0,1,.5)' },
            { transform: `translate(${px(vx)},${px(d)})`, opacity: 0.2 },
          ], { duration: 650 + Math.random() * 250 }).finished.then(() => drop.remove());
        }
        const ring = make('egg-ring', { left: px(sx - h * 0.5), top: px(water - h * 0.12), width: px(h), height: px(h * 0.24) });
        el.after(ring);
        ring.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.8)', opacity: 0 }], { duration: 1100, easing: 'ease-out' })
          .finished.then(() => ring.remove());
        // The head comes up, bobs, then swims back to the ladder.
        const hd = Math.max(3, h * 0.22);
        const head = make('egg-head', { left: px(sx - hd / 2), top: px(water - hd * 0.7), width: px(hd), height: px(hd) });
        el.after(head);
        await head.animate([{ transform: 'translate(0,40%)', opacity: 0 }, { offset: 0.2, transform: 'translate(0,-10%)', opacity: 1 },
          { offset: 0.5, transform: 'translate(0,12%)' }, { offset: 0.8, transform: 'translate(0,-8%)' }, { transform: 'translate(0,0)', opacity: 1 }],
          { duration: 1800, delay: 700, fill: 'both', easing: 'ease-in-out' }).finished;
        const back = ladder - sx;
        await head.animate([{ transform: 'translate(0,0)' }, { offset: 0.25, transform: `translate(${px(back * 0.25)},-12%)` },
          { offset: 0.5, transform: `translate(${px(back * 0.5)},8%)` }, { offset: 0.75, transform: `translate(${px(back * 0.75)},-12%)` },
          { transform: `translate(${px(back)},0)` }], { duration: 2400, easing: 'linear', fill: 'forwards' }).finished;
        head.remove();
        // Up the ladder in one smooth climb until the feet are on deck.
        // Facing the hull while climbing, facing the door while walking.
        const climber = person('climb', ladder, water - h * 0.45, door < ladder);
        await climber.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${px(deck - h - (water - h * 0.45))})` }],
          { duration: 1900, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'forwards' }).finished;
        // Over the rail, along the deck and in through the cabin door.
        climber.className = 'egg egg-person walk';
        climber.firstChild.style.scale = door < ladder ? '-1 1' : '1 1';
        await climber.animate([{ transform: `translate(0,${px(deck - h - (water - h * 0.45))})`, opacity: 1 },
          { offset: 0.85, transform: `translate(${px(door - ladder)},${px(deck - h - (water - h * 0.45))})`, opacity: 1 },
          { transform: `translate(${px(door - ladder)},${px(deck - h - (water - h * 0.45))})`, opacity: 0 }],
          { duration: 1700, easing: 'ease-in-out', fill: 'forwards' }).finished;
        climber.remove();
        if (yacht) yacht.jumping = false;
      });
    }

    // Plane and yacht come on their own, at random intervals, only while the
    // neon scene is shown.
    const eligible = () => document.documentElement.dataset.theme === 'neon' && !still.matches && !document.hidden;
    const every = (fn, first, min, max) => {
      const run = () => {
        const fx = document.querySelector('.scene-fx');
        if (fx && eligible()) fn(fx, () => setTimeout(run, min + Math.random() * (max - min)));
        else setTimeout(run, 15000);
      };
      setTimeout(run, first);
    };
    every(flyPlane, 20000 + Math.random() * 25000, 70000, 150000);
    every(sailYacht, 35000 + Math.random() * 40000, 80000, 180000);
    // The scene changed orientation: a different picture, so positions are
    // carried over by meaning: across the width in proportion, in the sky
    // relative to the horizon, on the sea between horizon and shore. What
    // belongs to a palm's foot (coconut, a monkey running off) goes, as the
    // palms stand elsewhere now; the plane and the yacht stay.
    addEventListener('webcon-scene-orientation', () => {
      const fx = document.querySelector('.scene-fx');
      if (!fx) return;
      const s2 = scene(fx), s1 = lastScene || s2;
      lastScene = s2;
      const h1 = s1.y(s1.horizon), sh1 = s1.y(s1.shore), h2 = s2.y(s2.horizon), sh2 = s2.y(s2.shore);
      const mapY = (y) => (y <= h1 ? (y / h1) * h2 : h2 + ((y - h1) / (sh1 - h1)) * (sh2 - h2));
      const mapX = (x) => (x / s1.W) * s2.W, k = s2.u / s1.u;
      for (const el of [...pinned]) {
        pinned.delete(el);
        if (!el.isConnected) continue;
        if (el.matches('.egg-nut, .egg-monkey')) { el.remove(); continue; }
        const r = (n) => parseFloat(el.style[n]), w = r('width') * k, h = r('height') * k;
        const cx = mapX(r('left') + r('width') / 2), by = mapY(r('top') + r('height'));
        Object.assign(el.style, { left: px(cx - w / 2), top: px(by - h), width: px(w), height: px(h) });
        pin(fx, el);
      }
      if (plane) plane.remap = { mapX, mapY };
    });
    window.webconTheme.scene = {
      plane: () => flyPlane(document.querySelector('.scene-fx'), () => {}),
      yacht: () => sailYacht(document.querySelector('.scene-fx'), () => {}),
    };

    // Holding the mouse button (or a finger) on the open scene flies the
    // plane towards the pointer, with the plane's own limits (turn radius,
    // speed lost climbing and gained diving, the sea as the floor). If no
    // plane is in the air, holding calls one in.
    let hold = null, held = false, steerAt = null;
    document.addEventListener('pointerdown', (e) => {
      if (document.documentElement.dataset.theme !== 'neon' || still.matches || e.button !== 0 || !onBackdrop(e.target)) return;
      const fx = document.querySelector('.scene-fx');
      if (!fx) return;
      held = false;
      steerAt = { x: e.clientX, y: e.clientY };
      hold = setTimeout(() => {
        held = true;
        if (!plane) flyPlane(fx, () => {}, steerAt.x);
        if (plane) plane.steer = steerAt;
      }, 260);
    });
    document.addEventListener('pointermove', (e) => {
      if (!steerAt) return;
      steerAt = { x: e.clientX, y: e.clientY };
      if (held && plane) { plane.steer = steerAt; e.preventDefault(); }
    }, { passive: false });
    const release = () => {
      clearTimeout(hold);
      if (plane) plane.steer = null;
      steerAt = null;
    };
    document.addEventListener('pointerup', release);
    document.addEventListener('pointercancel', () => { release(); held = false; });

    const tricks = { coconut, startle, monkey };
    document.addEventListener('click', (e) => {
      // The end of a held press (flying the plane) is no click.
      if (held) { held = false; return; }
      if (document.documentElement.dataset.theme !== 'neon' || still.matches || e.button !== 0 || e.defaultPrevented) return;
      if (String(getSelection()).trim() || !onBackdrop(e.target)) return;
      const fx = document.querySelector('.scene-fx');
      if (!fx) return;
      const x = e.clientX, y = e.clientY;
      if (plane && !(plane.loop > 0) && (near(plane.el, x, y, 10) || near(plane.banner, x, y, 6))) { plane.loop = Math.PI * 2; return; }
      if (yacht && yacht.anchored && near(yacht.el, x, y, 4)) return jump(fx);
      const bird = [...fx.querySelectorAll('.fx-birds > i')].find((b) => near(b, x, y, 10));
      if (bird) return poop(fx, bird);
      const palms = [...fx.querySelectorAll('[class^="fx-palm-"]')].filter((p) => p.getClientRects().length).reverse();
      const palm = palms.find((p) => inCrown(p, x, y));
      if (!palm || performance.now() - (palm._egg || 0) < 900) return;
      palm._egg = performance.now();
      shake(palm);
      // By turns, never the same trick twice in a row on one palm, and one
      // monkey per palm at a time.
      const options = Object.keys(tricks).filter((n) => n !== palm._last && !(n === 'monkey' && palm.dataset.monkey));
      const pick = options[Math.floor(Math.random() * options.length)];
      palm._last = pick;
      setTimeout(() => tricks[pick](fx, palm), 180);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    backToTop();
    swipeToClose();
    document.querySelectorAll('[data-theme-slot]').forEach(build);
    trackFooter();
    trackHeader();
    addSceneEffects();
    sceneEggs();
    sceneView();
    lockScrollUnderPanels();
  });

  // Exposed for tests.
  window.webconTheme = { firstAdvent, seasonal };
})();
