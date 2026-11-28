/* QA fixture: loaded only with index.html?fixture=1 (qa/shoot.mjs --fixture). Not an effect for
   Rafay; it exercises the shell: sticky scroll scene + ctx.scrub, async mount with three.js and a
   data-URI texture, LAB.status, and a device frame with fixed chrome (nav + toast). */
(function () {
  const h = LAB.h;

  LAB.register({
    id: "00",
    slug: "fixture-scroll",
    name: "Fixture: scroll, WebGL, sticker",
    category: "scroll",
    idea: 4,
    inspiredBy: { site: "QA fixture", designer: "design-lab", effect: "sticky screen; scrubbed bar, counter and a three.js plane", measured: "n/a" },
    scroll: true,
    frame: "page",
    height: 2.5,
    webgl: true,
    async mount(root, ctx) {
      const canvas = h("canvas", { "aria-hidden": "true", style: { position: "absolute", inset: "0", width: "100%", height: "100%" } });
      const num = h("span", { class: "lab-display", style: { fontSize: "clamp(5rem, 16vw, 13rem)", color: "var(--lime)" } }, "0");
      const fill = h("div", { style: { height: "100%", background: "var(--lime)", transformOrigin: "0 50%" } });
      const head = h("div", { style: { display: "grid", gap: "14px" } },
        h("p", { class: "lab-label" }, "Idea 4 · " + LAB.copy.ideas[4].name),
        h("h3", { class: "lab-display", style: { fontSize: "clamp(2rem, 5vw, 4.5rem)" } }, LAB.copy.ideas[4].headline));
      const screen = h("div", { style: { position: "sticky", top: "0", height: "var(--stage-h)", overflow: "hidden" } },
        canvas,
        h("div", { style: { position: "relative", height: "100%", display: "grid", alignContent: "center", gap: "28px", padding: "0 var(--gutter)" } },
          head,
          h("div", { style: { display: "flex", alignItems: "baseline", gap: "20px", flexWrap: "wrap" } }, num, h("span", { class: "lab-label" }, "risk estimate · 0–100 · lower is better")),
          h("div", { style: { height: "10px", maxWidth: "640px", background: "var(--surface-2)", borderRadius: "99px", overflow: "hidden" } }, fill),
          h("div", null, LAB.status("conditional", "2026-10-03"))));
      root.append(screen);

      let renderer = null, render = () => {};
      const counter = { v: 0 };
      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" }, onUpdate: () => { num.textContent = String(Math.round(counter.v)); render(tl.progress()); } })
        .fromTo(head, { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.3 }, 0)
        .fromTo(fill, { scaleX: 0 }, { scaleX: 1, duration: 1 }, 0)
        .to(counter, { v: 72, duration: 1 }, 0);
      ctx.scrub(tl);

      const THREE = await LAB.three;
      const img = await LAB.media.texture("basil-leaves", 480);
      if (ctx.signal.aborted) return { destroy() {} };
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
      renderer.setPixelRatio(Math.min(devicePixelRatio, ctx.mode === "preview" ? 1 : 1.5));
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.22 });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), mat);
      mesh.position.x = 0.45;
      scene.add(mesh);
      render = (p) => { mesh.scale.setScalar(0.7 + 0.5 * (p || 0)); mesh.rotation.z = (p || 0) * 0.2; renderer.render(scene, camera); };
      const resize = () => { renderer.setSize(screen.clientWidth, screen.clientHeight, false); camera.left = -screen.clientWidth / screen.clientHeight; camera.right = -camera.left; camera.updateProjectionMatrix(); render(tl.progress()); };
      const ro = new ResizeObserver(resize);
      ro.observe(screen);
      resize();
      return {
        progress: (p) => tl.progress(p),
        destroy() {
          ro.disconnect();
          tex.dispose(); mat.dispose(); mesh.geometry.dispose();
          renderer.dispose(); renderer.forceContextLoss();
        },
      };
    },
  });

  LAB.register({
    id: "99",
    slug: "fixture-device",
    name: "Fixture: device frame, fixed chrome",
    category: "nav",
    idea: 5,
    inspiredBy: { site: "QA fixture", designer: "design-lab", effect: "fixed nav + toast inside the device screen", measured: "n/a" },
    scroll: false,
    frame: "device",
    height: 2.2,
    mount(root, ctx) {
      const nav = h("header", { style: { position: "fixed", top: "0", left: "0", right: "0", zIndex: "2", height: "60px", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", background: "var(--surface)", borderBottom: "1px solid var(--line)" } },
        h("span", { class: "lab-display", style: { fontSize: "22px" } }, "SafePlate"),
        h("button", { type: "button", class: "btn btn--icon", "aria-label": "Menu" }, LAB.icon("menu")));
      const rows = LAB.mock.places(9, 3).map((p) => h("li", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap", padding: "18px 0", borderBottom: "1px solid var(--line)" } },
        h("div", null, h("strong", null, p.name), h("div", { class: "lab-label" }, p.neighborhood)),
        LAB.status(p.result, p.inspected, { size: "sm" })));
      const list = h("div", { style: { padding: "84px 20px 40px" } },
        h("h3", { class: "lab-display", style: { fontSize: "clamp(1.8rem, 6cqw, 3.2rem)", marginBottom: "12px" } }, LAB.copy.ideas[5].headline),
        h("ul", { style: { listStyle: "none", padding: "0", margin: "0" } }, rows));
      const toast = h("div", { role: "status", style: { position: "fixed", right: "16px", bottom: "16px", zIndex: "3", maxWidth: "calc(100% - 32px)", display: "flex", gap: "12px", alignItems: "center", padding: "14px 16px", borderRadius: "14px", background: "var(--surface-2)", border: "1px solid var(--line-strong)" } },
        LAB.icon("bell", { size: 22 }),
        h("div", { style: { display: "grid", gap: "6px" } }, h("strong", null, "New result for Harbor Pho"), LAB.status("conditional", "2026-11-20", { size: "sm" })));
      root.append(nav, list, toast);
      const tl = gsap.timeline({ paused: true })
        .fromTo(toast, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "back.out(1.6)" })
        .to(toast, { autoAlpha: 0, y: 24, duration: 0.3, ease: "power2.in" }, "+=2.2");
      if (ctx.reducedMotion) gsap.set(toast, { autoAlpha: 1, y: 0 });
      else if (ctx.mode === "full") gsap.delayedCall(0.6, () => tl.play(0));
      return {
        play: () => tl.repeat(-1).repeatDelay(0.6).play(0),
        replay: () => tl.repeat(0).play(0),
        destroy() {},
      };
    },
  });
})();
