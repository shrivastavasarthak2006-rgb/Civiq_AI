(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } }
  };

  const CASES = window.CIVIQ_CASES;
  const I18N = window.CIVIQ_I18N;
  let currentCase = "loan";
  let lang = store.get("civiq-lang") || "en";
  let busy = false;

  /* ---------- Toast ---------- */
  const toastEl = $("#toast");
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  /* ---------- Theme ---------- */
  const root = document.documentElement;
  function setTheme(t) { root.dataset.theme = t; store.set("civiq-theme", t); }
  setTheme(store.get("civiq-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  $("#themeBtn").addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));

  /* ---------- Language ---------- */
  const defaults = new Map();
  $$("[data-i18n]").forEach(el => defaults.set(el, el.textContent));
  function applyLang() {
    const dict = lang === "hi" ? I18N.hi : null;
    $$("[data-i18n]").forEach(el => {
      const key = el.dataset.i18n;
      el.textContent = dict && dict[key] ? dict[key] : defaults.get(el);
    });
    $("#langLabel").textContent = dict ? dict.lang : "Hinglish";
    document.documentElement.lang = dict ? "hi" : "en";
  }
  $("#langBtn").addEventListener("click", () => {
    lang = lang === "en" ? "hi" : "en";
    store.set("civiq-lang", lang);
    applyLang();
  });
  applyLang();

  /* ---------- Mobile menu ---------- */
  const menuBtn = $("#menuBtn"), nav = $("#mainNav");
  menuBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", open);
  });
  $$("#mainNav a").forEach(a => a.addEventListener("click", () => {
    nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false");
  }));

  /* ---------- Voice (mock) ---------- */
  const mic = $("#micBtn"), wave = $("#wave");
  let micTimer;
  function setListening(on) {
    mic.setAttribute("aria-pressed", on);
    wave.classList.toggle("live", on);
    $("#waveState").textContent = on ? "LISTENING" : "READY";
    $("#micTitle").textContent = on ? "Sun rahe hain…" : (lang === "hi" ? I18N.hi.mic_title : "Bolkar Poochho");
    $("#micSub").textContent = on ? "Demo transcript ban raha hai" : (lang === "hi" ? I18N.hi.mic_sub : "Tap karke apni baat kahiye");
  }
  mic.addEventListener("click", () => {
    if (mic.getAttribute("aria-pressed") === "true") {
      clearTimeout(micTimer); setListening(false); return;
    }
    setListening(true);
    micTimer = setTimeout(() => {
      $("#question").value = "Mere loan app ne ₹10,000 ke badle ₹6,500 bheje. Kya karoon?";
      setListening(false);
      toast("Demo transcript ready — ‘Check karo’ dabaiye");
    }, 2600);
  });

  /* ---------- Rendering the report ---------- */
  const ICONS = {
    red: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.500-3 8-7 10-4-2-7-5.500-7-10V6l7-3z"/><path d="M12 9v4M12 16v.01"/></svg>',
    yellow: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.300 3.900L1.800 18a2 2 0 0 0 1.700 3h17a2 2 0 0 0 1.700-3L13.700 3.900a2 2 0 0 0-3.400 0z"/><path d="M12 9v4M12 17v.01"/></svg>',
    green: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.500 12l2.500 2.500 4.500-5"/></svg>'
  };
  const CIRC = 2 * Math.PI * 52;
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function render(key) {
    const c = CASES[key];
    currentCase = key;
    $("#docTitle").textContent = c.title;
    $("#docDesc").textContent = c.desc;
    $("#docCat").textContent = c.category;
    $("#docConf").textContent = `◯ ${c.confidence}% CONFIDENCE`;
    const pill = $("#levelPill");
    pill.textContent = c.levelLabel;
    pill.className = "level-pill " + c.level;

    const color = { high: "var(--red)", mid: "var(--yellow)", low: "var(--green)" }[c.level];
    const fg = $("#ringFg");
    fg.style.stroke = c.level === "high" ? "var(--orange)" : color;
    fg.style.strokeDashoffset = CIRC;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      fg.style.strokeDashoffset = CIRC * (1 - c.score / 100);
    }));
    animateNumber($("#scoreNum"), c.score);

    $("#flags").innerHTML = ["red", "yellow", "green"].map(k => {
      const f = c.flags[k];
      return `<section class="flag ${k}">
        <header><span>${ICONS[k]} ${esc(f.title)}</span><span class="count mono">${f.items.length} found</span></header>
        <ul>${f.items.map(i => `<li>${esc(i)}</li>`).join("")}</ul>
      </section>`;
    }).join("");

    $("#nextLead").textContent = c.nextLead;
    $("#nextList").innerHTML = c.next.map(n => `<li>${esc(n)}</li>`).join("");

    $$(".sample-btn").forEach(b => b.classList.toggle("active", b.dataset.case === key));
  }

  function animateNumber(el, to) {
    const start = performance.now(), dur = 900;
    (function tick(t) {
      const p = Math.min(1, (t - start) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    })(start);
  }

  /* ---------- Mock analysis flow ---------- */
  function analyse(key, { scroll = true } = {}) {
    if (busy) return;
    busy = true;
    const loading = $("#loading"), result = $("#result"), bar = $("#progressBar"), txt = $("#progressText");
    result.hidden = true;
    loading.hidden = false;
    bar.style.width = "0%";
    if (scroll) $("#report").scrollIntoView({ behavior: "smooth", block: "start" });

    const dur = 1600, t0 = performance.now();
    (function step(t) {
      const p = Math.min(1, (t - t0) / dur);
      bar.style.width = (p * 100).toFixed(0) + "%";
      txt.textContent = `MOCK ANALYSIS · ${((t - t0) / 1000).toFixed(1).padStart(4, "0")}s`;
      if (p < 1) return requestAnimationFrame(step);
      loading.hidden = true;
      result.hidden = false;
      render(key);
      busy = false;
    })(t0);
  }

  /* ---------- Pick a case from the text typed ---------- */
  function guessCase(text) {
    const t = text.toLowerCase();
    if (/solar|surya|yojana|scheme|subsidy/.test(t)) return "solar";
    if (/rent|deposit|owner|landlord|flat|makaan|kiraya/.test(t)) return "rental";
    return "loan";
  }

  $("#checkBtn").addEventListener("click", () => {
    const q = $("#question").value.trim();
    if (!q) { toast("Pehle apna sawaal likhiye ya sample case chuniye"); $("#question").focus(); return; }
    analyse(guessCase(q));
  });

  $$(".path-card, .sample-btn").forEach(el => el.addEventListener("click", () => {
    const k = el.dataset.case;
    $("#question").value = CASES[k].question;
    analyse(k);
  }));

  /* ---------- Dropzone (OCR mocked) ---------- */
  const dz = $("#dropzone"), fileInput = $("#fileInput");
  ["dragenter", "dragover"].forEach(e => dz.addEventListener(e, ev => { ev.preventDefault(); dz.classList.add("dragover"); }));
  ["dragleave", "drop"].forEach(e => dz.addEventListener(e, ev => { ev.preventDefault(); dz.classList.remove("dragover"); }));
  function onFile(f) {
    if (!f) return;
    toast(`“${f.name}” mila — demo mein sample analysis dikha rahe hain`);
    $("#question").value = CASES.loan.question;
    analyse("loan");
  }
  dz.addEventListener("drop", e => onFile(e.dataTransfer.files[0]));
  fileInput.addEventListener("change", () => { onFile(fileInput.files[0]); fileInput.value = ""; });
  dz.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileInput.click(); } });

  /* ---------- Report actions ---------- */
  function reportText() {
    const c = CASES[currentCase];
    const sec = k => `${c.flags[k].title}:\n` + c.flags[k].items.map(i => `  • ${i}`).join("\n");
    return `CIVIQ AI — ${c.title}\nRisk score: ${c.score}/100 (${c.levelLabel})\n\n${sec("red")}\n\n${sec("yellow")}\n\n${sec("green")}\n\nAb kya karein:\n${c.nextLead}\n` +
      c.next.map((n, i) => `  ${i + 1}. ${n}`).join("\n") + "\n\n(Mocked demo report)";
  }

  let speaking = false;
  $("#speakBtn").addEventListener("click", e => {
    const btn = e.currentTarget;
    if (!("speechSynthesis" in window)) return toast("Is browser mein voice support nahi hai");
    if (speaking) { speechSynthesis.cancel(); speaking = false; btn.classList.remove("busy"); return; }
    const c = CASES[currentCase];
    const u = new SpeechSynthesisUtterance(`${c.levelLabel}. ${c.nextLead} ${c.next.join(". ")}`);
    u.lang = lang === "hi" ? "hi-IN" : "en-IN";
    u.onend = u.onerror = () => { speaking = false; btn.classList.remove("busy"); };
    speaking = true; btn.classList.add("busy");
    speechSynthesis.speak(u);
  });

  $("#saveBtn").addEventListener("click", () => {
    const blob = new Blob([reportText()], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `civiq-report-${currentCase}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast("Report save ho gayi");
  });

  $("#shareBtn").addEventListener("click", () => {
    window.open("https://wa.me/?text=" + encodeURIComponent(reportText()), "_blank", "noopener");
  });

  /* ---------- Init ---------- */
  render("loan");
})();
