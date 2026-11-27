// Injected before any page script (context.addInitScript). Plain JS on purpose (not transformed by tsx).
// Records WebGL context creation, matchMedia queries, WAAPI animate() calls, View Transition calls and
// a few event listener counts. Nothing here changes page behaviour.
(() => {
  if (window.__rec) return;
  const S = (window.__rec = {
    gl: [],
    mq: [],
    vt: 0,
    anim: [],
    ev: { wheel: 0, wheelNonPassive: 0, mousemove: 0, pointermove: 0, touchmove: 0 },
  });
  try {
    const g = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type) {
      try {
        if (typeof type === 'string' && /webgl/.test(type) && S.gl.length < 20) S.gl.push(type);
      } catch (e) {}
      return g.apply(this, arguments);
    };
  } catch (e) {}
  try {
    const mm = window.matchMedia;
    window.matchMedia = function (q) {
      try {
        const s = String(q).slice(0, 110);
        if (S.mq.length < 40 && S.mq.indexOf(s) === -1) S.mq.push(s);
      } catch (e) {}
      return mm.apply(this, arguments);
    };
  } catch (e) {}
  try {
    const an = Element.prototype.animate;
    Element.prototype.animate = function (kf, opts) {
      try {
        if (S.anim.length < 400) {
          const o = typeof opts === 'number' ? { duration: opts } : opts || {};
          S.anim.push([
            typeof o.duration === 'number' ? o.duration : null,
            typeof o.easing === 'string' ? o.easing : null,
            typeof o.delay === 'number' ? o.delay : 0,
          ]);
        }
      } catch (e) {}
      return an.apply(this, arguments);
    };
  } catch (e) {}
  try {
    if (document.startViewTransition) {
      const svt = document.startViewTransition;
      document.startViewTransition = function () {
        S.vt++;
        return svt.apply(this, arguments);
      };
    }
  } catch (e) {}
  try {
    const add = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, fn, opts) {
      try {
        if (type === 'wheel' || type === 'mousewheel') {
          S.ev.wheel++;
          const passive = opts && typeof opts === 'object' ? opts.passive : undefined;
          if (passive === false) S.ev.wheelNonPassive++;
        } else if (type === 'mousemove') S.ev.mousemove++;
        else if (type === 'pointermove') S.ev.pointermove++;
        else if (type === 'touchmove') S.ev.touchmove++;
      } catch (e) {}
      return add.apply(this, arguments);
    };
  } catch (e) {}
})();
