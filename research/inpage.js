// Evaluated in the page (page.evaluate(source)). Defines window.__study. Plain JS on purpose.
(() => {
  const isVisible = (el, cs, r) =>
    cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0 && r.width > 0 && r.height > 0;

  function toHex(c) {
    if (!c) return null;
    const m = c.match(/^rgba?\(([^)]+)\)$/);
    if (!m) return c.length > 40 ? c.slice(0, 40) : c;
    const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat);
    const a = p.length > 3 ? p[3] : 1;
    if (a < 0.05) return null;
    const h = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    let s = '#' + h(p[0]) + h(p[1]) + h(p[2]);
    if (a < 0.98) s += h(a * 255);
    return s;
  }

  function topN(map, n, keyFn) {
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([k, v]) => (keyFn ? keyFn(k, v) : [k, Math.round(v)]));
  }

  function typo(el) {
    if (!el) return null;
    const cs = getComputedStyle(el);
    return {
      font: cs.fontFamily.split(',').slice(0, 3).join(',').slice(0, 70),
      size: cs.fontSize,
      lh: cs.lineHeight,
      ls: cs.letterSpacing,
      wt: cs.fontWeight,
      tt: cs.textTransform !== 'none' ? cs.textTransform : undefined,
    };
  }

  function allEls(limit) {
    const out = [];
    const w = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_ELEMENT);
    let n = w.currentNode;
    while (n && out.length < limit) {
      const tag = n.tagName;
      if (tag !== 'SCRIPT' && tag !== 'STYLE' && tag !== 'NOSCRIPT' && tag !== 'LINK' && tag !== 'META') out.push(n);
      n = w.nextNode();
    }
    return out;
  }

  function measure(isMobile) {
    const R = {};
    const els = allEls(7000);
    R.elCount = els.length;
    const minW = isMobile ? 300 : 500;
    const textColor = {};
    const bgColor = {};
    const maxW = {};
    const bodyGroups = {};
    let h1 = null,
      h1Size = 0,
      h2 = null,
      largest = null,
      largestSize = 0;
    const docEl = document.documentElement;
    // include html + body backgrounds
    for (const el of [docEl, document.body]) {
      if (!el) continue;
      const cs = getComputedStyle(el);
      const b = toHex(cs.backgroundColor);
      if (b) bgColor[b] = (bgColor[b] || 0) + innerWidth * innerHeight;
    }
    for (const el of els) {
      let cs, r;
      try {
        cs = getComputedStyle(el);
        r = el.getBoundingClientRect();
      } catch (e) {
        continue;
      }
      if (cs.display === 'none') continue;
      const vis = isVisible(el, cs, r);
      // backgrounds weighted by area (clipped to viewport width)
      if (vis) {
        const b = toHex(cs.backgroundColor);
        if (b && b.length === 7) {
          const area = Math.min(r.width, innerWidth) * Math.min(r.height, innerHeight * 4);
          bgColor[b] = (bgColor[b] || 0) + area;
        }
      }
      // max-width of large containers
      if (r.width >= minW && /px$/.test(cs.maxWidth)) {
        const k = cs.maxWidth;
        maxW[k] = (maxW[k] || 0) + 1;
      }
      // text: direct text nodes
      let len = 0;
      for (const c of el.childNodes) if (c.nodeType === 3) len += c.nodeValue.trim().length;
      if (len > 0 && vis) {
        const col = toHex(cs.color);
        if (col) textColor[col] = (textColor[col] || 0) + len;
        const key = [cs.fontFamily.split(',')[0], cs.fontSize, cs.lineHeight, cs.letterSpacing, cs.fontWeight].join('|');
        bodyGroups[key] = (bodyGroups[key] || 0) + len;
        const fs = parseFloat(cs.fontSize);
        if (fs > largestSize && len >= 3) {
          largestSize = fs;
          largest = el;
        }
      }
      if (el.tagName === 'H1' && r.width > 0) {
        const fs = parseFloat(cs.fontSize);
        if (fs > h1Size) {
          h1Size = fs;
          h1 = el;
        }
      }
      if (el.tagName === 'H2' && r.width > 0 && !h2) h2 = el;
    }
    R.h1 = typo(h1);
    R.h2 = typo(h2);
    if (!h1) R.largestText = typo(largest);
    if (!h2) R.h2 = null;
    // body = dominant text style group
    const bg = topN(bodyGroups, 1)[0];
    if (bg) {
      const [font, size, lh, ls, wt] = bg[0].split('|');
      R.body = { font: font.slice(0, 50), size, lh, ls, wt, chars: bg[1] };
    }
    R.maxWidth = topN(maxW, 3);
    R.textColors = topN(textColor, 6);
    R.bgColors = topN(bgColor, 6, (k, v) => [k, Math.round(v / 1000)]);
    R.docWidth = Math.max(docEl.scrollWidth, document.body ? document.body.scrollWidth : 0);
    R.docHeight = Math.max(docEl.scrollHeight, document.body ? document.body.scrollHeight : 0);
    try {
      const fam = {};
      document.fonts.forEach((f) => {
        if (f.status === 'loaded') fam[f.family.replace(/["']/g, '')] = 1;
      });
      R.fontsLoaded = Object.keys(fam).slice(0, 8);
    } catch (e) {}
    return R;
  }

  function parseList(s) {
    return String(s || '')
      .split(/,(?![^(]*\))/)
      .map((x) => x.trim())
      .filter(Boolean);
  }
  function toMs(t) {
    const m = String(t).match(/^(-?[\d.]+)(ms|s)$/);
    if (!m) return null;
    return Math.round(parseFloat(m[1]) * (m[2] === 's' ? 1000 : 1));
  }

  function anims() {
    const dur = {},
      ease = {};
    const bump = (m, k) => {
      if (k == null) return;
      m[k] = (m[k] || 0) + 1;
    };
    const els = allEls(5000);
    let withTransition = 0,
      withAnimation = 0,
      timelineEls = 0;
    for (const el of els) {
      let cs;
      try {
        cs = getComputedStyle(el);
      } catch (e) {
        continue;
      }
      const td = parseList(cs.transitionDuration);
      if (td.length && td.some((x) => toMs(x) > 0)) {
        withTransition++;
        const te = parseList(cs.transitionTimingFunction);
        const np = parseList(cs.transitionProperty).length || td.length;
        for (let j = 0; j < np; j++) {
          const d = toMs(td[j % td.length]);
          if (d > 0) {
            bump(dur, d);
            bump(ease, te.length ? te[j % te.length] : 'ease');
          }
        }
      }
      if (cs.animationName && cs.animationName !== 'none') {
        withAnimation++;
        const ad = parseList(cs.animationDuration);
        const ae = parseList(cs.animationTimingFunction);
        const n = parseList(cs.animationName).length;
        for (let j = 0; j < n; j++) {
          const d = toMs(ad[j % ad.length]);
          if (d > 0) {
            bump(dur, d);
            bump(ease, ae.length ? ae[j % ae.length] : 'ease');
          }
        }
      }
      if (cs.animationTimeline && cs.animationTimeline !== 'auto' && cs.animationName !== 'none') timelineEls++;
    }
    const live = { n: 0 };
    try {
      for (const a of document.getAnimations()) {
        if (!a.effect || !a.effect.getTiming) continue;
        const t = a.effect.getTiming();
        live.n++;
        if (typeof t.duration === 'number' && t.duration > 0 && isFinite(t.duration)) {
          bump(dur, Math.round(t.duration));
          bump(ease, t.easing);
        }
      }
    } catch (e) {}
    return { dur, ease, withTransition, withAnimation, timelineEls, liveAnims: live.n };
  }

  function gsapInfo() {
    const g = window.gsap;
    if (!g) return null;
    const out = { version: g.version };
    try {
      const kids = g.globalTimeline.getChildren(true, true, false);
      const dur = {},
        ease = {},
        stag = {};
      let n = 0;
      for (const c of kids) {
        n++;
        const d = typeof c.duration === 'function' ? c.duration() : null;
        if (d > 0) {
          const k = Math.round(d * 1000);
          dur[k] = (dur[k] || 0) + 1;
        }
        const v = c.vars || {};
        let e = v.ease;
        if (e == null) e = 'power1.out(default)';
        else if (typeof e === 'function') e = 'fn:' + (e.name || 'anon');
        else if (typeof e !== 'string') e = typeof e;
        ease[e] = (ease[e] || 0) + 1;
        if (v.stagger != null) {
          const s = typeof v.stagger === 'object' ? 'each=' + v.stagger.each + (v.stagger.amount ? ',amt=' + v.stagger.amount : '') : String(v.stagger);
          stag[s] = (stag[s] || 0) + 1;
        }
      }
      out.tweens = n;
      out.dur = topN(dur, 5);
      out.ease = topN(ease, 5);
      out.stagger = topN(stag, 4);
    } catch (e) {
      out.err = String(e).slice(0, 60);
    }
    try {
      const ST = window.ScrollTrigger || (g.core && g.core.globals && g.core.globals().ScrollTrigger);
      if (ST) {
        const all = ST.getAll();
        out.scrollTriggers = all.length;
        out.scrub = all.filter((t) => t.vars && t.vars.scrub).length;
        out.pin = all.filter((t) => t.vars && t.vars.pin).length;
      }
    } catch (e) {}
    try {
      const gl = g.core && g.core.globals ? Object.keys(g.core.globals()) : [];
      out.plugins = gl.filter((k) => /ScrollTrigger|SplitText|ScrollSmoother|Flip|Draggable|CustomEase|MotionPath|Observer|ScrollTo|Physics|Morph|DrawSVG/i.test(k)).slice(0, 10);
    } catch (e) {}
    return out;
  }

  function lenisInfo() {
    const out = { cls: null, instance: null };
    const cl = document.documentElement.className || '';
    const m = cl.match(/\blenis[\w-]*/g);
    if (m) out.cls = Array.from(new Set(m)).slice(0, 4);
    let inst = window.lenis || window.__lenis || window.lenisInstance || null;
    if (!inst) {
      try {
        for (const k of Object.keys(window).slice(0, 3000)) {
          let v;
          try {
            v = window[k];
          } catch (e) {
            continue;
          }
          if (v && typeof v === 'object' && v.constructor && v.constructor.name === 'Lenis') {
            inst = v;
            break;
          }
        }
      } catch (e) {}
    }
    if (inst && inst.options) {
      const o = inst.options;
      out.instance = {
        lerp: o.lerp,
        duration: o.duration,
        easing: typeof o.easing === 'function' ? o.easing.toString().replace(/\s+/g, ' ').slice(0, 90) : o.easing,
        wheelMultiplier: o.wheelMultiplier,
        smoothWheel: o.smoothWheel,
        syncTouch: o.syncTouch,
        orientation: o.orientation,
      };
    } else if (inst) out.instance = { found: true };
    return out;
  }

  const CHECKS = [
    ['GSAP', { g: ['gsap'], s: [/gsap(\.min)?\.js|\/gsap@|gsap\/dist|gsap-core/i] }],
    ['ScrollTrigger', { g: ['ScrollTrigger'], s: [/ScrollTrigger/i], gsapGlobal: 'ScrollTrigger' }],
    ['SplitText', { g: ['SplitText'], s: [/SplitText/i], gsapGlobal: 'SplitText' }],
    ['ScrollSmoother', { g: ['ScrollSmoother'], gsapGlobal: 'ScrollSmoother' }],
    ['Lenis', { g: ['Lenis', 'lenis', '__lenis'], s: [/lenis/i], likely: ['html.lenis', 'html.lenis-smooth', '[data-lenis-prevent]'] }],
    ['Locomotive Scroll', { g: ['LocomotiveScroll', 'locomotiveScroll'], s: [/locomotive/i], likely: ['.has-scroll-smooth', '.has-scroll-init', '[data-scroll-container]'] }],
    ['Three.js', { g: ['THREE', '__THREE__'], s: [/three(\.min|\.module)?\.js|\/three@|three\/build/i] }],
    ['OGL', { g: ['OGL', 'ogl'], s: [/\/ogl[@\/.]|ogl\.min/i] }],
    ['PixiJS', { g: ['PIXI'], s: [/pixi(\.min)?\.js/i] }],
    ['Barba.js', { g: ['barba'], s: [/barba/i], likely: ['[data-barba]'] }],
    ['Swup', { g: ['Swup', 'swup'], s: [/swup/i], likely: ['#swup', '[data-swup]'] }],
    ['Splitting', { g: ['Splitting'], s: [/splitting(\.min)?\.js/i], likely: ['[data-splitting]', '.splitting'] }],
    ['SplitType', { g: ['SplitType'], s: [/split-type|splittype/i] }],
    ['Lottie', { g: ['lottie', 'bodymovin'], s: [/lottie|bodymovin/i], likely: ['lottie-player', 'dotlottie-player', 'dotlottie-wc'] }],
    ['Rive', { g: ['rive'], s: [/rive(-canvas)?(\.min)?\.js|@rive-app/i], likely: ['canvas[data-rive]'] }],
    ['Swiper', { g: ['Swiper'], s: [/swiper/i], likely: ['.swiper-wrapper'] }],
    ['Framer', { meta: /Framer/i, s: [/framerusercontent|framer\.com\/m\//i], likely: ['[data-framer-name]', '[data-framer-root]'] }],
    ['Webflow', { g: ['Webflow'], meta: /Webflow/i, s: [/webflow\.com|assets-global\.website-files/i], likely: ['html[data-wf-site]'] }],
    ['Next.js', { g: ['__NEXT_DATA__', 'next'], s: [/\/_next\//i] }],
    ['Nuxt', { g: ['__NUXT__', '__NUXT_DATA__'], s: [/\/_nuxt\//i] }],
    ['Astro', { meta: /Astro/i, s: [/\/_astro\//i], likely: ['astro-island'] }],
    ['SvelteKit', { gPrefix: '__sveltekit', s: [/\/_app\/immutable\//i], likely: ['[data-sveltekit-preload-data]'] }],
    ['React', { g: ['__REACT_DEVTOOLS_GLOBAL_HOOK__'], likely: ['[data-reactroot]', '#root', '#__next'] }],
    ['Vue', { g: ['__VUE__', '__VUE_DEVTOOLS_GLOBAL_HOOK__'], likely: ['[data-v-app]', '[data-server-rendered]'] }],
    ['Motion / Framer Motion', { s: [/framer-motion|motion\.dev|\/motion[@\/.]/i], likely: ['[data-framer-appear-id]'] }],
  ];

  function stackChecks() {
    const scripts = Array.from(document.scripts)
      .map((s) => s.src)
      .filter(Boolean);
    const metaGen = Array.from(document.querySelectorAll('meta[name="generator" i]')).map((m) => m.content).join(' ');
    const gsapGlobals = (() => {
      try {
        return window.gsap && window.gsap.core && window.gsap.core.globals ? Object.keys(window.gsap.core.globals()) : [];
      } catch (e) {
        return [];
      }
    })();
    const out = {};
    for (const [name, c] of CHECKS) {
      let status = null,
        ev = null;
      if (c.g) {
        for (const k of c.g) {
          let has = false;
          try {
            has = typeof window[k] !== 'undefined' && window[k] !== null;
          } catch (e) {}
          if (has) {
            status = 'confirmed';
            ev = 'global:' + k;
            break;
          }
        }
      }
      if (!status && c.gPrefix) {
        const k = Object.keys(window).find((x) => x.indexOf(c.gPrefix) === 0);
        if (k) {
          status = 'confirmed';
          ev = 'global:' + k;
        }
      }
      if (!status && c.gsapGlobal && gsapGlobals.indexOf(c.gsapGlobal) !== -1) {
        status = 'confirmed';
        ev = 'gsap.core.globals';
      }
      if (!status && c.s) {
        const hit = scripts.find((u) => c.s.some((re) => re.test(u)));
        if (hit) {
          status = 'confirmed';
          ev = 'src:' + hit.replace(/^https?:\/\//, '').slice(0, 70);
        }
      }
      if (!status && c.meta && c.meta.test(metaGen)) {
        status = 'confirmed';
        ev = 'meta:generator';
      }
      if (!status && c.likely) {
        for (const sel of c.likely) {
          let hit = false;
          try {
            hit = !!document.querySelector(sel);
          } catch (e) {}
          if (hit) {
            status = 'likely';
            ev = 'dom:' + sel;
            break;
          }
        }
      }
      if (status) out[name] = [status, ev];
    }
    // WebGL canvas elements
    out._canvasCount = document.querySelectorAll('canvas').length;
    return out;
  }

  function collectForWapp() {
    const scripts = Array.from(document.getElementsByTagName('script'));
    const meta = {};
    document.querySelectorAll('meta').forEach((m) => {
      const k = m.getAttribute('name') || m.getAttribute('property');
      if (k) (meta[k.toLowerCase()] = meta[k.toLowerCase()] || []).push(m.getAttribute('content'));
    });
    return {
      html: document.documentElement.outerHTML.slice(0, 400000),
      text: (document.body ? document.body.innerText : '').slice(0, 20000),
      scriptSrc: scripts.filter((s) => s.src && !s.src.startsWith('data:text/javascript;')).map((s) => s.src),
      scripts: scripts.map((s) => s.textContent).filter(Boolean).map((t) => t.slice(0, 60000)),
      meta,
    };
  }

  function wappJs(techs) {
    // techs: [{name, chains}]
    const out = [];
    for (const { name, chains } of techs) {
      for (let chain of chains) {
        chain = chain.replace(/\[([^\]]+)\]/g, '.$1');
        const parts = chain.split('.');
        let root;
        if (/^[a-z_$][a-z0-9_$]*$/i.test(parts[0])) {
          try {
            root = new Function('return typeof ' + parts[0] + " === 'undefined' ? undefined : " + parts.shift())();
          } catch (e) {
            continue;
          }
        } else root = window;
        const value = parts.reduce(
          (v, m) => (v && v instanceof Object && Object.prototype.hasOwnProperty.call(v, m) ? v[m] : '__UNDEFINED__'),
          root || '__UNDEFINED__'
        );
        if (value !== '__UNDEFINED__') out.push({ name, chain, value: typeof value === 'string' || typeof value === 'number' ? value : !!value });
      }
    }
    return out;
  }

  function wappDom(techs) {
    // techs: [{name, selectors:[{selector, exists, text, props:[], attrs:[]}]}]
    const out = [];
    const toScalar = (v) => (typeof v === 'string' || typeof v === 'number' ? v : !!v);
    for (const { name, selectors } of techs) {
      let count = 0;
      for (const sp of selectors) {
        let nodes = [];
        try {
          nodes = document.querySelectorAll(sp.selector);
        } catch (e) {}
        if (!nodes.length) continue;
        nodes.forEach((node) => {
          if (count >= 50) return;
          if (sp.exists) {
            out.push({ name, selector: sp.selector, exists: '' });
            count++;
          }
          if (sp.text) {
            const v = (node.textContent || '').trim().slice(0, 100000);
            if (v) out.push({ name, selector: sp.selector, text: v }), count++;
          }
          for (const p of sp.props || []) {
            if (Object.prototype.hasOwnProperty.call(node, p) && typeof node[p] !== 'undefined') out.push({ name, selector: sp.selector, property: p, value: toScalar(node[p]) }), count++;
          }
          for (const a of sp.attrs || []) {
            if (node.hasAttribute(a)) out.push({ name, selector: sp.selector, attribute: a, value: toScalar(node.getAttribute(a)) }), count++;
          }
        });
      }
    }
    return out;
  }

  // ---- behavior helpers ----
  let snapEls = null,
    snapVals = null;
  function snapVal(el) {
    const cs = getComputedStyle(el);
    return cs.transform + '|' + cs.opacity;
  }
  function snapInit() {
    const all = allEls(3000);
    const step = Math.max(1, Math.floor(all.length / 500));
    snapEls = all.filter((_, i) => i % step === 0).slice(0, 500);
    snapVals = snapEls.map(snapVal);
    return snapEls.length;
  }
  function snapCompare() {
    let changed = 0;
    snapEls.forEach((el, i) => {
      const v = snapVal(el);
      if (v !== snapVals[i]) changed++;
      snapVals[i] = v;
    });
    return changed;
  }

  function fixedSmall() {
    const out = [];
    for (const el of allEls(4000)) {
      const cs = getComputedStyle(el);
      if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.width <= 220 && r.height > 0 && r.height <= 220) out.push(el);
      if (out.length >= 200) break;
    }
    window.__fixedSmall = out;
    return out.length;
  }
  function fixedPositions() {
    return (window.__fixedSmall || []).map((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2), cs.transform];
    });
  }

  function cursorNone() {
    let n = 0;
    const sample = [document.documentElement, document.body].concat(allEls(2500));
    for (const el of sample) {
      if (!el) continue;
      try {
        if (getComputedStyle(el).cursor === 'none') n++;
      } catch (e) {}
    }
    const cls = !!document.querySelector('[class*="cursor" i]:not(html):not(body)');
    return { cursorNoneEls: n, cursorClassEl: cls };
  }

  function cssFlags() {
    const o = { reducedMotionRules: 0, inaccessibleSheets: 0, sheets: 0, viewTransitionRule: false, animationTimelineRule: false, scrollTimeline: false };
    for (const sh of Array.from(document.styleSheets)) {
      o.sheets++;
      let rules;
      try {
        rules = sh.cssRules;
      } catch (e) {
        o.inaccessibleSheets++;
        continue;
      }
      const walk = (rs) => {
        for (const r of Array.from(rs || [])) {
          const t = r.cssText ? r.cssText.slice(0, 400) : '';
          if (r.media && r.conditionText && /prefers-reduced-motion/.test(r.conditionText)) o.reducedMotionRules++;
          if (r.type === 1 || r.cssRules === undefined) {
            if (/view-transition/.test(t)) o.viewTransitionRule = true;
            if (/animation-timeline/.test(t)) o.animationTimelineRule = true;
          }
          if (/^@view-transition/.test(t)) o.viewTransitionRule = true;
          if (r.cssRules && r.cssRules.length) walk(r.cssRules);
        }
      };
      walk(rules);
    }
    return o;
  }

  function videos() {
    const vs = Array.from(document.querySelectorAll('video'));
    return {
      count: vs.length,
      autoplayAttr: vs.filter((v) => v.autoplay || v.hasAttribute('autoplay')).length,
      playing: vs.filter((v) => !v.paused && !v.ended && v.readyState > 2).length,
      muted: vs.filter((v) => v.muted).length,
    };
  }

  function scrollInfo() {
    const de = document.documentElement;
    return { y: Math.round(window.scrollY), max: Math.max(0, de.scrollHeight - innerHeight), overflow: getComputedStyle(de).overflow + '/' + getComputedStyle(document.body).overflow };
  }

  window.__study = { measure, anims, gsapInfo, lenisInfo, stackChecks, collectForWapp, wappJs, wappDom, snapInit, snapCompare, fixedSmall, fixedPositions, cursorNone, cssFlags, videos, scrollInfo };
})();
