/* S2 Restaurant detail · app screen. One kitchen's page, long, in the device's own scroller:
   header (name, address, neighborhood, license no., license category, Follow + follower count, chain
   link), the latest City result (status sticker + date + violations by severity), SafePlate's risk
   estimate (effect 16's motion: counter, bar and pointer ride one tween, 540 ms on
   cubic-bezier(0.60, 0.20, 0.35, 0.85); the band label crossfades with a blur at each boundary),
   "How this compares" (effect 20's beeswarm: every roster kitchen on a 0–100 axis, the city median,
   this kitchen as a ringed marker; dots spread out of the axis left → right in 40 ms groups; Boston ↔
   neighborhood re-lays the swarm on ProPublica's 965 ms curve; hover names a dot; table view), and
   the inspection history (each visit dated, violations grouped Critical / Major / Minor in plain
   language with the City's code and the inspector's note; follow-up visits marked; the spine draws
   with scroll). A compact bar slides in once the name scrolls away. Any row in S1/S3 opens its place
   here (LAB.app.open). Reduced motion: final values, no scrubbing, instant swaps. */
(function () {
  "use strict";
  const h = LAB.h;
  const RISE = 0.54, SWAP = 0.15, BLUR = 6;
  const GLIDE = 0.965, GROUP = 0.04, BIN = 4, DOT_IN = 0.45;
  let seq = 0;

  const CSS = `
.s2{padding:20px 0 64px}
.s2-crumbs{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;margin-bottom:18px}
.s2-back{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px 0 10px;margin-left:-10px;border-radius:999px;text-decoration:none;font-weight:650;font-size:14px}
.s2-back:hover{background:var(--surface)}
.s2-back .lab-icon{width:18px;height:18px;rotate:180deg}
.s2-head{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:18px 40px;align-items:end;padding-bottom:28px;border-bottom:1px solid var(--line)}
.s2-id{display:grid;gap:12px;min-width:0}
.s2-name{font-size:clamp(44px,6.2cqw,88px);line-height:.95;overflow-wrap:anywhere}
.s2-addr{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;color:var(--muted);font-size:15px}
.s2-addr .lab-icon{width:18px;height:18px;color:var(--ink)}
.s2-addr span:first-child{display:inline-flex;align-items:center;gap:6px;color:var(--ink)}
.s2-act{display:grid;justify-items:end;gap:8px}
.s2-act .app-follow{min-height:52px;padding:0 22px;font-size:15px}
.s2-fc{font-size:13.5px;color:var(--muted)}
.s2-msg{font-size:13.5px;color:var(--ink);max-width:30ch;text-align:right;min-height:1.4em}
.s2-sum{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.35fr);border-bottom:1px solid var(--line)}
.s2-sum>section{padding:28px 0 30px;min-width:0}
.s2-sum>section+section{padding-left:clamp(28px,4cqw,56px);border-left:1px solid var(--line);margin-left:clamp(28px,4cqw,56px)}
.s2-sec-t{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:4px 16px;margin-bottom:16px}
.s2-sec-t h4{font-size:14px;font-weight:700;letter-spacing:.01em}
.s2-latest{display:grid;gap:16px;justify-items:start}
.s2-latest .lab-status--lg{font-size:24px}
.s2-when{font-size:15px}
.s2-when b{font-weight:650}
.s2-sevs{list-style:none;margin:0;padding:0;display:grid;gap:2px;width:100%;max-width:340px;border-top:1px solid var(--line)}
.s2-sevs li{display:flex;align-items:center;gap:12px;min-height:40px;border-bottom:1px solid var(--line);font-size:14.5px}
.s2-sevs b{font-family:var(--font-mono);font-weight:400;font-size:18px;min-width:2ch;font-variant-numeric:tabular-nums}
.s2-sevs .app-sev{margin-left:auto}
.s2-risk{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-areas:"num badge" "bar bar" "cap cap";gap:14px 28px;align-items:end}
.s2-num{grid-area:num;margin:0;display:flex;align-items:flex-start;gap:.08em;line-height:.8;white-space:nowrap}
.s2-num b{font-size:clamp(96px,10cqw,148px);margin-left:-.05em;font-variant-numeric:tabular-nums}
.s2-num span{font-family:var(--font-mono);font-size:18px;color:var(--muted);margin-top:.4em}
.s2-badge{grid-area:badge;justify-self:start;display:grid;gap:8px;padding-bottom:10px}
.s2-blbl{position:relative;display:grid;min-height:40px}
.s2-blbl>span{grid-area:1/1;display:inline-flex;align-items:center;gap:10px;font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-stretch:var(--display-stretch);font-size:clamp(26px,2.6cqw,36px);line-height:1;white-space:nowrap;will-change:transform,opacity,filter}
.s2-dots{display:flex;gap:6px}
.s2-dots i{width:8px;height:8px;border-radius:50%;border:1.4px solid var(--line-strong)}
.s2-dots i.on{background:var(--lime);border-color:var(--lime)}
.s2-bar{grid-area:bar;position:relative;padding-bottom:34px}
.s2-track{position:relative;height:12px;border-radius:99px;background:var(--surface-2);overflow:hidden}
.s2-fill{position:absolute;inset:0;border-radius:99px;overflow:hidden}
.s2-fill i{position:absolute;inset:0;background:linear-gradient(90deg,var(--line-strong) 0%,var(--lime) 100%)}
.s2-track u{position:absolute;top:0;bottom:0;width:3px;margin-left:-1.5px;background:var(--bg);z-index:1}
.s2-ptr{position:absolute;left:0;right:0;top:19px;height:12px;pointer-events:none}
.s2-ptr svg{position:absolute;left:-7px;top:0;width:14px;height:12px;fill:var(--lime)}
.s2-ticks{position:absolute;left:0;right:0;bottom:0;height:14px}
.s2-ticks span{position:absolute;top:0;translate:-50% 0}
.s2-ticks span:first-child{translate:0 0}
.s2-ticks span:last-child{translate:-100% 0}
.s2-cap{grid-area:cap;display:grid;gap:10px;justify-items:start}
.s2-cap p{margin:0;font-size:14.5px;max-width:52ch}
.s2-cap p.s2-chg{color:var(--muted);font-size:13.5px}
.s2-how{max-width:56ch;font-size:14px;color:var(--ink);padding:14px 16px;border-radius:12px;background:var(--surface)}
.s2-how p{margin:0}
.s2-how p+p{margin-top:8px}
.s2-cmp{padding:30px 0 28px;border-bottom:1px solid var(--line)}
.s2-cmp-t{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:end;gap:14px 24px;margin-bottom:8px}
.s2-say{margin:0;font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-stretch:var(--display-stretch);font-size:clamp(24px,2.6cqw,36px);line-height:1.05;max-width:26ch;text-wrap:balance}
.s2-say mark{background:none;color:inherit;text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:6px;text-decoration-color:var(--lime)}
.s2-seg{display:inline-flex;padding:3px;gap:2px;border:1px solid var(--line-strong);border-radius:999px}
.s2-seg button{min-height:38px;padding:0 16px;border:0;border-radius:999px;background:none;color:var(--muted);font-size:14px;font-weight:650;cursor:pointer;white-space:nowrap}
.s2-seg button[aria-pressed="true"]{background:var(--surface-2);color:var(--ink)}
.s2-plot{position:relative;margin-top:10px}
.s2-plot svg{display:block;width:100%;overflow:visible}
.s2-plot .dot{fill:var(--line-strong)}
.s2-plot .dot.is-hot{fill:var(--ink)}
.s2-plot .axis{stroke:var(--line-strong);stroke-width:1}
.s2-plot .med{stroke:var(--ink);stroke-width:1}
.s2-plot text{fill:var(--muted);font-family:var(--font-mono);font-size:12px;letter-spacing:.04em}
.s2-plot text.ink{fill:var(--ink)}
.s2-plot .ring{fill:var(--bg);stroke:var(--lime);stroke-width:3}
.s2-plot .core{fill:var(--lime)}
.s2-plot .stem{stroke:var(--lime);stroke-width:1.5}
.s2-tip{position:absolute;z-index:3;left:0;top:0;padding:8px 12px;border-radius:10px;background:var(--surface-2);border:1px solid var(--line-strong);font-size:13px;line-height:1.35;pointer-events:none;white-space:nowrap;opacity:0;transform:translate(-50%,calc(-100% - 12px))}
.s2-tip b{display:block;font-weight:650}
.s2-cmp details{margin-top:6px}
.s2-cmp summary{display:inline-flex;align-items:center;min-height:44px;cursor:pointer;font-size:14px;font-weight:650;text-decoration:underline;text-underline-offset:4px}
.s2-cmp table{border-collapse:collapse;font-size:14px;margin-top:4px;min-width:min(100%,420px)}
.s2-cmp th,.s2-cmp td{text-align:left;padding:8px 18px 8px 0;border-bottom:1px solid var(--line)}
.s2-cmp th{font-weight:650}
.s2-cmp td.n{font-family:var(--font-mono);font-variant-numeric:tabular-nums}
.s2-cmp caption{text-align:left;padding-bottom:6px;color:var(--muted);font-size:13px}
.s2-lower{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,330px);gap:clamp(32px,5cqw,72px);padding-top:34px}
.s2-hist-t{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px 20px;margin-bottom:22px}
.s2-hist-t h4{font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-stretch:var(--display-stretch);font-size:clamp(28px,3cqw,40px);line-height:1}
.s2-tl{position:relative;list-style:none;margin:0;padding:0}
.s2-spine{position:absolute;left:150px;top:10px;bottom:10px;width:2px;background:var(--line)}
.s2-spine i{position:absolute;inset:0;background:var(--lime);transform-origin:50% 0}
.s2-visit{position:relative;display:grid;grid-template-columns:128px minmax(0,1fr);gap:0 46px;padding-bottom:30px}
.s2-node{position:absolute;left:144px;top:6px;width:14px;height:14px;border-radius:50%;background:var(--bg);border:2px solid var(--line-strong);transition:background-color .35s,border-color .35s}
.s2-node.is-on{background:var(--lime);border-color:var(--lime)}
.s2-date{display:grid;gap:4px;align-content:start;padding-top:2px}
.s2-date time{font-family:var(--font-mono);font-size:15px;color:var(--ink);white-space:nowrap}
.s2-vbody{display:grid;gap:14px;min-width:0}
.s2-vhead{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px}
.s2-vhead p{margin:0;font-size:14.5px;color:var(--muted)}
.s2-vhead p b{color:var(--ink);font-weight:650}
.s2-toggle{margin-left:auto}
.s2-groups{display:grid;gap:18px;padding:18px 20px 20px;border-radius:14px;background:var(--surface)}
.s2-groups[hidden]{display:none}
.s2-group h5{display:flex;align-items:center;gap:10px;font-size:13px;font-family:var(--font-mono);font-weight:400;letter-spacing:.08em;text-transform:uppercase;margin-bottom:6px}
.s2-group ul{list-style:none;margin:0;padding:0}
.s2-v{display:grid;gap:4px;padding:12px 0;border-top:1px solid var(--line)}
.s2-v:first-child{border-top:0;padding-top:4px}
.s2-v p{margin:0}
.s2-plain{font-size:15.5px;line-height:1.4;max-width:60ch}
.s2-code{font-family:var(--font-mono);font-size:12.5px;color:var(--muted)}
.s2-note{font-size:14px;color:var(--muted)}
.s2-note q{color:var(--ink)}
.s2-fixed{display:inline-flex;align-items:center;gap:6px;font-size:13.5px;font-weight:650}
.s2-fixed .lab-icon{width:16px;height:16px}
.s2-none{margin:0;font-size:14.5px;color:var(--muted)}
.s2-aside{display:grid;gap:22px;align-content:start;position:sticky;top:calc(var(--app-top) + 72px)}
.s2-box{display:grid;gap:12px;padding:20px 0 0;border-top:1px solid var(--line-strong)}
.s2-box h4{font-size:14px;font-weight:700}
.s2-box p{margin:0;font-size:14px}
.s2-key{list-style:none;margin:0;padding:0;display:grid;gap:12px}
.s2-key li{display:grid;gap:6px;justify-items:start;font-size:13.5px;color:var(--muted)}
.s2-key li>span:first-child{display:inline-flex;align-items:center;gap:8px;color:var(--ink);font-weight:650;font-size:14px}
.s2-chain a{display:inline-flex;align-items:center;gap:8px;min-height:44px;font-weight:650;text-underline-offset:4px}
.s2-chain a .lab-icon{width:18px;height:18px}
.s2-chain a[aria-disabled="true"]{color:var(--muted);text-decoration:none;cursor:default}
.s2-pin{position:fixed;z-index:25;top:var(--app-top);left:0;right:0;height:60px;display:flex;align-items:center;gap:16px;padding:0 var(--app-pad);background:var(--bg);border-bottom:1px solid var(--line);transform:translateY(-101%);visibility:hidden;transition:transform .45s var(--settle),visibility 0s linear .45s}
.s2-pin.is-on{transform:none;visibility:visible;transition:transform .45s var(--settle),visibility 0s}
.s2.is-reduced .s2-pin{transition:none}
.s2-cpt{display:flex;align-items:center;gap:8px;min-width:0;font-size:15px}
.s2-cpt .lab-status{flex:none}
@container (max-width: 359px){.s2-cpt .lab-status{display:none}}
.s2-pin b{font-weight:700;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.s2-pin .s2-pr{font-family:var(--font-mono);font-size:14px;color:var(--muted);white-space:nowrap}
.s2-pin .app-follow{margin-left:auto}
.s2.is-reduced .s2-node{transition:none}
@container (max-width: 999px){
  .s2-sum{grid-template-columns:1fr}
  .s2-sum>section+section{padding-left:0;margin-left:0;border-left:0;border-top:1px solid var(--line)}
  .s2-lower{grid-template-columns:1fr}
  .s2-aside{position:static;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}
}
@container (max-width: 699px){
  .s2{padding:12px 0 40px}
  .s2-crumbs{margin-bottom:8px}
  .s2-crumbs .lab-label{display:none}
  .s2-head{grid-template-columns:1fr;gap:16px;padding-bottom:22px}
  .s2-name{font-size:clamp(38px,12cqw,52px)}
  .s2-addr{font-size:14px}
  .s2-act{justify-items:start;grid-template-columns:auto 1fr;align-items:center;gap:6px 14px}
  .s2-act .app-follow{min-height:48px}
  .s2-msg{grid-column:1/-1;text-align:left}
  .s2-sum>section{padding:22px 0 24px}
  .s2-risk{gap:12px 18px}
  .s2-latest .lab-status--lg{font-size:19px}
  .s2-num b{font-size:clamp(84px,27cqw,112px)}
  .s2-blbl>span{font-size:24px}
  .s2-say{font-size:24px}
  .s2-cmp{padding:24px 0}
  .s2-lower{padding-top:26px}
  .s2-spine{left:6px}
  .s2-visit{grid-template-columns:1fr;gap:10px;padding:0 0 26px 30px}
  .s2-node{left:0}
  .s2-date{grid-auto-flow:column;justify-content:start;align-items:baseline;gap:10px}
  .s2-groups{padding:14px 14px 16px}
  .s2-toggle{margin-left:0}
  .s2-pin{display:none}
  .s2-aside{grid-template-columns:1fr}
}
`;

  LAB.register({
    id: "S2",
    slug: "detail",
    name: "Restaurant detail",
    category: "screen",
    idea: 3,
    url: "/r/",
    summary: "One kitchen: latest result, SafePlate's risk estimate (16's counter, bar and badge), how it compares (20's beeswarm), every visit with violations by severity in plain language, chain link, data credit. Scroll the screen; any row in S1 or S3 opens here.",
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const A = LAB.app;
      const shell = A.shell(root, ctx, { active: "search" });
      const wrap = h("div", { class: "s2" + (reduced ? " is-reduced" : "") }, h("style", null, CSS));
      shell.main.append(wrap);
      const E_SCORE = CustomEase.get("fx16-score") || CustomEase.create("fx16-score", "M0,0 C0.6,0.2 0.35,0.85 1,1");
      const E_TAB = CustomEase.get("fx20-tab") || CustomEase.create("fx20-tab", "M0,0 C0.363,0.044 0.641,0.972 1,1");

      let page = null; // per-place gsap context + observers
      function build(p) {
        if (page) page.dispose();
        const uid = "s2-" + ++seq;
        const d = A.detail(p);
        const band = A.band(p.risk);
        const latest = d.inspections[0];
        const bySev = (v) => [3, 2, 1].map((s) => ({ s, list: v.violations.filter((x) => x.severity === s) }));
        const observers = [];
        const io = (fn, opts) => { const o = new IntersectionObserver(fn, Object.assign({ root: ctx.scroller }, opts)); observers.push(o); return o; };
        ctx.setUrl("/r/" + d.licenseNo + "/" + p.name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-"));

        /* ---------- header ---------- */
        const followedAtStart = A.isFollowing(p);
        const fc = h("span", { class: "s2-fc" });
        const msg = h("p", { class: "s2-msg", role: "status" });
        const paintFc = () => {
          const n = d.followerCount - (followedAtStart ? 1 : 0) + (A.isFollowing(p) ? 1 : 0);
          fc.textContent = n + (n === 1 ? " person follows" : " people follow") + " this kitchen";
        };
        const follow = A.followButton(p, { text: true, signal: ctx.signal });
        const pinFollow = A.followButton(p, { class: "app-follow--icon", signal: ctx.signal });
        const chainHref = document.getElementById("eS5") ? "#eS5" : null;
        const name = h("h3", { class: "s2-name lab-display", id: uid + "-name" }, p.name);
        const head = h("header", { class: "s2-head" },
          h("div", { class: "s2-id" },
            h("p", { class: "lab-label" }, d.licenseCategory + " · License " + d.licenseNo + " · " + d.licenseStatus),
            name,
            h("p", { class: "s2-addr" },
              h("span", null, LAB.icon("pin"), d.address + ", Boston, MA " + d.zip),
              h("span", null, d.neighborhood + " · " + d.cuisine))),
          h("div", { class: "s2-act" }, follow, fc, msg));

        /* ---------- latest result ---------- */
        const sevRow = (s, n) => h("li", null, h("b", null, String(n)), h("span", null, A.SEVERITY[s].toLowerCase()), h("span", { class: "app-sev", "data-sev": String(s), "aria-hidden": "true" }, h("i"), h("i"), h("i")));
        const firstVisitBtn = h("button", { type: "button", class: "app-btn" }, "Read this visit", LAB.icon("arrow-right"));
        const latestSec = h("section", { class: "s2-latest-wrap", "aria-labelledby": uid + "-lt" },
          h("div", { class: "s2-sec-t" }, h("h4", { id: uid + "-lt" }, "Latest City result"), h("span", { class: "lab-label" }, A.ago(latest.date))),
          h("div", { class: "s2-latest" },
            LAB.status(latest.result, latest.date, { size: "lg" }),
            h("p", { class: "s2-when" }, "Inspected ", h("b", null, LAB.formatDate(latest.date)), latest.violations.length ? " · " + latest.violations.length + " violations" : " · no violations"),
            latest.violations.length ? h("ul", { class: "s2-sevs", "aria-label": "Violations at this visit by severity" }, bySev(latest).map((g) => sevRow(g.s, g.list.length))) : null,
            firstVisitBtn));

        /* ---------- risk estimate (16) ---------- */
        const numB = h("b", { class: "lab-display" }, "0");
        const fillIn = h("i"), fill = h("div", { class: "s2-fill" }, fillIn);
        const ptr = h("div", { class: "s2-ptr" }, h("svg:svg", { viewBox: "0 0 14 12" }, h("svg:path", { d: "M7 0 14 12H0Z" })));
        const lbl = () => h("span", null, h("span"));
        const lbls = [lbl(), lbl()];
        const dots = h("span", { class: "s2-dots" }, A.BANDS.map(() => h("i")));
        const change = A.scoreChange(p);
        const howId = uid + "-how";
        const howBtn = h("button", { type: "button", class: "app-btn app-btn--text", "aria-expanded": "false", "aria-controls": howId }, LAB.icon("info"), "How we estimate it");
        const how = h("div", { class: "s2-how", id: howId, hidden: true },
          h("p", null, "We weigh every City inspection from the last 24 months. Recent visits count most, and critical violations count more than minor ones."),
          h("p", null, "It's our reading of the City's data, not a City grade. Kitchens with too few recent visits show no estimate."));
        howBtn.addEventListener("click", () => { const open = how.hidden; how.hidden = !open; howBtn.setAttribute("aria-expanded", String(open)); });
        const riskSec = h("section", { "aria-labelledby": uid + "-rk" },
          h("div", { class: "s2-sec-t" }, h("h4", { id: uid + "-rk" }, "Risk estimate"), h("span", { class: "lab-label" }, "0–100 · lower is better")),
          h("p", { class: "sr-only" }, "SafePlate's risk estimate: " + p.risk + " out of 100, " + band.word.toLowerCase() + "."),
          h("div", { class: "s2-risk", "aria-hidden": "true" },
            h("p", { class: "s2-num" }, numB, h("span", null, "/100")),
            h("div", { class: "s2-badge" }, h("span", { class: "s2-blbl" }, lbls), dots),
            h("div", { class: "s2-bar" },
              h("div", { class: "s2-track" }, fill, A.BANDS.slice(1).map((b) => h("u", { style: { left: b.from + "%" } }))), ptr,
              h("div", { class: "s2-ticks lab-label" }, [0, 20, 40, 60, 80, 100].map((v) => h("span", { style: { left: v + "%" } }, String(v)))))),
          h("div", { class: "s2-cap" },
            h("p", null, "SafePlate's estimate, built from recent inspections."),
            change ? h("p", { class: "s2-chg" }, "Up from " + change.from + " on " + LAB.formatDate(change.at) + ": an older visit left the 24-month window.") : null,
            howBtn, how));

        /* ---------- how this compares (20) ---------- */
        const ALL = A.places();
        const scopes = [{ id: "city", label: "Boston", list: ALL }, { id: "hood", label: d.neighborhood, list: ALL.filter((x) => x.neighborhood === p.neighborhood) }];
        const median = (arr) => { const s = arr.map((x) => x.risk).sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
        const shareBelow = (arr) => Math.round((arr.filter((x) => x !== p && x.risk < p.risk).length / Math.max(1, arr.length - 1)) * 100);
        let scope = 0;
        const say = h("p", { class: "s2-say" });
        const segBtns = scopes.map((s, i) => h("button", { type: "button", "aria-pressed": String(i === 0), onclick: () => setScope(i, true) }, s.label));
        const svg = h("svg:svg", { role: "img" });
        const tip = h("div", { class: "s2-tip", "aria-hidden": "true" });
        const tbody = h("tbody");
        const caption = h("caption");
        const cmpSec = h("section", { class: "s2-cmp", "aria-labelledby": uid + "-cmp" },
          h("div", { class: "s2-sec-t" }, h("h4", { id: uid + "-cmp" }, "How this compares"), h("span", { class: "lab-label" }, "Each dot is one kitchen · as of " + LAB.copy.asOf)),
          h("div", { class: "s2-cmp-t" }, say, h("div", { class: "s2-seg", role: "group", "aria-label": "Compare with" }, segBtns)),
          h("div", { class: "s2-plot" }, svg, tip),
          h("details", null, h("summary", null, "Show as a table"),
            h("table", null, caption, h("thead", null, h("tr", null, h("th", { scope: "col" }, "Risk band"), h("th", { scope: "col" }, "Kitchens"))), tbody)));

        /* ---------- inspection history ---------- */
        const spineFill = h("i");
        const visits = d.inspections.map((v, i) => {
          const gid = uid + "-v" + i;
          const prev = d.inspections[i + 1];
          const followUp = prev && prev.result === "fail" && (A.parse(v.date) - A.parse(prev.date)) / 86400000 <= 30;
          const groups = v.violations.length ? h("div", { class: "s2-groups", id: gid, hidden: i > 0 },
            bySev(v).filter((g) => g.list.length).map((g) => h("section", { class: "s2-group", "aria-label": A.SEVERITY[g.s] + " violations" },
              h("h5", null, h("span", { class: "app-sev", "data-sev": String(g.s), "aria-hidden": "true" }, h("i"), h("i"), h("i")), A.SEVERITY[g.s] + " · " + g.list.length),
              h("ul", null, g.list.map((x) => h("li", { class: "s2-v" },
                h("p", { class: "s2-plain" }, x.plain),
                h("p", { class: "s2-code" }, x.code + " · " + x.description),
                x.comments ? h("p", { class: "s2-note" }, "Inspector's note: ", h("q", null, x.comments)) : null,
                x.status === "Corrected" ? h("span", { class: "s2-fixed" }, LAB.icon("check"), "Corrected during the visit") : null)))))) : null;
          const toggle = groups ? h("button", { type: "button", class: "app-btn s2-toggle", "aria-expanded": String(i === 0), "aria-controls": gid }) : null;
          const paintToggle = () => { const open = !groups.hidden; toggle.setAttribute("aria-expanded", String(open)); toggle.replaceChildren(LAB.icon(open ? "minus" : "plus"), open ? "Hide violations" : "Show " + v.violations.length + (v.violations.length === 1 ? " violation" : " violations")); };
          if (toggle) {
            paintToggle();
            toggle.addEventListener("click", () => {
              groups.hidden = !groups.hidden;
              paintToggle();
              if (!groups.hidden && !reduced) ctx.add(() => gsap.fromTo(groups, { opacity: 0, y: -6 }, { opacity: 1, y: 0, duration: 0.4, ease: "fx-settle-s2" }));
            });
          }
          const crit = v.violations.filter((x) => x.severity === 3).length;
          const node = h("span", { class: "s2-node", "aria-hidden": "true" });
          const li = h("li", { class: "s2-visit", tabindex: "-1", "aria-labelledby": gid + "-t" },
            node,
            h("div", { class: "s2-date" },
              h("time", { datetime: v.date, id: gid + "-t" }, LAB.formatDate(v.date)),
              i === 0 ? h("span", { class: "lab-label" }, "Latest visit") : followUp ? h("span", { class: "lab-label" }, "Follow-up, " + Math.round((A.parse(v.date) - A.parse(prev.date)) / 86400000) + " days later") : null),
            h("div", { class: "s2-vbody" },
              h("div", { class: "s2-vhead" },
                LAB.status(v.result, v.date),
                h("p", null, v.violations.length ? h("b", null, v.violations.length + (v.violations.length === 1 ? " violation" : " violations")) : h("b", null, "No violations"), v.violations.length ? (crit ? " · " + crit + " critical" : " · none critical") : " recorded"),
                toggle),
              groups));
          return { li, node };
        });
        const years = A.parse(d.inspections[d.inspections.length - 1].date).getFullYear();
        const histSec = h("section", { class: "s2-hist", "aria-labelledby": uid + "-hist" },
          h("div", { class: "s2-hist-t" }, h("h4", { id: uid + "-hist" }, "Inspection history"), h("span", { class: "lab-label" }, d.inspections.length + " visits since " + years + " · newest first")),
          h("ol", { class: "s2-tl" }, h("span", { class: "s2-spine", "aria-hidden": "true" }, spineFill), visits.map((v) => v.li)));

        /* ---------- aside: reading the results, chain, data ---------- */
        const keyItem = (kind, line) => h("li", null, h("span", null, LAB.icon(kind), A.RESULT_LABEL[kind]), h("span", null, line));
        const sevItem = (s, line) => h("li", null, h("span", null, h("span", { class: "app-sev", "data-sev": String(s), "aria-hidden": "true" }, h("i"), h("i"), h("i")), A.SEVERITY[s]), h("span", null, line));
        const aside = h("aside", { class: "s2-aside", "aria-label": "About this page" },
          d.chain ? h("div", { class: "s2-box s2-chain" }, h("h4", null, "Part of a chain"),
            h("p", null, p.name + " has " + d.chain.locationCount + " locations in Boston. Each has its own license and inspections."),
            h("a", { href: chainHref, "aria-disabled": chainHref ? null : "true", title: chainHref ? null : "Chain comparison is screen S5 (not built yet)" }, "Compare all " + d.chain.locationCount + " locations", LAB.icon("arrow-right"))) : null,
          h("div", { class: "s2-box" }, h("h4", null, "Reading a result"),
            h("ul", { class: "s2-key" },
              keyItem("pass", "The kitchen met the food code at this visit."),
              keyItem("conditional", "Violations to fix by a set date; the City checks again."),
              keyItem("fail", "Serious violations; the City requires a follow-up visit."))),
          h("div", { class: "s2-box" }, h("h4", null, "Violation severity"),
            h("ul", { class: "s2-key" },
              sevItem(3, "Can make people sick directly, like food at the wrong temperature."),
              sevItem(2, "Can lead to a critical problem if it isn't fixed."),
              sevItem(1, "Upkeep and paperwork."))),
          h("div", { class: "s2-box" }, h("h4", null, "Where this comes from"),
            h("p", null, "Food Establishment Inspections and Active Food Establishment Licenses. We show the City's records as published; we never edit them."),
            h("p", { class: "app-credit" }, LAB.copy.credit + " As of " + LAB.copy.asOf + ".")));

        /* ---------- compact bar ---------- */
        const pin = h("div", { class: "s2-pin", role: "region", "aria-label": "Summary", "aria-hidden": "true" }, h("b", null, p.name), LAB.status(p.result, p.inspected, { size: "sm" }), h("span", { class: "s2-pr" }, "Risk " + p.risk + " · " + band.word), pinFollow);
        pin.inert = true;

        const back = LAB.icon("arrow-right");
        const content = h("div", { class: "s2-page" },
          h("nav", { class: "s2-crumbs", "aria-label": "Breadcrumb" },
            h("a", { class: "s2-back", href: "#eS1" }, back, "Search results"),
            h("span", { class: "lab-label" }, "Search / " + d.neighborhood + " / " + p.name)),
          head,
          h("div", { class: "s2-sum" }, latestSec, riskSec),
          cmpSec,
          h("div", { class: "s2-lower" }, histSec, aside),
          pin);
        wrap.replaceChildren(wrap.firstChild, content);

        /* ---------- behaviour ---------- */
        const g = gsap.context(() => {});
        const add = (fn) => { let out; g.add(() => { out = fn(); }); return out; };

        // follow feedback
        paintFc();
        const offF = A.on("follows", (e) => { if (e && e.id && e.id !== p.id) return; paintFc(); msg.textContent = A.isFollowing(p) ? "Following. We'll tell you when a new result comes in." : "Unfollowed " + p.name + "."; });

        // read this visit → scroll the device to the first visit (never the lab page)
        firstVisitBtn.addEventListener("click", () => {
          const t = visits[0].li;
          const y = t.getBoundingClientRect().top - ctx.scroller.getBoundingClientRect().top + ctx.scroller.scrollTop - (shell.top.offsetHeight + 24);
          if (reduced) ctx.scroller.scrollTop = y; else ctx.scroller.scrollTo({ top: y, behavior: "smooth" });
          t.focus({ preventScroll: true });
        });

        // risk: one tween drives the counter, bar and pointer; the badge label crossfades at band boundaries
        const st = { v: 0 };
        let shown = -1, front = 0, lastN = -1;
        function fillLabel(el, b) { el.firstChild.textContent = A.BANDS[b].word; }
        function setBand(b, animate) {
          shown = b;
          const prev = lbls[front], next = lbls[1 - front];
          front = 1 - front;
          fillLabel(next, b);
          Array.from(dots.children).forEach((x, i) => x.classList.toggle("on", i <= b));
          if (!animate) { gsap.set(prev, { autoAlpha: 0 }); gsap.set(next, { autoAlpha: 1, filter: "blur(0px)", scale: 1 }); return; }
          add(() => {
            gsap.to(prev, { autoAlpha: 0, filter: "blur(" + BLUR + "px)", scale: 0.95, duration: SWAP, ease: "power1.in", overwrite: true });
            gsap.fromTo(next, { autoAlpha: 0, filter: "blur(" + BLUR + "px)", scale: 1.05 }, { autoAlpha: 1, filter: "blur(0px)", scale: 1, duration: SWAP, delay: SWAP * 0.3, ease: "power1.out", overwrite: true });
          });
        }
        function renderRisk() {
          const v = st.v, n = Math.round(v);
          if (n !== lastN) { numB.textContent = String(n); lastN = n; }
          fill.style.transform = "translate3d(" + (v - 100).toFixed(3) + "%,0,0)";
          fillIn.style.transform = "translate3d(" + (100 - v).toFixed(3) + "%,0,0)";
          ptr.style.transform = "translate3d(" + v.toFixed(3) + "%,0,0)";
          const b = A.BANDS.indexOf(A.band(n));
          if (b !== shown) setBand(b, !reduced && shown !== -1);
        }
        renderRisk();
        if (reduced) { st.v = p.risk; renderRisk(); } else {
          let revealed = false;
          io((en) => {
            if (revealed || !en.some((e) => e.isIntersecting)) return;
            revealed = true;
            add(() => gsap.to(st, { v: p.risk, duration: RISE * Math.max(1, p.risk / 60), delay: 0.3, ease: E_SCORE, onUpdate: renderRisk }));
          }, { threshold: 0.4 }).observe(riskSec);
        }

        // beeswarm
        let W = 0, R = 3, layout = null, dotEls = [], focusG = null, medG = null, shownOnce = false;
        const PADX = 14;
        function swarm(list, width, r) {
          const x = (s) => PADX + (s / 100) * (width - 2 * PADX);
          const pts = list.map((q) => ({ q, x: x(q.risk), y: 0 })).sort((a, b) => a.x - b.x || a.q.name.localeCompare(b.q.name));
          const placed = [], gap = r * 2 + 1.2;
          for (const pt of pts) {
            if (pt.q === p) { pt.y = 0; continue; }
            let best = null;
            for (let k = 0; k < 60 && best == null; k++) {
              for (const sign of k ? [1, -1] : [1]) {
                const y = sign * k * (gap * 0.5);
                if (!placed.some((o) => Math.abs(o.x - pt.x) < gap && Math.hypot(o.x - pt.x, o.y - y) < gap)) { best = y; break; }
              }
            }
            pt.y = best || 0;
            placed.push(pt);
          }
          return { pts, x, ext: Math.max(10, ...placed.map((o) => Math.abs(o.y))) };
        }
        function draw(animateIn) {
          W = svg.parentElement.clientWidth;
          if (!W) return;
          const narrow = W < 600;
          R = narrow ? 2.3 : 3.1;
          const lays = scopes.map((s) => swarm(s.list, W, R));
          const ext = Math.max(...lays.map((l) => l.ext));
          const top = 54, H = top + ext * 2 + R * 2 + 46;
          const mid = top + ext + R;
          layout = { lays, mid, H };
          svg.setAttribute("viewBox", "0 0 " + W + " " + H);
          svg.setAttribute("height", String(H));
          const X = lays[0].x;
          const axisY = H - 26;
          const nodes = [];
          nodes.push(h("svg:line", { class: "axis", x1: String(PADX), x2: String(W - PADX), y1: String(axisY), y2: String(axisY) }));
          [0, 20, 40, 60, 80, 100].forEach((t) => {
            nodes.push(h("svg:line", { class: "axis", x1: String(X(t)), x2: String(X(t)), y1: String(axisY), y2: String(axisY + 5) }));
            nodes.push(h("svg:text", { x: String(X(t)), y: String(axisY + 20), "text-anchor": t === 0 ? "start" : t === 100 ? "end" : "middle" }, String(t)));
          });
          medG = h("svg:g", { class: "medg" });
          medG.append(h("svg:line", { class: "med", x1: "0", x2: "0", y1: String(top - 6), y2: String(axisY) }), h("svg:text", { class: "medt", x: "6", y: String(top - 2) }, ""));
          nodes.push(medG);
          dotEls = lays[0].pts.filter((pt) => pt.q !== p).map((pt) => {
            const c = h("svg:circle", { class: "dot", r: String(R), cx: "0", cy: "0" });
            c.__q = pt.q;
            return c;
          });
          nodes.push(h("svg:g", { class: "dots" }, dotEls));
          const fx = X(p.risk);
          focusG = h("svg:g", { class: "focus" },
            h("svg:line", { class: "stem", x1: "0", x2: "0", y1: String(-mid + top - 30), y2: String(-R * 3) }),
            h("svg:circle", { class: "ring", r: String(R * 3), cx: "0", cy: "0" }),
            h("svg:circle", { class: "core", r: String(R * 1.2), cx: "0", cy: "0" }),
            h("svg:text", { class: "ink", x: "0", y: String(-mid + top - 38), "text-anchor": fx > W - 140 ? "end" : fx < 140 ? "start" : "middle" }, p.name + " · " + p.risk));
          gsap.set(focusG, { x: fx, y: mid });
          nodes.push(focusG);
          svg.replaceChildren(...nodes);
          place(false, animateIn);
        }
        function place(animate, enter) {
          if (!layout) return;
          const lay = layout.lays[scope], s = scopes[scope];
          const posBy = new Map(lay.pts.map((pt) => [pt.q, pt]));
          const med = median(s.list);
          const mx = lay.x(med);
          medG.querySelector("text").textContent = (scope ? d.neighborhood : "Boston") + " median " + med;
          medG.querySelector("text").setAttribute("text-anchor", mx > W - 180 ? "end" : "start");
          medG.querySelector("text").setAttribute("x", mx > W - 180 ? "-6" : "6");
          const groups = new Map();
          dotEls.forEach((c) => {
            const pt = posBy.get(c.__q);
            const to = pt ? { x: pt.x, y: layout.mid + pt.y, opacity: 1 } : { x: lay.x(c.__q.risk), y: layout.mid, opacity: 0 };
            if (enter && !reduced) {
              const gi = Math.floor(c.__q.risk / BIN);
              gsap.set(c, { x: to.x, y: layout.mid, opacity: 0, scale: 0.4, transformOrigin: "50% 50%" });
              if (!groups.has(gi)) groups.set(gi, []);
              groups.get(gi).push([c, to]);
            } else if (animate && !reduced) {
              add(() => gsap.to(c, { x: to.x, y: to.y, opacity: to.opacity, scale: 1, duration: GLIDE, ease: E_TAB, overwrite: true }));
            } else gsap.set(c, { x: to.x, y: to.y, opacity: to.opacity, scale: 1 });
          });
          if (enter && !reduced) {
            add(() => groups.forEach((list, gi) => list.forEach(([c, to]) => gsap.to(c, { y: to.y, opacity: to.opacity, scale: 1, duration: DOT_IN, delay: gi * GROUP, ease: "power3.out" }))));
            add(() => gsap.fromTo(focusG, { opacity: 0 }, { opacity: 1, duration: 0.4, delay: 0.25 }));
          }
          if (animate && !reduced) add(() => gsap.to(medG, { x: mx, duration: GLIDE, ease: E_TAB, overwrite: true }));
          else gsap.set(medG, { x: mx });
          // words + table follow the scope
          const below = shareBelow(s.list);
          const where = scope ? d.neighborhood + " kitchens" : "Boston kitchens";
          say.replaceChildren("Higher than ", h("mark", null, below + "%"), " of " + where + ". Median " + med + ".");
          if (p.risk <= med) say.replaceChildren("Lower than or equal to ", h("mark", null, (100 - below) + "%"), " of " + where + ". Median " + med + ".");
          svg.setAttribute("aria-label", "Beeswarm of risk estimates for " + s.list.length + " " + where + ". " + p.name + " is at " + p.risk + "; the median is " + med + ".");
          caption.textContent = s.list.length + " " + where + " by risk band. " + p.name + ": " + p.risk + " (" + band.word + ").";
          tbody.replaceChildren(...A.BANDS.map((b) => h("tr", null, h("th", { scope: "row" }, b.word + " (" + b.from + "–" + b.to + ")" + (b === band ? " · this kitchen" : "")), h("td", { class: "n" }, String(s.list.filter((x) => x.risk >= b.from && x.risk <= b.to).length)))));
        }
        function setScope(i, animate) {
          scope = i;
          segBtns.forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
          place(animate, false);
        }
        draw(false);
        dotEls.forEach((c) => gsap.set(c, { opacity: reduced ? 1 : 0 }));
        if (!reduced) {
          io((en) => { if (!shownOnce && en.some((e) => e.isIntersecting)) { shownOnce = true; place(false, true); } }, { threshold: 0.3 }).observe(cmpSec);
        } else { shownOnce = true; place(false, false); }
        const ro = new ResizeObserver(() => { if (Math.abs(svg.parentElement.clientWidth - W) > 2) { draw(false); if (!shownOnce) dotEls.forEach((c) => gsap.set(c, { opacity: 0 })); } });
        ro.observe(svg.parentElement);
        // hover names the nearest dot
        let hot = null;
        const plot = svg.parentElement;
        const onMove = (e) => {
          const r = svg.getBoundingClientRect(), k = W / r.width;
          const mx = (e.clientX - r.left) * k, my = (e.clientY - r.top) * k;
          let best = null, bd = 12 * k;
          dotEls.forEach((c) => { if (+gsap.getProperty(c, "opacity") < 0.5) return; const dx = gsap.getProperty(c, "x") - mx, dy = gsap.getProperty(c, "y") - my, dd = Math.hypot(dx, dy); if (dd < bd) { bd = dd; best = c; } });
          if (hot && hot !== best) hot.classList.remove("is-hot");
          hot = best;
          if (!best) { tip.style.opacity = "0"; return; }
          best.classList.add("is-hot");
          const q = best.__q;
          tip.replaceChildren(h("b", null, q.name), q.neighborhood + " · risk " + q.risk + " · " + A.band(q.risk).word.toLowerCase());
          tip.style.left = (gsap.getProperty(best, "x") / k) + "px";
          tip.style.top = (gsap.getProperty(best, "y") / k) + "px";
          tip.style.opacity = "1";
        };
        const onLeave = () => { tip.style.opacity = "0"; if (hot) hot.classList.remove("is-hot"); hot = null; };
        plot.addEventListener("pointermove", onMove);
        plot.addEventListener("pointerleave", onLeave);

        // timeline: the spine draws with the device scroll; each visit's node lights as it passes
        if (reduced) { visits.forEach((v) => v.node.classList.add("is-on")); }
        else {
          add(() => {
            gsap.fromTo(spineFill, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: histSec.querySelector(".s2-tl"), scroller: ctx.scroller, start: "top 80%", end: "bottom 92%", scrub: true } });
            visits.forEach((v) => ScrollTrigger.create({ trigger: v.li, scroller: ctx.scroller, start: "top 88%", toggleClass: { targets: v.node, className: "is-on" } }));
          });
        }

        // compact bar once the name scrolls under the top bar (phone: the name moves into the top bar)
        const compact = h("span", { class: "s2-cpt" }, h("span", { style: { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, p.name), LAB.status(p.result, p.inspected, { size: "sm" }));
        io((en) => {
          const gone = en.some((e) => !e.isIntersecting && e.boundingClientRect.top < (e.rootBounds ? e.rootBounds.top + 80 : 80));
          pin.classList.toggle("is-on", gone);
          pin.inert = !gone;
          if (gone) pin.removeAttribute("aria-hidden"); else pin.setAttribute("aria-hidden", "true");
          shell.setCompact(gone ? compact : null);
        }, { threshold: 0, rootMargin: "-64px 0px 0px 0px" }).observe(name);

        page = {
          dispose() {
            observers.forEach((o) => o.disconnect());
            ro.disconnect();
            offF();
            plot.removeEventListener("pointermove", onMove);
            plot.removeEventListener("pointerleave", onLeave);
            g.revert();
            shell.setCompact(null);
          },
        };
      }

      build(A.current);
      A.on("open", () => { build(A.current); ctx.scroller.scrollTop = 0; }, ctx.signal);
      if (!CustomEase.get("fx-settle-s2")) CustomEase.create("fx-settle-s2", "M0,0 C0.19,1 0.22,1 1,1");
      return { destroy() { if (page) page.dispose(); } };
    },
  });
})();
