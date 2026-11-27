// Motion tracer, in-page part. Injected with context.addInitScript before any page script.
// Measures runtime behavior only (computed styles, rects, animation timing, tween vars, uniform
// values). It never saves page source, shader source, or assets. Research tooling only.
(() => {
  if (window.__trace) return;
  const now = () => performance.now();
  const T = (window.__trace = {
    recording: false,
    t0: 0,
    marks: [],
    tracked: [], // { el, id, path, reason }
    samples: { t: [], scrollY: [], frameMs: [], el: {} },
    mutated: new Set(),
    animSeen: new WeakSet(),
    animLog: [],
    gsapTweens: [],
    gsapSeen: new WeakSet(),
    gl: { contexts: [], programs: [], uniforms: {}, draws: 0, drawsPerFrame: [] },
    lenis: null,
    max: 120,
    opts: { channels: 'full' },
  });

  // ---------- element identity ----------
  const cssPath = (el) => {
    if (!(el instanceof Element)) return '';
    const parts = [];
    let n = el;
    while (n && n.nodeType === 1 && parts.length < 6) {
      let s = n.tagName.toLowerCase();
      if (n.id) {
        s += '#' + CSS.escape(n.id);
        parts.unshift(s);
        break;
      }
      const cls = [...n.classList].filter((c) => !/^(is-|has-|active|hover|visible)/.test(c)).slice(0, 2);
      if (cls.length) s += '.' + cls.map((c) => CSS.escape(c)).join('.');
      const p = n.parentElement;
      if (p) {
        const sib = [...p.children].filter((c) => c.tagName === n.tagName);
        if (sib.length > 1) s += `:nth-of-type(${sib.indexOf(n) + 1})`;
      }
      parts.unshift(s);
      n = n.parentElement;
    }
    return parts.join(' > ');
  };
  T.track = (el, reason) => {
    if (!(el instanceof Element) || T.tracked.length >= T.max) return -1;
    const existing = T.tracked.find((x) => x.el === el);
    if (existing) return existing.id;
    const id = T.tracked.length;
    const text = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    T.tracked.push({ el, id, path: cssPath(el), reason, tag: el.tagName.toLowerCase(), text });
    el.setAttribute('data-trace-id', String(id));
    T.samples.el[id] = {};
    return id;
  };
  T.trackSelector = (sel, reason = 'selector') => {
    let n = 0;
    try {
      document.querySelectorAll(sel).forEach((el) => {
        if (T.track(el, reason) >= 0) n++;
      });
    } catch (e) {}
    return n;
  };

  // ---------- auto discovery: inline style mutations (GSAP, Motion, custom JS) ----------
  const mo = new MutationObserver((list) => {
    if (!T.recording || !T.opts.auto) return;
    for (const m of list) {
      const el = m.target;
      if (el.nodeType === 1 && !T.mutated.has(el)) {
        T.mutated.add(el);
        T.track(el, 'style-mutation');
      }
    }
  });
  const startMO = () => {
    try {
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'], subtree: true });
    } catch (e) {}
  };

  // ---------- sampling ----------
  const num = (s) => {
    const v = parseFloat(s);
    return Number.isFinite(v) ? v : 0;
  };
  const decompose = (cs) => {
    const out = {};
    const tf = cs.transform;
    if (tf && tf !== 'none') {
      try {
        const m = new DOMMatrixReadOnly(tf);
        out.tx = m.m41;
        out.ty = m.m42;
        if (!m.is2D) out.tz = m.m43;
        const sx = Math.hypot(m.m11, m.m12, m.m13);
        const sy = Math.hypot(m.m21, m.m22, m.m23);
        out.sx = sx;
        out.sy = sy;
        out.rz = (Math.atan2(m.m12, m.m11) * 180) / Math.PI;
        if (!m.is2D) {
          out.ry = (Math.asin(Math.max(-1, Math.min(1, -m.m13 / (sx || 1)))) * 180) / Math.PI;
          out.rx = (Math.atan2(m.m23 / (sy || 1), m.m33) * 180) / Math.PI;
        }
      } catch (e) {}
    }
    // Individual transform properties (Tailwind 4 and others use these).
    if (cs.translate && cs.translate !== 'none') {
      const p = cs.translate.split(' ');
      out.tx = (out.tx || 0) + num(p[0]);
      out.ty = (out.ty || 0) + num(p[1] || '0');
    }
    if (cs.scale && cs.scale !== 'none') {
      const p = cs.scale.split(' ');
      out.sx = (out.sx ?? 1) * num(p[0]);
      out.sy = (out.sy ?? 1) * num(p[1] || p[0]);
    }
    if (cs.rotate && cs.rotate !== 'none') {
      const m = /(-?[\d.]+)deg/.exec(cs.rotate);
      if (m) out.rz = (out.rz || 0) + num(m[1]);
    }
    return out;
  };
  const clipNums = (s) => {
    if (!s || s === 'none') return null;
    const m = s.match(/-?[\d.]+/g);
    return m ? m.slice(0, 12).map(Number) : null;
  };
  const push = (store, key, i, v) => {
    let a = store[key];
    if (!a) {
      a = store[key] = new Array(i).fill(null);
    }
    while (a.length < i) a.push(null);
    a.push(v);
  };

  const sampleFrame = () => {
    const t = now() - T.t0;
    const i = T.samples.t.length;
    const f0 = now();
    T.samples.t.push(+t.toFixed(2));
    T.samples.scrollY.push(+(window.scrollY || document.documentElement.scrollTop || 0).toFixed(1));
    for (const tr of T.tracked) {
      const el = tr.el;
      const s = T.samples.el[tr.id];
      if (!el.isConnected) continue;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      push(s, 'x', i, +r.x.toFixed(2));
      push(s, 'y', i, +r.y.toFixed(2));
      push(s, 'w', i, +r.width.toFixed(2));
      push(s, 'h', i, +r.height.toFixed(2));
      push(s, 'opacity', i, +num(cs.opacity).toFixed(4));
      const d = decompose(cs);
      for (const k of ['tx', 'ty', 'tz', 'sx', 'sy', 'rz', 'rx', 'ry']) if (d[k] !== undefined || s[k]) push(s, k, i, d[k] !== undefined ? +d[k].toFixed(3) : null);
      const c = clipNums(cs.clipPath);
      if (c || s.clip0) c ? c.forEach((v, k) => push(s, 'clip' + k, i, v)) : null;
      if (T.opts.channels === 'full') {
        const blur = /blur\((-?[\d.]+)px\)/.exec(cs.filter || '');
        if (blur || s.blur) push(s, 'blur', i, blur ? num(blur[1]) : 0);
        const fvs = cs.fontVariationSettings;
        if (fvs && fvs !== 'normal') {
          const re = /"(\w{4})"\s+(-?[\d.]+)/g;
          let m;
          while ((m = re.exec(fvs))) push(s, 'axis_' + m[1], i, num(m[2]));
        }
        if (cs.letterSpacing && cs.letterSpacing !== 'normal' && (s.ls || num(cs.letterSpacing) !== 0)) push(s, 'ls', i, num(cs.letterSpacing));
      }
    }
    // Discover CSS transitions / CSS animations / WAAPI targets in-page (cheap, no CDP round trips).
    if (T.opts.auto && i % 3 === 0 && document.getAnimations) {
      try {
        for (const a of document.getAnimations()) {
          const tgt = a.effect && a.effect.target;
          if (tgt && !T.animSeen.has(a)) {
            T.animSeen.add(a);
            const id = T.track(tgt, 'animation');
            const tm = a.effect.getTiming ? a.effect.getTiming() : {};
            if (T.animLog.length < 800) T.animLog.push({ t: +t.toFixed(1), el: id, type: a.constructor.name, name: a.transitionProperty || a.animationName || a.id || '', duration: tm.duration, delay: tm.delay, easing: tm.easing, iterations: tm.iterations });
          }
        }
      } catch (e) {}
    }
    T.samples.frameMs.push(+(now() - f0).toFixed(2));
    T.gl.drawsPerFrame.push(T.gl.draws);
    T.gl.draws = 0;
    // GSAP: harvest live tweens each frame (cheap: only new ones).
    harvestGsap(t);
    // WebGL: snapshot uniforms touched this frame.
    for (const [name, u] of Object.entries(T.gl.uniforms)) {
      if (u.dirty) {
        u.t.push(+t.toFixed(1));
        u.v.push(u.last);
        u.dirty = false;
      }
    }
  };
  const loop = () => {
    if (!T.recording) return;
    sampleFrame();
    requestAnimationFrame(loop);
  };

  // ---------- GSAP ----------
  const desc = (targets) => {
    try {
      const arr = Array.isArray(targets) ? targets : [targets];
      return arr.slice(0, 6).map((x) => (x instanceof Element ? (T.track(x, 'gsap-target'), x.getAttribute('data-trace-id') + ':' + cssPath(x)) : typeof x)).join(' | ') + (arr.length > 6 ? ` (+${arr.length - 6})` : '');
    } catch (e) {
      return '?';
    }
  };
  const easeName = (e) => {
    if (!e) return undefined;
    if (typeof e === 'string') return e;
    if (typeof e === 'function') return e.custom ? 'CustomEase' : (e.name || 'fn');
    return String(e).slice(0, 60);
  };
  const tweenInfo = (tw, t) => {
    const v = tw.vars || {};
    const props = {};
    for (const [k, val] of Object.entries(v)) {
      if (['onComplete', 'onUpdate', 'onStart', 'callbackScope', 'scrollTrigger', 'ease', 'duration', 'delay', 'stagger', 'repeat', 'yoyo', 'id', 'overwrite', 'immediateRender', 'paused', 'data', 'onRepeat', 'onReverseComplete', 'runBackwards', 'startAt', 'parent'].includes(k)) continue;
      if (typeof val === 'number' || typeof val === 'string') props[k] = val;
    }
    const st = v.scrollTrigger;
    return {
      at: +t.toFixed(1),
      type: tw.constructor && tw.constructor.name,
      duration: typeof tw.duration === 'function' ? tw.duration() : v.duration,
      delay: typeof tw.delay === 'function' ? tw.delay() : v.delay,
      ease: easeName(v.ease),
      stagger: typeof v.stagger === 'object' ? JSON.stringify(v.stagger).slice(0, 120) : v.stagger,
      repeat: v.repeat,
      yoyo: v.yoyo,
      props,
      startAt: v.startAt ? JSON.stringify(v.startAt).slice(0, 160) : undefined,
      targets: tw.targets ? desc(tw.targets()) : undefined,
      scrollTrigger: st ? JSON.stringify({ start: st.start, end: st.end, scrub: st.scrub, pin: !!st.pin, toggleActions: st.toggleActions, trigger: st.trigger instanceof Element ? cssPath(st.trigger) : st.trigger }).slice(0, 300) : undefined,
    };
  };
  const harvestGsap = (t) => {
    const g = window.gsap;
    if (!g || !g.globalTimeline || T.gsapTweens.length > 2000) return;
    try {
      const kids = g.globalTimeline.getChildren(true, true, true);
      for (const tw of kids) {
        if (T.gsapSeen.has(tw)) continue;
        T.gsapSeen.add(tw);
        T.gsapTweens.push(tweenInfo(tw, t));
      }
    } catch (e) {}
  };
  T.scrollTriggers = () => {
    const ST = window.ScrollTrigger || (window.gsap && window.gsap.core && window.gsap.core.globals && window.gsap.core.globals().ScrollTrigger);
    if (!ST || !ST.getAll) return null;
    try {
      return ST.getAll().slice(0, 200).map((s) => ({
        trigger: s.trigger ? cssPath(s.trigger) : null,
        start: Math.round(s.start),
        end: Math.round(s.end),
        pin: s.pin ? cssPath(s.pin) : null,
        scrub: s.vars && s.vars.scrub,
        toggleActions: s.vars && s.vars.toggleActions,
        animation: s.animation ? { duration: s.animation.duration(), ease: easeName(s.animation.vars && s.animation.vars.ease) } : null,
      }));
    } catch (e) {
      return null;
    }
  };

  // ---------- Lenis ----------
  T.readLenis = () => {
    const l = window.lenis || window.__lenis || (window.Lenis && window.Lenis.instance);
    if (!l || !l.options) return document.documentElement.classList.contains('lenis') ? { present: true } : null;
    const o = l.options;
    return { lerp: o.lerp, duration: o.duration, wheelMultiplier: o.wheelMultiplier, touchMultiplier: o.touchMultiplier, smoothWheel: o.smoothWheel, syncTouch: o.syncTouch, easing: o.easing ? String(o.easing).slice(0, 120) : undefined };
  };

  // ---------- WebGL (uniform names + values, draw counts; never shader source) ----------
  const KEYWORDS = ['noise', 'fbm', 'snoise', 'cnoise', 'simplex', 'perlin', 'voronoi', 'smoothstep', 'mix(', 'texture', 'texture2D', 'sin(', 'cos(', 'fract(', 'step(', 'dot(', 'length(', 'distance(', 'atan(', 'pow(', 'exp(', 'gl_PointSize', 'gl_FragCoord', 'discard', 'dFdx', 'mod(', 'reflect(', 'refract(', 'normalize('];
  const wrapGL = (proto) => {
    if (!proto || proto.__traced) return;
    proto.__traced = true;
    const locNames = new WeakMap();
    const gul = proto.getUniformLocation;
    proto.getUniformLocation = function (prog, name) {
      const loc = gul.apply(this, arguments);
      if (loc) locNames.set(loc, name);
      return loc;
    };
    const ss = proto.shaderSource;
    proto.shaderSource = function (sh, src) {
      try {
        if (T.gl.programs.length < 40) {
          const s = String(src);
          const uniforms = [...s.matchAll(/uniform\s+\w+\s+(\w+)/g)].map((m) => m[1]).slice(0, 40);
          T.gl.programs.push({ lines: s.split('\n').length, chars: s.length, uniforms, keywords: KEYWORDS.filter((k) => s.includes(k)), fragment: /gl_FragColor|out\s+vec4/.test(s) });
        }
      } catch (e) {}
      return ss.apply(this, arguments);
    };
    const rec = (loc, val) => {
      if (!T.recording) return;
      const name = locNames.get(loc);
      if (!name) return;
      let u = T.gl.uniforms[name];
      if (!u) {
        if (Object.keys(T.gl.uniforms).length > 60) return;
        u = T.gl.uniforms[name] = { t: [], v: [], last: null, dirty: false };
      }
      if (u.t.length > 4000) return;
      u.last = val;
      u.dirty = true;
    };
    for (const fn of ['uniform1f', 'uniform1i']) {
      const o = proto[fn];
      proto[fn] = function (loc, x) {
        rec(loc, +(+x).toFixed(4));
        return o.apply(this, arguments);
      };
    }
    for (const [fn, n] of [['uniform2f', 2], ['uniform3f', 3], ['uniform4f', 4]]) {
      const o = proto[fn];
      proto[fn] = function (loc) {
        rec(loc, [...arguments].slice(1, 1 + n).map((x) => +(+x).toFixed(4)));
        return o.apply(this, arguments);
      };
    }
    for (const fn of ['uniform1fv', 'uniform2fv', 'uniform3fv', 'uniform4fv']) {
      const o = proto[fn];
      proto[fn] = function (loc, arr) {
        try {
          if (arr && arr.length <= 4) rec(loc, [...arr].map((x) => +(+x).toFixed(4)));
        } catch (e) {}
        return o.apply(this, arguments);
      };
    }
    for (const fn of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const o = proto[fn];
      if (!o) continue;
      proto[fn] = function () {
        T.gl.draws++;
        return o.apply(this, arguments);
      };
    }
  };
  try {
    const g = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type) {
      const ctx = g.apply(this, arguments);
      try {
        if (ctx && /webgl/.test(String(type))) {
          wrapGL(Object.getPrototypeOf(ctx));
          let renderer = '';
          try {
            const ext = ctx.getExtension('WEBGL_debug_renderer_info');
            renderer = ext ? ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER);
          } catch (e) {}
          if (T.gl.contexts.length < 12) T.gl.contexts.push({ type, renderer: String(renderer).slice(0, 120), canvas: cssPath(this), cssW: this.clientWidth, cssH: this.clientHeight });
          if (!this.hasAttribute('data-trace-id')) T.track(this, 'webgl-canvas');
        }
      } catch (e) {}
      return ctx;
    };
  } catch (e) {}

  // ---------- control ----------
  T.start = (opts = {}) => {
    T.opts = { ...T.opts, ...opts };
    if (opts.max) T.max = opts.max;
    T.t0 = now();
    T.recording = true;
    T.marks.push({ name: 'start', t: 0 });
    if (opts.selectors) for (const s of opts.selectors) T.trackSelector(s, 'selector');
    startMO();
    requestAnimationFrame(loop);
    return T.t0;
  };
  T.mark = (name) => {
    const t = +(now() - T.t0).toFixed(1);
    T.marks.push({ name, t });
    return t;
  };
  T.stop = () => {
    T.recording = false;
    mo.disconnect();
    for (const c of T.gl.contexts) {
      const el = document.querySelector(c.canvas);
      if (el) c.dpr = +(el.width / Math.max(1, el.clientWidth)).toFixed(2);
    }
    const uniforms = {};
    for (const [k, u] of Object.entries(T.gl.uniforms)) uniforms[k] = { t: u.t, v: u.v };
    return {
      t0Wall: performance.timeOrigin + T.t0,
      marks: T.marks,
      animations: T.animLog,
      elements: T.tracked.map(({ id, path, reason, tag, text }) => ({ id, path, reason, tag, text })),
      samples: T.samples,
      gsap: { present: !!window.gsap, version: window.gsap && window.gsap.version, tweens: T.gsapTweens, scrollTriggers: T.scrollTriggers() },
      lenis: T.readLenis(),
      webgl: { contexts: T.gl.contexts, programs: T.gl.programs, uniforms, drawsPerFrame: T.gl.drawsPerFrame },
      three: window.__THREE__ || (window.THREE && window.THREE.REVISION) || null,
      dpr: window.devicePixelRatio,
      viewport: { w: innerWidth, h: innerHeight },
      docH: document.documentElement.scrollHeight,
    };
  };
})();
