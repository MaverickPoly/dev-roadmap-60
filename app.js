/* Dev roadmap tracker. State lives in one object S, cached in localStorage and
   mirrored to the viewer's private db doc when the db capability is available. */
(function () {
  "use strict";
  var LS = "devroadmap.v1", TLS = "devroadmap.timer.v1";
  var TYPES = {
    learn:  { label: "Learn",                 color: "--c-learn" },
    hand:   { label: "Hand-code, AI off",     color: "--c-hand" },
    build:  { label: "Build",                 color: "--c-build" },
    verify: { label: "Done when",             color: "--c-verify" },
    review: { label: "Review and ship",       color: "--c-review" }
  };
  var ORDER = ["learn", "hand", "build", "verify", "review"];
  var N = DAYS.length;
  var TLABELS = { learn: "Learn", hand: "Hand-code", build: "Build", review: "Review" };

  /* ---------- helpers ---------- */
  function h(tag, props) {
    var e = document.createElement(tag);
    if (props) for (var k in props) {
      var v = props[k];
      if (v == null || v === false) continue;
      if (k === "class") e.className = v;
      else if (k === "text") e.textContent = v;
      else if (k === "style") e.setAttribute("style", v);
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
      else if (k === "value") e.value = v;
      else if (k === "checked") e.checked = !!v;
      else e.setAttribute(k, v === true ? "" : v);
    }
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(e, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(e, x); }); return; }
    e.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
  }
  function rich(text) { /* `code` spans, no HTML injection */
    var span = document.createElement("span");
    String(text).split("`").forEach(function (part, i) {
      if (i % 2) { var c = document.createElement("code"); c.textContent = part; span.appendChild(c); }
      else span.appendChild(document.createTextNode(part));
    });
    return span;
  }
  function pad(n) { return n < 10 ? "0" + n : String(n); }
  function key(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parse(s) { var p = String(s).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function dayDate(n) { var d = parse(S.start); d.setDate(d.getDate() + n - 1); return d; }
  function fmt(d) { return WD[d.getDay()] + " " + d.getDate() + " " + MON[d.getMonth()]; }
  function dayIndexOf(date) {
    var a = parse(key(date)), b = parse(S.start);
    return Math.round((a - b) / 864e5) + 1;
  }
  function debounce(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }
  function toast(msg) {
    var t = h("div", { class: "toast", role: "status", text: msg });
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600);
  }

  /* ---------- state ---------- */
  function blank() {
    return { v: 1, updated: 0, start: START_DEFAULT, checks: {}, active: {}, notes: {}, time: {}, log: [],
             reviews: {}, score: {}, gates: {}, flag: {}, flagInfo: {}, setup: {}, used: {}, baseline: "" };
  }
  function thaw(o) { return Object.assign(blank(), JSON.parse(JSON.stringify(o || {}))); }
  var S = blank();
  try { var raw = localStorage.getItem(LS); if (raw) S = thaw(JSON.parse(raw)); } catch (e) {}
  function saveLocal() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
  var pushRemoteSoon = debounce(pushRemote, 1200);
  function touch() { S.updated = Date.now(); saveLocal(); pushRemoteSoon(); }

  /* ---------- sync ---------- */
  var docRef = null, writing = false, again = false;
  function setSync(state) {
    var el = document.getElementById("sync"); if (!el) return;
    var map = { ok: ["ok", "Saved to your account"], local: ["", "Saved on this device"], warn: ["warn", "Account sync failed, saved on this device"], busy: ["", "Saving"] };
    var m = map[state] || map.local;
    el.className = "sync " + m[0]; el.querySelector("span").textContent = m[1];
  }
  async function pushRemote() {
    if (!docRef) return;
    if (writing) { again = true; return; }
    writing = true; setSync("busy");
    try { await docRef.set(JSON.parse(JSON.stringify(S))); setSync("ok"); }
    catch (e) { setSync("warn"); }
    writing = false;
    if (again) { again = false; pushRemote(); }
  }
  function withTimeout(p, ms) {
    return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej(new Error("timeout")); }, ms); })]);
  }
  async function initSync() {
    try {
      if (!window.claude || !window.claude.use) { setSync("local"); return; }
      var db = await withTimeout(window.claude.use("db"), 10000);
      var user = await withTimeout(window.claude.use("user"), 10000);
      if (!db || !user) { setSync("local"); return; }
      var uid = await user.id();
      docRef = db.doc("data/users/" + uid + "/progress");
      var snap = await withTimeout(docRef.get(), 10000);
      var cached = snap.metadata && snap.metadata.fromCache;
      if (snap.exists) {
        var r = snap.data();
        if ((r.updated || 0) > (S.updated || 0)) { S = thaw(r); saveLocal(); render(); }
        else if (!cached && (S.updated || 0) > (r.updated || 0)) pushRemote();
      } else if (!cached && S.updated) pushRemote();
      setSync("ok");
    } catch (e) { setSync("warn"); }
  }

  /* ---------- derived data ---------- */
  var TASKS = DAYS.map(function (d) {
    var n = d.n, out = [];
    d.learn.forEach(function (t, i) { out.push({ id: "d" + n + "l" + i, type: "learn", text: t }); });
    out.push({ id: "d" + n + "h", type: "hand", text: d.drill });
    d.build.forEach(function (t, i) { out.push({ id: "d" + n + "b" + i, type: "build", text: t }); });
    out.push({ id: "d" + n + "v", type: "verify", text: d.done });
    out.push({ id: "d" + n + "r0", type: "review", text: "Read every diff you accepted today" });
    out.push({ id: "d" + n + "r1", type: "review", text: "Write today's dev-log entry (Log tab)" });
    out.push({ id: "d" + n + "r2", type: "review", text: "Commit and push to your public repo" });
    return out;
  });
  function dayProgress(n) {
    var ts = TASKS[n - 1], done = ts.filter(function (t) { return S.checks[t.id]; }).length;
    return { done: done, total: ts.length, frac: done / ts.length, complete: done === ts.length };
  }
  function allProgress() {
    var done = 0, total = 0, days = 0;
    for (var n = 1; n <= N; n++) { var p = dayProgress(n); done += p.done; total += p.total; if (p.complete) days++; }
    return { done: done, total: total, days: days };
  }
  function minutesOf(n) { var t = S.time[n] || {}; return Object.keys(t).reduce(function (a, k) { return a + (t[k] || 0); }, 0); }
  function totalMinutes() { var m = 0; for (var n = 1; n <= N; n++) m += minutesOf(n); return m; }
  function streak() {
    var d = new Date(), c = 0;
    if (!S.active[key(d)]) d.setDate(d.getDate() - 1);
    while (S.active[key(d)]) { c++; d.setDate(d.getDate() - 1); }
    return c;
  }
  function currentDay() {
    var n = dayIndexOf(new Date());
    return { raw: n, n: Math.min(N, Math.max(1, n)), state: n < 1 ? "before" : n > N ? "after" : "live" };
  }
  function hrs(min) { return (min / 60).toFixed(1); }

  /* ---------- actions ---------- */
  function setTask(id, on) {
    if (on) { S.checks[id] = key(new Date()); S.active[key(new Date())] = true; }
    else delete S.checks[id];
    touch();
  }
  function completeDay(n, on) {
    TASKS[n - 1].forEach(function (t) { if (on) { S.checks[t.id] = S.checks[t.id] || key(new Date()); } else delete S.checks[t.id]; });
    if (on) S.active[key(new Date())] = true;
    touch(); render(true);
  }
  function addMinutes(n, type, m) {
    S.time[n] = S.time[n] || {}; S.time[n][type] = Math.max(0, (S.time[n][type] || 0) + m);
    if (m > 0) S.active[key(new Date())] = true;
    touch();
  }

  /* ---------- timer ---------- */
  var T = { mins: 50, type: "build", day: 1, endAt: null, remaining: 50 * 60000 };
  try { var tr = localStorage.getItem(TLS); if (tr) T = Object.assign(T, JSON.parse(tr)); } catch (e) {}
  function saveT() { try { localStorage.setItem(TLS, JSON.stringify(T)); } catch (e) {} }
  function tRemaining() { return T.endAt ? Math.max(0, T.endAt - Date.now()) : T.remaining; }
  function tFace() { var s = Math.ceil(tRemaining() / 1000); return pad(Math.floor(s / 60)) + ":" + pad(s % 60); }
  function tReset() { T.endAt = null; T.remaining = T.mins * 60000; saveT(); }
  function tStart(n) { if (!T.endAt) { T.day = n; T.endAt = Date.now() + T.remaining; saveT(); } }
  function tPause() { if (T.endAt) { T.remaining = tRemaining(); T.endAt = null; saveT(); } }
  function tLog() {
    var elapsed = Math.floor((T.mins * 60000 - tRemaining()) / 60000);
    if (elapsed >= 1) { addMinutes(T.day, T.type, elapsed); toast("Logged " + elapsed + " min of " + TLABELS[T.type] + " on Day " + T.day); }
    tReset();
  }
  function beep() {
    try { var C = window.AudioContext || window.webkitAudioContext, c = new C(), o = c.createOscillator(), g = c.createGain();
      o.connect(g); g.connect(c.destination); g.gain.value = 0.08; o.frequency.value = 660; o.start(); setTimeout(function () { o.stop(); c.close(); }, 350); } catch (e) {}
  }
  setInterval(function () {
    var face = document.getElementById("tface"), btn = document.getElementById("tgo");
    if (T.endAt && tRemaining() <= 0) {
      addMinutes(T.day, T.type, T.mins); toast("Timer done: " + T.mins + " min logged on Day " + T.day); beep(); tReset(); document.title = BASE_TITLE;
      render(true); return;
    }
    if (face) face.textContent = tFace();
    document.title = T.endAt ? tFace() + " · " + BASE_TITLE : BASE_TITLE;
    if (btn) btn.textContent = T.endAt ? "Pause" : "Start";
  }, 500);
  var BASE_TITLE = document.title;

  /* ---------- shared components ---------- */
  function bar(frac) { return h("div", { class: "bar", role: "progressbar", "aria-valuenow": Math.round(frac * 100), "aria-valuemin": "0", "aria-valuemax": "100" }, h("i", { style: "width:" + Math.round(frac * 100) + "%" })); }
  function strip(selected) {
    var cur = currentDay(), wrap = h("div", { class: "strip-wrap" });
    var s = h("div", { class: "strip", role: "list", "aria-label": N + " days" });
    DAYS.forEach(function (d) {
      var p = dayProgress(d.n), cls = "cell";
      if (p.complete) cls += " done";
      if (cur.state === "live" && cur.n === d.n) cls += " today";
      if (selected === d.n) cls += " sel";
      if (WEEKS.some(function (w) { return w.days[0] === d.n && w.days[0] !== 1 && w.days[0] !== 31; })) cls += " wk";
      var a = h("a", { class: cls, href: "#day-" + d.n, role: "listitem", title: "Day " + d.n + ": " + d.title + " (" + p.done + "/" + p.total + ")", "aria-label": "Day " + d.n + ", " + Math.round(p.frac * 100) + " percent done" },
        h("div", { class: "fill", style: "height:" + Math.round(p.frac * 100) + "%" }), h("span", { class: "num", text: d.n }));
      s.appendChild(a);
    });
    wrap.appendChild(s);
    wrap.appendChild(h("div", { class: "legend" }, h("span", null, h("i", { style: "background:var(--accent)" }), "Day complete"), h("span", null, h("i", { style: "background:var(--accent-soft)" }), "Partly done"), h("span", null, h("i", { style: "outline:2px solid var(--today);border-color:transparent" }), "Today")));
    return wrap;
  }
  function hero(n) {
    var d = DAYS[n - 1], cur = currentDay(), date = dayDate(n), badge;
    var diff = n - (cur.raw), p = dayProgress(n);
    if (cur.state === "live" && n === cur.n) badge = h("span", { class: "badge today", text: "Today" });
    else if (cur.state === "before" && n === 1) badge = h("span", { class: "badge accent", text: "Starts in " + (1 - cur.raw) + " day" + (1 - cur.raw === 1 ? "" : "s") });
    else if (!p.complete && n < cur.raw) badge = h("span", { class: "badge", text: "Behind" });
    else if (p.complete) badge = h("span", { class: "badge good", text: "Complete" });
    var week = WEEKS.filter(function (w) { return n >= w.days[0] && n <= w.days[1]; })[0];
    return h("div", { class: "hero" },
      h("div", { class: "bignum num" }, pad(n), h("small", { text: "/ " + N })),
      h("div", null,
        h("div", { class: "row" }, h("span", { class: "eyebrow", text: fmt(date) + " · Week " + week.n + ": " + week.title }), badge),
        h("h1", { text: d.title }),
        h("p", { text: d.focus })));
  }
  function taskCard(n) {
    var d = DAYS[n - 1], ts = TASKS[n - 1], p = dayProgress(n);
    var card = h("section", { class: "card", "aria-label": "Tasks for day " + n });
    card.appendChild(h("div", { class: "row" },
      h("h2", { text: "Tasks" }), h("span", { class: "badge num", text: p.done + " / " + p.total }), h("div", { class: "spacer" }),
      h("button", { class: "btn sm", type: "button", onclick: function () { completeDay(n, !p.complete); } }, p.complete ? "Clear all" : "Complete day")));
    card.appendChild(h("div", { style: "margin-top:10px" }, bar(p.frac)));
    ORDER.forEach(function (type) {
      var items = ts.filter(function (t) { return t.type === type; });
      if (!items.length) return;
      var g = h("div", { class: "group", style: "--gc:var(" + TYPES[type].color + ")" }, h("h3", { text: TYPES[type].label }));
      items.forEach(function (t) {
        var cb = h("input", { type: "checkbox", id: "t-" + t.id, checked: !!S.checks[t.id], onchange: function (e) { setTask(t.id, e.target.checked); render(true); } });
        g.appendChild(h("label", { class: "task", for: "t-" + t.id }, cb, h("span", { class: "t" }, rich(t.text))));
      });
      card.appendChild(g);
    });
    var min = S.checks["d" + n + "h"] && S.checks["d" + n + "r2"];
    card.appendChild(h("div", { class: "mvd" + (min ? " ok" : "") }, min ? "Minimum viable day met: drill done and code pushed. Anything more is a bonus." : "Minimum viable day: finish the hand-code drill and push one commit. Do that on bad days."));
    return card;
  }
  function timerCard(n) {
    var c = h("section", { class: "card", "aria-label": "Focus timer" });
    c.appendChild(h("h2", { text: "Focus timer" }));
    c.appendChild(h("div", { class: "chips", style: "margin-top:10px", role: "group", "aria-label": "Block type" },
      Object.keys(TLABELS).map(function (k) { return h("button", { class: "chip", type: "button", "aria-pressed": String(T.type === k), onclick: function () { T.type = k; saveT(); render(true); } }, TLABELS[k]); })));
    c.appendChild(h("div", { class: "timer-face", id: "tface", "aria-live": "off", text: tFace() }));
    c.appendChild(h("div", { class: "chips", role: "group", "aria-label": "Length" },
      [25, 50, 60, 90].map(function (m) { return h("button", { class: "chip", type: "button", "aria-pressed": String(T.mins === m), disabled: T.endAt ? true : null, onclick: function () { T.mins = m; tReset(); render(true); } }, m + " min"); })));
    c.appendChild(h("div", { class: "row", style: "margin-top:12px" },
      h("button", { class: "btn primary", id: "tgo", type: "button", onclick: function () { if (T.endAt) tPause(); else tStart(n); render(true); } }, T.endAt ? "Pause" : "Start"),
      h("button", { class: "btn", type: "button", onclick: function () { tPause(); tLog(); render(true); } }, "Log and reset"),
      h("button", { class: "btn ghost", type: "button", onclick: function () { tReset(); render(true); } }, "Discard")));
    var t = S.time[n] || {};
    c.appendChild(h("p", { class: "small muted", style: "margin-top:12px" }, "Day " + n + " logged: " + hrs(minutesOf(n) * 1) + " h. " +
      Object.keys(TLABELS).map(function (k) { return TLABELS[k] + " " + (t[k] || 0) + "m"; }).join(", ")));
    c.appendChild(h("div", { class: "row small" },
      h("span", { class: "muted", text: "Add manually:" }),
      h("button", { class: "btn sm", type: "button", onclick: function () { addMinutes(n, T.type, 15); render(true); } }, "+15 min " + TLABELS[T.type]),
      h("button", { class: "btn sm ghost", type: "button", onclick: function () { addMinutes(n, T.type, -15); render(true); } }, "-15")));
    return c;
  }
  var saveNotesSoon = debounce(function () { touch(); }, 600);
  function notesCard(n) {
    var ta = h("textarea", { id: "notes-" + n, "aria-label": "Notes for day " + n, placeholder: "What clicked, what broke, links, questions for later…", maxlength: "4000", oninput: function (e) { S.notes[n] = e.target.value; S.updated = Date.now(); saveLocal(); saveNotesSoon(); } });
    ta.value = S.notes[n] || "";
    return h("section", { class: "card" }, h("h2", { text: "Day " + n + " notes" }), h("div", { style: "margin-top:10px" }, ta));
  }
  function resCard(n) {
    var d = DAYS[n - 1], c = h("section", { class: "card" }, h("h2", { text: "Resources for today" }));
    var ul = h("ul", { class: "reslist", style: "margin-top:8px" });
    d.res.forEach(function (id) { ul.appendChild(resItem(id, false)); });
    c.appendChild(ul);
    c.appendChild(h("p", { class: "small muted", style: "margin-top:8px" }, "One primary source per day. More is not better; building is."));
    return c;
  }
  function resItem(id, showDays) {
    var r = RES[id];
    var cb = h("input", { type: "checkbox", id: "u-" + id + (showDays ? "-all" : ""), "aria-label": "Mark " + r.t + " as used", checked: !!S.used[id], onchange: function (e) { if (e.target.checked) S.used[id] = 1; else delete S.used[id]; touch(); } });
    var li = h("li", null, cb, h("div", { class: "rt" },
      h("a", { href: r.u, target: "_blank", rel: "noopener noreferrer", text: r.t }),
      h("div", { class: "small muted" }, h("span", { class: "kind", text: r.k }), " · " + r.n)));
    if (showDays) {
      var days = DAYS.filter(function (d) { return d.res.indexOf(id) >= 0; });
      if (days.length) li.querySelector(".rt").appendChild(h("div", { class: "chips", style: "margin-top:4px" }, days.map(function (d) { return h("a", { class: "badge", href: "#day-" + d.n, text: "Day " + d.n }); })));
    }
    return li;
  }

  /* ---------- views ---------- */
  function dayLayout(n) {
    var left = taskCard(n), right = h("div", { class: "stack" }, timerCard(n), notesCard(n), resCard(n));
    return h("div", { class: "grid2" }, left, right);
  }
  function viewToday() {
    var cur = currentDay(), ap = allProgress(), frag = h("div");
    frag.appendChild(hero(cur.n));
    frag.appendChild(h("div", { class: "tiles" },
      tile(Math.round(ap.done / ap.total * 100) + "%", "tasks done (" + ap.done + " of " + ap.total + ")"),
      tile(ap.days + " / " + N, "days complete"),
      tile(String(streak()), "day streak"),
      tile(hrs(totalMinutes()), "hours logged")));
    frag.appendChild(strip(cur.n));
    if (cur.state === "after") frag.appendChild(h("div", { class: "card", style: "margin-bottom:14px" }, "All " + N + " days are over. Open Checkpoints to fill in the scorecard and write your six-month plan."));
    frag.appendChild(dayLayout(cur.n));
    return frag;
  }
  function tile(v, l) { return h("div", { class: "tile" }, h("b", { text: v }), h("span", { text: l })); }
  function viewDay(n) {
    var frag = h("div");
    var p = dayProgress(n);
    frag.appendChild(h("div", { class: "daynav" },
      h("a", { class: "btn sm", href: n > 1 ? "#day-" + (n - 1) : "#plan", "aria-label": "Previous day" }, "← " + (n > 1 ? "Day " + (n - 1) : "Plan")),
      h("a", { class: "btn sm", href: n < N ? "#day-" + (n + 1) : "#checkpoints", "aria-label": "Next day" }, (n < N ? "Day " + (n + 1) : "Checkpoints") + " →"),
      h("div", { class: "spacer" }), h("a", { class: "btn sm ghost", href: "#today", text: "Back to today" })));
    frag.appendChild(hero(n)); frag.appendChild(strip(n)); frag.appendChild(dayLayout(n));
    return frag;
  }
  function viewPlan() {
    var frag = h("div"), q = "", hide = false;
    var list = h("div");
    var search = h("input", { type: "search", id: "plan-q", placeholder: "Search days and tasks (press /)", "aria-label": "Search days and tasks", oninput: function (e) { q = e.target.value.toLowerCase(); draw(); } });
    var hideBtn = h("button", { class: "chip", type: "button", "aria-pressed": "false", onclick: function () { hide = !hide; hideBtn.setAttribute("aria-pressed", String(hide)); draw(); } }, "Hide completed days");
    frag.appendChild(h("div", { class: "row", style: "margin-bottom:16px" }, h("div", { style: "flex:1;min-width:220px" }, search), hideBtn));
    frag.appendChild(list);
    function match(d) {
      if (!q) return true;
      var hay = (d.title + " " + d.focus + " " + d.drill + " " + d.learn.join(" ") + " " + d.build.join(" ") + " " + d.done).toLowerCase();
      return hay.indexOf(q) >= 0;
    }
    function draw() {
      list.textContent = "";
      var any = false;
      WEEKS.forEach(function (w) {
        var ds = DAYS.filter(function (d) { return d.n >= w.days[0] && d.n <= w.days[1] && match(d) && !(hide && dayProgress(d.n).complete); });
        var dn = 0, tot = 0;
        for (var n = w.days[0]; n <= w.days[1]; n++) { var p = dayProgress(n); dn += p.done; tot += p.total; }
        if (!ds.length) return; any = true;
        PHASES.forEach(function (ph) { if (ph.days[0] === w.days[0]) list.appendChild(h("div", { style: "margin:8px 0 14px;padding-bottom:8px;border-bottom:2px solid var(--ink)" }, h("div", { class: "eyebrow", text: ph.name }), h("p", { class: "muted", style: "margin:2px 0 0", text: ph.goal }))); });
        var sec = h("section", { class: "week" },
          h("div", { class: "week-head" }, h("h2", { text: "Week " + w.n + ": " + w.title }), h("span", { class: "small muted num", text: fmt(dayDate(w.days[0])) + " to " + fmt(dayDate(w.days[1])) }), bar(dn / tot), h("span", { class: "small muted num", text: Math.round(dn / tot * 100) + "%" })),
          h("p", { class: "muted", text: w.goal }));
        ds.forEach(function (d) {
          var p = dayProgress(d.n), cur = currentDay();
          sec.appendChild(h("a", { class: "dayrow", href: "#day-" + d.n },
            h("div", { class: "dn", text: pad(d.n) }),
            h("div", { class: "dt" }, h("b", { text: d.title }), h("div", { class: "small muted", text: fmt(dayDate(d.n)) + " · " + d.focus })),
            bar(p.frac),
            h("span", { class: "badge num" + (p.complete ? " good" : cur.state === "live" && cur.n === d.n ? " today" : ""), text: p.complete ? "Done" : cur.state === "live" && cur.n === d.n ? "Today" : p.done + "/" + p.total })));
        });
        list.appendChild(sec);
      });
      if (!any) list.appendChild(h("p", { class: "empty", text: "No days match." }));
    }
    draw();
    return frag;
  }
  function viewResources() {
    var frag = h("div"), q = "", area = "All", unused = false, list = h("div");
    var search = h("input", { type: "search", id: "res-q", placeholder: "Search resources (press /)", "aria-label": "Search resources", oninput: function (e) { q = e.target.value.toLowerCase(); draw(); } });
    var chipRow = h("div", { class: "chips", role: "group", "aria-label": "Filter by area" });
    var unBtn = h("button", { class: "chip", type: "button", "aria-pressed": "false", onclick: function () { unused = !unused; unBtn.setAttribute("aria-pressed", String(unused)); draw(); } }, "Not used yet");
    ["All"].concat(AREAS).forEach(function (a) {
      var b = h("button", { class: "chip", type: "button", "aria-pressed": String(a === area), onclick: function () { area = a; Array.prototype.forEach.call(chipRow.children, function (c) { c.setAttribute("aria-pressed", String(c.textContent === area)); }); draw(); } }, a);
      chipRow.appendChild(b);
    });
    frag.appendChild(h("div", { style: "margin-bottom:12px" }, search));
    frag.appendChild(h("div", { class: "row", style: "margin-bottom:16px" }, chipRow, unBtn));
    frag.appendChild(list);
    frag.appendChild(h("p", { class: "small muted", text: "Links open the original sites and may move over time. Tick a resource when you have actually used it." }));
    function draw() {
      list.textContent = "";
      var any = false;
      AREAS.forEach(function (a) {
        if (area !== "All" && a !== area) return;
        var ids = Object.keys(RES).filter(function (id) {
          var r = RES[id];
          if (r.a !== a) return false;
          if (unused && S.used[id]) return false;
          return !q || (r.t + " " + r.n + " " + r.k).toLowerCase().indexOf(q) >= 0;
        });
        if (!ids.length) return; any = true;
        var ul = h("ul", { class: "reslist" });
        ids.forEach(function (id) { ul.appendChild(resItem(id, true)); });
        list.appendChild(h("section", { class: "card" }, h("h3", { text: a }), h("div", { style: "margin-top:6px" }, ul)));
      });
      if (!any) list.appendChild(h("p", { class: "empty", text: "No resources match." }));
    }
    draw();
    return frag;
  }
  function field(label, id, val, onchange, opts) {
    opts = opts || {};
    var inp = h(opts.area ? "textarea" : "input", { id: id, type: opts.area ? null : (opts.type || "text"), placeholder: opts.ph || "", maxlength: opts.max || "300", oninput: function (e) { onchange(e.target.value); S.updated = Date.now(); saveLocal(); saveNotesSoon(); } });
    inp.value = val || "";
    return h("div", null, h("label", { class: "f", for: id, text: label }), inp);
  }
  function checkItem(id, text, store, k) {
    var cb = h("input", { type: "checkbox", id: id, checked: !!store[k], onchange: function (e) { if (e.target.checked) store[k] = key(new Date()); else delete store[k]; if (e.target.checked) S.active[key(new Date())] = true; touch(); } });
    return h("label", { class: "task", for: id, style: "--gc:var(--accent)" }, cb, h("span", { class: "t" }, rich(text)));
  }
  function viewCheckpoints() {
    var frag = h("div", { class: "stack" });
    var setup = h("section", { class: "card" }, h("h2", { text: "Before Day 1 (about 2 hours)" }), h("div", { style: "margin-top:8px" }, SETUP.map(function (t, i) { return checkItem("s" + i, t, S.setup, "s" + i); })),
      field("Baseline: minutes from empty folder to CRUD API with auth, no agent", "baseline", S.baseline, function (v) { S.baseline = v; }, { ph: "e.g. 240 min, stuck on auth" }));
    frag.appendChild(setup);
    frag.appendChild(h("section", { class: "card" }, h("h2", { text: "Before Day 31 (about 1 hour)" }), h("div", { style: "margin-top:8px" }, SETUP2.map(function (t, i) { return checkItem("p2s" + i, t, S.setup, "p2s" + i); }))));
    var gates = h("div", { class: "grid2", style: "grid-template-columns:repeat(auto-fit,minmax(260px,1fr))" });
    GATES.forEach(function (g) {
      var done = g.items.filter(function (_, i) { return S.gates["g" + g.n + "-" + i]; }).length;
      gates.appendChild(h("section", { class: "card", style: "margin:0" }, h("div", { class: "row" }, h("h3", { text: "Week " + g.n + " gate" }), h("span", { class: "badge", text: "by " + g.when }), h("span", { class: "badge num " + (done === g.items.length ? "good" : ""), text: done + "/" + g.items.length })),
        h("div", { style: "margin-top:6px" }, g.items.map(function (t, i) { return checkItem("g" + g.n + "-" + i, t, S.gates, "g" + g.n + "-" + i); }))));
    });
    frag.appendChild(h("div", null, h("h2", { style: "margin-bottom:10px", text: "Weekly gates" }), gates, h("p", { class: "small muted", style: "margin-top:8px", text: "Miss a gate? Close it before new material and cut stretch items, not flagship work." })));
    var fl = h("section", { class: "card" }, h("h2", { text: "Flagship project" }),
      h("div", { class: "grid2", style: "grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-top:6px" },
        field("Name", "fl-name", S.flagInfo.name, function (v) { S.flagInfo.name = v; }, { ph: "Decide by Day 3" }),
        field("One-line pitch", "fl-pitch", S.flagInfo.pitch, function (v) { S.flagInfo.pitch = v; }),
        field("Repo URL", "fl-repo", S.flagInfo.repo, function (v) { S.flagInfo.repo = v; }, { ph: "https://github.com/…" }),
        field("Live URL", "fl-live", S.flagInfo.live, function (v) { S.flagInfo.live = v; }, { ph: "https://…" })),
      h("h3", { style: "margin-top:16px", text: "Must contain on Day 30" }),
      h("div", { style: "margin-top:6px" }, FLAGSHIP.map(function (t, i) { return checkItem("f" + i, t, S.flag, "f" + i); })),
      h("h3", { style: "margin-top:16px", text: "Options to choose from" }),
      h("ul", { class: "small", style: "padding-left:18px" }, FLAGSHIP_OPTIONS.map(function (o) { return h("li", null, h("b", { text: o[0] + ". " }), o[1]); })));
    frag.appendChild(fl);
    var p2 = h("section", { class: "card" }, h("h2", { text: "Product 2 (Days 52-60)" }),
      h("div", { class: "grid2", style: "grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-top:6px" },
        field("Name", "p2-name", S.flagInfo.p2name, function (v) { S.flagInfo.p2name = v; }),
        field("Who it is for and the problem", "p2-who", S.flagInfo.p2who, function (v) { S.flagInfo.p2who = v; }),
        field("Live URL", "p2-live", S.flagInfo.p2live, function (v) { S.flagInfo.p2live = v; }, { ph: "https://…" }),
        field("Pilot users so far", "p2-users", S.flagInfo.p2users, function (v) { S.flagInfo.p2users = v; }, { ph: "0" })),
      h("h3", { style: "margin-top:16px", text: "Must be true on Day 60" }),
      h("div", { style: "margin-top:6px" }, PRODUCT2.map(function (t, i) { return checkItem("pr" + i, t, S.flag, "pr" + i); })));
    frag.appendChild(p2);
    var tb = h("table", { class: "tbl" }, h("thead", null, h("tr", null, ["Skill", "How to measure", "Day 0", "Day 30", "Day 60", "Day 30 target", "Day 60 target"].map(function (x) { return h("th", { text: x }); }))), h("tbody"));
    SCORE.forEach(function (s) {
      var a = h("input", { type: "text", id: "sc0-" + s.k, "aria-label": s.skill + " on day 0", maxlength: "60", oninput: function (e) { S.score[s.k + "0"] = e.target.value; S.updated = Date.now(); saveLocal(); saveNotesSoon(); } });
      var b = h("input", { type: "text", id: "sc30-" + s.k, "aria-label": s.skill + " on day 30", maxlength: "60", oninput: function (e) { S.score[s.k + "30"] = e.target.value; S.updated = Date.now(); saveLocal(); saveNotesSoon(); } });
      var c6 = h("input", { type: "text", id: "sc60-" + s.k, "aria-label": s.skill + " on day 60", maxlength: "60", oninput: function (e) { S.score[s.k + "60"] = e.target.value; S.updated = Date.now(); saveLocal(); saveNotesSoon(); } });
      a.value = S.score[s.k + "0"] || ""; b.value = S.score[s.k + "30"] || ""; c6.value = S.score[s.k + "60"] || "";
      tb.lastChild.appendChild(h("tr", null, h("td", null, h("b", { text: s.skill })), h("td", { text: s.how }), h("td", { style: "min-width:90px" }, a), h("td", { style: "min-width:90px" }, b), h("td", { style: "min-width:90px" }, c6), h("td", { text: s.target }), h("td", { text: s.t60 || "" })));
    });
    frag.appendChild(h("section", { class: "card" }, h("h2", { text: "Scorecard: Day 0, 30 and 60" }), h("p", { class: "muted small", text: "Fill Day 0 during setup, Day 30 on 19 Jan and Day 60 on 18 Feb. Honest numbers matter more than good ones." }), h("div", { class: "scroll-x" }, tb)));
    return frag;
  }
  function viewLog() {
    var frag = h("div", { class: "grid2" }), cur = currentDay();
    var d = { day: String(cur.n), shipped: "", broke: "", next: "" };
    try { var dr = JSON.parse(localStorage.getItem("devroadmap.draft") || "null"); if (dr) d = Object.assign(d, dr); } catch (e) {}
    function keepDraft() { try { localStorage.setItem("devroadmap.draft", JSON.stringify(d)); } catch (e) {} }
    var sel = h("select", { id: "lg-day", "aria-label": "Day", onchange: function (e) { d.day = e.target.value; keepDraft(); } }, DAYS.map(function (x) { return h("option", { value: x.n, text: "Day " + x.n + ": " + x.title }); }));
    sel.value = d.day;
    var s1 = h("textarea", { id: "lg-ship", maxlength: "1000", oninput: function (e) { d.shipped = e.target.value; keepDraft(); } }), s2 = h("textarea", { id: "lg-broke", maxlength: "1000", oninput: function (e) { d.broke = e.target.value; keepDraft(); } }), s3 = h("textarea", { id: "lg-next", maxlength: "600", oninput: function (e) { d.next = e.target.value; keepDraft(); } });
    s1.value = d.shipped; s2.value = d.broke; s3.value = d.next;
    var entries = h("div");
    function drawEntries() {
      entries.textContent = "";
      var l = S.log.slice().reverse();
      if (!l.length) entries.appendChild(h("p", { class: "empty", text: "No entries yet. Write one at the end of each day." }));
      l.forEach(function (e) {
        entries.appendChild(h("div", { class: "logentry" }, h("div", { class: "row" }, h("b", { text: "Day " + e.day }), h("span", { class: "small muted", text: new Date(e.ts).toLocaleString() }), h("div", { class: "spacer" }), h("button", { class: "btn sm ghost", type: "button", onclick: function () { S.log = S.log.filter(function (x) { return x.ts !== e.ts; }); touch(); drawEntries(); } }, "Delete")),
          h("dl", null, h("dt", { text: "Shipped" }), h("dd", { text: e.shipped || "-" }), h("dt", { text: "Broke or learned" }), h("dd", { text: e.broke || "-" }), h("dt", { text: "Tomorrow" }), h("dd", { text: e.next || "-" }))));
      });
    }
    var form = h("section", { class: "card" }, h("h2", { text: "Dev-log entry" }),
      h("label", { class: "f", for: "lg-day", text: "Day" }), sel,
      h("label", { class: "f", for: "lg-ship", text: "What shipped? Link it." }), s1,
      h("label", { class: "f", for: "lg-broke", text: "What broke or surprised me, and what did it teach me?" }), s2,
      h("label", { class: "f", for: "lg-next", text: "What must not slip tomorrow?" }), s3,
      h("div", { style: "margin-top:12px" }, h("button", { class: "btn primary", type: "button", onclick: function () {
        if (!d.shipped && !d.broke && !d.next) { toast("Write something first"); return; }
        S.log.push({ ts: Date.now(), day: +d.day, shipped: d.shipped, broke: d.broke, next: d.next }); S.active[key(new Date())] = true; touch();
        s1.value = s2.value = s3.value = ""; d.shipped = d.broke = d.next = ""; keepDraft(); drawEntries(); toast("Entry saved");
      } }, "Save entry")));
    var week = 1, revBox = h("div");
    function drawRev() {
      revBox.textContent = "";
      S.reviews[week] = S.reviews[week] || [];
      REVIEW_QS.forEach(function (q, i) {
        var ta = h("textarea", { id: "rv-" + week + "-" + i, style: "min-height:60px", maxlength: "800", oninput: function (e) { S.reviews[week][i] = e.target.value; S.updated = Date.now(); saveLocal(); saveNotesSoon(); } });
        ta.value = S.reviews[week][i] || "";
        revBox.appendChild(h("label", { class: "f", for: "rv-" + week + "-" + i, text: (i + 1) + ". " + q })); revBox.appendChild(ta);
      });
    }
    var weekChips = h("div", { class: "chips", style: "margin:10px 0 0", role: "group", "aria-label": "Week" }, WEEKS.map(function (x) { return x.n; }).map(function (w) {
      return h("button", { class: "chip", type: "button", "aria-pressed": String(w === week), onclick: function () { week = w; Array.prototype.forEach.call(weekChips.children, function (c, i) { c.setAttribute("aria-pressed", String(i + 1 === week)); }); drawRev(); } }, "Week " + w);
    }));
    var rev = h("section", { class: "card" }, h("h2", { text: "Weekly review (Sunday, 30 min)" }), weekChips, revBox);
    drawRev(); drawEntries();
    var left = h("div", { class: "stack" }, form, h("section", { class: "card" }, h("h2", { text: "Entries" }), h("div", { style: "margin-top:6px" }, entries)));
    var right = h("div", { class: "stack" }, rev, dataCard());
    frag.appendChild(left); frag.appendChild(right);
    return frag;
  }
  function summaryMd() {
    var ap = allProgress(), lines = ["# Roadmap progress", "", "Exported " + new Date().toLocaleString(), "", "- Tasks: " + ap.done + " / " + ap.total, "- Days complete: " + ap.days + " / " + N, "- Streak: " + streak() + " days", "- Hours logged: " + hrs(totalMinutes()), ""];
    DAYS.forEach(function (d) { var p = dayProgress(d.n); lines.push("- Day " + d.n + " (" + fmt(dayDate(d.n)) + ") " + d.title + ": " + p.done + "/" + p.total + (S.notes[d.n] ? " | " + S.notes[d.n].replace(/\s+/g, " ").slice(0, 160) : "")); });
    return lines.join("\n");
  }
  async function saveFile(name, text) {
    try {
      var dl = window.claude && window.claude.use ? await window.claude.use("downloads") : null;
      if (!dl) throw new Error("none");
      await dl.save({ filename: name, data: text }); toast("Saved " + name);
    } catch (e) {
      if (e && e.code === "declined") return;
      var box = document.getElementById("export-box"); if (box) { box.value = text; box.hidden = false; box.select(); }
      toast("Copy the text from the box below");
    }
  }
  function dataCard() {
    var box = h("textarea", { id: "export-box", hidden: true, "aria-label": "Export or import text", style: "margin-top:10px;font-family:var(--font-mono);font-size:12px" });
    var start = h("input", { type: "date", id: "start-date", "aria-label": "Start date", onchange: function (e) { if (e.target.value) { S.start = e.target.value; touch(); render(true); toast("Start date updated"); } } }); start.value = S.start;
    return h("section", { class: "card" }, h("h2", { text: "Data and settings" }),
      h("label", { class: "f", for: "start-date", text: "Day 1 date (change it if you start late; ticks stay)" }), start,
      h("div", { class: "row", style: "margin-top:12px" },
        h("button", { class: "btn", type: "button", onclick: function () { saveFile("roadmap-progress.md", summaryMd()); } }, "Export summary"),
        h("button", { class: "btn", type: "button", onclick: function () { saveFile("roadmap-backup.json", JSON.stringify(S, null, 2)); } }, "Backup JSON"),
        h("button", { class: "btn", type: "button", onclick: function () { box.hidden = false; box.value = ""; box.placeholder = "Paste a backup JSON here, then press Restore"; box.focus(); } }, "Paste to restore"),
        h("button", { class: "btn ghost", type: "button", onclick: function () {
          try { var o = JSON.parse(box.value); if (!o || typeof o !== "object" || o.v !== 1 || typeof o.checks !== "object") throw 0; S = thaw(o); S.updated = Date.now(); saveLocal(); pushRemoteSoon(); render(true); toast("Backup restored"); }
          catch (e) { toast("That is not a valid backup"); } } }, "Restore")),
      box,
      h("p", { class: "small muted", style: "margin-top:10px", text: "Progress is saved on this device and, when you are signed in, to your private account storage." }));
  }
  function viewPlaybook() {
    var frag = h("div", { class: "grid2" });
    var left = h("div", { class: "stack" },
      h("section", { class: "card" }, h("h2", { text: "The rule: AI writes, you own" }), h("p", { class: "muted", style: "margin-top:6px", text: "Let agents write most of the code, but never merge anything you cannot explain, run and debug yourself." }),
        h("ol", { style: "padding-left:20px;margin:10px 0 0" }, RULES.map(function (r) { return h("li", { style: "margin-bottom:8px" }, h("b", { text: r[0] + " " }), r[1]); }))),
      h("section", { class: "card" }, h("h2", { text: "Agent security checklist" }), h("p", { class: "muted small", style: "margin-top:6px", text: "Use it every time you give an agent a tool." }),
        h("div", { style: "margin-top:6px" }, AGENT_SEC.map(function (t, i) { return checkItem("as" + i, t, S.setup, "as" + i); }))));
    var tb = h("table", { class: "tbl" }, h("thead", null, h("tr", null, ["Block", "Full day (min)", "Light day (min)", "What happens"].map(function (x) { return h("th", { text: x }); }))), h("tbody", null, SCHEDULE.map(function (r) { return h("tr", null, r.map(function (c, i) { return h("td", { text: c, class: i ? "" : "" }); })); })));
    var right = h("div", { class: "stack" },
      h("section", { class: "card" }, h("h2", { text: "Daily schedule" }), h("div", { class: "scroll-x", style: "margin-top:8px" }, tb), h("p", { class: "small muted", style: "margin-top:8px", text: "Full day is about 6.5 hours. Use the light day (about 3 hours) when school is running, and the full schedule on weekends." })),
      h("section", { class: "card" }, h("h2", { text: "If you miss a day" }), h("p", { style: "margin-top:6px", text: "Do the minimum viable day: one hand-code drill and one commit. Do not repay lost hours, never move a week's end date, and drop starred or stretch items before touching flagship work." })),
      h("section", { class: "card" }, h("h2", { text: "Phase 2 principles (Days 31-60)" }), h("ul", { style: "padding-left:18px;margin:8px 0 0" }, PHASE2_NOTES.map(function (r) { return h("li", { style: "margin-bottom:6px" }, h("b", { text: r[0] + " " }), r[1]); }))),
      h("section", { class: "card" }, h("h2", { text: "Shortcuts" }), h("p", { class: "small", style: "margin-top:6px" }, h("code", { text: "t" }), " today · ", h("code", { text: "← →" }), " previous and next day · ", h("code", { text: "/" }), " search on Plan and Resources · ", h("code", { text: "1-6" }), " switch tabs")));
    frag.appendChild(left); frag.appendChild(right);
    return frag;
  }

  /* ---------- router ---------- */
  var TABS = [["today", "Today"], ["plan", "Plan"], ["resources", "Resources"], ["log", "Log"], ["checkpoints", "Checkpoints"], ["playbook", "Playbook"]];
  function route() {
    var hsh = (location.hash || "").slice(1) || "today", m = /^day-(\d+)$/.exec(hsh);
    if (m && +m[1] >= 1 && +m[1] <= N) return { name: "day", n: +m[1] };
    if (TABS.some(function (t) { return t[0] === hsh; })) return { name: hsh };
    return { name: "today" };
  }
  function render(keepScroll) {
    var y = window.scrollY, r = route(), app = document.getElementById("app"), v;
    var fid = document.activeElement && document.activeElement.id;
    if (r.name === "day") v = viewDay(r.n);
    else if (r.name === "plan") v = viewPlan();
    else if (r.name === "resources") v = viewResources();
    else if (r.name === "log") v = viewLog();
    else if (r.name === "checkpoints") v = viewCheckpoints();
    else if (r.name === "playbook") v = viewPlaybook();
    else v = viewToday();
    app.textContent = ""; app.appendChild(v);
    Array.prototype.forEach.call(document.querySelectorAll("nav.tabs a"), function (a) {
      var on = a.getAttribute("data-t") === (r.name === "day" ? "plan" : r.name);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    window.scrollTo(0, keepScroll === true ? y : 0);
    if (keepScroll === true && fid) { var fe = document.getElementById(fid); if (fe && fe.focus) fe.focus({ preventScroll: true }); }
  }
  window.addEventListener("hashchange", function () { render(false); });
  document.addEventListener("keydown", function (e) {
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "textarea" || tag === "select" || e.metaKey || e.ctrlKey || e.altKey) return;
    var r = route();
    if (e.key === "t") location.hash = "#today";
    else if (e.key === "ArrowLeft" && r.name === "day" && r.n > 1) location.hash = "#day-" + (r.n - 1);
    else if (e.key === "ArrowRight" && r.name === "day" && r.n < N) location.hash = "#day-" + (r.n + 1);
    else if (e.key === "/") { var q = document.getElementById("plan-q") || document.getElementById("res-q"); if (q) { e.preventDefault(); q.focus(); } }
    else if (/^[1-6]$/.test(e.key)) location.hash = "#" + TABS[+e.key - 1][0];
  });

  /* ---------- boot ---------- */
  function boot() {
    var nav = document.getElementById("tabs");
    TABS.forEach(function (t) { nav.appendChild(h("a", { href: "#" + t[0], "data-t": t[0], text: t[1] })); });
    render(false);
    setSync("local");
    initSync();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
