/* S3 Following + alerts · app screen. An alerts inbox grouped by day (new City result for a place you
   follow, or SafePlate's risk estimate moving; unread = dot + bold + "Unread" for screen readers,
   relative time, mark one or all as read, the place links to its detail screen S2), the places you
   follow (dated status sticker, last inspected, risk, unfollow with an 8 s undo), and alert settings
   (email on a fail / on any change / never, weekly summary). Desktop: inbox beside follows + settings;
   phones: three tabs. Signature moment: a new alert arrives while you look. Effect 18's toast springs
   in (scale 0.5 → 1, ζ ≈ 0.58, ω ≈ 38 rad/s), counts down 8 s with a progress line (pauses on hover
   or focus), and the inbox makes room: the row lands in Today while every older row glides down on
   the Vitra curve (1000 ms, cubic-bezier(0.42, 0, 0.21, 1)); the bell's count pops. States: inbox,
   no follows (a new account). Reduced motion: the alert is already in, the toast rests without a timer. */
(function () {
  "use strict";
  const h = LAB.h;
  const MOVE = 1.0, SETTLE = 0.6, TOAST = 8, UNDO = 8;
  let seq = 0;

  /* analytic damped spring (mass 1) → a GSAP ease over its settle time (as in 18) */
  function spring(k, c) {
    const w = Math.sqrt(k), z = c / (2 * w), r = Math.sqrt(1 - z * z), wd = w * r;
    const dur = Math.log(1000 / r) / (z * w);
    return { dur, ease: (p) => (p >= 1 ? 1 : 1 - Math.exp(-z * w * p * dur) * (Math.cos(wd * p * dur) + (z / r) * Math.sin(wd * p * dur))) };
  }
  const ENTER = spring(1480, 45);

  const CSS = `
.s3{padding:28px 0 64px}
.s3-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px 32px;padding-bottom:26px;border-bottom:1px solid var(--line)}
.s3-head>div{display:grid;gap:10px}
.s3-title{font-size:clamp(44px,6cqw,84px);line-height:.95}
.s3-line{margin:0;color:var(--muted);font-size:15.5px;max-width:48ch;text-wrap:balance}
.s3-tabs{display:none}
.s3-grid{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);grid-template-areas:"alerts follows" "alerts settings";gap:0 clamp(32px,4.4cqw,64px);align-items:start}
.s3-panel{min-width:0;padding-top:26px}
.s3-panel[data-panel="alerts"]{grid-area:alerts}
.s3-panel[data-panel="follows"]{grid-area:follows}
.s3-panel[data-panel="settings"]{grid-area:settings;margin-top:34px;border-top:1px solid var(--line)}
.s3-ph{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;min-height:44px;margin-bottom:10px}
.s3-ph h4{font-size:20px;font-weight:700}
.s3-ph .lab-label{color:var(--ink)}
.s3-ph .app-btn--text{margin-left:auto}
.s3-day{padding-top:10px}
.s3-day h5{padding:10px 0 8px;border-bottom:1px solid var(--line-strong)}
.s3-list{list-style:none;margin:0;padding:0}
.s3-alert{position:relative;display:grid;grid-template-columns:14px 40px minmax(0,1fr) auto;gap:4px 14px;align-items:start;padding:18px 0 18px;border-bottom:1px solid var(--line);will-change:transform}
.s3-u{width:10px;height:10px;margin-top:15px;border-radius:50%;background:var(--lime)}
.s3-alert:not(.is-unread) .s3-u{background:none;border:1.5px solid var(--line)}
.s3-ic{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;border:1px solid var(--line-strong)}
.s3-alert.is-unread .s3-ic{background:var(--lime);border-color:var(--lime);color:var(--on-lime)}
.s3-ic .lab-icon{width:19px;height:19px}
.s3-ab{display:grid;gap:8px;min-width:0}
.s3-at{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;margin:0;font-size:14px;color:var(--muted)}
.s3-at b{color:var(--ink);font-weight:500}
.s3-alert.is-unread .s3-at b{font-weight:750}
.s3-at time{font-family:var(--font-mono);font-size:12.5px}
.s3-place{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;margin:0}
.s3-place a{font-size:18px;font-weight:700;text-decoration:none;text-underline-offset:4px}
.s3-place a:hover{text-decoration:underline}
.s3-place span{font-size:13.5px;color:var(--muted)}
.s3-res{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;font-size:14px}
.s3-prev{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0;font-size:13.5px;color:var(--muted)}
.s3-prev .lab-icon{width:15px;height:15px;color:var(--ink)}
.s3-move{display:grid;grid-template-columns:auto minmax(0,180px);align-items:center;gap:10px 16px}
.s3-move b{font-family:var(--font-mono);font-weight:400;font-size:20px;font-variant-numeric:tabular-nums;white-space:nowrap}
.s3-move b span{color:var(--muted);font-size:15px;padding:0 6px}
.s3-mini{position:relative;height:4px;border-radius:2px;background:var(--surface-2)}
.s3-mini i{position:absolute;top:-3px;width:10px;height:10px;margin-left:-5px;border-radius:50%}
.s3-mini i.from{border:2px solid var(--line-strong);background:var(--bg)}
.s3-mini i.to{background:var(--lime);box-shadow:0 0 0 2px var(--bg)}
.s3-mini u{position:absolute;top:1px;height:2px;background:var(--lime);opacity:.5}
.s3-read{position:relative;z-index:1;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 12px;border:1px solid var(--line-strong);border-radius:999px;background:none;color:var(--ink);font-size:13px;font-weight:650;cursor:pointer;white-space:nowrap}
.s3-read:hover{border-color:var(--lime)}
.s3-read .lab-icon{width:16px;height:16px}
.s3-flist{list-style:none;margin:0;padding:0;border-top:1px solid var(--line-strong)}
.s3-f{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"name act" "res act";gap:8px 14px;align-items:center;padding:16px 0;border-bottom:1px solid var(--line);will-change:transform}
.s3-fn{grid-area:name;display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;min-width:0}
.s3-fn a{font-size:17px;font-weight:700;text-decoration:none;text-underline-offset:4px}
.s3-fn a:hover{text-decoration:underline}
.s3-fn span{font-size:13px;color:var(--muted)}
.s3-fr{grid-area:res;display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;font-size:13.5px;color:var(--muted)}
.s3-fr b{font-family:var(--font-mono);font-weight:400;color:var(--ink);font-size:15px}
.s3-unf{grid-area:act}
.s3-strip{display:inline-flex;align-items:center;gap:2px;padding:3px 6px;border-radius:999px;border:1px solid var(--line)}
.s3-strip i{display:grid;place-items:center;width:18px;height:18px;color:var(--muted)}
.s3-strip i.is-last{color:var(--ink)}
.s3-strip .lab-icon{width:15px;height:15px}
.s3-empty{display:grid;justify-items:start;gap:12px;padding:30px 0 10px;max-width:440px}
.s3-empty[hidden]{display:none}
.s3-ring{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;border:1px solid var(--line-strong)}
.s3-ring .lab-icon{width:24px;height:24px}
.s3-empty h5{font-family:var(--font-display);font-weight:var(--display-weight);letter-spacing:var(--display-tracking);font-stretch:var(--display-stretch);font-size:26px;line-height:1.1}
.s3-empty p{margin:0;color:var(--muted)}
.s3-set{display:grid;gap:10px;margin:0;padding:0;border:0}
.s3-set legend{padding:0;margin-bottom:10px;font-size:14.5px;font-weight:700}
.s3-opt{position:relative;display:grid;grid-template-columns:22px minmax(0,1fr);gap:2px 12px;align-items:start;padding:14px 16px;border:1px solid var(--line-strong);border-radius:14px;cursor:pointer}
.s3-opt:hover{border-color:var(--lime)}
.s3-opt input{position:absolute;opacity:0;width:1px;height:1px}
.s3-dot{grid-row:1/3;width:20px;height:20px;margin-top:1px;border-radius:50%;border:1.5px solid var(--line-strong);display:grid;place-items:center}
.s3-dot::after{content:"";width:10px;height:10px;border-radius:50%;background:var(--on-lime);transform:scale(0)}
.s3-opt:has(input:checked){border-color:var(--lime);background:var(--surface)}
.s3-opt:has(input:checked) .s3-dot{background:var(--lime);border-color:var(--lime)}
.s3-opt:has(input:checked) .s3-dot::after{transform:scale(1)}
.s3-opt:has(input:focus-visible){outline:3px solid var(--focus);outline-offset:2px}
.s3-opt b{font-weight:650;font-size:15px}
.s3-opt span{font-size:13.5px;color:var(--muted)}
.s3-sw{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:56px;margin-top:12px;padding:0 4px;cursor:pointer}
.s3-sw input{position:absolute;opacity:0;width:1px;height:1px}
.s3-sw>span:first-of-type{display:grid;gap:2px}
.s3-sw b{font-weight:650;font-size:15px}
.s3-sw small{font-size:13.5px;color:var(--muted)}
.s3-knob{position:relative;flex:none;width:48px;height:28px;border-radius:999px;background:var(--surface-2);border:1px solid var(--line-strong)}
.s3-knob::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:var(--muted);transition:transform .25s var(--settle),background-color .25s}
.s3-sw:has(input:checked) .s3-knob{background:var(--lime);border-color:var(--lime)}
.s3-sw:has(input:checked) .s3-knob::after{transform:translateX(20px);background:var(--on-lime)}
.s3-sw:has(input:focus-visible) .s3-knob{outline:3px solid var(--focus);outline-offset:3px}
.s3-saved{min-height:1.5em;margin:8px 0 0;font-size:13.5px;display:flex;align-items:center;gap:6px}
.s3-saved .lab-icon{width:16px;height:16px}
.s3-note{margin:6px 0 0;font-size:13.5px;color:var(--muted)}
.s3-stack{position:fixed;z-index:35;right:clamp(14px,2cqw,24px);bottom:clamp(14px,2cqw,24px);width:min(420px,calc(100% - 28px));display:flex;flex-direction:column-reverse;gap:10px;pointer-events:none}
.s3-toast{pointer-events:auto;position:relative;overflow:hidden;border:1px solid var(--line-strong);border-radius:18px;background:var(--surface);transform-origin:100% 100%;box-shadow:0 18px 40px -16px color-mix(in srgb,var(--bg) 80%,transparent)}
.s3-tm{display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:4px 12px;align-items:start;padding:14px 8px 14px 14px}
.s3-disc{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--lime);color:var(--on-lime)}
.s3-disc .lab-icon{width:18px;height:18px}
.s3-tt{display:grid;gap:6px;min-width:0;padding-top:1px}
.s3-tt p{margin:0;font-size:14.5px;font-weight:700;line-height:1.3}
.s3-tt div{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;font-size:14px}
.s3-tx{display:grid;place-items:center;width:44px;height:44px;margin:-6px 0;border:0;border-radius:50%;background:none;color:var(--ink);cursor:pointer}
.s3-tx:hover{background:var(--surface-2)}
.s3-tx .lab-icon{width:18px;height:18px}
.s3-tf{display:flex;align-items:center;gap:10px;padding:0 14px 12px 62px;font-size:13px;color:var(--muted)}
.s3-tf a{display:inline-flex;align-items:center;min-height:44px;margin:-8px 0;padding:0 14px;border-radius:999px;background:var(--lime);color:var(--on-lime);font-weight:700;text-decoration:none}
.s3-tf b{font-family:var(--font-mono);font-weight:400;color:var(--ink);font-variant-numeric:tabular-nums}
.s3-prog{position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--lime);transform-origin:0 50%;transform:scaleX(0)}
.s3-snack{pointer-events:auto;display:flex;align-items:center;gap:12px;padding:6px 6px 6px 18px;border-radius:999px;background:var(--ink);color:var(--bg);font-size:14px;font-weight:600}
.s3-snack button{min-height:44px;padding:0 16px;border:0;border-radius:999px;background:var(--bg);color:var(--ink);font-weight:700;cursor:pointer;margin-left:auto}
.s3-snack button:focus-visible{outline-color:var(--bg)}
@container (max-width: 999px){
  .s3-grid{grid-template-columns:1fr;grid-template-areas:"alerts" "follows" "settings"}
  .s3-panel[data-panel="follows"]{margin-top:34px;border-top:1px solid var(--line)}
}
@container (max-width: 699px){
  .s3{padding:18px 0 40px}
  .s3-head{padding-bottom:16px;border-bottom:0}
  .s3-title{font-size:clamp(40px,12cqw,52px)}
  .s3-line{font-size:14.5px}
  .s3-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));position:sticky;z-index:5;top:var(--app-top);margin:0 calc(-1 * var(--app-pad));padding:0 var(--app-pad);background:var(--bg);border-bottom:1px solid var(--line-strong)}
  .s3-tabs [role="tab"]{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:48px;border:0;background:none;color:var(--muted);font-size:14.5px;font-weight:650;cursor:pointer}
  .s3-tabs [role="tab"][aria-selected="true"]{color:var(--ink)}
  .s3-tabs [role="tab"][aria-selected="true"]::after{content:"";position:absolute;left:12%;right:12%;bottom:-1px;height:3px;border-radius:3px 3px 0 0;background:var(--lime)}
  .s3-tabs [role="tab"]:focus-visible{outline-offset:-3px}
  .s3-grid{display:block}
  .s3-panel{padding-top:8px}
  .s3-panel[data-panel="follows"],.s3-panel[data-panel="settings"]{margin-top:0;border-top:0}
  .s3-panel[hidden]{display:none}
  .s3-ph h4{font-size:17px}
  .s3-alert{grid-template-columns:10px minmax(0,1fr) auto;gap:6px 10px;padding:16px 0}
  .s3-ic{display:none}
  .s3-u{margin-top:6px}
  .s3-read span{display:none}
  .s3-read{width:44px;padding:0;justify-content:center}
  .s3-move{grid-template-columns:auto 1fr}
  .s3-f{grid-template-areas:"name act" "res res"}
  .s3-stack{left:10px;right:10px;bottom:calc(var(--app-tabs) + 10px);width:auto}
  .s3-tf{padding-left:14px}
}
`;

  LAB.register({
    id: "S3",
    slug: "following",
    name: "Following + alerts",
    category: "screen",
    idea: 5,
    url: "/following",
    summary: "Alerts inbox grouped by day (new result or risk change, unread dot, mark read), the places you follow (unfollow with undo), and email settings. A new alert arrives while you watch: 18's toast springs in and the inbox makes room. Phones: three tabs.",
    states: [{ id: "inbox", label: "Inbox" }, { id: "empty", label: "No follows" }],
    mount(root, ctx) {
      const reduced = ctx.reducedMotion;
      const preview = ctx.mode === "preview";
      const A = LAB.app;
      const uid = "s3-" + ++seq;
      const E_MOVE = CustomEase.get("fx-vitra") || CustomEase.create("fx-vitra", "M0,0 C0.42,0 0.21,1 1,1");
      const E_SETTLE = CustomEase.get("fx-settle") || CustomEase.create("fx-settle", "M0,0 C0.19,1 0.22,1 1,1");
      const E_CLOSE = CustomEase.get("fx18-in") || CustomEase.create("fx18-in", "M0,0 C0.32,0 0.67,0 1,1");
      let mode = ctx.state || "inbox";

      const shell = A.shell(root, ctx, { active: "following" });
      const wrap = h("div", { class: "s3" + (reduced ? " is-reduced" : "") }, h("style", null, CSS));
      shell.main.append(wrap);

      /* ---------- head + tabs ---------- */
      const kicker = h("p", { class: "lab-label" });
      const head = h("div", { class: "s3-head" },
        h("div", null, kicker, h("h3", { class: "s3-title lab-display" }, "Following"), h("p", { class: "s3-line" }, LAB.copy.ideas[5].line)));
      const panelsDef = [["alerts", "Alerts"], ["follows", "Following"], ["settings", "Settings"]];
      const tabBtns = panelsDef.map(([id, label]) => h("button", { type: "button", id: uid + "-tab-" + id, "data-tab": id }, h("span", null, label), h("span", { class: "app-count", hidden: true })));
      const tablist = h("div", { class: "s3-tabs", "aria-label": "Following sections" }, tabBtns);

      /* ---------- alerts ---------- */
      const unreadLbl = h("span", { class: "lab-label" });
      const markAll = h("button", { type: "button", class: "app-btn app-btn--text" }, "Mark all as read");
      const inbox = h("div", { class: "s3-inbox" });
      const alertsEmpty = h("div", { class: "s3-empty", hidden: true },
        h("span", { class: "s3-ring", "aria-hidden": "true" }, LAB.icon("bell")),
        h("h5", null, "No alerts yet"),
        h("p", null, "When a place you follow gets a new City result, it shows up here, with its date."));
      const alertsP = h("section", { class: "s3-panel", "data-panel": "alerts", id: uid + "-p-alerts", "aria-labelledby": uid + "-h-alerts" },
        h("div", { class: "s3-ph" }, h("h4", { id: uid + "-h-alerts" }, "Alerts"), unreadLbl, markAll), inbox, alertsEmpty);

      /* ---------- follows ---------- */
      const fCount = h("span", { class: "lab-label" });
      const flist = h("ul", { class: "s3-flist", "aria-labelledby": uid + "-h-follows" });
      const followsEmpty = h("div", { class: "s3-empty", hidden: true },
        h("span", { class: "s3-ring", "aria-hidden": "true" }, LAB.icon("follow")),
        h("h5", null, "You're not following any kitchens yet"),
        h("p", null, "Follow a place from its page. We'll tell you when a new result comes in."),
        h("a", { class: "app-btn app-btn--primary", href: "#eS1" }, LAB.icon("search"), "Search kitchens"));
      const followsP = h("section", { class: "s3-panel", "data-panel": "follows", id: uid + "-p-follows", "aria-labelledby": uid + "-h-follows" },
        h("div", { class: "s3-ph" }, h("h4", { id: uid + "-h-follows" }, "Places you follow"), fCount), flist, followsEmpty);

      /* ---------- settings ---------- */
      const saved = h("p", { class: "s3-saved", role: "status" });
      const opt = (value, title, line, checked) => h("label", { class: "s3-opt" },
        h("input", { type: "radio", name: uid + "-email", value, checked: !!checked }), h("span", { class: "s3-dot", "aria-hidden": "true" }), h("b", null, title), h("span", null, line));
      const weekly = h("input", { type: "checkbox", role: "switch" });
      const settingsP = h("section", { class: "s3-panel", "data-panel": "settings", id: uid + "-p-settings", "aria-labelledby": uid + "-h-settings" },
        h("div", { class: "s3-ph" }, h("h4", { id: uid + "-h-settings" }, "Alert settings")),
        h("fieldset", { class: "s3-set" }, h("legend", null, "Email me"),
          opt("fail", "When a place I follow fails", "One email per failed inspection, with the date and what was found.", true),
          opt("any", "When anything changes", "Every new result, and every change to the risk estimate."),
          opt("never", "Never", "Alerts still appear here.")),
        h("label", { class: "s3-sw" }, weekly, h("span", null, h("b", null, "Weekly summary"), h("small", null, "Mondays: results for the places you follow.")), h("span", { class: "s3-knob", "aria-hidden": "true" })),
        saved,
        h("p", { class: "s3-note" }, "Emails go to the address on your account. " + LAB.copy.credit));

      const grid = h("div", { class: "s3-grid" }, alertsP, followsP, settingsP);
      const stack = h("div", { class: "s3-stack", role: "region", "aria-label": "Notifications" });
      const live = h("p", { class: "sr-only", role: "status", "aria-atomic": "true" });
      wrap.append(head, tablist, grid, stack, live);

      /* ---------- rendering ---------- */
      const sevLine = (v) => { const n = v.violations.length, c = v.violations.filter((x) => x.severity === 3).length; return n ? n + (n === 1 ? " violation" : " violations") + (c ? ", " + c + " critical" : ", none critical") : "No violations"; };
      const alertRows = new Map();
      function alertRow(a) {
        const key = a.alertId;
        const unread = !a.isRead;
        const link = h("a", { href: "#eS2", onclick: () => { A.markRead([key]); A.open(a.place); } }, a.businessName);
        const title = a.kind === "score" ? "Risk estimate changed" : "New inspection result";
        let body;
        if (a.kind === "score") {
          const lo = Math.min(a.from, a.to), hi = Math.max(a.from, a.to);
          body = [
            h("div", { class: "s3-move" },
              h("b", null, String(a.from), h("span", { "aria-hidden": "true" }, "→"), h("span", { class: "sr-only" }, " to "), String(a.to)),
              h("span", { class: "s3-mini", "aria-hidden": "true" }, h("u", { style: { left: lo + "%", width: hi - lo + "%" } }), h("i", { class: "from", style: { left: a.from + "%" } }), h("i", { class: "to", style: { left: a.to + "%" } }))),
            h("p", { class: "s3-prev" }, A.band(a.from).word + " to " + A.band(a.to).word.toLowerCase() + ". An older visit left the 24-month window; no new inspection."),
          ];
        } else {
          body = [
            h("div", { class: "s3-res" }, LAB.status(a.result, a.inspectionDate, { size: "sm" }), h("span", null, sevLine(a.visit))),
            a.prev ? h("p", { class: "s3-prev" }, "Before: ", LAB.icon(a.prev.result), A.RESULT_LABEL[a.prev.result] + ", " + LAB.formatDate(a.prev.date)) : null,
          ];
        }
        const readBtn = unread ? h("button", { type: "button", class: "s3-read", onclick: (e) => {
          const li = e.currentTarget.closest("li");
          const next = li.nextElementSibling && li.nextElementSibling.querySelector(".s3-read, a");
          A.markRead([key]);
          (next || markAll).focus({ preventScroll: true });
        }, "aria-label": "Mark read: " + a.businessName }, LAB.icon("check"), h("span", null, "Mark read")) : h("span");
        const li = h("li", { class: "s3-alert" + (unread ? " is-unread" : ""), "data-alert": String(key) },
          h("span", { class: "s3-u", "aria-hidden": "true" }),
          h("span", { class: "s3-ic", "aria-hidden": "true" }, LAB.icon(a.kind === "score" ? "chart" : "bell")),
          h("div", { class: "s3-ab" },
            h("p", { class: "s3-at" }, unread ? h("span", { class: "sr-only" }, "Unread. ") : null, h("b", null, title), h("time", { datetime: a.createdAt }, A.relTime(a.createdAt))),
            h("p", { class: "s3-place" }, link, h("span", null, a.place.neighborhood)),
            body),
          readBtn);
        alertRows.set(key, li);
        return li;
      }
      function renderAlerts() {
        const list = mode === "empty" ? [] : A.alerts();
        const groups = [];
        list.forEach((a) => { const d = A.dayLabel(a.createdAt); let g = groups.find((x) => x.d === d); if (!g) { g = { d, items: [] }; groups.push(g); } g.items.push(a); });
        inbox.replaceChildren(...groups.map((g) => h("section", { class: "s3-day", "aria-label": g.d }, h("h5", { class: "lab-label" }, g.d), h("ul", { class: "s3-list" }, g.items.map(alertRow)))));
        alertsEmpty.hidden = list.length > 0;
        const n = list.filter((a) => !a.isRead).length;
        unreadLbl.textContent = n ? n + " unread" : list.length ? "All read" : "";
        markAll.hidden = !n;
        tabCount("alerts", n);
        kicker.textContent = (mode === "empty" ? 0 : A.follows().length) + " kitchens · " + (n ? n + " unread " + (n === 1 ? "alert" : "alerts") : "no unread alerts");
      }
      const undoDates = new Map();
      function renderFollows() {
        const list = mode === "empty" ? [] : A.follows();
        flist.replaceChildren(...list.map(({ place: p, followedAt }) => {
          const unf = h("button", { type: "button", class: "app-btn s3-unf", onclick: () => unfollow(p, followedAt) }, "Unfollow", h("span", { class: "sr-only" }, " " + p.name));
          const f = A.parse(followedAt);
          const past = A.detail(p).inspections.slice(0, 5).reverse();
          const strip = h("span", { class: "s3-strip", role: "img", "aria-label": "Last " + past.length + " results, oldest to newest: " + past.map((v) => A.RESULT_LABEL[v.result]).join(", ") },
            past.map((v, i) => h("i", { class: i === past.length - 1 ? "is-last" : null }, LAB.icon(v.result))));
          return h("li", { class: "s3-f", "data-id": p.id },
            h("div", { class: "s3-fn" }, h("a", { href: "#eS2", onclick: () => A.open(p) }, p.name), h("span", null, p.neighborhood + " · since " + A.MONTHS[f.getMonth()] + " " + f.getFullYear())),
            h("div", { class: "s3-fr" }, LAB.status(p.result, p.inspected, { size: "sm" }), h("span", null, "Inspected " + A.ago(p.inspected).toLowerCase()), h("span", null, "Risk ", h("b", null, String(p.risk)), " " + A.band(p.risk).word.toLowerCase()), strip),
            unf);
        }));
        flist.hidden = !list.length;
        followsEmpty.hidden = list.length > 0;
        fCount.textContent = list.length ? String(list.length) : "";
        tabCount("follows", list.length, true);
      }
      function tabCount(id, n, plain) {
        const c = tabBtns.find((b) => b.dataset.tab === id).querySelector(".app-count");
        c.textContent = String(n);
        c.hidden = !n;
        c.style.background = plain ? "var(--surface-2)" : "";
        c.style.color = plain ? "var(--ink)" : "";
      }

      /* FLIP: rows glide to their new place on the Vitra curve; a new row settles in */
      let moving = [];
      function flip(container, sel, mutate, fresh) {
        const anim = !reduced && !preview;
        const before = new Map();
        if (anim) container.querySelectorAll(sel).forEach((el) => before.set(el.dataset.alert || el.dataset.id || el.textContent, el.getBoundingClientRect().top));
        moving.forEach((t) => t.kill());
        moving = [];
        mutate();
        if (!anim) return;
        ctx.add(() => container.querySelectorAll(sel).forEach((el) => {
          const k = el.dataset.alert || el.dataset.id || el.textContent;
          const b = before.get(k);
          if (b == null) {
            if (fresh && fresh(el)) moving.push(gsap.fromTo(el, { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: SETTLE, delay: 0.25, ease: E_SETTLE }));
            return;
          }
          const dy = b - el.getBoundingClientRect().top;
          if (Math.abs(dy) > 0.5) moving.push(gsap.fromTo(el, { y: dy }, { y: 0, duration: MOVE, ease: E_MOVE }));
        }));
      }

      /* ---------- toasts ---------- */
      function toast(a) {
        const prog = h("span", { class: "s3-prog", "aria-hidden": "true" });
        const secs = h("b", null, String(TOAST));
        const close = h("button", { type: "button", class: "s3-tx", "aria-label": "Dismiss" }, LAB.icon("close"));
        const view = h("a", { href: "#eS2", onclick: () => { A.markRead([a.alertId]); A.open(a.place); dismiss(); } }, "View", h("span", { class: "sr-only" }, " " + a.businessName));
        const el = h("div", { class: "s3-toast" },
          h("div", { class: "s3-tm" },
            h("span", { class: "s3-disc", "aria-hidden": "true" }, LAB.icon("bell")),
            h("div", { class: "s3-tt" }, h("p", null, "New result for a place you follow"), h("div", null, h("span", null, a.businessName), LAB.status(a.result, a.inspectionDate, { size: "sm" }))),
            close),
          h("div", { class: "s3-tf" }, view, reduced ? null : h("span", null, "Closes in ", secs, " s"), prog));
        stack.append(el);
        live.textContent = "New result for " + a.businessName + ": " + A.RESULT_LABEL[a.result] + ", inspected " + LAB.formatDate(a.inspectionDate) + ".";
        let timer = null, gone = false;
        function dismiss() {
          if (gone) return;
          gone = true;
          if (timer) timer.kill();
          const hadFocus = el.contains(document.activeElement);
          const done = () => { el.remove(); if (hadFocus) { const row = alertRows.get(a.alertId); (row && row.querySelector("a") || markAll).focus({ preventScroll: true }); } };
          if (reduced) done(); else ctx.add(() => gsap.to(el, { x: "110%", opacity: 0, duration: 0.3, ease: E_CLOSE, onComplete: done }));
        }
        close.addEventListener("click", dismiss);
        if (!reduced) {
          ctx.add(() => {
            gsap.fromTo(el, { scale: 0.5, opacity: 0 }, { scale: 1, opacity: 1, duration: ENTER.dur, ease: ENTER.ease });
            const t = { s: TOAST };
            timer = gsap.to(t, { s: 0, duration: TOAST, ease: "none", delay: 0.4, onUpdate: () => { secs.textContent = String(Math.ceil(t.s)); prog.style.transform = "scaleX(" + (1 - t.s / TOAST) + ")"; }, onComplete: dismiss });
          });
          const hold = (on) => { if (timer && !gone) { if (on) timer.pause(); else timer.resume(); } };
          el.addEventListener("pointerenter", () => hold(true));
          el.addEventListener("pointerleave", () => { if (!el.contains(document.activeElement)) hold(false); });
          el.addEventListener("focusin", () => hold(true));
          el.addEventListener("focusout", (e) => { if (!el.contains(e.relatedTarget) && !el.matches(":hover")) hold(false); });
        }
        return { el, dismiss };
      }
      let current = null, flipping = false;
      function arrive() {
        let a = null;
        flipping = true; // A.arrive() emits "alerts": render inside the FLIP, not from the listener
        try { flip(inbox, ".s3-alert, .s3-day h5", () => { a = A.arrive(); renderAlerts(); }, (el) => (a && el.dataset.alert === String(a.alertId)) || el.tagName === "H5"); }
        finally { flipping = false; }
        if (a) current = toast(a);
      }

      function unfollow(p, at) {
        const li = flist.querySelector('[data-id="' + p.id + '"]');
        const next = li && (li.nextElementSibling || li.previousElementSibling);
        undoDates.set(p.id, at);
        flip(flist, ".s3-f", () => A.setFollow(p, false));
        const target = next && next.querySelector(".s3-unf");
        (target || followsEmpty.querySelector("a") || flist).focus({ preventScroll: true });
        const undoBtn = h("button", { type: "button" }, "Undo");
        const snack = h("div", { class: "s3-snack" }, h("span", null, "Unfollowed " + p.name + "."), undoBtn);
        stack.append(snack);
        live.textContent = "Unfollowed " + p.name + ". Undo is available for " + UNDO + " seconds.";
        let t = null;
        const remove = () => { if (t) t.kill(); snack.remove(); };
        undoBtn.addEventListener("click", () => {
          remove();
          flip(flist, ".s3-f", () => A.setFollow(p, true, undoDates.get(p.id)), (el) => el.dataset.id === p.id);
          live.textContent = "Following " + p.name + " again.";
          const back = flist.querySelector('[data-id="' + p.id + '"] .s3-unf');
          if (back) back.focus({ preventScroll: true });
        });
        t = ctx.add(() => gsap.delayedCall(UNDO, remove));
        snack.addEventListener("focusin", () => t && t.pause());
        snack.addEventListener("pointerenter", () => t && t.pause());
        snack.addEventListener("pointerleave", () => { if (!snack.contains(document.activeElement)) t && t.resume(); });
        if (!reduced) ctx.add(() => gsap.fromTo(snack, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.4, ease: E_SETTLE }));
      }

      markAll.addEventListener("click", () => { A.markRead(null); live.textContent = "All alerts marked as read."; const first = inbox.querySelector("a"); if (first) first.focus({ preventScroll: true }); });
      let savedT = 0;
      const onSave = () => {
        saved.replaceChildren(LAB.icon("check"), "Saved");
        clearTimeout(savedT);
        savedT = setTimeout(() => { if (!ctx.signal.aborted) saved.replaceChildren(); }, 3000);
      };
      settingsP.addEventListener("change", onSave);
      ctx.signal.addEventListener("abort", () => clearTimeout(savedT));

      // shared state from other screens (follow in S1/S2, alerts read elsewhere)
      A.on("alerts", () => { if (!flipping) renderAlerts(); }, ctx.signal);
      A.on("follows", () => renderFollows(), ctx.signal);

      /* ---------- tabs on phones (roles only while they exist) ---------- */
      let tab = "alerts", narrow = null;
      const panels = { alerts: alertsP, follows: followsP, settings: settingsP };
      function layout() {
        const n = shell.el.clientWidth < 700;
        if (n === narrow) return;
        narrow = n;
        tablist.hidden = !n;
        if (n) {
          tablist.setAttribute("role", "tablist");
          tabBtns.forEach((b) => { const id = b.dataset.tab; b.setAttribute("role", "tab"); b.setAttribute("aria-controls", panels[id].id); });
          Object.keys(panels).forEach((id) => { panels[id].setAttribute("role", "tabpanel"); panels[id].setAttribute("aria-labelledby", uid + "-tab-" + id); });
          select(tab, false);
        } else {
          tablist.removeAttribute("role");
          tabBtns.forEach((b) => { ["role", "aria-controls", "aria-selected", "tabindex"].forEach((x) => b.removeAttribute(x)); });
          Object.keys(panels).forEach((id) => { panels[id].removeAttribute("role"); panels[id].setAttribute("aria-labelledby", uid + "-h-" + id); panels[id].hidden = false; panels[id].removeAttribute("tabindex"); });
        }
      }
      function select(id, focus) {
        tab = id;
        if (!narrow) return;
        tabBtns.forEach((b) => { const on = b.dataset.tab === id; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
        Object.keys(panels).forEach((k) => { panels[k].hidden = k !== id; panels[k].tabIndex = k === id ? 0 : -1; });
      }
      tabBtns.forEach((b, i) => {
        b.addEventListener("click", () => select(b.dataset.tab, false));
        b.addEventListener("keydown", (e) => {
          const k = e.key, n = tabBtns.length;
          const j = k === "ArrowRight" ? (i + 1) % n : k === "ArrowLeft" ? (i - 1 + n) % n : k === "Home" ? 0 : k === "End" ? n - 1 : -1;
          if (j < 0) return;
          e.preventDefault();
          select(tabBtns[j].dataset.tab, true);
        });
      });
      const ro = new ResizeObserver(layout);
      ro.observe(shell.el);

      /* ---------- states + the live arrival ---------- */
      function setMode(m) {
        mode = m;
        stack.replaceChildren();
        current = null;
        shell.overrideUnread(m === "empty" ? 0 : null);
        renderAlerts();
        renderFollows();
      }
      setMode(mode);
      layout();

      let io = null, pending = null;
      function armArrival() {
        if (preview || mode !== "inbox" || A.arrived) return;
        if (reduced) { arrive(); return; }
        if (io) io.disconnect();
        io = new IntersectionObserver((en) => {
          if (!en.some((e) => e.intersectionRatio >= 0.5)) return;
          io.disconnect();
          pending = ctx.add(() => gsap.delayedCall(0.9, () => { if (mode === "inbox") arrive(); }));
        }, { threshold: [0, 0.5] });
        io.observe(ctx.scroller);
      }
      armArrival();

      return {
        state(sid) { if (pending) pending.kill(); setMode(sid); if (sid === "inbox") armArrival(); },
        replay() {
          if (pending) pending.kill();
          if (io) io.disconnect();
          A.resetAlerts();
          A.restoreFollows();
          setMode("inbox");
          select("alerts", false);
          if (reduced) arrive();
          else pending = ctx.add(() => gsap.delayedCall(0.9, () => { if (mode === "inbox") arrive(); }));
        },
        destroy() { ro.disconnect(); if (io) io.disconnect(); moving.forEach((t) => t.kill()); },
      };
    },
  });
})();
