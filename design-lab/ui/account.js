/* Account · Account / Sign in (one design). The food-delivery sign-in / account pattern in SafePlate terms:
   - signed out: Sign in · Create account tabs (email + password; name too when creating, as RegisterBody asks),
     visible labels, autocomplete attributes, show/hide password, the 12–72 character rule shown and checked as you
     type, inline errors + a focusable error summary on submit, a generic "Email or password is incorrect" for a
     failed sign-in (never which one), a busy state on the button; beside it "Why have an account?" (follow places,
     get alerts, choose emails; searching stays open to everyone) and a calm privacy line (location is used per
     search only, never stored);
   - signed in: profile (name, email), places followed + unread alerts (links to Following), email alert settings,
     data & privacy (location note, download / delete placeholders: delete asks first in a sheet), About the data,
     Sign out.
   A "Preview" control at the top switches signed out / signed in; the account is shared by both frames.
   Demo sign-in: sam@example.com with any password of 12+ characters; Create account always signs you in.
   Rules from shared/src/schemas.ts (Password: 12 chars min, 72 UTF-8 bytes max; LoginBody / RegisterBody). */
(function () {
  "use strict";
  const K = UI.kit, h = K.h, A = LAB.app, O = UI.overlays;
  if (!O) { console.error("[ui] account.js needs ui/overlays.js (UI_FILES order)"); return; }

  const DEMO = { name: "Sam Rivera", email: "sam@example.com", since: "2026-09-14" };
  const EMAIL = [
    { id: "fail", title: "Only when a place fails", line: "One email per failed inspection, with its date and what was found." },
    { id: "any", title: "Every new result", line: "Pass, conditional or fail, as soon as the City posts it." },
    { id: "off", title: "Don't email me", line: "Alerts still show up in Following and on the bell." },
  ];
  // one account for the page view, shared by the desktop and phone frames (a real app keeps it in the session)
  const state = { user: null, tab: "signin", email: "fail" };
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  /** UTF-8 byte length (the API rejects passwords over 72 bytes, never truncates them) */
  const utf8Bytes = (str) => { let n = 0; for (const ch of str) { const c = ch.codePointAt(0); n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; } return n; };

  const CSS = `
.ac-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px 24px;padding-top:4px}
.uk-app.is-mobile .ac-head{padding-top:12px}
.ac-head__t{display:grid;gap:4px;min-width:0}
.ac-title{font-size:var(--ui-fs-2xl);line-height:var(--ui-lh-2xl)}
.ac-title:focus{outline:none}
.ac-sub{max-width:60ch;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}

/* preview control (prototype only) */
.ac-proto{display:grid;grid-template-columns:auto auto;align-items:center;gap:6px 12px;padding:8px 8px 8px 14px;border:1px dashed var(--ui-line-strong);border-radius:var(--ui-r-lg)}
.ac-proto__k{font-size:12px;line-height:16px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--ui-muted)}
.ac-proto__hint{grid-column:1 / -1;max-width:44ch;padding-right:6px;color:var(--ui-muted);font-size:12px;line-height:16px}
.uk-app.is-mobile .ac-proto{grid-template-columns:auto minmax(0,1fr);width:100%;margin-top:4px}
.ac-seg{display:inline-grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:2px;padding:3px;border-radius:var(--ui-r-pill);background:var(--ui-surface-2)}
.ac-seg button{min-height:40px;padding:0 14px;border:0;border-radius:var(--ui-r-pill);background:none;color:var(--ui-text);font-size:var(--ui-fs-sm);font-weight:600;white-space:nowrap;cursor:pointer;transition:background-color var(--ui-dur-ui),box-shadow var(--ui-dur-ui)}
.ac-seg button[aria-pressed="true"],.ac-seg button[aria-selected="true"]{background:var(--ui-surface);box-shadow:var(--ui-shadow-1);font-weight:700}
html[data-theme="dark"] .ac-seg button[aria-pressed="true"],html[data-theme="dark"] .ac-seg button[aria-selected="true"]{background:var(--ui-inverse);color:var(--ui-on-inverse);box-shadow:none}
.ac-seg button:focus-visible{outline-offset:-3px}
.ac-seg::after{content:none}

/* signed out */
.ac-auth{display:grid;grid-template-columns:minmax(0,480px) minmax(0,1fr);gap:32px;align-items:start;margin-top:24px}
.uk-app.is-mobile .ac-auth{grid-template-columns:minmax(0,1fr);gap:28px;margin-top:16px}
.ac-panel{padding:24px 32px 32px;border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);background:var(--ui-surface)}
.uk-app.is-mobile .ac-panel{padding:16px 16px 20px}
.ac-tabs{display:grid;grid-template-columns:1fr 1fr;width:100%}
.ac-tabs button{min-height:44px}
.ac-tabpanel:focus{outline:none}
.ac-tabpanel:focus-visible{outline:3px solid var(--ui-focus);outline-offset:6px;border-radius:var(--ui-r-sm)}
.ac-formhead{margin-top:20px}
.ac-formhead h3{font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl)}
.ac-formhead p{margin-top:2px;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.ac-form{display:grid;gap:18px;margin-top:20px}
.ac-field{display:grid;gap:6px;min-width:0}
.ac-label{font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);font-weight:700}
.ac-labelrow{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:20px}
.ac-hint{color:var(--ui-muted);font-size:13px;line-height:18px}
.ac-input{width:100%;height:48px;padding:0 14px;border:1px solid var(--ui-line-strong);border-radius:var(--ui-r-sm);background:var(--ui-surface);color:var(--ui-text);font:inherit;font-size:16px;line-height:24px;transition:border-color var(--ui-dur-press)}
.ac-input:hover{border-color:var(--ui-text)}
.ui-screen .ac-input:focus-visible{outline:3px solid var(--ui-focus);outline-offset:2px;border-color:var(--ui-text)}
.ac-input[aria-invalid="true"]{border:2px solid var(--fail);padding-left:13px}
.ac-pw{position:relative}
.ac-pw .ac-input{padding-right:96px}
.ac-show{position:absolute;top:2px;right:2px;bottom:2px;display:inline-flex;align-items:center;gap:6px;min-width:44px;padding:0 12px;border:0;border-radius:6px;background:none;color:var(--ui-text);font:inherit;font-size:var(--ui-fs-sm);font-weight:700;cursor:pointer}
.ac-show:hover{background:var(--ui-tint)}
.ac-show .lab-icon{width:18px;height:18px}
.ac-show[aria-pressed="true"] .lab-icon{opacity:.55}
.ac-err{display:flex;align-items:flex-start;gap:8px;font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);font-weight:600}
.ac-err:empty{display:none}
.ac-err__ic{display:grid;place-items:center;flex:none;width:20px;height:20px;border-radius:50%;background:var(--fail-bg);color:var(--fail-fg)}
.ac-err__ic .lab-icon{width:14px;height:14px}
.ac-rule{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;color:var(--ui-muted);font-size:13px;line-height:18px}
.ac-rule .lab-icon{width:16px;height:16px;flex:none}
.ac-rule.is-met{color:var(--ui-text)}
.ac-rule__n{font-variant-numeric:tabular-nums}
.ac-forgot{min-height:44px;margin:-12px -6px;padding:0 6px;border:0;border-radius:var(--ui-r-sm);background:none;color:var(--ui-text);font:inherit;font-size:var(--ui-fs-sm);font-weight:600;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.ac-forgot:hover{background:var(--ui-tint)}
.ac-legal{color:var(--ui-muted);font-size:13px;line-height:18px}
.ac-legal a{color:var(--ui-text);font-weight:600;text-underline-offset:2px}
.ac-switch{margin-top:16px;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);text-align:center}
.ac-switch button{min-height:44px;padding:0 6px;border:0;border-radius:var(--ui-r-sm);background:none;color:var(--ui-text);font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.ac-switch button:hover{background:var(--ui-tint)}
.ac-summary{display:grid;gap:6px;margin-top:20px;padding:14px 16px 14px 18px;border-radius:var(--ui-r-md);background:var(--ui-surface-2);box-shadow:inset 4px 0 0 var(--fail)}
.ac-summary:focus{outline:none}
.ac-summary:focus-visible{outline:3px solid var(--ui-focus);outline-offset:2px}
.ac-summary[hidden]{display:none}
.ac-summary h4{display:flex;align-items:center;gap:8px;font-size:var(--ui-fs-md);line-height:22px}
.ac-summary p{font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.ac-summary ul{margin:0;padding:0 0 0 28px;display:grid;gap:2px}
.ac-summary a{display:inline-flex;align-items:center;min-height:32px;font-size:var(--ui-fs-sm);font-weight:600;text-underline-offset:3px}
.ac-submit .ac-spin{display:none}
.ac-submit[aria-disabled="true"]{cursor:progress}
.ac-submit[aria-disabled="true"] .ac-spin{display:inline-block}
.ac-spin{width:18px;height:18px;border-radius:50%;border:2.5px solid currentColor;border-right-color:transparent;animation:ac-spin .8s linear infinite}
@keyframes ac-spin{to{transform:rotate(1turn)}}
html[data-reduced-motion] .ac-spin{animation:none;border-right-color:currentColor;opacity:.5}

.ac-why{padding:32px;border-radius:var(--ui-r-lg);background:var(--ui-primary-ground);color:var(--ui-on-primary-ground)}
.uk-app.is-mobile .ac-why{padding:20px}
.ac-why h3{font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl)}
.ac-why__lead{margin-top:6px;max-width:48ch;font-size:var(--ui-fs-md);line-height:var(--ui-lh-md)}
.ac-benefits{list-style:none;margin:20px 0 0;padding:0;display:grid;gap:8px}
.ac-benefits li{display:grid;grid-template-columns:44px minmax(0,1fr);gap:0 14px;align-items:center;padding:12px 16px;border-radius:var(--ui-r-md);background:var(--ui-surface);color:var(--ui-text)}
.ac-benefits b{font-size:var(--ui-fs-md);line-height:22px}
.ac-benefits small{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.ac-ic{grid-row:span 2;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--ui-surface-2);color:var(--ui-text)}
.ac-ic .lab-icon{width:22px;height:22px}
.ac-open{display:flex;align-items:flex-start;gap:10px;margin-top:16px;font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);font-weight:600}
.ac-open .lab-icon{width:20px;height:20px;flex:none}
.ac-privacy{display:flex;align-items:flex-start;gap:12px;margin-top:14px;padding:14px 16px;border-radius:var(--ui-r-md);border:1px solid var(--ui-line);background:var(--ui-surface);color:var(--ui-text);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.ac-privacy .lab-icon{width:20px;height:20px;flex:none;margin-top:0}
.ac-privacy b{display:block;font-size:var(--ui-fs-sm)}
.ac-privacy span{color:var(--ui-muted)}

/* signed in */
.ac-profile{display:grid;grid-template-columns:72px minmax(0,1fr) auto;gap:16px 20px;align-items:center;margin-top:20px;padding:24px;border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);background:var(--ui-surface)}
.uk-app.is-mobile .ac-profile{grid-template-columns:56px minmax(0,1fr);gap:16px 14px;margin-top:16px;padding:16px}
.ac-avatar{display:grid;place-items:center;width:72px;height:72px;border-radius:50%;background:var(--ui-primary);color:var(--ui-on-primary);font-family:var(--ui-font-head);font-size:28px;font-weight:700}
.uk-app.is-mobile .ac-avatar{width:56px;height:56px;font-size:22px}
.ac-profile__t{display:grid;gap:2px;min-width:0}
.ac-profile__t h3{font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ac-profile__t p{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);overflow-wrap:anywhere}
.ac-stats{display:flex;gap:12px}
.uk-app.is-mobile .ac-stats{grid-column:1 / -1}
.ac-stat{position:relative;display:grid;grid-template-columns:auto auto;align-items:center;gap:0 12px;min-width:168px;min-height:64px;padding:10px 14px 10px 16px;border-radius:var(--ui-r-md);background:var(--ui-bg);text-decoration:none;transition:background-color var(--ui-dur-press)}
.uk-app.is-mobile .ac-stat{flex:1 1 0;min-width:0}
.ac-stat:hover{background:var(--ui-tint)}
.ac-stat b{font-size:var(--ui-fs-xl);line-height:var(--ui-lh-xl);font-variant-numeric:tabular-nums}
.ac-stat span{grid-column:1;color:var(--ui-muted);font-size:13px;line-height:18px}
.ac-stat .lab-icon{grid-column:2;grid-row:1 / span 2;justify-self:end;width:18px;height:18px}
.ac-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;align-items:start;margin-top:24px}
.uk-app.is-mobile .ac-grid{grid-template-columns:minmax(0,1fr);gap:16px;margin-top:16px}
.ac-col{display:grid;gap:24px;min-width:0}
.uk-app.is-mobile .ac-col{gap:16px}
.ac-card{min-width:0;padding:20px 24px 12px;border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);background:var(--ui-surface)}
.uk-app.is-mobile .ac-card{padding:16px 16px 8px}
.ac-card__head{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:2px 12px;align-items:center;margin-bottom:6px}
.ac-card__head .ac-ic{background:var(--ui-surface-2)}
.ac-card__head h3{font-size:var(--ui-fs-lg);line-height:var(--ui-lh-lg)}
.ac-card__head p{grid-column:2;color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.ac-card__head .ac-saved{grid-column:3;grid-row:1 / span 2}
.ac-saved{display:flex;align-items:center;gap:6px;font-size:var(--ui-fs-sm);font-weight:600}
.ac-saved .lab-icon{width:18px;height:18px}
.ac-rows{list-style:none;margin:0;padding:0}
.ac-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 16px;align-items:center;min-height:64px;padding:12px 0;border-top:1px solid var(--ui-line)}
.ac-row__t{display:grid;gap:2px;min-width:0}
.ac-row__t b{font-size:var(--ui-fs-md);line-height:22px;font-weight:600}
.ac-row__t span{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm);overflow-wrap:anywhere}
.ac-tag{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 11px 0 9px;border-radius:999px;background:var(--ui-surface-2);font-size:13px;font-weight:600;white-space:nowrap}
.ac-tag .lab-icon{width:16px;height:16px}
.uk-app.is-mobile .ac-row{grid-template-columns:minmax(0,1fr)}
.uk-app.is-mobile .ac-row > .uk-btn{justify-self:start}
.ac-fs{margin:0;padding:0;border:0;min-width:0}
.ac-hide{position:absolute;left:0;top:0;width:1px;height:1px;margin:0;opacity:0;pointer-events:none}
.ac-radio{position:relative;display:flex;align-items:center;gap:12px;min-height:64px;padding:10px 12px;margin:0 -12px;border-radius:var(--ui-r-md);cursor:pointer}
.ac-radio:hover{background:var(--ui-tint)}
.ac-radio + .ac-radio::before{content:"";position:absolute;left:12px;right:12px;top:0;border-top:1px solid var(--ui-line)}
.ac-radio__t{display:grid;flex:1 1 auto;min-width:0}
.ac-radio__t b{font-size:var(--ui-fs-md);line-height:22px;font-weight:600}
.ac-radio__t small{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.ac-rdot{flex:none;width:22px;height:22px;border-radius:50%;border:2px solid var(--ui-line-strong);background:var(--ui-surface);transition:border-color var(--ui-dur-press)}
.ac-radio:has(input:checked) .ac-rdot{border-color:var(--ui-inverse);background:radial-gradient(circle,var(--ui-inverse) 0 5px,var(--ui-surface) 5.5px)}
.ac-radio:has(input:focus-visible){outline:3px solid var(--ui-focus);outline-offset:2px}
.ac-note{margin:6px 0 10px;color:var(--ui-muted);font-size:13px;line-height:18px}
.ac-disc{list-style:none;margin:0;padding:0}
.ac-disc > li{border-top:1px solid var(--ui-line)}
.ac-disc__btn{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:8px 0;border:0;background:none;color:var(--ui-text);font:inherit;font-size:var(--ui-fs-md);line-height:22px;font-weight:600;text-align:left;cursor:pointer}
.ac-disc__btn span{flex:1 1 auto}
.ac-disc__btn .lab-icon{width:18px;height:18px;flex:none;transition:transform var(--ui-dur-ui) var(--ui-ease)}
.ac-disc__btn[aria-expanded="true"] .lab-icon{transform:rotate(180deg)}
.ac-disc__btn:hover span{text-decoration:underline;text-underline-offset:3px}
.ac-disc__btn:focus-visible{outline-offset:-1px;border-radius:var(--ui-r-sm)}
.ac-disc__body{display:grid;gap:10px;padding:0 0 16px;color:var(--ui-text);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.ac-disc__body[hidden]{display:none}
.ac-disc__body .uk-status{font-size:13px;justify-self:start}
.ac-res{display:grid;gap:4px}
.ac-res p{color:var(--ui-muted)}
.ac-out{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 16px;padding:16px 24px;border:1px solid var(--ui-line);border-radius:var(--ui-r-lg);background:var(--ui-surface)}
.uk-app.is-mobile .ac-out{padding:16px}
.uk-app.is-mobile .ac-out .uk-btn{width:100%}
.ac-out p{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.ac-sk{display:grid;gap:24px;align-content:start;padding:28px var(--ui-gutter) 120px}
.uk-sk-page.is-mobile .ac-sk{gap:16px;padding-top:16px}
.ac-sk-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:16px}
.ac-sk-col{display:grid;gap:12px;align-content:start;min-width:0}
.ac-sk-cols{display:grid;grid-template-columns:minmax(0,480px) minmax(0,1fr);gap:32px;align-items:start}
.ac-sk-cols--even{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
.uk-sk-page.is-mobile .ac-sk-cols{grid-template-columns:minmax(0,1fr)}
.ac-sk-panel{display:grid;gap:14px;padding:24px 32px 32px;border:1px solid var(--ui-line);border-radius:var(--ui-r-lg)}
.uk-sk-page.is-mobile .ac-sk-panel{padding:16px}
.ac-confirm{display:grid;gap:12px;font-size:var(--ui-fs-md);line-height:var(--ui-lh-md)}
.ac-confirm ul{margin:0;padding-left:20px;display:grid;gap:4px;font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
.ac-confirm p.ac-muted{color:var(--ui-muted);font-size:var(--ui-fs-sm);line-height:var(--ui-lh-sm)}
`;

  /* the page skeleton (shown by the shell during its simulated load), shaped like the current state */
  function skeletonContent(ctx) {
    const m = ctx.isMobile;
    const b = (w, hgt, r) => h("span", { class: "uk-skel", style: { width: typeof w === "number" ? w + "px" : w, height: hgt + "px", borderRadius: (r == null ? 8 : r) + "px", flex: "none" } });
    const col = (...k) => h("div", { class: "ac-sk-col" }, k);
    const head = h("div", { class: "ac-sk-head" }, col(b(150, 34, 8), b(m ? "70%" : 300, 14, 6)), b(m ? "100%" : 380, m ? 112 : 100, 16));
    if (state.user) {
      return h("div", { class: "ac-sk", "aria-hidden": "true" }, head, b("100%", m ? 150 : 122, 16),
        h("div", { class: "ac-sk-cols ac-sk-cols--even" }, col(b("100%", 300, 16), b("100%", 250, 16)), m ? null : col(b("100%", 300, 16), b("100%", 250, 16))));
    }
    const panel = h("div", { class: "ac-sk-panel" }, b("100%", 50, 999), b("52%", 26, 8), b("78%", 14, 6), b(56, 14, 6), b("100%", 48, 8), b(76, 14, 6), b("100%", 48, 8), b("100%", 48, 999));
    return h("div", { class: "ac-sk", "aria-hidden": "true" }, head, h("div", { class: "ac-sk-cols" }, panel, m ? null : b("100%", 546, 16)));
  }

  UI.register({
    id: "account",
    screen: "account",
    name: "Account / Sign in",
    skeleton(layer, ctx) {
      K.css("account", CSS);
      const page = K.skeleton.page(ctx, "form");
      const form = page.querySelector(".uk-sk-form");
      if (form) form.replaceWith(skeletonContent(ctx));
      const mh = page.querySelector(".uk-sk-mhead"); // this screen has no phone header row
      if (mh) mh.remove();
      layer.append(page);
    },
    note: "Signed out: Sign in · Create account (labels, autocomplete, show/hide password, the 12–72 character rule checked as you type, inline errors + an error summary, a generic \"email or password is incorrect\"), why an account helps, and a calm privacy line. Signed in: profile, followed places, email alerts, data & privacy (download / delete placeholders), About the data, Sign out. Use Preview at the top to switch; demo sign-in is sam@example.com with any 12+ character password.",
    mount(root, ctx) {
      K.css("account", CSS);
      const mobile = ctx.isMobile;
      const app = K.app(root, ctx, { active: "account" });
      const main = app.main;
      const view = h("div", { class: "ac-view" });
      const snack = O.snackHost();
      main.append(view, snack, K.credit());
      let title = null;
      const timers = new Set();
      const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (!ctx.signal.aborted) fn(); }, ms); timers.add(t); return t; };
      const running = new Set(); // progress "done" callbacks still open: closed on unmount so the bar never sticks
      ctx.signal.addEventListener("abort", () => { timers.forEach(clearTimeout); running.forEach((d) => d()); running.clear(); });
      /** desktop progress bar while a (mock) request runs; a no-op on the phone or an older shell */
      const progress = (trigger) => {
        if (!ctx.progress || !ctx.progress.start) return () => {};
        const d = ctx.progress.start(trigger) || (() => {});
        running.add(d);
        return () => { if (running.delete(d)) d(); };
      };
      const say = (text, icon) => { O.snackbar(ctx, snack, { text, icon: icon || "info", duration: 6000 }); app.announce(text); };

      /* ---------------------------------------------------------------- the two states */
      function render(focus) {
        view.replaceChildren(...(state.user ? signedIn() : signedOut()));
        ctx.setUrl(state.user ? "/account" : state.tab === "create" ? "/account/create" : "/account/sign-in");
        if (focus && title) title.focus({ preventScroll: false });
      }
      function setUser(user, how) {
        state.user = user;
        A.emit("ui-account", { from: ctx });
        render(true);
        if (how) app.announce(how);
      }
      A.on("ui-account", (d) => { if (!d || d.from !== ctx) render(false); }, ctx.signal);

      function preview() {
        const mk = (on, label) => h("button", { type: "button", "data-ui-action": "", "aria-pressed": String(!!state.user === on), onclick: () => {
          if (!!state.user === on) return;
          setUser(on ? Object.assign({}, DEMO) : null, on ? "Previewing the signed-in account." : "Previewing signed out.");
        } }, label);
        return h("div", { class: "ac-proto", role: "group", "aria-label": "Preview state (prototype only)" },
          h("span", { class: "ac-proto__k", "aria-hidden": "true" }, "Preview"),
          h("div", { class: "ac-seg" }, mk(false, "Signed out"), mk(true, "Signed in")),
          h("p", { class: "ac-proto__hint" }, "Demo sign-in: " + DEMO.email + " with any password of 12+ characters. Other details show the generic error."));
      }
      function header(t, sub) {
        title = h("h2", { class: "ac-title", tabindex: "-1" }, t);
        return h("div", { class: "ac-head" }, h("div", { class: "ac-head__t" }, title, sub ? h("p", { class: "ac-sub" }, sub) : null), preview());
      }

      /* ---------------------------------------------------------------- signed out */
      function signedOut() {
        const tabs = [["signin", "Sign in"], ["create", "Create account"]].map(([id, label]) => {
          const b = h("button", { type: "button", role: "tab", id: ctx.uid("tab-" + id), "aria-selected": String(state.tab === id), tabindex: state.tab === id ? "0" : "-1", "data-tab": id }, label);
          return b;
        });
        const panel = h("div", { class: "ac-tabpanel", role: "tabpanel", tabindex: "-1" });
        function show(id, focusTab, focusPanel) {
          state.tab = id;
          tabs.forEach((b) => { const on = b.dataset.tab === id; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; if (on && focusTab) b.focus(); });
          const tab = tabs.find((b) => b.dataset.tab === id);
          panel.setAttribute("aria-labelledby", tab.id);
          panel.replaceChildren(id === "create" ? createForm(show) : signInForm(show));
          ctx.setUrl(id === "create" ? "/account/create" : "/account/sign-in");
          if (focusPanel) { const first = panel.querySelector("input"); if (first) first.focus(); }
        }
        tabs.forEach((b, i) => {
          b.addEventListener("click", () => { if (b.getAttribute("aria-selected") !== "true") show(b.dataset.tab, false); });
          b.addEventListener("keydown", (e) => {
            const j = e.key === "ArrowRight" || e.key === "ArrowLeft" ? 1 - i : e.key === "Home" ? 0 : e.key === "End" ? 1 : -1;
            if (j < 0) return;
            e.preventDefault();
            show(tabs[j].dataset.tab, true);
          });
        });
        tabs.forEach((b) => b.setAttribute("aria-controls", (panel.id = panel.id || ctx.uid("panel"))));
        show(state.tab, false);

        const benefit = (icon, t, line) => h("li", null, h("span", { class: "ac-ic", "aria-hidden": "true" }, K.icon(icon)), h("b", null, t), h("small", null, line));
        const why = h("section", { class: "ac-why" },
          h("h3", null, "Why have an account?"),
          h("p", { class: "ac-why__lead" }, "Keep an eye on the places you eat at. We tell you when the City posts something new."),
          h("ul", { class: "ac-benefits", role: "list" },
            benefit("follow", "Follow places", "Keep the kitchens you care about in one list."),
            benefit("bell", "Get alerts", "See each new City inspection result for them, with its date."),
            benefit("mail", "Choose your emails", "Only when a place fails, every result, or none.")),
          h("p", { class: "ac-open" }, K.icon("search"), h("span", null, "Searching, the map and every result stay open to everyone. No account needed.")),
          h("p", { class: "ac-privacy" }, K.icon("lock"), h("span", null, h("b", null, "Your location stays yours"), "We use it for each search only and never store it. An account keeps your email, name and the places you follow.")));

        return [
          header("Account", "Sign in to follow places and get alerts."),
          h("div", { class: "ac-auth" },
            h("section", { class: "ac-panel" }, h("h3", { class: "sr-only" }, "Sign in or create an account"),
              h("div", { class: "ac-seg ac-tabs", role: "tablist", "aria-label": "Account" }, tabs), panel),
            why),
        ];
      }

      /** a labelled input with hint + inline error; returns { el, input, setError(msg), value() } */
      function field(o) {
        const id = ctx.uid(o.name), hintId = id + "-hint", errId = id + "-err";
        const input = h("input", Object.assign({ id, name: o.name, type: o.type || "text", class: "ac-input", autocomplete: o.autocomplete, "aria-describedby": (o.hint ? hintId + " " : "") + errId, "aria-invalid": "false" }, o.attrs || {}));
        const err = h("p", { class: "ac-err", id: errId });
        let control = input, toggle = null;
        if (o.type === "password") {
          toggle = h("button", { type: "button", class: "ac-show", "aria-controls": id, "aria-pressed": "false" }, K.icon("eye"), h("span", null, "Show"), h("span", { class: "sr-only" }, " password"));
          toggle.addEventListener("click", () => {
            const on = input.type === "password";
            input.type = on ? "text" : "password";
            toggle.setAttribute("aria-pressed", String(on));
            toggle.children[1].textContent = on ? "Hide" : "Show";
          });
          control = h("div", { class: "ac-pw" }, input, toggle);
        }
        const label = h("label", { class: "ac-label", for: id }, o.label);
        const el = h("div", { class: "ac-field" },
          o.labelEnd ? h("div", { class: "ac-labelrow" }, label, o.labelEnd) : label,
          o.hint ? h("p", { class: "ac-hint", id: hintId }, o.hint) : null,
          control, o.after || null, err);
        return {
          el, input, id, label: o.label,
          setError(msg) {
            input.setAttribute("aria-invalid", msg ? "true" : "false");
            err.replaceChildren(...(msg ? [h("span", { class: "ac-err__ic", "aria-hidden": "true" }, K.icon("fail")), h("span", null, h("span", { class: "sr-only" }, "Error: "), msg)] : []));
          },
          value: () => input.value,
        };
      }

      /** error summary: focusable, links to each field (focus moves there, the page hash never changes) */
      function summaryBox() {
        const tid = ctx.uid("sum");
        const box = h("div", { class: "ac-summary", role: "alert", tabindex: "-1", "aria-labelledby": tid, hidden: true });
        box.show = (heading, items, line) => {
          box.replaceChildren(...[
            h("h4", { id: tid }, h("span", { class: "ac-err__ic", "aria-hidden": "true" }, K.icon("fail")), heading),
            line ? h("p", null, line) : null,
            items && items.length ? h("ul", null, items.map((it) => {
              const a = h("a", { href: "#" + it.field.id }, it.msg);
              a.addEventListener("click", (e) => { e.preventDefault(); it.field.input.focus(); });
              return h("li", null, a);
            })) : null].filter(Boolean));
          box.hidden = false;
          box.focus({ preventScroll: false });
        };
        box.clear = () => { box.hidden = true; box.replaceChildren(); };
        return box;
      }
      /** a primary submit button with a busy state (aria-disabled, spinner, label change) */
      function submitBtn(label, busyLabel) {
        const text = h("span", null, label);
        const b = h("button", { type: "submit", class: "uk-btn uk-btn--primary uk-btn--lg uk-btn--full ac-submit" }, h("span", { class: "ac-spin", "aria-hidden": "true" }), text);
        b.busy = (on) => { b.setAttribute("aria-disabled", on ? "true" : "false"); text.textContent = on ? busyLabel : label; };
        b.busy(false);
        b.isBusy = () => b.getAttribute("aria-disabled") === "true";
        return b;
      }
      const validEmail = (v) => { v = v.trim(); return !v ? "Enter your email address." : v.length > 254 || !EMAIL_RE.test(v) ? "Enter an email address like name@example.com." : ""; };

      function signInForm(show) {
        const summary = summaryBox();
        const forgot = h("button", { type: "button", class: "ac-forgot" }, "Forgot password?");
        forgot.addEventListener("click", () => say("Preview only: password reset arrives with real accounts."));
        const email = field({ name: "email", label: "Email", type: "email", autocomplete: "username", attrs: { inputmode: "email", spellcheck: "false", autocapitalize: "none" } });
        const pw = field({ name: "password", label: "Password", type: "password", autocomplete: "current-password", labelEnd: forgot });
        const btn = submitBtn("Sign in", "Signing in…");
        let tried = false;
        const check = () => {
          const out = [];
          const e1 = validEmail(email.value()); email.setError(e1); if (e1) out.push({ field: email, msg: e1 });
          const e2 = pw.value() ? "" : "Enter your password."; pw.setError(e2); if (e2) out.push({ field: pw, msg: e2 });
          return out;
        };
        [email, pw].forEach((f) => f.input.addEventListener("input", () => { if (tried) check(); }));
        const form = h("form", { class: "ac-form", novalidate: true }, email.el, pw.el, btn);
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          if (btn.isBusy()) return;
          tried = true;
          const errs = check();
          if (errs.length) { summary.show(errs.length === 1 ? "Please check one thing" : "Please check " + errs.length + " things", errs); return; }
          summary.clear();
          btn.busy(true);
          const end = progress(btn);
          later(() => {
            btn.busy(false);
            end();
            const ok = email.value().trim().toLowerCase() === DEMO.email && pw.value().length >= 12 && utf8Bytes(pw.value()) <= 256;
            if (ok) { setUser(Object.assign({}, DEMO), "Signed in as " + DEMO.name + "."); return; }
            // generic: never say which of the two was wrong
            pw.input.value = "";
            summary.show("Email or password is incorrect", null, "Check both and try again, or reset your password.");
          }, ctx.reducedMotion ? 300 : 800);
        });
        return h("div", null,
          h("div", { class: "ac-formhead" }, h("h3", null, "Welcome back"), h("p", null, "Sign in with the email you used to create your account.")),
          summary, form,
          h("p", { class: "ac-switch" }, "New to SafePlate? ", h("button", { type: "button", onclick: () => show("create", true, true) }, "Create an account")));
      }

      function createForm(show) {
        const summary = summaryBox();
        const ruleIcon = h("span", { "aria-hidden": "true" }, K.icon("info"));
        const ruleN = h("span", { class: "ac-rule__n" });
        const rule = h("p", { class: "ac-rule", "aria-hidden": "true" }, ruleIcon, h("span", null, "12 to 72 characters"), ruleN);
        const name = field({ name: "name", label: "Name", autocomplete: "name", attrs: { autocapitalize: "words", maxlength: "120" } });
        const email = field({ name: "email", label: "Email", type: "email", autocomplete: "email", hint: "We send alerts here. Never shared or sold.", attrs: { inputmode: "email", spellcheck: "false", autocapitalize: "none" } });
        const pw = field({ name: "new-password", label: "Password", type: "password", autocomplete: "new-password", hint: "Use 12 to 72 characters. A few words together is easy to remember.", after: rule });
        function paintRule() {
          const v = pw.value(), n = Array.from(v).length, ok = v.length >= 12 && utf8Bytes(v) <= 72;
          rule.classList.toggle("is-met", ok);
          ruleIcon.replaceChildren(K.icon(ok ? "check" : utf8Bytes(v) > 72 ? "conditional" : "info"));
          ruleN.textContent = n ? "· " + n + (n === 1 ? " character" : " characters") + (ok ? ", good" : utf8Bytes(v) > 72 ? ", too long" : "") : "";
        }
        pw.input.addEventListener("input", paintRule);
        paintRule();
        const btn = submitBtn("Create account", "Creating your account…");
        let tried = false;
        const check = () => {
          const out = [];
          const nv = name.value().trim();
          const e0 = !nv ? "Enter your name." : nv.length > 80 ? "Use 80 characters or fewer for your name." : "";
          name.setError(e0); if (e0) out.push({ field: name, msg: e0 });
          const e1 = validEmail(email.value()); email.setError(e1); if (e1) out.push({ field: email, msg: e1 });
          const v = pw.value();
          const e2 = !v ? "Create a password." : v.length < 12 ? "Use at least 12 characters." : utf8Bytes(v) > 72 ? "Use at most 72 bytes (about 72 plain characters)." : "";
          pw.setError(e2); if (e2) out.push({ field: pw, msg: e2 });
          return out;
        };
        [name, email, pw].forEach((f) => f.input.addEventListener("input", () => { if (tried) check(); }));
        const form = h("form", { class: "ac-form", novalidate: true }, name.el, email.el, pw.el,
          h("p", { class: "ac-legal" }, "By creating an account you agree to the ", h("a", { href: ctx.href("account"), onclick: (e) => { e.preventDefault(); say("Preview only: the terms page isn't written yet."); } }, "terms"), " and ", h("a", { href: ctx.href("account"), onclick: (e) => { e.preventDefault(); say("Preview only: the privacy notice isn't written yet."); } }, "privacy notice"), "."),
          btn);
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          if (btn.isBusy()) return;
          tried = true;
          const errs = check();
          if (errs.length) { summary.show(errs.length === 1 ? "Please check one thing" : "Please check " + errs.length + " things", errs); return; }
          summary.clear();
          btn.busy(true);
          const end = progress(btn);
          later(() => {
            btn.busy(false);
            end();
            setUser({ name: name.value().trim(), email: email.value().trim().toLowerCase(), since: A.iso(A.now) }, "Account created. Signed in as " + name.value().trim() + ".");
          }, ctx.reducedMotion ? 300 : 900);
        });
        return h("div", null,
          h("div", { class: "ac-formhead" }, h("h3", null, "Create your account"), h("p", null, "Free. It takes a minute.")),
          summary, form,
          h("p", { class: "ac-switch" }, "Already have an account? ", h("button", { type: "button", onclick: () => show("signin", true, true) }, "Sign in")));
      }

      /* ---------------------------------------------------------------- signed in */
      function signedIn() {
        const u = state.user;
        const followN = h("b");
        const unreadN = h("b");
        const followSr = h("span", { class: "sr-only" }), unreadSr = h("span", { class: "sr-only" });
        const paintCounts = () => {
          const f = A.follows().length, n = A.unread();
          followN.textContent = String(f); unreadN.textContent = String(n);
          followSr.textContent = f === 1 ? " place you follow" : " places you follow";
          unreadSr.textContent = n === 1 ? " unread alert" : " unread alerts";
        };
        paintCounts();
        A.on("follows", paintCounts, ctx.signal);
        A.on("alerts", paintCounts, ctx.signal);
        const stat = (n, sr, label) => h("a", { class: "ac-stat", href: ctx.href("following") }, n, h("span", { "aria-hidden": "true" }, label), sr, K.icon("chevron-right"));
        const since = (() => { const d = A.parse(u.since || DEMO.since); return A.MONTHS[d.getMonth()] + " " + d.getFullYear(); })();
        const profile = h("section", { class: "ac-profile" },
          h("span", { class: "ac-avatar", "aria-hidden": "true" }, (u.name || u.email).trim().charAt(0).toUpperCase()),
          h("div", { class: "ac-profile__t" }, h("h3", null, u.name), h("p", null, u.email), h("p", null, "Member since " + since)),
          h("div", { class: "ac-stats" }, stat(followN, followSr, "Following"), stat(unreadN, unreadSr, "Unread alerts")));

        const cardHead = (icon, t, line, end) => h("div", { class: "ac-card__head" }, h("span", { class: "ac-ic", "aria-hidden": "true" }, K.icon(icon)), h("h3", null, t), end || null, line ? h("p", null, line) : null);
        const row = (t, line, end, cls) => h("li", { class: "ac-row" + (cls ? " " + cls : "") }, h("div", { class: "ac-row__t" }, h("b", null, t), h("span", null, line)), end || null);

        // email alerts (saved on change)
        const saved = h("p", { class: "ac-saved", "aria-hidden": "true" });
        let savedT = 0;
        const rname = ctx.uid("email-alerts");
        const radios = EMAIL.map((o) => {
          const inp = h("input", { type: "radio", name: rname, value: o.id, class: "ac-hide" });
          inp.checked = state.email === o.id;
          inp.addEventListener("change", () => {
            if (!inp.checked) return;
            state.email = o.id;
            saved.replaceChildren(K.icon("check"), "Saved");
            clearTimeout(savedT);
            savedT = later(() => saved.replaceChildren(), 3000);
            app.announce("Saved. Email: " + o.title.toLowerCase() + ".");
          });
          return h("label", { class: "ac-radio" }, inp, h("span", { class: "ac-radio__t" }, h("b", null, o.title), h("small", null, o.line)), h("span", { class: "ac-rdot", "aria-hidden": "true" }));
        });
        const alertsHid = ctx.uid("alerts-h");
        const alertsCard = h("section", { class: "ac-card" },
          h("div", { class: "ac-card__head" }, h("span", { class: "ac-ic", "aria-hidden": "true" }, K.icon("bell")), h("h3", { id: alertsHid }, "Email alerts"), saved, h("p", null, "Sent to " + u.email + ".")),
          h("fieldset", { class: "ac-fs", "aria-labelledby": alertsHid }, radios),
          h("p", { class: "ac-note" }, "New results for places you follow always appear in Following and on the bell."));

        const profileCard = h("section", { class: "ac-card" },
          cardHead("user", "Profile and sign-in", null),
          h("ul", { class: "ac-rows", role: "list" },
            row("Name", u.name),
            row("Email", u.email),
            row("Password", "At least 12 characters", K.button({ label: "Change", variant: "secondary", size: "sm", srLabel: "password", onClick: () => say("Preview only: changing your password arrives with real accounts.") }))));

        const delBtn = K.button({ label: "Delete account", variant: "secondary", size: "sm" });
        delBtn.addEventListener("click", () => confirmDelete(delBtn));
        const privacyCard = h("section", { class: "ac-card" },
          cardHead("shield", "Data and privacy", "What we keep, and how to take it with you."),
          h("ul", { class: "ac-rows", role: "list" },
            row("Location", "Used for each search only, never stored or logged.", h("span", { class: "ac-tag" }, K.icon("lock"), "Not stored"), "ac-row--loc"),
            row("Download your data", "Your account, the places you follow and your alert settings, as a file.", K.button({ label: "Request", variant: "secondary", size: "sm", srLabel: "a copy of your data", onClick: () => say("Preview only: the download arrives with real accounts.") })),
            row("Delete your account", "Removes your account, follows and alerts. City results stay public.", delBtn)));

        const res = (kind, line) => h("div", { class: "ac-res" }, K.status(kind), h("p", null, line));
        const disc = (t, kids) => {
          const id = ctx.uid("about");
          const btn = h("button", { type: "button", class: "ac-disc__btn", "aria-expanded": "false", "aria-controls": id }, h("span", null, t), K.icon("chevron-down"));
          const body = h("div", { class: "ac-disc__body", id, hidden: true }, kids);
          btn.addEventListener("click", () => { const open = body.hidden; body.hidden = !open; btn.setAttribute("aria-expanded", String(open)); });
          return h("li", null, btn, body);
        };
        const aboutCard = h("section", { class: "ac-card" },
          cardHead("database", "About the data", "Data: City of Boston, Analyze Boston · as of " + K.data.asOfLabel),
          h("ul", { class: "ac-disc", role: "list" },
            disc("Where results come from", h("p", null, "Every result comes from the City of Boston's food inspection records, published on Analyze Boston. We load new results as the City publishes them; each one shows its inspection date.")),
            disc("What Pass, Conditional and Fail mean", [
              res("pass", "The kitchen met the food code on the day of the inspection."),
              res("conditional", "Problems were found that must be fixed by a set date, then checked again."),
              res("fail", "Serious problems were found. The City re-inspects, and the result can change.")]),
            disc("How the risk estimate works", h("p", null, "Risk is SafePlate's estimate from a place's inspections over the last 24 months, 0–100, lower is better. It is not a City rating.")),
            disc("Insights across Boston", [h("p", null, "Pass rates, common violations and neighborhoods, for the 12 months ending Oct 31, 2026."), K.textLink({ label: "Open Insights", href: ctx.href("insights") })])));

        const outBtn = K.button({ label: "Sign out", variant: "secondary", icon: "logout" });
        outBtn.setAttribute("data-ui-action", "");
        outBtn.addEventListener("click", () => {
          state.tab = "signin";
          setUser(null, "Signed out.");
          say("Signed out. Your follows stay saved to your account.", "check");
        });
        const signOut = h("div", { class: "ac-out" }, h("p", null, "Signed in as " + u.email), outBtn);

        return [
          header("Account", null),
          profile,
          h("div", { class: "ac-grid" },
            h("div", { class: "ac-col" }, alertsCard, profileCard),
            h("div", { class: "ac-col" }, privacyCard, aboutCard, signOut)),
        ];
      }

      /* delete: a confirm sheet (phone: bottom sheet; desktop: side panel). Preview only: nothing is deleted. */
      let delSheet = null;
      function confirmDelete(opener) {
        if (!delSheet) delSheet = O.sheet(ctx, app.el, { title: "Delete your account?" });
        const cancel = K.button({ label: "Keep my account", variant: "secondary", size: "lg", onClick: () => delSheet.close(true) });
        const go = K.button({ label: "Delete account", variant: "primary", size: "lg", onClick: () => { delSheet.close(true); say("Preview only: nothing was deleted."); } });
        delSheet.body.replaceChildren(h("div", { class: "ac-confirm" },
          h("p", null, "This removes:"),
          h("ul", null, h("li", null, "your account and email address"), h("li", null, "the " + A.follows().length + " places you follow"), h("li", null, "your alerts and email settings")),
          h("p", { class: "ac-muted" }, "City inspection results stay public. This can't be undone. You can download your data first.")));
        delSheet.foot.replaceChildren(cancel, go);
        delSheet.open(opener);
      }

      render(false);
      return { destroy() {} };
    },
  });
})();
