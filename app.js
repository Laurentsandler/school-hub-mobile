(function () {
  "use strict";

  const SUPABASE_URL = "https://ndgiflhzwemcpfopucwh.supabase.co";
  const SUPABASE_KEY = "sb_publishable_GwT-EZ_braUZsfGRolCS9g_aIazxzwz";
  const STORAGE_BUCKET = "schoolhub-scans";

    // Strictly in-memory session & data store (zero localStorage/sessionStorage)
  const mem = {
    accessToken: "",
    refreshToken: "",
    userId: "",
    email: "",
    expiresAt: 0,
    themeMode: "auto",
    activeTab: "today",
    loading: false,
    meta: null,
    classes: [],
    schedule: [],
    homework: [],
    scans: [],
    quizzes: [],
    srsDecks: [],
    srsCards: [],
    srsReviews: [],
    hwFilter: "upcoming",
    classFilter: "",
    scanQuery: "",
    selectedHwId: null,
    selectedScanId: null,
    selectedQuizId: null,
    quizPlayMode: "focus",
    quizStepIdx: 0,
    quizStartedMs: 0,
    reviewSubView: "overview",
    reviewSubjectFilter: "",
    sprintMinutes: 10,
    selectedDeckKey: "",
    reviewCardFilter: "",
    sprintSession: null,
    showNewDeckForm: false,
    showNewCardForm: false,
    agentSessions: [],
    agentMessages: [],
    selectedSessionKey: "",
    agentDraft: "",
    agentPollTimer: null,
    calViewMode: (typeof window !== "undefined" && window.innerWidth < 720) ? "3day" : "week",
    calAnchorDate: "",
    calDetail: null,
    pdfPreviewMap: {},
    quizHintMap: {},
    quizRevealMap: {},
    busy: {},
    events: [],
    reminders: [],
    pushSubs: [],
    pushEndpoint: "",
    remShowDone: false,
    notifOpen: false,
    editing: null,
    waCalls: [],
    waPollTimer: null,
    waNudgeMap: {},
    waAnswerMap: {},
    waAudioCallId: "",
    waAudioWs: null,
    waAudioCtx: null,
    waAudioHb: null,
    waAudioNextAt: 0,
  };

  const MOB_TAPBACKS = ["❤️", "👍", "👎", "😂", "‼️", "❓"];

  const MOB_WA_VOICES = [
    ["Aoede", "Aoede (Warm Female)"],
    ["Kore", "Kore (Clear Female)"],
    ["Zephyr", "Zephyr (Bright Female)"],
    ["Leda", "Leda (Soft Female)"],
    ["Charon", "Charon (Deep Male)"],
    ["Puck", "Puck (Upbeat Male)"],
    ["Fenrir", "Fenrir (Energetic Male)"],
    ["Orus", "Orus (Calm Male)"],
  ];

  const MOB_WA_LIVE_STATUSES = new Set(["queued", "dialing", "ringing", "connected", "active"]);

  function isMobCallLive(c) {
    return !!c && MOB_WA_LIVE_STATUSES.has(String(c.status || "").toLowerCase());
  }

  function isMobCallAwaitingLang(c) {
    return !!c && String(c.status || "").toLowerCase() === "awaiting_language";
  }

  function isMobCallAttention(c) {
    return isMobCallLive(c) || isMobCallAwaitingLang(c);
  }

  function el(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function svgIcon(kind, size) {
    const px = String(size || 19);
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("width", px);
    svg.setAttribute("height", px);
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.85");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    const paths = {
      today: ["M3 4h18v18H3z", "M16 2v4", "M8 2v4", "M3 10h18"],
      homework: ["M4 19.5A2.5 2.5 0 0 1 6.5 17H20", "M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"],
      scans: ["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6", "M16 13H8", "M16 17H8"],
      quizzes: ["M9 11l3 3L22 4", "M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"],
      refresh: ["M23 4v6h-6", "M1 20v-6h6", "M3.51 9a9 9 0 0 1 14.85-3.36L23 10", "M1 14l4.64 4.36A9 9 0 0 0 20.49 15"],
      logout: ["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "M16 17l5-5-5-5", "M21 12H9"],
      bot: ["M12 8V4H8", "M4 8h16v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8z", "M9 14v2", "M15 14v2", "M2 14h2", "M20 14h2"],
      send: ["M22 2L11 13", "M22 2l-7 20-4-9-9-4 20-7z"],
      stop: ["M6 6h12v12H6z"],
      doc: ["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6", "M16 13H8", "M16 17H8"],
      check: ["M20 6L9 17l-5-5"],
      alert: ["M12 2L2 20h20L12 2z", "M12 9v4", "M12 17h.01"],
      chevLeft: ["M15 18l-6-6 6-6"],
      chevRight: ["M9 18l6-6-6-6"],
      layers: ["M12 2L2 7l10 5 10-5-10-5z", "M2 12l10 5 10-5", "M2 17l10 5 10-5"],
      flip: ["M17 1l4 4-4 4", "M3 11V9a4 4 0 0 1 4-4h14", "M7 23l-4-4 4-4", "M21 13v2a4 4 0 0 1-4 4H3"],
      clock: ["M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z", "M12 6v6l4 2"],
      plus: ["M12 5v14", "M5 12h14"],
      trash: ["M3 6h18", "M8 6V4h8v2", "M19 6l-1 14H6L5 6"],
      play: ["M6 4l14 8-14 8V4z"],
      sun: ["M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10z", "M12 1v2", "M12 21v2", "M4.22 4.22l1.42 1.42", "M18.36 18.36l1.42 1.42", "M1 12h2", "M21 12h2", "M4.22 19.78l1.42-1.42", "M18.36 5.64l1.42-1.42"],
      moon: ["M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"],
      phone: ["M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"],
    };
    for (const d of (paths[kind] || paths.today)) {
      const p = document.createElementNS(ns, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    }
    return svg;
  }

  let toastTimer = null;
  function showToast(msg, kind) {
    const box = document.getElementById("toast-box");
    box.className = "toast " + (kind || "ok");
    box.textContent = String(msg || "");
    box.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.add("hidden"), 4000);
  }

  function withBusy(key, fn) {
    mem.busy[key] = true;
    render();
    return Promise.resolve()
      .then(fn)
      .finally(() => {
        mem.busy[key] = false;
        render();
      });
  }

  // --- Safe Math & Markdown DOM Formatter (zero innerHTML) ---

  const TEX_SYMBOLS = {
    times: "×", cdot: "·", div: "÷", pm: "±", mp: "∓", approx: "≈", sim: "∼",
    simeq: "≃", cong: "≅", le: "≤", leq: "≤", ge: "≥", geq: "≥", ne: "≠", neq: "≠",
    equiv: "≡", to: "→", rightarrow: "→", Rightarrow: "⇒", leftarrow: "←",
    Leftarrow: "⇐", leftrightarrow: "↔", Leftrightarrow: "⇔", mapsto: "↦",
    infty: "∞", "in": "∈", notin: "∉", subset: "⊂", subseteq: "⊆", cup: "∪", cap: "∩",
    emptyset: "∅", varnothing: "∅", forall: "∀", exists: "∃", therefore: "∴", because: "∵",
    pi: "π", theta: "θ", rho: "ρ", alpha: "α", beta: "β", gamma: "γ", delta: "δ",
    Delta: "Δ", epsilon: "ε", varepsilon: "ε", sigma: "σ", Sigma: "Σ", lambda: "λ",
    mu: "μ", phi: "φ", Omega: "Ω", omega: "ω", circ: "°", degree: "°", deg: "°",
    ldots: "…", dots: "…", cdots: "⋯", euro: "€", lbrace: "{", rbrace: "}",
    langle: "⟨", rangle: "⟩", mid: "|", parallel: "∥", perp: "⊥", angle: "∠",
  };

  function normalizeTexInput(rawTex) {
    return String(rawTex || "")
      .replace(/\{,\}/g, ",")
      .replace(/\{;\}/g, ";")
      .replace(/\\left([(\[|.]|\\\{)?/g, (_m, d) => (d === "." || !d ? "" : d === "\\{" ? "{" : d))
      .replace(/\\right([)\]|.]|\\\})?/g, (_m, d) => (d === "." || !d ? "" : d === "\\}" ? "}" : d))
      .replace(/\\begin\{aligned\*?\}|\\end\{aligned\*?\}|\\begin\{cases\}|\\end\{cases\}/g, "")
      .replace(/\\[,;:!]/g, " ")
      .replace(/\\q?quad\b/g, "  ")
      .replace(/\\%/g, "%")
      .replace(/\\\$/g, "$")
      .replace(/\\([{}])/g, "$1")
      .replace(/&/g, " ");
  }

  function appendMathDom(parent, rawTex) {
    const src = normalizeTexInput(rawTex).trim();

    function readGroup(i) {
      while (i < src.length && src[i] === " ") i++;
      if (i >= src.length) return { content: "", next: i };
      if (src[i] === "{") {
        let depth = 1;
        let j = i + 1;
        while (j < src.length && depth > 0) {
          if (src[j] === "{" && src[j - 1] !== "\\") depth++;
          else if (src[j] === "}" && src[j - 1] !== "\\") depth--;
          j++;
        }
        return { content: src.slice(i + 1, Math.max(i + 1, j - 1)), next: j };
      }
      if (src[i] === "\\") {
        const cm = /^\\[A-Za-z]+/.exec(src.slice(i));
        if (cm) return { content: cm[0], next: i + cm[0].length };
      }
      const sm = /^(-?\d+|[^\s{}_^\\])/.exec(src.slice(i));
      if (sm) return { content: sm[0], next: i + sm[0].length };
      return { content: src[i], next: i + 1 };
    }

    function renderSeg(target, seg) {
      if (seg) appendMathDom(target, seg);
    }

    let i = 0;
    let buf = "";
    function flush() {
      if (buf) {
        parent.appendChild(document.createTextNode(buf));
        buf = "";
      }
    }

    while (i < src.length) {
      const ch = src[i];
      if (ch === "\\" && src[i + 1] === "\\") {
        flush();
        parent.appendChild(el("br"));
        i += 2;
        continue;
      }
      if (ch === "\\") {
        const cm = /^\\([A-Za-z]+)/.exec(src.slice(i));
        if (cm) {
          const cmd = cm[1];
          i += cm[0].length;
          if (cmd === "frac" || cmd === "dfrac" || cmd === "tfrac") {
            flush();
            const g1 = readGroup(i);
            const g2 = readGroup(g1.next);
            i = g2.next;
            const frac = el("span", "math-frac");
            const num = el("span", "math-num");
            const den = el("span", "math-den");
            renderSeg(num, g1.content);
            renderSeg(den, g2.content);
            frac.append(num, den);
            parent.appendChild(frac);
            continue;
          }
          if (cmd === "sqrt") {
            flush();
            if (src[i] === "[") {
              const closeIdx = src.indexOf("]", i);
              if (closeIdx > i) {
                parent.appendChild(el("sup", null, src.slice(i + 1, closeIdx)));
                i = closeIdx + 1;
              }
            }
            const g = readGroup(i);
            i = g.next;
            buf += "√";
            flush();
            const rad = el("span", "math-rad");
            renderSeg(rad, g.content);
            parent.appendChild(rad);
            continue;
          }
          if (cmd === "text" || cmd === "mathrm" || cmd === "mathbf" || cmd === "mathit" || cmd === "textrm" || cmd === "textbf" || cmd === "textit" || cmd === "operatorname") {
            flush();
            const g = readGroup(i);
            i = g.next;
            if (cmd === "mathbf" || cmd === "textbf") {
              const b = el("strong");
              renderSeg(b, g.content);
              parent.appendChild(b);
            } else {
              renderSeg(parent, g.content);
            }
            continue;
          }
          if (cmd === "overline" || cmd === "bar") {
            flush();
            const g = readGroup(i);
            i = g.next;
            const ov = el("span", "math-over");
            renderSeg(ov, g.content);
            parent.appendChild(ov);
            continue;
          }
          if (cmd === "vec") {
            flush();
            const g = readGroup(i);
            i = g.next;
            renderSeg(parent, g.content);
            buf += "⃗";
            continue;
          }
          if (Object.prototype.hasOwnProperty.call(TEX_SYMBOLS, cmd)) {
            buf += TEX_SYMBOLS[cmd];
            continue;
          }
          continue;
        }
        if (i + 1 < src.length) {
          buf += src[i + 1];
          i += 2;
          continue;
        }
        i += 1;
        continue;
      }
      if (ch === "^" || ch === "_") {
        flush();
        const g = readGroup(i + 1);
        i = g.next;
        const cleanExp = g.content.trim();
        if (ch === "^" && (cleanExp === "\\circ" || cleanExp === "°")) {
          buf += "°";
          continue;
        }
        const tag = el(ch === "^" ? "sup" : "sub");
        renderSeg(tag, cleanExp);
        parent.appendChild(tag);
        continue;
      }
      if (ch === "{" || ch === "}") {
        i += 1;
        continue;
      }
      buf += ch;
      i += 1;
    }
    flush();
  }

  function appendPlainWithImplicitMath(parent, text) {
    const bareRe = /(\\(?:d?frac|sqrt|text|mathrm)\{[^{}]*\}(?:\{[^{}]*\})?|\\(?:times|cdot|div|approx|leq?|geq?|neq?|theta|rho|pi|alpha|beta|gamma|Delta|sigma|lambda|mu|Omega|%)|[A-Za-z0-9)\]°]+\^(?:-?\d+|\{[^{}]+\})|[A-Za-zθρΔΣπ]+_(?:[A-Za-z0-9éèêà]+|\{[^{}]+\}))/g;
    let last = 0;
    let m;
    while ((m = bareRe.exec(text)) !== null) {
      if (m.index > last) parent.appendChild(document.createTextNode(text.slice(last, m.index)));
      const sp = el("span", "math-inline");
      appendMathDom(sp, m[0]);
      parent.appendChild(sp);
      last = bareRe.lastIndex;
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }

  function appendInlineFormatted(parent, text) {
    const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\$\$[^$]+\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)([^$\n]+?)(?<!\s)\$)/g;
    let lastIdx = 0;
    let match;
    while ((match = pattern.exec(text)) !== null) {
      if (match.index > lastIdx) appendPlainWithImplicitMath(parent, text.slice(lastIdx, match.index));
      const token = match[0];
      if (token.startsWith("**")) {
        const strong = el("strong");
        appendInlineFormatted(strong, token.slice(2, -2));
        parent.appendChild(strong);
      } else if (token.startsWith("`")) {
        parent.appendChild(el("code", null, token.slice(1, -1)));
      } else {
        let inner = token;
        let isBlock = false;
        if (token.startsWith("$$") && token.endsWith("$$")) { inner = token.slice(2, -2); isBlock = true; }
        else if (token.startsWith("\\[") && token.endsWith("\\]")) { inner = token.slice(2, -2); isBlock = true; }
        else if (token.startsWith("\\(") && token.endsWith("\\)")) { inner = token.slice(2, -2); }
        else if (token.startsWith("$") && token.endsWith("$")) { inner = token.slice(1, -1); }
        const mNode = el(isBlock ? "div" : "span", isBlock ? "math-block" : "math-inline");
        appendMathDom(mNode, inner);
        parent.appendChild(mNode);
      }
      lastIdx = pattern.lastIndex;
    }
    if (lastIdx < text.length) appendPlainWithImplicitMath(parent, text.slice(lastIdx));
  }

  function renderMarkdown(container, markdownText) {
    container.replaceChildren();
    if (!markdownText) {
      container.appendChild(el("p", "muted", "No content generated yet."));
      return;
    }
    const lines = String(markdownText).replace(/\r\n/g, "\n").split("\n");
    let listNode = null;
    let listTag = null;
    let inCode = false;
    let codeLines = [];
    let inMathBlock = false;
    let mathCloseDelim = "$$";
    let mathLines = [];

    function flushList() {
      if (listNode) {
        container.appendChild(listNode);
        listNode = null;
        listTag = null;
      }
    }

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("```") && !inMathBlock) {
        flushList();
        if (!inCode) { inCode = true; codeLines = []; }
        else { inCode = false; container.appendChild(el("pre", null, codeLines.join("\n"))); codeLines = []; }
        continue;
      }
      if (inCode) { codeLines.push(line); continue; }
      if (inMathBlock) {
        if (trimmed === mathCloseDelim || trimmed.endsWith(mathCloseDelim)) {
          const tail = trimmed.slice(0, trimmed.length - mathCloseDelim.length).trim();
          if (tail) mathLines.push(tail);
          const mb = el("div", "math-block");
          appendMathDom(mb, mathLines.join(" "));
          container.appendChild(mb);
          inMathBlock = false;
          mathLines = [];
        } else {
          mathLines.push(line);
        }
        continue;
      }
      if (trimmed === "$$" || trimmed === "\\[") {
        flushList();
        inMathBlock = true;
        mathCloseDelim = trimmed === "$$" ? "$$" : "\\]";
        mathLines = [];
        continue;
      }
      if ((trimmed.startsWith("$$") && trimmed.endsWith("$$") && trimmed.length > 4) || (trimmed.startsWith("\\[") && trimmed.endsWith("\\]") && trimmed.length > 4)) {
        flushList();
        const mb = el("div", "math-block");
        appendMathDom(mb, trimmed.slice(2, -2));
        container.appendChild(mb);
        continue;
      }
      if (trimmed.startsWith("$$") || trimmed.startsWith("\\[")) {
        flushList();
        inMathBlock = true;
        mathCloseDelim = trimmed.startsWith("$$") ? "$$" : "\\]";
        const firstPart = trimmed.slice(2).trim();
        mathLines = firstPart ? [firstPart] : [];
        continue;
      }
      if (!trimmed) { flushList(); continue; }
      if (/^[-*_]{3,}$/.test(trimmed)) { flushList(); container.appendChild(el("hr", "prose-hr")); continue; }
      if (trimmed.startsWith("#### ")) { flushList(); const h = el("h4"); appendInlineFormatted(h, trimmed.slice(5)); container.appendChild(h); continue; }
      if (trimmed.startsWith("### ")) { flushList(); const h = el("h3"); appendInlineFormatted(h, trimmed.slice(4)); container.appendChild(h); continue; }
      if (trimmed.startsWith("## ")) { flushList(); const h = el("h2"); appendInlineFormatted(h, trimmed.slice(3)); container.appendChild(h); continue; }
      if (trimmed.startsWith("# ")) { flushList(); const h = el("h1"); appendInlineFormatted(h, trimmed.slice(2)); container.appendChild(h); continue; }
      const ulMatch = /^[-*•]\s+(.+)$/.exec(trimmed);
      if (ulMatch) {
        if (listTag !== "ul") { flushList(); listTag = "ul"; listNode = el("ul"); }
        const li = el("li");
        appendInlineFormatted(li, ulMatch[1]);
        listNode.appendChild(li);
        continue;
      }
      const olMatch = /^\d+\.\s+(.+)$/.exec(trimmed);
      if (olMatch) {
        if (listTag !== "ol") { flushList(); listTag = "ol"; listNode = el("ol"); }
        const li = el("li");
        appendInlineFormatted(li, olMatch[1]);
        listNode.appendChild(li);
        continue;
      }
      flushList();
      const p = el("p");
      appendInlineFormatted(p, trimmed);
      container.appendChild(p);
    }
    flushList();
    if (inCode && codeLines.length) container.appendChild(el("pre", null, codeLines.join("\n")));
    if (inMathBlock && mathLines.length) {
      const mb = el("div", "math-block");
      appendMathDom(mb, mathLines.join(" "));
      container.appendChild(mb);
    }
  }

  // --- Supabase REST / Auth / Storage Client ---

  function storeSession(data) {
    mem.accessToken = String(data.access_token || "");
    mem.refreshToken = String(data.refresh_token || mem.refreshToken || "");
    mem.expiresAt = Math.floor(Date.now() / 1000) + Number(data.expires_in || 3600);
    mem.userId = String((data.user && data.user.id) || "");
    mem.email = String((data.user && data.user.email) || mem.email || "");
  }

  function stopAgentPoll() {
    if (mem.agentPollTimer) {
      clearInterval(mem.agentPollTimer);
      mem.agentPollTimer = null;
    }
  }

  function stopWaCallPoll() {
    if (mem.waPollTimer) {
      clearInterval(mem.waPollTimer);
      mem.waPollTimer = null;
    }
  }

  function clearSession() {
    stopAgentPoll();
    stopWaCallPoll();
    stopMobAudioMonitor();
    for (const url of Object.values(mem.pdfPreviewMap)) {
      try { URL.revokeObjectURL(url); } catch (_e) {}
    }
    mem.accessToken = "";
    mem.refreshToken = "";
    mem.userId = "";
    mem.email = "";
    mem.expiresAt = 0;
    mem.meta = null;
    mem.classes = [];
    mem.schedule = [];
    mem.homework = [];
    mem.scans = [];
    mem.quizzes = [];
    mem.srsDecks = [];
    mem.srsCards = [];
    mem.srsReviews = [];
    mem.sprintSession = null;
    mem.agentSessions = [];
    mem.agentMessages = [];
    mem.waCalls = [];
    mem.selectedSessionKey = "";
    mem.calDetail = null;
    mem.pdfPreviewMap = {};
  }

  async function signIn(email, password) {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), password }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(body.msg || body.error_description || body.error || `Login failed (${res.status})`);
    }
    storeSession(body);
  }

  async function refreshSessionIfNeeded() {
    const nowS = Math.floor(Date.now() / 1000);
    if (mem.accessToken && mem.expiresAt > nowS + 60) return;
    if (!mem.refreshToken) throw new Error("Session expired. Sign in again.");
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: mem.refreshToken }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      clearSession();
      throw new Error("Session expired. Please sign in again.");
    }
    storeSession(body);
  }

  async function sbFetch(path, options) {
    await refreshSessionIfNeeded();
    const opts = options || {};
    const headers = Object.assign(
      {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${mem.accessToken}`,
        Accept: "application/json",
      },
      opts.headers || {}
    );
    const res = await fetch(`${SUPABASE_URL}${path}`, Object.assign({}, opts, { headers }));
    if (res.status === 401) {
      clearSession();
      render();
      throw new Error("Signed out — session expired.");
    }
    const txt = await res.text();
    let jsonBody = null;
    try { jsonBody = txt ? JSON.parse(txt) : null; } catch (_e) {}
    if (!res.ok) {
      throw new Error((jsonBody && (jsonBody.message || jsonBody.error)) || `Request failed (${res.status})`);
    }
    return jsonBody;
  }

  async function refreshAgentOnly() {
    if (!mem.accessToken) return;
    const [asRows, amRows, waRows] = await Promise.all([
      sbFetch("/rest/v1/schoolhub_agent_sessions?select=*&order=updated_at.desc"),
      sbFetch("/rest/v1/schoolhub_agent_messages?select=*&order=created_at.asc,message_key.asc"),
      sbFetch("/rest/v1/schoolhub_wa_calls?select=*&order=started_at.desc&limit=20").catch(() => null),
    ]);
    mem.agentSessions = Array.isArray(asRows) ? asRows : [];
    mem.agentMessages = Array.isArray(amRows) ? amRows : [];
    if (Array.isArray(waRows)) mem.waCalls = waRows;
    if (!mem.selectedSessionKey && mem.agentSessions.length) {
      mem.selectedSessionKey = mem.agentSessions[0].session_key;
    }
  }

  async function refreshWaCallsOnly() {
    if (!mem.accessToken) return;
    const rows = await sbFetch("/rest/v1/schoolhub_wa_calls?select=*&order=started_at.desc&limit=20").catch(() => null);
    if (Array.isArray(rows)) {
      mem.waCalls = rows;
      updateMobileCallCardsInDom();
    }
    if (mem.waAudioCallId) {
      const monCall = findMobCall(mem.waAudioCallId);
      if (monCall && !isMobCallLive(monCall)) {
        stopMobAudioMonitor();
      }
    }
    if (!mem.waCalls.some(isMobCallAttention)) {
      stopWaCallPoll();
    }
  }

  function ensureWaCallPoll() {
    const anyLive = (mem.waCalls || []).some(isMobCallAttention);
    if (!anyLive) {
      stopWaCallPoll();
      return;
    }
    if (mem.waPollTimer) return;
    mem.waPollTimer = setInterval(() => {
      if (!mem.accessToken) { stopWaCallPoll(); return; }
      refreshWaCallsOnly().catch(() => {});
    }, 2000);
  }

  function ensureAgentPoll() {
    const hasPending = mem.agentMessages.some((m) => m.status === "pending" || m.status === "processing");
    if (!hasPending) {
      stopAgentPoll();
      return;
    }
    if (mem.agentPollTimer) return;
    mem.agentPollTimer = setInterval(async () => {
      if (!mem.accessToken) { stopAgentPoll(); return; }
      try {
        await refreshAgentOnly();
        ensureWaCallPoll();
        const stillPending = mem.agentMessages.some((m) => m.status === "pending" || m.status === "processing");
        if (!stillPending) {
          stopAgentPoll();
          await loadAllData();
          return;
        }
        const activeEl = document.activeElement;
        if (activeEl && activeEl.closest && activeEl.closest("[data-mob-keep-focus]")) {
          updateMobileCallCardsInDom();
        } else {
          render();
        }
      } catch (_e) {}
    }, 1800);
  }

  async function loadAllData() {
    if (!mem.accessToken) return;
    mem.loading = true;
    render();
    try {
      const [metaRows, clsRows, schRows, hwRows, scRows, qzRows, asRows, amRows, sdRows, scdRows, srRows, evRows, remRows, psRows, waRows] = await Promise.all([
        sbFetch("/rest/v1/schoolhub_meta?select=*&limit=1"),
        sbFetch("/rest/v1/schoolhub_classes?select=*&order=name.asc"),
        sbFetch("/rest/v1/schoolhub_schedule?select=*&order=start_dt.asc"),
        sbFetch("/rest/v1/schoolhub_homework?select=*&order=due_date.asc"),
        sbFetch("/rest/v1/schoolhub_scans?select=*&order=created_at.desc"),
        sbFetch("/rest/v1/schoolhub_quizzes?select=*&order=updated_at.desc"),
        sbFetch("/rest/v1/schoolhub_agent_sessions?select=*&order=updated_at.desc").catch(() => []),
        sbFetch("/rest/v1/schoolhub_agent_messages?select=*&order=created_at.asc,message_key.asc").catch(() => []),
        sbFetch("/rest/v1/schoolhub_srs_decks?select=*&order=updated_at.desc").catch(() => []),
        sbFetch("/rest/v1/schoolhub_srs_cards?select=*&order=due_at.asc").catch(() => []),
        sbFetch("/rest/v1/schoolhub_srs_reviews?select=*&order=reviewed_at.desc&limit=500").catch(() => []),
        sbFetch("/rest/v1/schoolhub_events?select=*&order=date_str.asc").catch(() => []),
        sbFetch("/rest/v1/schoolhub_reminders?select=*&order=remind_at.asc").catch(() => []),
        sbFetch("/rest/v1/schoolhub_push_subscriptions?select=*").catch(() => []),
        sbFetch("/rest/v1/schoolhub_wa_calls?select=*&order=started_at.desc&limit=20").catch(() => []),
      ]);
      mem.meta = (Array.isArray(metaRows) && metaRows[0]) || null;
      mem.classes = Array.isArray(clsRows) ? clsRows : [];
      mem.schedule = Array.isArray(schRows) ? schRows : [];
      mem.homework = Array.isArray(hwRows) ? hwRows : [];
      mem.scans = Array.isArray(scRows) ? scRows : [];
      mem.quizzes = Array.isArray(qzRows) ? qzRows : [];
      mem.agentSessions = Array.isArray(asRows) ? asRows : [];
      mem.agentMessages = Array.isArray(amRows) ? amRows : [];
      mem.srsDecks = Array.isArray(sdRows) ? sdRows : [];
      mem.srsCards = Array.isArray(scdRows) ? scdRows : [];
      mem.srsReviews = Array.isArray(srRows) ? srRows : [];
      mem.events = Array.isArray(evRows) ? evRows : [];
      mem.reminders = Array.isArray(remRows) ? remRows : [];
      mem.pushSubs = Array.isArray(psRows) ? psRows : [];
      mem.waCalls = Array.isArray(waRows) ? waRows : [];
      ensureWaCallPoll();
      refreshPushState().then(() => render()).catch(() => {});

      if (!mem.selectedHwId && mem.homework.length) mem.selectedHwId = mem.homework[0].ed_devoir_id;
      if (!mem.selectedScanId && mem.scans.length) mem.selectedScanId = mem.scans[0].scan_id;
      if (!mem.selectedQuizId && mem.quizzes.length) mem.selectedQuizId = mem.quizzes[0].local_quiz_id;
      if (!mem.selectedDeckKey && mem.srsDecks.length) mem.selectedDeckKey = mem.srsDecks[0].deck_key;
      if (!mem.selectedSessionKey && mem.agentSessions.length) mem.selectedSessionKey = mem.agentSessions[0].session_key;
      if (!mem.calAnchorDate) mem.calAnchorDate = todayIso();
      ensureAgentPoll();
    } finally {
      mem.loading = false;
      render();
    }
  }

  function formatTime(isoOrHm) {
    const s = String(isoOrHm || "");
    if (s.includes("T") && s.length >= 16) return s.slice(11, 16);
    if (s.includes(" ") && s.length >= 16) return s.slice(11, 16);
    return s.slice(0, 5);
  }

  function formatEpochClock(sec) {
    if (!sec) return "—";
    return new Date(Number(sec) * 1000).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  }

  function todayIso() {
    const d = new Date();
    const yr = d.getFullYear();
    const mo = String(d.getMonth() + 1).padStart(2, "0");
    const da = String(d.getDate()).padStart(2, "0");
    return `${yr}-${mo}-${da}`;
  }

  function applyTheme() {
    const root = document.documentElement;
    if (mem.themeMode === "light" || mem.themeMode === "dark") {
      root.dataset.theme = mem.themeMode;
    } else {
      delete root.dataset.theme;
    }
    const isDark = mem.themeMode === "dark" || (mem.themeMode === "auto" && typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", isDark ? "#0e1116" : "#f5f6f8");
  }

  function cycleTheme() {
    mem.themeMode = mem.themeMode === "auto" ? "dark" : (mem.themeMode === "dark" ? "light" : "auto");
    applyTheme();
    render();
  }

  // --- Client-side SM-2+ Spaced Repetition & 10-Min Mixed Sprint Engine ---

  function formatIntervalShort(intervalDays, dueDeltaS) {
    if (dueDeltaS > 0 && intervalDays <= 0) {
      const mins = Math.max(1, Math.round(dueDeltaS / 60));
      return mins < 60 ? `${mins}m` : `${Math.max(1, Math.round(mins / 60))}h`;
    }
    if (intervalDays <= 0) return "10m";
    if (intervalDays < 1) return `${Math.max(1, Math.round(intervalDays * 24))}h`;
    const d = Math.round(intervalDays);
    if (d < 30) return `${d}d`;
    if (d < 365) return `${Math.max(1, Math.round(d / 30))}mo`;
    return `${Math.max(1, Math.round((d / 365) * 10) / 10)}y`;
  }

  function computeSm2Transition(card, rating, nowTs) {
    const r = Number(rating);
    const ts = Number(nowTs || Math.floor(Date.now() / 1000));
    const state = ["new", "learning", "review", "relearning"].includes(card.state) ? card.state : "new";
    const reps = Math.max(0, Number(card.reps || 0));
    const lapses = Math.max(0, Number(card.lapses || 0));
    const ease = Math.max(1.3, Math.min(3.2, Number(card.ease_factor || 2.5)));
    const ivl = Math.max(0, Number(card.interval_days || 0));

    let nextLapses = lapses;
    let nextState = state;
    let nextEase = ease;
    let nextIvl = 0;
    let dueDelta = 600;
    let nextReps = 0;

    if (r === 1) {
      nextLapses = lapses + (state === "review" ? 1 : 0);
      nextState = state === "review" ? "relearning" : "learning";
      nextEase = Math.max(1.3, Math.round((ease - 0.2) * 1000) / 1000);
      nextIvl = 0;
      dueDelta = 600;
      nextReps = 0;
    } else if (r === 2) {
      nextEase = Math.max(1.3, Math.round((ease - 0.15) * 1000) / 1000);
      if (reps === 0) {
        nextIvl = 0.5;
        nextState = "learning";
      } else {
        nextIvl = Math.max(1, Math.round(ivl * 1.2 * 100) / 100);
        nextState = "review";
      }
      dueDelta = Math.round(nextIvl * 86400);
      nextReps = reps + 1;
    } else if (r === 3) {
      if (reps === 0) nextIvl = 1;
      else if (reps === 1) nextIvl = 3;
      else nextIvl = Math.round(Math.max(ivl + 1, ivl * ease) * 100) / 100;
      nextState = "review";
      dueDelta = Math.round(nextIvl * 86400);
      nextReps = reps + 1;
    } else {
      nextEase = Math.min(3.2, Math.round((ease + 0.15) * 1000) / 1000);
      nextIvl = reps === 0 ? 4 : Math.round(Math.max(ivl + 2, ivl * ease * 1.3) * 100) / 100;
      nextState = "review";
      dueDelta = Math.round(nextIvl * 86400);
      nextReps = reps + 1;
    }
    return {
      state: nextState,
      reps: nextReps,
      lapses: nextLapses,
      ease_factor: nextEase,
      interval_days: nextIvl,
      due_at: ts + dueDelta,
      due_delta_s: dueDelta,
      label: formatIntervalShort(nextIvl, dueDelta),
    };
  }

  function computeSrsStatsSnapshot(subjFilter) {
    const nowTs = Math.floor(Date.now() / 1000);
    const tStr = todayIso();
    const sf = subjFilter ? normSubjectKey(subjFilter) : "";
    const todayStart = Math.floor(new Date(tStr + "T00:00:00").getTime() / 1000);

    const cards = mem.srsCards.filter((c) => !c.suspended && (!sf || normSubjectKey(c.subject) === sf));
    const decks = mem.srsDecks.filter((d) => !sf || normSubjectKey(d.subject) === sf);
    const tests = mem.homework.filter((h) => h.is_test && h.due_date >= tStr);
    const testSubjMap = {};
    for (const t of tests) {
      const k = normSubjectKey(t.subject);
      if (k && !testSubjMap[k]) testSubjMap[k] = t.due_date;
    }

    let dueNow = 0;
    let newReady = 0;
    let mastered = 0;
    const byDeck = {};
    for (const c of cards) {
      if (!byDeck[c.deck_key]) byDeck[c.deck_key] = [];
      byDeck[c.deck_key].push(c);
      if (c.state === "new") newReady += 1;
      else if (Number(c.due_at || 0) <= nowTs) dueNow += 1;
      if (Number(c.interval_days || 0) >= 7) mastered += 1;
    }

    let weakQuizCount = 0;
    for (const qz of mem.quizzes) {
      if (sf && normSubjectKey(qz.subject) !== sf) continue;
      const qs = Array.isArray(qz.questions_json) ? qz.questions_json : [];
      const ans = qz.answers_json || {};
      for (const q of qs) {
        const a = ans[String(q.id)];
        if (!a || (q.type === "mcq" && Number(a.selected_index) !== Number(q.correct_index)) || (q.type === "open" && a.self_correct === false)) {
          weakQuizCount += 1;
        }
      }
    }

    const daySet = new Set();
    let reviewedToday = 0;
    for (const rev of mem.srsReviews) {
      const ep = Number(rev.reviewed_at || 0);
      if (ep >= todayStart) reviewedToday += 1;
      if (ep > 0) {
        const d = new Date(ep * 1000);
        daySet.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
      }
    }
    let streakDays = 0;
    const cursor = new Date();
    if (!daySet.has(tStr)) cursor.setDate(cursor.getDate() - 1);
    for (let i = 0; i < 365; i++) {
      const k = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
      if (!daySet.has(k)) break;
      streakDays += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    const forecast = [];
    for (let offset = 0; offset < 7; offset++) {
      const d = new Date(tStr + "T00:00:00");
      d.setDate(d.getDate() + offset);
      const ds = Math.floor(d.getTime() / 1000);
      const de = ds + 86400;
      const cnt = cards.filter((c) => c.state !== "new" && (offset === 0 ? Number(c.due_at || 0) < de : (Number(c.due_at || 0) >= ds && Number(c.due_at || 0) < de))).length;
      forecast.push({
        day_label: offset === 0 ? "Today" : d.toLocaleDateString(undefined, { weekday: "short" }),
        due_count: cnt,
        is_today: offset === 0,
      });
    }

    const enrichedDecks = decks.map((d) => {
      const dc = byDeck[d.deck_key] || [];
      const dDue = dc.filter((c) => c.state !== "new" && Number(c.due_at || 0) <= nowTs).length;
      const dNew = dc.filter((c) => c.state === "new").length;
      const dMast = dc.filter((c) => Number(c.interval_days || 0) >= 7).length;
      const exDate = d.exam_date || testSubjMap[normSubjectKey(d.subject)] || "";
      return Object.assign({}, d, {
        exam_date: exDate,
        total_cards: dc.length,
        due_count: dDue,
        new_count: dNew,
        mastered_count: dMast,
        mastery_pct: dc.length ? Math.round((dMast * 100) / dc.length) : 0,
      });
    }).sort((a, b) => {
      const ae = a.exam_date ? 0 : 1;
      const be = b.exam_date ? 0 : 1;
      if (ae !== be) return ae - be;
      if ((a.exam_date || "9999") !== (b.exam_date || "9999")) return (a.exam_date || "9999").localeCompare(b.exam_date || "9999");
      return (b.due_count + b.new_count) - (a.due_count + a.new_count);
    });

    return {
      dueNow,
      newReady,
      weakQuizCount,
      totalCards: cards.length,
      mastered,
      reviewedToday,
      streakDays,
      forecast,
      decks: enrichedDecks,
      upcomingTests: tests,
      nextUrgentTest: tests[0] || null,
    };
  }

  function buildMixedSprintItems(minutes, subjFilter) {
    const safeMins = Math.max(3, Math.min(30, Number(minutes || 10)));
    const budget = Math.max(5, Math.min(28, Math.round(safeMins * 1.4)));
    const nowTs = Math.floor(Date.now() / 1000);
    const tStr = todayIso();
    const sf = subjFilter ? normSubjectKey(subjFilter) : "";

    const deckMap = {};
    for (const d of mem.srsDecks) deckMap[d.deck_key] = d;
    const urgency = {};
    for (const t of mem.homework.filter((h) => h.is_test && h.due_date >= tStr)) {
      const k = normSubjectKey(t.subject);
      const diffD = Math.max(0, Math.round((new Date(t.due_date + "T12:00:00") - new Date(tStr + "T12:00:00")) / 86400000));
      const boost = Math.max(0, 200 - diffD * 18);
      if (k) urgency[k] = Math.max(urgency[k] || 0, boost);
    }

    const dueArr = [];
    const newArr = [];
    for (const c of mem.srsCards) {
      if (c.suspended) continue;
      if (sf && normSubjectKey(c.subject) !== sf) continue;
      const nk = normSubjectKey(c.subject);
      let tb = urgency[nk] || 0;
      if (deckMap[c.deck_key] && deckMap[c.deck_key].exam_date) tb = Math.max(tb, 120);
      if (c.state === "new") {
        newArr.push({ score: tb, card: c });
      } else if (Number(c.due_at || 0) <= nowTs) {
        const overdueH = Math.max(0, (nowTs - Number(c.due_at || 0)) / 3600);
        const rBoost = (c.state === "learning" || c.state === "relearning") ? 90 : 0;
        dueArr.push({ score: tb + rBoost + Math.min(150, Math.sqrt(overdueH) * 10), card: c });
      }
    }
    dueArr.sort((a, b) => b.score - a.score);
    newArr.sort((a, b) => b.score - a.score);

    const quizDrills = [];
    for (const qz of mem.quizzes) {
      if (sf && normSubjectKey(qz.subject) !== sf) continue;
      const qs = Array.isArray(qz.questions_json) ? qz.questions_json : [];
      const ans = qz.answers_json || {};
      const tb = urgency[normSubjectKey(qz.subject)] || 0;
      for (const q of qs) {
        const a = ans[String(q.id)];
        const missed = !!a && ((q.type === "mcq" && Number(a.selected_index) !== Number(q.correct_index)) || (q.type === "open" && a.self_correct === false));
        const unseen = !a;
        if (missed || unseen) {
          quizDrills.push({
            score: tb + (missed ? 110 : 20),
            item: { kind: "quiz_q", quiz: qz, question: q, missedBefore: missed },
          });
        }
      }
    }
    quizDrills.sort((a, b) => b.score - a.score);

    const maxQuiz = Math.min(quizDrills.length, Math.max(2, Math.floor(budget / 3)));
    const pickedQuiz = quizDrills.slice(0, maxQuiz).map((x) => x.item);
    const cardSlots = Math.max(1, budget - pickedQuiz.length);
    const toCardItem = (c) => ({
      kind: "card",
      card: c,
      deckTitle: (deckMap[c.deck_key] && deckMap[c.deck_key].title) || c.subject,
      examUrgent: (urgency[normSubjectKey(c.subject)] || 0) > 0,
    });
    const dueTake = dueArr.slice(0, cardSlots).map((x) => toCardItem(x.card));
    const remSlots = Math.max(0, budget - pickedQuiz.length - dueTake.length);
    const newTake = newArr.slice(0, Math.min(remSlots, Math.max(4, Math.floor(budget / 2)))).map((x) => toCardItem(x.card));

    const stream = dueTake.concat(newTake);
    const mixed = [];
    let qi = 0;
    for (let i = 0; i < stream.length; i++) {
      mixed.push(stream[i]);
      if (qi < pickedQuiz.length && (i + 1) % 3 === 0) {
        mixed.push(pickedQuiz[qi++]);
      }
    }
    while (qi < pickedQuiz.length) mixed.push(pickedQuiz[qi++]);
    return { minutes: safeMins, items: mixed };
  }

  function startMixedSprint(minutes, subjFilter) {
    const plan = buildMixedSprintItems(minutes, subjFilter);
    if (!plan.items.length) {
      showToast("No due cards or practice drills yet — add cards or ask AI Agent to build a deck.", "error");
      return;
    }
    mem.sprintSession = {
      title: `${plan.minutes}-Min Mixed Sprint`,
      mode: "mixed",
      targetMins: plan.minutes,
      startedAtMs: Date.now(),
      itemStartedMs: Date.now(),
      queue: plan.items,
      idx: 0,
      flipped: false,
      hintOpen: false,
      doneRatings: { 1: 0, 2: 0, 3: 0, 4: 0 },
      quizDone: { correct: 0, total: 0 },
    };
    mem.reviewSubView = "session";
    mem.activeTab = "review";
    render();
  }

  function startDeckStudySession(deckKey) {
    const deck = mem.srsDecks.find((d) => d.deck_key === deckKey);
    if (!deck) return;
    const nowTs = Math.floor(Date.now() / 1000);
    const cards = mem.srsCards
      .filter((c) => c.deck_key === deckKey && !c.suspended)
      .sort((a, b) => {
        const aDue = (a.state !== "new" && Number(a.due_at || 0) <= nowTs) ? 0 : (a.state === "new" ? 1 : 2);
        const bDue = (b.state !== "new" && Number(b.due_at || 0) <= nowTs) ? 0 : (b.state === "new" ? 1 : 2);
        if (aDue !== bDue) return aDue - bDue;
        return Number(a.due_at || 0) - Number(b.due_at || 0);
      });
    const active = cards.filter((c) => c.state === "new" || Number(c.due_at || 0) <= nowTs);
    const pool = active.length ? active : cards;
    if (!pool.length) {
      showToast("This deck has no cards yet.", "error");
      return;
    }
    mem.sprintSession = {
      title: deck.title,
      mode: "deck",
      targetMins: Math.max(5, Math.ceil(pool.length * 0.7)),
      startedAtMs: Date.now(),
      itemStartedMs: Date.now(),
      queue: pool.map((c) => ({ kind: "card", card: c, deckTitle: deck.title, examUrgent: !!deck.exam_date })),
      idx: 0,
      flipped: false,
      hintOpen: false,
      doneRatings: { 1: 0, 2: 0, 3: 0, 4: 0 },
      quizDone: { correct: 0, total: 0 },
    };
    mem.reviewSubView = "session";
    mem.activeTab = "review";
    render();
  }

  async function rateFlashcard(card, rating) {
    const nowTs = Math.floor(Date.now() / 1000);
    const prevIvl = Number(card.interval_days || 0);
    const tr = computeSm2Transition(card, rating, nowTs);
    const revKey = genMobileKey("mobrev");
    const durMs = mem.sprintSession ? Math.max(0, Math.min(600000, Date.now() - (mem.sprintSession.itemStartedMs || Date.now()))) : 0;

    await Promise.all([
      sbFetch(`/rest/v1/schoolhub_srs_cards?user_id=eq.${encodeURIComponent(mem.userId)}&card_key=eq.${encodeURIComponent(card.card_key)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({
          state: tr.state,
          reps: tr.reps,
          lapses: tr.lapses,
          ease_factor: tr.ease_factor,
          interval_days: tr.interval_days,
          due_at: tr.due_at,
          last_reviewed_at: nowTs,
          last_rating: Number(rating),
          updated_at: nowTs,
        }),
      }),
      sbFetch("/rest/v1/schoolhub_srs_reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({
          user_id: mem.userId,
          review_key: revKey,
          card_key: card.card_key,
          deck_key: card.deck_key,
          subject: card.subject,
          rating: Number(rating),
          duration_ms: durMs,
          prev_interval_days: prevIvl,
          new_interval_days: tr.interval_days,
          reviewed_at: nowTs,
        }),
      }),
    ]);

    Object.assign(card, {
      state: tr.state,
      reps: tr.reps,
      lapses: tr.lapses,
      ease_factor: tr.ease_factor,
      interval_days: tr.interval_days,
      due_at: tr.due_at,
      last_reviewed_at: nowTs,
      last_rating: Number(rating),
      updated_at: nowTs,
    });
    mem.srsReviews = [{
      user_id: mem.userId,
      review_key: revKey,
      card_key: card.card_key,
      deck_key: card.deck_key,
      subject: card.subject,
      rating: Number(rating),
      reviewed_at: nowTs,
    }, ...mem.srsReviews];

    const ss = mem.sprintSession;
    if (ss) {
      ss.doneRatings[rating] = (ss.doneRatings[rating] || 0) + 1;
      if (Number(rating) === 1 && ss.queue.length - ss.idx > 1) {
        const reinsertAt = Math.min(ss.queue.length, ss.idx + 4);
        ss.queue.splice(reinsertAt, 0, { kind: "card", card, deckTitle: ss.queue[ss.idx].deckTitle, examUrgent: ss.queue[ss.idx].examUrgent });
      }
      ss.idx += 1;
      ss.flipped = false;
      ss.hintOpen = false;
      ss.itemStartedMs = Date.now();
    }
  }

  async function createMobileDeck(subject, title, description, examDate) {
    const cleanSubj = String(subject || "").trim().slice(0, 80);
    const cleanTitle = String(title || "").trim().slice(0, 120);
    if (!cleanSubj || !cleanTitle) throw new Error("Choose a class and deck title.");
    const nowEp = Math.floor(Date.now() / 1000);
    const dKey = genMobileKey("mobdeck").replace(/:/g, "_");
    const row = {
      user_id: mem.userId,
      deck_key: dKey,
      subject: cleanSubj,
      title: cleanTitle,
      description: String(description || "").trim().slice(0, 400),
      source_summary: "Created on Phone",
      exam_date: String(examDate || "").trim().slice(0, 16),
      created_at: nowEp,
      updated_at: nowEp,
    };
    await sbFetch("/rest/v1/schoolhub_srs_decks", {
      method: "POST",
      headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row),
    });
    mem.srsDecks = [row, ...mem.srsDecks];
    mem.selectedDeckKey = dKey;
    return row;
  }

  async function createMobileCard(deckKey, frontMd, backMd, hintMd, cardType) {
    const deck = mem.srsDecks.find((d) => d.deck_key === deckKey);
    if (!deck) throw new Error("Deck not found.");
    const cleanF = String(frontMd || "").trim().slice(0, 2500);
    const cleanB = String(backMd || "").trim().slice(0, 4000);
    if (!cleanF || !cleanB) throw new Error("Front prompt and back answer are required.");
    const nowEp = Math.floor(Date.now() / 1000);
    const cKey = genMobileKey("mobcard").replace(/:/g, "_");
    const row = {
      user_id: mem.userId,
      card_key: cKey,
      deck_key: deckKey,
      subject: deck.subject,
      card_type: cardType || "basic",
      front_md: cleanF,
      back_md: cleanB,
      hint_md: String(hintMd || "").trim().slice(0, 1000),
      tags_json: [],
      state: "new",
      reps: 0,
      lapses: 0,
      ease_factor: 2.5,
      interval_days: 0,
      due_at: nowEp,
      last_reviewed_at: 0,
      last_rating: 0,
      suspended: false,
      created_at: nowEp,
      updated_at: nowEp,
    };
    await sbFetch("/rest/v1/schoolhub_srs_cards", {
      method: "POST",
      headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row),
    });
    await sbFetch(`/rest/v1/schoolhub_srs_decks?user_id=eq.${encodeURIComponent(mem.userId)}&deck_key=eq.${encodeURIComponent(deckKey)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ updated_at: nowEp }),
    }).catch(() => {});
    mem.srsCards = [...mem.srsCards, row];
    deck.updated_at = nowEp;
    return row;
  }

  async function convertMissedQuizToDeck(quiz) {
    const qs = Array.isArray(quiz.questions_json) ? quiz.questions_json : [];
    const ans = quiz.answers_json || {};
    if (!qs.length) throw new Error("This quiz has no questions.");
    const missed = qs.filter((q) => {
      const a = ans[String(q.id)];
      if (!a) return false;
      if (q.type === "mcq") return Number(a.selected_index) !== Number(q.correct_index);
      if (q.type === "open") return a.self_correct === false;
      return false;
    });
    const targetQs = missed.length ? missed : qs;
    let deck = mem.srsDecks.find((d) => d.deck_key === `deck_quiz_${quiz.local_quiz_id}` || d.deck_key === `mobdeck_quiz_${quiz.local_quiz_id}`);
    if (!deck) {
      const dKey = `mobdeck_quiz_${quiz.local_quiz_id}`;
      const nowEp = Math.floor(Date.now() / 1000);
      deck = {
        user_id: mem.userId,
        deck_key: dKey,
        subject: quiz.subject,
        title: `Review: ${String(quiz.title || "").slice(0, 90)}`,
        description: "Flashcards from practice test missed/review questions.",
        source_summary: `Practice Quiz #${quiz.local_quiz_id}`,
        exam_date: "",
        created_at: nowEp,
        updated_at: nowEp,
      };
      await sbFetch("/rest/v1/schoolhub_srs_decks", {
        method: "POST",
        headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify(deck),
      });
      mem.srsDecks = [deck, ...mem.srsDecks];
    }
    const existingFronts = new Set(mem.srsCards.filter((c) => c.deck_key === deck.deck_key).map((c) => String(c.front_md || "").trim()));
    let added = 0;
    for (const q of targetQs) {
      const front = String(q.question || "").trim();
      if (!front || existingFronts.has(front)) continue;
      let exp = String(q.expected_answer || "").trim();
      if (!exp && q.type === "mcq" && Array.isArray(q.choices) && q.choices[Number(q.correct_index)] !== undefined) {
        exp = String(q.choices[Number(q.correct_index)]);
      }
      const expl = String(q.explanation || "").trim();
      const back = `**${exp}**` + (expl ? `\n\n${expl}` : "");
      await createMobileCard(deck.deck_key, front, back, q.hint || "", q.type === "mcq" ? "mcq_drill" : "basic");
      existingFronts.add(front);
      added += 1;
    }
    mem.selectedDeckKey = deck.deck_key;
    showToast(added ? `Added ${added} flashcards (${missed.length ? "missed items" : "all items"})!` : "Cards already saved in Review deck.", "ok");
    return deck;
  }

  // --- Views ---

  function renderAuth(root) {
    const wrap = el("div", "auth-wrap");
    const card = el("form", "auth-panel stack-md");
    const br = el("div", "brand-row");
    const ico = el("img");
    ico.src = "icon.svg";
    ico.alt = "School Hub icon";
    ico.width = 36;
    ico.height = 36;
    const titles = el("div", "stack-xs");
    titles.appendChild(el("h1", "app-title", "School Hub Mobile"));
    titles.appendChild(el("span", "small-text muted", "Sign in with your Supabase account"));
    br.append(ico, titles);
    card.appendChild(br);

    const emField = el("label", "field");
    emField.appendChild(el("span", null, "Email"));
    const emIn = el("input");
    emIn.type = "email";
    emIn.required = true;
    emIn.autocomplete = "username";
    emIn.placeholder = "you@example.com";
    emField.appendChild(emIn);

    const pwField = el("label", "field");
    pwField.appendChild(el("span", null, "Password"));
    const pwIn = el("input");
    pwIn.type = "password";
    pwIn.required = true;
    pwIn.autocomplete = "current-password";
    pwIn.placeholder = "Enter password";
    pwField.appendChild(pwIn);

    const btn = el("button", "btn primary", mem.busy.auth ? "Signing in..." : "Sign In");
    btn.type = "submit";
    btn.disabled = !!mem.busy.auth;

    card.append(emField, pwField, btn);
    card.appendChild(el("p", "small-text muted", "Synced automatically from your Linux School Hub via private Supabase RLS."));

    card.addEventListener("submit", (e) => {
      e.preventDefault();
      withBusy("auth", async () => {
        await signIn(emIn.value, pwIn.value);
        pwIn.value = "";
        await loadAllData();
      }).catch((err) => showToast(err.message, "error"));
    });

    wrap.appendChild(card);
    root.appendChild(wrap);
  }

  // ---------------------------------------------------------------------------
  // Smart Hub: reminders, events, push notifications, no-paper drills
  // ---------------------------------------------------------------------------
  const PUSH_PREF_LABELS = [
    ["new_homework", "New homework"],
    ["due_soon", "Due soon"],
    ["reminders", "Reminders & study nudges"],
    ["events", "Events"],
  ];
  const REMINDER_CATS = { bring: "Bring", prep: "Prepare", due: "Due", event: "Event", custom: "Reminder" };
  const MCQ_LABELS = { mcq_drill: "Quick drill", method_mcq: "Which method?", step_check: "Find the error" };

  function enc(v) { return encodeURIComponent(v); }
  function nowEpoch() { return Math.floor(Date.now() / 1000); }
  function pushSupported() { return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window; }
  function isStandalone() {
    return window.navigator.standalone === true || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches);
  }
  function urlB64ToUint8Array(b64) {
    const pad = "=".repeat((4 - (b64.length % 4)) % 4);
    const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
  }
  async function endpointKey(endpoint) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 24);
  }
  function mySub() { return mem.pushSubs.find((x) => x.endpoint && x.endpoint === mem.pushEndpoint) || null; }

  function goToHash(url) {
    const h = String(url || "").split("#")[1] || "";
    const map = { homework: "homework", calendar: "calendar", srs: "review", reminders: "today" };
    if (map[h]) { mem.activeTab = map[h]; render(); }
  }
  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("sw.js").then(() => refreshPushState().then(() => render())).catch(() => {});
    navigator.serviceWorker.addEventListener("message", (ev) => {
      if (ev.data && ev.data.type === "navigate") goToHash(ev.data.url);
    });
  }
  async function refreshPushState() {
    if (!pushSupported()) { mem.pushEndpoint = ""; return; }
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      mem.pushEndpoint = sub ? sub.endpoint : "";
    } catch (_e) { mem.pushEndpoint = ""; }
  }

  async function enablePush() {
    if (!pushSupported()) {
      throw new Error(isStandalone() ? "This browser does not support push notifications." : "On iPhone: tap Share, then Add to Home Screen, and open School Hub from that icon.");
    }
    const vapid = mem.meta && mem.meta.vapid_public_key;
    if (!vapid) throw new Error("Your hub has not published its push key yet. Wait a minute, tap Sync, and try again.");
    const perm = await Notification.requestPermission();
    if (perm !== "granted") throw new Error("Notification permission was not granted.");
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToUint8Array(vapid) });
    const j = sub.toJSON();
    const now = nowEpoch();
    const key = await endpointKey(j.endpoint);
    const prev = mem.pushSubs.find((x) => x.sub_key === key);
    const row = {
      user_id: mem.userId,
      sub_key: key,
      endpoint: j.endpoint,
      p256dh: j.keys.p256dh,
      auth_secret: j.keys.auth,
      device_label: /iPhone|iPad/.test(navigator.userAgent) ? "iPhone" : "Phone",
      prefs_json: (prev && prev.prefs_json) || { due_soon: true, new_homework: true, reminders: true, events: true },
      enabled: true,
      created_at: (prev && prev.created_at) || now,
      updated_at: now,
    };
    await sbFetch("/rest/v1/schoolhub_push_subscriptions?on_conflict=user_id,sub_key", {
      method: "POST",
      headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify([row]),
    });
    mem.pushEndpoint = j.endpoint;
    mem.pushSubs = [...mem.pushSubs.filter((x) => x.sub_key !== key), row];
  }
  async function disablePush() {
    const mine = mySub();
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (sub) await sub.unsubscribe();
    } catch (_e) {}
    if (mine) {
      await sbFetch(`/rest/v1/schoolhub_push_subscriptions?user_id=eq.${enc(mem.userId)}&sub_key=eq.${enc(mine.sub_key)}`, { method: "DELETE" });
      mem.pushSubs = mem.pushSubs.filter((x) => x.sub_key !== mine.sub_key);
    }
    mem.pushEndpoint = "";
  }
  async function savePushPref(sub, prefKey, value) {
    const prefs = Object.assign({}, sub.prefs_json || {}, { [prefKey]: value });
    await sbFetch(`/rest/v1/schoolhub_push_subscriptions?user_id=eq.${enc(mem.userId)}&sub_key=eq.${enc(sub.sub_key)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ prefs_json: prefs, updated_at: nowEpoch() }),
    });
    sub.prefs_json = prefs;
  }

  async function patchSmart(table, keyCol, keyVal, body) {
    await sbFetch(`/rest/v1/${table}?user_id=eq.${enc(mem.userId)}&${keyCol}=eq.${enc(keyVal)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(Object.assign({ updated_at: nowEpoch() }, body)),
    });
  }
  async function completeReminder(r) {
    await patchSmart("schoolhub_reminders", "reminder_key", r.reminder_key, { completed: true });
    r.completed = true;
  }
  async function dismissEvent(ev) {
    await patchSmart("schoolhub_events", "event_key", ev.event_key, { dismissed: true });
    ev.dismissed = true;
  }
  async function addReminder(title, whenMs, isTest) {
    const now = nowEpoch();
    const row = {
      user_id: mem.userId,
      reminder_key: genMobileKey("cus").replace(/:/g, "_"),
      title: String(title).trim().slice(0, 200),
      description: "",
      subject: "",
      category: "custom",
      due_date: new Date(whenMs).toISOString().slice(0, 10),
      remind_at: Math.floor(whenMs / 1000),
      source_type: "manual",
      source_ref: isTest ? "test" : "",
      completed: false,
      notified_at: 0,
      created_at: now,
      updated_at: now,
    };
    await sbFetch("/rest/v1/schoolhub_reminders", {
      method: "POST",
      headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row),
    });
    mem.reminders = [...mem.reminders, row];
  }

  function fmtWhen(epoch) {
    const d = new Date(epoch * 1000);
    return d.toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }

  // ---- reminder / event CRUD (shared by the editor UI and the live voice tools) ----
  function toLocalInput(epochSec) {
    const d = new Date(epochSec * 1000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }
  async function saveReminder(r, patch) {
    const now = nowEpoch();
    const body = Object.assign({}, patch, { updated_at: now });
    if (patch.remind_at !== undefined) {
      body.due_date = new Date(patch.remind_at * 1000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      if (patch.remind_at > now) { body.notified_at = 0; if (patch.completed === undefined) body.completed = false; }
    }
    await sbFetch(`/rest/v1/schoolhub_reminders?user_id=eq.${enc(mem.userId)}&reminder_key=eq.${enc(r.reminder_key)}`, {
      method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(body),
    });
    Object.assign(r, body);
  }
  async function deleteReminder(r) {
    await sbFetch(`/rest/v1/schoolhub_reminders?user_id=eq.${enc(mem.userId)}&reminder_key=eq.${enc(r.reminder_key)}`, { method: "DELETE" });
    mem.reminders = mem.reminders.filter((x) => x.reminder_key !== r.reminder_key);
  }
  async function createEvent(f) {
    const now = nowEpoch();
    const row = {
      user_id: mem.userId, event_key: genMobileKey("ev").replace(/:/g, "_"), title: String(f.title).trim().slice(0, 200), subject: "",
      date_str: f.date, start_hm: f.start_hm || "", end_hm: f.end_hm || "", all_day: !f.start_hm, location: f.location || "",
      description: f.description || "", source_type: "manual", source_ref: "", dismissed: false, created_at: now, updated_at: now,
    };
    await sbFetch("/rest/v1/schoolhub_events", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(row) });
    mem.events = [...mem.events, row];
    return row;
  }
  async function saveEvent(e, patch) {
    const body = Object.assign({}, patch, { updated_at: nowEpoch() });
    if (patch.start_hm !== undefined) body.all_day = !patch.start_hm;
    await sbFetch(`/rest/v1/schoolhub_events?user_id=eq.${enc(mem.userId)}&event_key=eq.${enc(e.event_key)}`, {
      method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(body),
    });
    Object.assign(e, body);
  }
  async function deleteEvent(e) {
    await sbFetch(`/rest/v1/schoolhub_events?user_id=eq.${enc(mem.userId)}&event_key=eq.${enc(e.event_key)}`, { method: "DELETE" });
    mem.events = mem.events.filter((x) => x.event_key !== e.event_key);
  }

  function field(labelTxt, input) {
    const w = el("label", "stack-xs");
    w.appendChild(el("span", "small-text muted", labelTxt));
    w.appendChild(input);
    return w;
  }
  function textInput(val, ph, type) {
    const i = el("input");
    i.type = type || "text";
    i.value = val || "";
    if (ph) i.placeholder = ph;
    return i;
  }
  function actBtn(label, cls, fn) {
    const b = el("button", "btn small " + cls, label);
    b.type = "button";
    b.addEventListener("click", () => Promise.resolve(fn()).then(() => { mem.editing = null; render(); }).catch((er) => showToast(er.message, "error")));
    return b;
  }

  function renderEditor() {
    const ed = mem.editing;
    const box = el("div", "notice info stack-sm");
    if (ed.kind === "reminder") {
      const r = mem.reminders.find((x) => x.reminder_key === ed.key);
      if (!r) { mem.editing = null; return box; }
      const t = textInput(r.title, "Title");
      const w = textInput(toLocalInput(r.remind_at), "", "datetime-local");
      const n = textInput(r.description, "Notes (optional)");
      box.append(el("h3", "panel-title", "Edit reminder"), field("Title", t), field("When", w), field("Notes", n));
      const row = el("div", "row-wrap");
      row.append(
        actBtn("Save", "primary", () => saveReminder(r, { title: t.value.trim() || r.title, description: n.value.trim(), remind_at: Math.floor(new Date(w.value).getTime() / 1000) || r.remind_at })),
        actBtn(r.completed ? "Reopen" : "Done", "secondary", () => saveReminder(r, { completed: !r.completed })),
        actBtn("+1 hour", "ghost", () => saveReminder(r, { remind_at: Math.max(nowEpoch(), r.remind_at) + 3600 })),
        actBtn("Tomorrow 7:30", "ghost", () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(7, 30, 0, 0); return saveReminder(r, { remind_at: Math.floor(d.getTime() / 1000) }); }),
        actBtn("Delete", "ghost", () => deleteReminder(r)),
        actBtn("Cancel", "ghost", () => {}),
      );
      box.appendChild(row);
    } else {
      const e = ed.key ? mem.events.find((x) => x.event_key === ed.key) : null;
      const t = textInput(e ? e.title : "", "Title");
      const d = textInput(e ? e.date_str : todayIso(), "", "date");
      const s1 = textInput(e ? e.start_hm : "", "", "time");
      const s2 = textInput(e ? e.end_hm : "", "", "time");
      const loc = textInput(e ? e.location : "", "Location (optional)");
      const nt = textInput(e ? e.description : "", "Notes (optional)");
      box.append(el("h3", "panel-title", e ? "Edit event" : "New event"), field("Title", t), field("Date", d), field("Start", s1), field("End", s2), field("Location", loc), field("Notes", nt));
      const row = el("div", "row-wrap");
      const vals = () => ({ title: t.value.trim(), date_str: d.value, start_hm: s1.value, end_hm: s2.value, location: loc.value.trim(), description: nt.value.trim() });
      row.append(actBtn("Save", "primary", () => {
        const v = vals();
        if (!v.title || !v.date_str) throw new Error("Title and date are required.");
        return e ? saveEvent(e, v) : createEvent({ title: v.title, date: v.date_str, start_hm: v.start_hm, end_hm: v.end_hm, location: v.location, description: v.description });
      }));
      if (e) row.appendChild(actBtn("Delete", "ghost", () => deleteEvent(e)));
      row.appendChild(actBtn("Cancel", "ghost", () => {}));
      box.appendChild(row);
    }
    return box;
  }

  const ORIGIN = { lesson: "From a lesson", email: "From a school email", manual: "Added by you", agent: "Added by the agent" };
  function dayLabel(epoch) {
    const d = new Date(epoch * 1000), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const diff = Math.floor((new Date(d).setHours(0, 0, 0, 0) - t0.getTime()) / 86400000);
    if (diff < 0) return "Overdue";
    if (diff === 0) return "Today";
    if (diff === 1) return "Tomorrow";
    if (diff < 7) return d.toLocaleDateString([], { weekday: "long" });
    return d.toLocaleDateString([], { day: "numeric", month: "short" });
  }
  function lastDeliveryText() {
    const p = mem.meta && mem.meta.workload_json && mem.meta.workload_json.push;
    if (!p || !p.at) return "no delivery yet";
    const mins = Math.max(0, Math.round((Date.now() / 1000 - p.at) / 60));
    const ago = mins < 1 ? "just now" : mins < 60 ? `${mins} min ago` : mins < 1440 ? `${Math.round(mins / 60)} h ago` : `${Math.round(mins / 1440)} d ago`;
    return p.ok ? `last sent ${ago}` : `last attempt failed ${ago} (${p.err || "error"})`;
  }
  async function testNotification() {
    let local = "not shown";
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification("School Hub", { body: "This device can show notifications.", icon: "icon-192.png", tag: "local-test" });
      local = "shown";
    } catch (_e) {}
    await addReminder("Test notification", Date.now() + 1000, true);
    return local;
  }

  function renderSmartPanels(wrap) {
    // --- Notifications
    const mine = mySub();
    const nPanel = el("section", "panel stack-sm");
    const nHead = el("div", "row-between");
    const nCopy = el("div", "stack-xs");
    nCopy.appendChild(el("h2", "panel-title", "Notifications"));
    nCopy.appendChild(el("span", "small-text muted", mine ? "On · " + lastDeliveryText() : "New homework, due dates, reminders and study nudges"));
    nHead.appendChild(nCopy);
    if (!mine) {
      const on = el("button", "btn primary small", "Enable");
      on.type = "button";
      on.addEventListener("click", () => withBusy("push", async () => { await enablePush(); await testNotification().catch(() => {}); showToast("Enabled. A test notification is on its way.", "ok"); render(); }).catch((e) => showToast(e.message, "error")));
      nHead.appendChild(on);
    } else {
      const off = el("button", "btn ghost small", "Turn off");
      off.type = "button";
      off.addEventListener("click", () => withBusy("push", async () => { await disablePush(); render(); }).catch((e) => showToast(e.message, "error")));
      nHead.appendChild(off);
    }
    nPanel.appendChild(nHead);
    if (!mine && !pushSupported() && !isStandalone()) {
      nPanel.appendChild(el("p", "small-text muted", "On iPhone: tap Share, then Add to Home Screen, then open School Hub from the Home Screen icon to enable notifications."));
    }
    if (mine) {
      const tg = el("div", "row-wrap");
      const setBtn = el("button", "btn ghost small", mem.notifOpen ? "Hide settings" : "Settings");
      setBtn.type = "button";
      setBtn.addEventListener("click", () => { mem.notifOpen = !mem.notifOpen; render(); });
      tg.appendChild(setBtn);
      for (const [pk, lbl] of (mem.notifOpen ? PUSH_PREF_LABELS : [])) {
        const on = (mine.prefs_json || {})[pk] !== false;
        const b = el("button", "btn small " + (on ? "secondary" : "ghost"), (on ? "On · " : "Off · ") + lbl);
        b.type = "button";
        b.addEventListener("click", () => savePushPref(mine, pk, !on).then(() => render()).catch((e) => showToast(e.message, "error")));
        tg.appendChild(b);
      }
      const test = el("button", "btn ghost small", "Send test");
      test.type = "button";
      test.addEventListener("click", () => testNotification().then((l) => showToast(`Device test ${l}. Server test arrives within about a minute.`, "ok")).catch((e) => showToast(e.message, "error")));
      tg.appendChild(test);
      nPanel.appendChild(tg);
    }
    wrap.appendChild(nPanel);

    // --- Reminders (tap a row to edit)
    const all = (mem.reminders || []).filter((r) => r.source_ref !== "test");
    const doneN = all.filter((r) => r.completed).length;
    const shown = all.filter((r) => mem.remShowDone || !r.completed).sort((a, b) => a.remind_at - b.remind_at);
    const rPanel = el("section", "panel stack-sm");
    rPanel.id = "reminders";
    const rHead = el("div", "row-between");
    rHead.appendChild(el("h2", "panel-title", "Reminders"));
    const rBtns = el("div", "row-wrap");
    if (doneN) {
      const sd = el("button", "btn ghost small", mem.remShowDone ? "Hide done" : `Show done (${doneN})`);
      sd.type = "button";
      sd.addEventListener("click", () => { mem.remShowDone = !mem.remShowDone; render(); });
      rBtns.appendChild(sd);
    }
    rHead.appendChild(rBtns);
    rPanel.appendChild(rHead);
    if (mem.editing && mem.editing.kind === "reminder") rPanel.appendChild(renderEditor());
    if (!shown.length) rPanel.appendChild(el("p", "small-text muted", "Reminders appear automatically from your lessons and school messages. You can also add your own below or just ask the voice agent."));
    let lastGroup = "";
    for (const r of shown.slice(0, mem.remShowDone ? 40 : 12)) {
      const grp = r.completed ? "Done" : dayLabel(r.remind_at);
      if (grp !== lastGroup) { rPanel.appendChild(el("div", "smart-group" + (grp === "Overdue" ? " overdue" : ""), grp)); lastGroup = grp; }
      const row = el("div", "smart-row");
      const chk = el("button", "smart-check" + (r.completed ? " is-done" : ""), "");
      chk.type = "button";
      chk.title = r.completed ? "Reopen" : "Mark done";
      chk.appendChild(svgIcon("check", 14));
      chk.addEventListener("click", () => saveReminder(r, { completed: !r.completed }).then(() => render()).catch((e) => showToast(e.message, "error")));
      const body = el("div", "stack-xs smart-body clickable");
      body.appendChild(el("span", "smart-title" + (r.completed ? " struck" : ""), r.title));
      const meta = el("div", "row-wrap");
      meta.appendChild(el("span", "badge neutral", REMINDER_CATS[r.category] || "Reminder"));
      if (r.subject) meta.appendChild(el("span", `subject-pill tone-${subjectToneIndex(r.subject)}`, r.subject));
      meta.appendChild(el("span", "small-text muted tabular", new Date(r.remind_at * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })));
      if (ORIGIN[r.source_type]) meta.appendChild(el("span", "small-text muted", "· " + ORIGIN[r.source_type]));
      body.appendChild(meta);
      body.addEventListener("click", () => { mem.editing = { kind: "reminder", key: r.reminder_key }; render(); });
      row.append(chk, body);
      rPanel.appendChild(row);
    }
    const form = el("div", "smart-form");
    const tIn = el("input", "input");
    tIn.type = "text";
    tIn.placeholder = "Add a reminder...";
    tIn.maxLength = 160;
    const dIn = el("input", "input");
    dIn.type = "datetime-local";
    const d0 = new Date(Date.now() + 3600 * 1000);
    d0.setMinutes(0, 0, 0);
    dIn.value = new Date(d0.getTime() - d0.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    const addB = el("button", "btn secondary small", "Add");
    addB.type = "button";
    addB.addEventListener("click", () => {
      if (!tIn.value.trim()) return;
      const when = new Date(dIn.value).getTime();
      addReminder(tIn.value, Number.isFinite(when) ? when : Date.now() + 3600000, false).then(() => { showToast("Reminder added", "ok"); render(); }).catch((e) => showToast(e.message, "error"));
    });
    form.append(tIn, dIn, addB);
    rPanel.appendChild(form);
    wrap.appendChild(rPanel);

    // --- Events (tap a row to edit)
    const todayS = todayIso();
    const evs = (mem.events || []).filter((e) => !e.dismissed && e.date_str >= todayS).sort((a, b) => (a.date_str + a.start_hm).localeCompare(b.date_str + b.start_hm));
    const ePanel = el("section", "panel stack-sm");
    const eHead = el("div", "row-between");
    eHead.appendChild(el("h2", "panel-title", "Upcoming events"));
    const addEv = el("button", "btn secondary small", "+ Event");
    addEv.type = "button";
    addEv.addEventListener("click", () => { mem.editing = { kind: "event", key: null }; render(); });
    eHead.appendChild(addEv);
    ePanel.appendChild(eHead);
    if (mem.editing && mem.editing.kind === "event") ePanel.appendChild(renderEditor());
    if (!evs.length && !(mem.editing && mem.editing.kind === "event")) ePanel.appendChild(el("p", "small-text muted", "No upcoming events."));
    for (const e of evs.slice(0, 8)) {
      const row = el("div", "smart-row clickable");
      const when = el("div", "smart-when tabular");
      when.appendChild(el("span", "smart-title", e.date_str.slice(5).replace("-", "/")));
      when.appendChild(el("span", "small-text muted", e.start_hm || "All day"));
      const body = el("div", "stack-xs smart-body");
      body.appendChild(el("span", "smart-title", e.title));
      if (e.location) body.appendChild(el("span", "small-text muted", e.location));
      if (ORIGIN[e.source_type]) body.appendChild(el("span", "small-text muted", ORIGIN[e.source_type]));
      row.append(when, body);
      row.addEventListener("click", () => { mem.editing = { kind: "event", key: e.event_key }; render(); });
      ePanel.appendChild(row);
    }
    wrap.appendChild(ePanel);
  }

  // ---------------------------------------------------------------------------
  // Live voice agent (Gemini Live over WebSocket, ephemeral token minted by the home hub)
  // ---------------------------------------------------------------------------
  const LIVE_WS = "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained?access_token=";
  const live = {
    state: "idle", ws: null, ctxIn: null, ctxOut: null, node: null, stream: null, playhead: 0, sources: [],
    muted: false, log: [], uTxt: "", mTxt: "", chips: [], wake: null, busyTools: 0, err: "", relay: "", raf: 0,
    voiceName: (typeof localStorage !== "undefined" && localStorage.getItem("sh_live_voice")) || "Aoede",
  };
  const STR = { type: "STRING" };
  const fdecl = (name, description, props, required) => {
    const d = { name, description };
    if (props && Object.keys(props).length) d.parameters = Object.assign({ type: "OBJECT", properties: props }, required ? { required } : {});
    return d;
  };
  const LIVE_TOOLS = [{ functionDeclarations: [
    fdecl("list_reminders", "List the student's reminders (open by default).", { include_done: { type: "BOOLEAN" } }),
    fdecl("create_reminder", "Create a reminder that sends a phone notification at a local date-time.", { title: STR, when_iso: { type: "STRING", description: "Local YYYY-MM-DDTHH:MM" }, description: STR }, ["title", "when_iso"]),
    fdecl("update_reminder", "Edit, reschedule or complete a reminder.", { reminder_key: STR, title_match: STR, title: STR, when_iso: STR, description: STR, completed: { type: "BOOLEAN" } }),
    fdecl("delete_reminder", "Delete a reminder.", { reminder_key: STR, title_match: STR }),
    fdecl("list_events", "List upcoming calendar events.", { days: { type: "INTEGER" } }),
    fdecl("create_event", "Add a calendar event.", { title: STR, date: STR, start_hm: STR, end_hm: STR, location: STR, description: STR }, ["title", "date"]),
    fdecl("delete_event", "Delete a calendar event.", { event_key: STR, title_match: STR }),
    fdecl("list_homework", "List pending homework and tests.", { days_ahead: { type: "INTEGER" }, subject: STR }),
    fdecl("mark_homework_done", "Mark a homework item as written/done.", { match: { type: "STRING", description: "Words from the subject or title." } }, ["match"]),
    fdecl("get_schedule", "Get the class timetable for a date.", { date: { type: "STRING", description: "YYYY-MM-DD, default today" } }),
    fdecl("review_status", "How many spaced-repetition cards are due."),
    fdecl("search_web", "Search the live web via LangSearch API on the home hub for business phone numbers, opening hours, addresses, or facts.", { query: STR, count: { type: "INTEGER" } }, ["query"]),
    fdecl("call_whatsapp", "Place an autonomous emotional WhatsApp voice call from Laurent's home hub to a phone number or WhatsApp contact/business.", {
      target: { type: "STRING", description: "Phone number or exact WhatsApp contact/business name." },
      goal: { type: "STRING", description: "Clear objective/instructions for the call." },
      questions: { type: "ARRAY", items: STR },
      extra_instructions: STR,
      language: { type: "STRING", description: "auto, fr, or en" },
      voice_name: { type: "STRING", description: "Optional voice: 'Auto' (recommended Deepgram Flux voice), 'flux-sienna-en', 'flux-jess-en', 'flux-florence-en', 'flux-jordan-en', 'flux-camille-fr', 'flux-chloe-fr', 'flux-arnaud-fr', 'aura-2-thalia-en', 'aura-2-agathe-fr', or Gemini voices 'Aoede'/'Charon'" },
    }, ["target", "goal"]),
    fdecl("control_whatsapp_call", "Whisper an instruction ('nudge'), answer a pending mid-call question ('answer'), or end ('hangup') an active WhatsApp call.", {
      action: { type: "STRING", description: "'nudge', 'answer', or 'hangup'" },
      call_id: STR,
      instruction: { type: "STRING", description: "Instruction to whisper or answer to relay." },
    }, ["action"]),
    fdecl("get_whatsapp_calls", "Inspect recent or active WhatsApp voice calls, live transcript, pending questions, notes, and summary.", { call_id: STR, limit: { type: "INTEGER" } }),
    fdecl("ask_school_agent", "Delegate anything else to the full School Hub agent on the home server (lesson content and transcripts, printer, scans, grades, syncing, creating homework, textbooks...). Pass the complete request in natural language.", { request: STR }, ["request"]),
  ] }];

  function findBy(list, keyProp, args, textOf) {
    if (args[keyProp]) return { item: list.find((x) => x[keyProp] === args[keyProp]) || null };
    const q = String(args.title_match || args.match || "").toLowerCase();
    if (!q) return { err: "Say which one." };
    const hits = list.filter((x) => textOf(x).toLowerCase().includes(q));
    if (hits.length === 1) return { item: hits[0] };
    if (!hits.length) return { err: "Nothing matches." };
    return { err: "Several match: " + hits.slice(0, 4).map((x) => textOf(x)).join(" | ") };
  }
  function parseWhen(iso) {
    const d = new Date(String(iso || ""));
    return Number.isFinite(d.getTime()) ? Math.floor(d.getTime() / 1000) : 0;
  }
  async function relayAsk(text) {
    if (!live.relay) {
      const prev = mem.selectedSessionKey;
      await createMobileChat("Voice agent");
      live.relay = mem.selectedSessionKey;
      mem.selectedSessionKey = prev;
    }
    const now = nowEpoch();
    await sbFetch("/rest/v1/schoolhub_agent_messages", {
      method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ user_id: mem.userId, message_key: genMobileKey("mob"), session_key: live.relay, role: "user", content_md: String(text).slice(0, 2000), tool_calls_json: [], model_used: "", status: "pending", error_text: "", created_at: now }),
    });
    const t0 = Date.now();
    while (Date.now() - t0 < 80000) {
      await new Promise((r) => setTimeout(r, 1200));
      const rows = await sbFetch(`/rest/v1/schoolhub_agent_messages?session_key=eq.${enc(live.relay)}&role=eq.assistant&created_at=gte.${now}&select=content_md,status,error_text&order=created_at.desc&limit=1`).catch(() => []);
      const m = rows && rows[0];
      if (m && (m.status === "done" || m.status === "error")) return m.status === "error" ? { ok: false, error: m.error_text || "Agent error" } : { ok: true, answer: String(m.content_md || "").slice(0, 1800) };
    }
    return { ok: false, error: "The home agent took too long to answer." };
  }

  async function sendWaCallAction(actionType, callId, payloadObj) {
    const ak = genMobileKey("waa");
    const now = nowEpoch();
    await sbFetch("/rest/v1/schoolhub_wa_call_actions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({
        user_id: mem.userId,
        action_key: ak,
        call_id: String(callId || ""),
        action_type: actionType,
        payload_json: payloadObj || {},
        status: "pending",
        result_json: {},
        error_text: "",
        created_at: now,
        updated_at: now,
      }),
    });
    const t0 = Date.now();
    while (Date.now() - t0 < 25000) {
      await new Promise((r) => setTimeout(r, 750));
      const rows = await sbFetch(`/rest/v1/schoolhub_wa_call_actions?action_key=eq.${enc(ak)}&select=status,call_id,result_json,error_text&limit=1`).catch(() => []);
      const row = rows && rows[0];
      if (row && row.status === "done") {
        await refreshWaCallsOnly().catch(() => {});
        ensureWaCallPoll();
        return Object.assign({ ok: true, call_id: row.call_id }, row.result_json || {});
      }
      if (row && row.status === "error") {
        throw new Error(row.error_text || "WhatsApp call action failed.");
      }
    }
    throw new Error("Timed out waiting for home hub to respond.");
  }

  const liveToolImpl = {
    list_reminders: async (a) => ({ ok: true, reminders: mem.reminders.filter((r) => r.source_ref !== "test" && (a.include_done || !r.completed)).sort((x, y) => x.remind_at - y.remind_at).slice(0, 25).map((r) => ({ reminder_key: r.reminder_key, title: r.title, when: fmtWhen(r.remind_at), done: !!r.completed })) }),
    create_reminder: async (a) => {
      const w = parseWhen(a.when_iso) || nowEpoch() + 3600;
      await addReminder(a.title, w * 1000, false);
      return { ok: true, title: a.title, will_notify_at: fmtWhen(w) };
    },
    update_reminder: async (a) => {
      const f = findBy(mem.reminders, "reminder_key", a, (x) => x.title);
      if (!f.item) return { ok: false, error: f.err || "Not found." };
      const p = {};
      if (a.title) p.title = a.title;
      if (a.description) p.description = a.description;
      if (a.when_iso && parseWhen(a.when_iso)) p.remind_at = parseWhen(a.when_iso);
      if (a.completed !== undefined) p.completed = !!a.completed;
      await saveReminder(f.item, p);
      return { ok: true, title: f.item.title, when: fmtWhen(f.item.remind_at) };
    },
    delete_reminder: async (a) => {
      const f = findBy(mem.reminders, "reminder_key", a, (x) => x.title);
      if (!f.item) return { ok: false, error: f.err || "Not found." };
      await deleteReminder(f.item);
      return { ok: true, deleted: f.item.title };
    },
    list_events: async (a) => {
      const lim = new Date(Date.now() + (a.days || 30) * 86400000).toISOString().slice(0, 10);
      return { ok: true, events: mem.events.filter((e) => !e.dismissed && e.date_str >= todayIso() && e.date_str <= lim).slice(0, 25).map((e) => ({ event_key: e.event_key, title: e.title, date: e.date_str, start: e.start_hm, location: e.location })) };
    },
    create_event: async (a) => {
      if (!a.title || !/^\d{4}-\d{2}-\d{2}$/.test(a.date || "")) return { ok: false, error: "Need a title and a YYYY-MM-DD date." };
      await createEvent(a);
      return { ok: true, title: a.title, date: a.date };
    },
    delete_event: async (a) => {
      const f = findBy(mem.events, "event_key", a, (x) => x.title);
      if (!f.item) return { ok: false, error: f.err || "Not found." };
      await deleteEvent(f.item);
      return { ok: true, deleted: f.item.title };
    },
    list_homework: async (a) => {
      const lim = new Date(Date.now() + (a.days_ahead || 14) * 86400000).toISOString().slice(0, 10);
      return { ok: true, homework: mem.homework.filter((h) => h.due_date >= todayIso() && h.due_date <= lim && !h.written_on_paper && !h.ed_done && (!a.subject || normSubjectKey(h.subject).includes(normSubjectKey(a.subject)))).slice(0, 20).map((h) => ({ subject: h.subject, due: h.due_date, test: !!h.is_test, title: String(h.title || h.content_text || "").slice(0, 90) })) };
    },
    mark_homework_done: async (a) => {
      const f = findBy(mem.homework.filter((h) => !h.written_on_paper), "ed_devoir_id", a, (h) => `${h.subject} ${h.title || ""} ${h.content_text || ""}`);
      if (!f.item) return { ok: false, error: f.err || "Not found." };
      await sbFetch(`/rest/v1/schoolhub_homework?user_id=eq.${enc(mem.userId)}&ed_devoir_id=eq.${enc(f.item.ed_devoir_id)}`, { method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify({ written_on_paper: true, updated_at: nowEpoch() }) });
      f.item.written_on_paper = true;
      return { ok: true, marked: `${f.item.subject}: ${String(f.item.title || "").slice(0, 60)}` };
    },
    get_schedule: async (a) => {
      const d = a.date || todayIso();
      return { ok: true, date: d, classes: mem.schedule.filter((e) => String(e.start_dt || e.date_str || "").slice(0, 10) === d && !e.is_cancelled).map((e) => ({ subject: e.subject, start: String(e.start_dt).slice(11, 16), end: String(e.end_dt).slice(11, 16), room: e.room || "" })) };
    },
    review_status: async () => ({ ok: true, due_cards: computeSrsStatsSnapshot("").dueNow }),
    search_web: async (a) => relayAsk(`Use search_web (LangSearch API) to search: "${String(a.query || "").slice(0, 220)}" (count ${a.count || 5}) and return the matching phone numbers, addresses, URLs, and concise facts.`),
    call_whatsapp: async (a) => sendWaCallAction("start", "", {
      target: a.target || "",
      goal: a.goal || "",
      questions: Array.isArray(a.questions) ? a.questions : [],
      extra_instructions: a.extra_instructions || "",
      language: a.language || "auto",
      voice_name: a.voice_name || live.voiceName || "",
      session_key: mem.selectedSessionKey || "",
    }),
    control_whatsapp_call: async (a) => {
      const act = String(a.action || "").toLowerCase();
      if (!["nudge", "answer", "hangup"].includes(act)) return { ok: false, error: "Action must be nudge, answer, or hangup." };
      return sendWaCallAction(act, a.call_id || "", { instruction: a.instruction || "", answer: a.instruction || "" });
    },
    get_whatsapp_calls: async (a) => {
      const q = a.call_id
        ? `/rest/v1/schoolhub_wa_calls?call_id=eq.${enc(a.call_id)}&limit=1`
        : `/rest/v1/schoolhub_wa_calls?select=*&order=started_at.desc&limit=${Math.max(1, Math.min(Number(a.limit || 8), 20))}`;
      const rows = await sbFetch(q);
      if (Array.isArray(rows) && !a.call_id) mem.waCalls = rows;
      return { ok: true, calls: rows || [] };
    },
    ask_school_agent: async (a) => relayAsk(a.request),
  };

  function liveContext() {
    const now = new Date();
    const days = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
    const t = todayIso();
    const cls = mem.schedule.filter((e) => String(e.start_dt || "").slice(0, 10) === t && !e.is_cancelled).map((e) => `${String(e.start_dt).slice(11, 16)} ${e.subject}`).join(", ") || "aucun";
    const hw = mem.homework.filter((h) => h.due_date >= t && !h.written_on_paper && !h.ed_done).slice(0, 8).map((h) => `${h.subject} pour ${h.due_date}${h.is_test ? " (contrôle)" : ""}: ${String(h.title || h.content_text || "").slice(0, 50)}`).join(" ; ") || "aucun";
    const rem = mem.reminders.filter((r) => !r.completed && r.source_ref !== "test").slice(0, 6).map((r) => `${r.title} (${fmtWhen(r.remind_at)})`).join(" ; ") || "aucun";
    const actCall = (mem.waCalls || []).find(isMobCallLive);
    const callLine = actCall ? ` Appel WhatsApp en cours: ${actCall.contact_name || actCall.phone_e164 || actCall.target_raw} (${actCall.status}).` : "";
    return `Tu es "School Hub", l'assistant vocal de Laurent (lycéen en Seconde, France). Réponds dans la langue de l'utilisateur (français par défaut), en 1 à 2 phrases courtes, ton oral naturel, sans markdown ni listes. ` +
      `Utilise les outils pour créer, modifier ou supprimer des rappels et événements, lire les devoirs, l'emploi du temps, les révisions, chercher des commerces/numéros sur le web (search_web via LangSearch), et passer ou piloter des appels WhatsApp (call_whatsapp, control_whatsapp_call, get_whatsapp_calls). Pour tout le reste (contenu des cours, imprimante, scans, notes, synchronisation), appelle ask_school_agent. ` +
      `Après un outil réussi, confirme très brièvement. Ne pose une question que si c'est indispensable.\n` +
      `Maintenant: ${days[now.getDay()]} ${t} ${now.toTimeString().slice(0, 5)} (heure locale). Cours aujourd'hui: ${cls}. Devoirs à venir: ${hw}. Rappels ouverts: ${rem}.${callLine}`;
  }

  async function liveToken() {
    const now = nowEpoch();
    const pick = (meta) => meta && meta.workload_json && meta.workload_json.live;
    let L = pick(mem.meta);
    if (!L || !L.token || L.nse - now < 90) {
      const rows = await sbFetch("/rest/v1/schoolhub_meta?select=workload_json&limit=1");
      if (rows && rows[0]) { L = pick(rows[0]); if (mem.meta) mem.meta.workload_json = rows[0].workload_json; }
    }
    if (!L || !L.token || L.nse - now < 30) throw new Error("Your home hub has not issued a live voice key yet. Make sure the hub is online and try again in a minute.");
    return L;
  }

  function liveUi() {
    if (live.raf) return;
    live.raf = requestAnimationFrame(() => {
      live.raf = 0;
      const set = (id, txt) => { const n = document.getElementById(id); if (n) n.textContent = txt; };
      set("live-status", liveStatusText());
      set("live-u", live.uTxt);
      set("live-m", live.mTxt);
      const orb = document.getElementById("live-orb");
      if (orb) orb.className = "live-orb " + liveVisual();
      const lg = document.getElementById("live-log");
      if (lg) {
        lg.textContent = "";
        for (const l of live.log.slice(-8)) lg.appendChild(el("p", "live-line " + l.role, (l.role === "user" ? "You: " : l.role === "tool" ? "" : "Agent: ") + l.text));
        lg.scrollTop = lg.scrollHeight;
      }
    });
  }
  function liveVisual() {
    if (live.state === "connecting") return "connecting";
    if (live.busyTools > 0) return "working";
    if (live.sources.length) return "speaking";
    return live.muted ? "muted" : "listening";
  }
  function liveStatusText() {
    return { connecting: "Connecting...", working: "Working on it...", speaking: "Speaking", muted: "Muted", listening: "Listening" }[liveVisual()] || "";
  }
  function liveFlushLines() {
    if (live.uTxt.trim()) live.log.push({ role: "user", text: live.uTxt.trim() });
    if (live.mTxt.trim()) live.log.push({ role: "agent", text: live.mTxt.trim() });
    live.uTxt = ""; live.mTxt = "";
  }

  function livePlay(b64) {
    const ctx = live.ctxOut;
    if (!ctx) return;
    const bin = atob(b64);
    const n = bin.length >> 1;
    const buf = ctx.createBuffer(1, n, 24000);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) {
      const v = (bin.charCodeAt(i * 2) | (bin.charCodeAt(i * 2 + 1) << 8)) << 16 >> 16;
      ch[i] = v / 32768;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    const at = Math.max(ctx.currentTime + 0.02, live.playhead);
    src.start(at);
    live.playhead = at + buf.duration;
    live.sources.push(src);
    src.onended = () => { live.sources = live.sources.filter((x) => x !== src); liveUi(); };
  }
  function liveFlushAudio() {
    for (const s of live.sources) { try { s.stop(); } catch (_e) {} }
    live.sources = [];
    if (live.ctxOut) live.playhead = live.ctxOut.currentTime;
  }

  function liveSend(obj) {
    if (live.ws && live.ws.readyState === 1) live.ws.send(JSON.stringify(obj));
  }
  function liveSendAudio(ab) {
    if (live.state !== "live" || live.muted || !live.ws || live.ws.readyState !== 1) return;
    const u8 = new Uint8Array(ab);
    let bin = "";
    for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
    live.ws.send(JSON.stringify({ realtimeInput: { audio: { data: btoa(bin), mimeType: "audio/pcm;rate=16000" } } }));
  }

  async function liveRunTools(calls) {
    const out = [];
    for (const c of calls) {
      live.busyTools++;
      live.log.push({ role: "tool", text: "· " + c.name.replace(/_/g, " ") });
      liveUi();
      let res;
      try {
        const fn = liveToolImpl[c.name];
        res = fn ? await fn(c.args || {}) : { ok: false, error: "Unknown tool." };
      } catch (e) {
        res = { ok: false, error: String((e && e.message) || e).slice(0, 160) };
      }
      live.busyTools--;
      out.push({ id: c.id, name: c.name, response: res });
      if (/reminder|event|homework/.test(c.name)) render();
    }
    liveSend({ toolResponse: { functionResponses: out } });
    liveUi();
  }

  function liveHandle(m) {
    const sc = m.serverContent;
    if (sc) {
      if (sc.interrupted) liveFlushAudio();
      if (sc.inputTranscription && sc.inputTranscription.text) {
        if (live.mTxt.trim()) liveFlushLines();
        live.uTxt += sc.inputTranscription.text;
      }
      if (sc.outputTranscription && sc.outputTranscription.text) {
        if (live.uTxt.trim()) { live.log.push({ role: "user", text: live.uTxt.trim() }); live.uTxt = ""; }
        live.mTxt += sc.outputTranscription.text;
      }
      for (const p of (sc.modelTurn && sc.modelTurn.parts) || []) {
        if (p.inlineData && p.inlineData.data) livePlay(p.inlineData.data);
      }
      if (sc.turnComplete) liveFlushLines();
    }
    if (m.toolCall && m.toolCall.functionCalls) liveRunTools(m.toolCall.functionCalls);
    if (m.goAway) live.log.push({ role: "tool", text: "· session will end soon" });
    liveUi();
  }

  function liveOpenSocket(L) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(LIVE_WS + encodeURIComponent(L.token));
      live.ws = ws;
      let ready = false;
      ws.onopen = () => ws.send(JSON.stringify({ setup: {
        model: "models/" + (L.model || "gemini-3.8-live"),
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: live.voiceName || "Aoede" } } },
        },
        inputAudioTranscription: {}, outputAudioTranscription: {},
        contextWindowCompression: { slidingWindow: {} },
        systemInstruction: { parts: [{ text: liveContext() }] },
        tools: LIVE_TOOLS,
      } }));
      ws.onmessage = async (ev) => {
        let m;
        try { m = JSON.parse(typeof ev.data === "string" ? ev.data : await ev.data.text()); } catch (_e) { return; }
        if (m.setupComplete && !ready) { ready = true; resolve(); }
        liveHandle(m);
      };
      ws.onerror = () => { if (!ready) reject(new Error("Could not reach Gemini Live.")); };
      ws.onclose = (ev) => {
        if (!ready) reject(new Error("Live session refused (" + ev.code + ")."));
        else if (live.state === "live") liveStop("Session ended.");
      };
    });
  }

  async function liveStart() {
    if (live.state === "connecting" || live.state === "live") return;
    Object.assign(live, { state: "connecting", err: "", log: [], uTxt: "", mTxt: "", muted: false, busyTools: 0, playhead: 0, sources: [] });
    render();
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !navigator.mediaDevices || !window.WebSocket) throw new Error("This browser does not support live audio.");
      live.ctxOut = new AC();
      live.ctxIn = new AC();
      live.ctxOut.resume();
      live.ctxIn.resume();
      const [L, stream] = await Promise.all([
        liveToken(),
        navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }),
      ]);
      live.stream = stream;
      await live.ctxIn.audioWorklet.addModule("pcm-worklet.js");
      live.node = new AudioWorkletNode(live.ctxIn, "pcm16k");
      live.ctxIn.createMediaStreamSource(stream).connect(live.node);
      live.node.port.onmessage = (e) => liveSendAudio(e.data);
      await liveOpenSocket(L);
      live.state = "live";
      try { if (navigator.wakeLock) live.wake = await navigator.wakeLock.request("screen"); } catch (_e) {}
      render();
    } catch (e) {
      const msg = e && e.name === "NotAllowedError" ? "Microphone permission was denied." : String((e && e.message) || e);
      liveStop(msg);
    }
  }

  function liveStop(msg) {
    const was = live.state;
    try { if (live.ws) { live.ws.onclose = null; live.ws.close(); } } catch (_e) {}
    try { if (live.node) live.node.disconnect(); } catch (_e) {}
    try { if (live.stream) live.stream.getTracks().forEach((t) => t.stop()); } catch (_e) {}
    try { if (live.ctxIn) live.ctxIn.close(); } catch (_e) {}
    try { liveFlushAudio(); if (live.ctxOut) live.ctxOut.close(); } catch (_e) {}
    try { if (live.wake) live.wake.release(); } catch (_e) {}
    Object.assign(live, { ws: null, node: null, stream: null, ctxIn: null, ctxOut: null, wake: null, sources: [], busyTools: 0 });
    live.state = msg ? "error" : "idle";
    live.err = msg || "";
    if (was !== "idle" || msg) { liveFlushLines(); render(); }
  }

  function findMobCall(cid) {
    const clean = String(cid || "").trim();
    if (!clean) return null;
    const hit = (mem.waCalls || []).find((c) => c.call_id === clean);
    return hit || { call_id: clean, target_raw: "WhatsApp Call", status: "ended", transcript_json: [], notes_json: [] };
  }

  function extractMobCallIds(calls) {
    const seen = new Set();
    const out = [];
    for (const tc of (calls || [])) {
      const cid = String((tc && (tc.call_id || (tc.args && tc.args.call_id))) || "").trim();
      if (cid && !seen.has(cid)) { seen.add(cid); out.push(cid); }
    }
    return out;
  }

  function stopMobAudioMonitor() {
    if (mem.waAudioHb) { clearInterval(mem.waAudioHb); mem.waAudioHb = null; }
    if (mem.waAudioWs) { try { mem.waAudioWs.onclose = null; mem.waAudioWs.close(); } catch (_e) {} mem.waAudioWs = null; }
    if (mem.waAudioCtx) { try { mem.waAudioCtx.close(); } catch (_e) {} mem.waAudioCtx = null; }
    mem.waAudioCallId = "";
    mem.waAudioNextAt = 0;
    updateMobileCallCardsInDom();
  }

  async function startMobAudioMonitor(callId) {
    if (mem.waAudioCallId === callId && mem.waAudioWs) {
      stopMobAudioMonitor();
      return;
    }
    stopMobAudioMonitor();
    try {
      await refreshSessionIfNeeded();
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !window.WebSocket) throw new Error("Browser does not support live audio monitor.");
      const ctx = new AC({ sampleRate: 16000 });
      ctx.resume().catch(() => {});
      const rtUrl = `${SUPABASE_URL.replace(/^https/, "wss")}/realtime/v1/websocket?apikey=${encodeURIComponent(SUPABASE_KEY)}&vsn=1.0.0`;
      const ws = new WebSocket(rtUrl);
      const topic = `realtime:wa-call-${callId}`;
      mem.waAudioCallId = callId;
      mem.waAudioWs = ws;
      mem.waAudioCtx = ctx;
      mem.waAudioNextAt = ctx.currentTime + 0.05;

      ws.onopen = () => {
        ws.send(JSON.stringify({
          topic,
          event: "phx_join",
          payload: { config: { broadcast: { self: false }, presence: { key: "" } }, access_token: mem.accessToken },
          ref: "1",
        }));
        mem.waAudioHb = setInterval(() => {
          if (ws.readyState === 1) ws.send(JSON.stringify({ topic: "phoenix", event: "heartbeat", payload: {}, ref: "hb" }));
        }, 18000);
      };
      ws.onmessage = (ev) => {
        let msg;
        try { msg = JSON.parse(ev.data); } catch (_e) { return; }
        if (msg.event !== "broadcast" || !msg.payload) return;
        const inner = msg.payload.payload || msg.payload;
        const b64 = inner && inner.pcm16;
        if (!b64 || !mem.waAudioCtx) return;
        const bin = atob(b64);
        const n = bin.length >> 1;
        if (!n) return;
        const c = mem.waAudioCtx;
        const buf = c.createBuffer(1, n, Number(inner.sr || 16000));
        const ch = buf.getChannelData(0);
        for (let i = 0; i < n; i++) {
          const s = (bin.charCodeAt(i * 2) | (bin.charCodeAt(i * 2 + 1) << 8)) << 16 >> 16;
          ch[i] = s / 32768;
        }
        const src = c.createBufferSource();
        src.buffer = buf;
        src.connect(c.destination);
        const at = Math.max(c.currentTime + 0.03, mem.waAudioNextAt || 0);
        src.start(at);
        mem.waAudioNextAt = at + buf.duration;
      };
      ws.onerror = () => showToast("Live audio monitor connection error", "error");
      ws.onclose = () => {
        if (mem.waAudioWs === ws) stopMobAudioMonitor();
      };
      updateMobileCallCardsInDom();
    } catch (err) {
      showToast((err && err.message) || "Could not start live monitor", "error");
    }
  }

  function buildMobCallCardBody(call) {
    const body = el("div", "stack-xs");
    const isLive = isMobCallLive(call);
    const isLang = isMobCallAwaitingLang(call);
    const isListening = mem.waAudioCallId === call.call_id && !!mem.waAudioWs;
    const head = el("div", "row-between");
    const left = el("div", "row-wrap");
    left.appendChild(svgIcon("phone", 15));
    left.appendChild(el("strong", null, call.contact_name || call.phone_e164 || call.target_raw || "WhatsApp Call"));
    const stText = isLang ? "CHOOSE LANGUAGE" : String(call.status || "ended").toUpperCase();
    const stBadge = el("span", "badge " + ((isLive || isLang) ? "info" : (call.status === "failed" ? "error" : "ok")), stText);
    left.appendChild(stBadge);
    left.appendChild(el("span", "small-text muted", `${call.voice_name || "Aoede"} · ${call.model || "gemini-live-1"}`));
    head.appendChild(left);
    if (isLive) {
      const rb = el("div", "row-wrap");
      const monB = el("button", "btn " + (isListening ? "primary" : "secondary") + " small", isListening ? "Listening (Stop)" : "Listen In");
      monB.type = "button";
      monB.addEventListener("click", () => startMobAudioMonitor(call.call_id));
      rb.appendChild(monB);

      const hb = el("button", "btn danger small", "Hang Up");
      hb.type = "button";
      hb.addEventListener("click", () => withBusy("mobHangup", () => sendWaCallAction("hangup", call.call_id, {})).catch((e) => showToast(e.message, "error")));
      rb.appendChild(hb);
      head.appendChild(rb);
    }
    body.appendChild(head);

    const pq = call.pending_question_json;
    if (isLang || (isLive && pq && pq.question)) {
      const pqBox = el("div", "wa-pq-alert");
      const pqHdr = el("div", "row-between");
      pqHdr.appendChild(el("strong", "small-text", isLang ? "Choose Call Language Before Dialing" : "Checking with Laurent"));
      pqHdr.appendChild(el("span", "badge warn", isLang ? "Ready to dial" : "Tap or Reply"));
      pqBox.appendChild(pqHdr);
      pqBox.appendChild(el("div", null, (pq && pq.question) || "Which language should I speak on this call?"));
      const opts = isLang
        ? ["French", "English"]
        : (Array.isArray(pq && pq.options) && pq.options.length ? pq.options : ((pq && pq.kind === "yes_no") ? ["Yes", "No"] : []));
      const bRow = el("div", "row-wrap");
      for (const opt of opts) {
        const lbl = isLang ? (opt === "French" ? "🇫🇷 French" : (opt === "English" ? "🇬🇧 English" : opt)) : opt;
        const ob = el("button", "btn primary small", lbl);
        ob.type = "button";
        ob.addEventListener("click", () => withBusy("mobAnswer", async () => {
          await sendWaCallAction("answer", call.call_id, isLang ? { language: opt, answer: opt, qid: (pq && pq.qid) || "" } : { answer: opt, qid: (pq && pq.qid) || "" });
          showToast(isLang ? `Dialing in ${opt}...` : "Answer sent to call agent", "ok");
        }).catch((e) => showToast(e.message, "error")));
        bRow.appendChild(ob);
      }
      if (isLang) {
        const cancelB = el("button", "btn ghost small", "Cancel Call");
        cancelB.type = "button";
        cancelB.addEventListener("click", () => withBusy("mobHangup", () => sendWaCallAction("hangup", call.call_id, {})).catch((e) => showToast(e.message, "error")));
        bRow.appendChild(cancelB);
      }
      pqBox.appendChild(bRow);
      body.appendChild(pqBox);
    }

    if (call.error_text) body.appendChild(el("div", "notice error small-text", call.error_text));
    if (call.goal) body.appendChild(el("div", "small-text muted", `Goal: ${call.goal}`));

    const tr = Array.isArray(call.transcript_json) ? call.transcript_json : [];
    if (tr.length) {
      const list = el("div", "wa-chat-transcript");
      for (const turn of tr.slice(-16)) {
        const sp = String(turn.speaker || "agent").toLowerCase() === "recipient" ? "recipient" : "agent";
        const r = el("div", `wa-turn ${sp}`);
        r.appendChild(el("div", "small-text muted", sp === "agent" ? "Gemini Agent" : "Recipient"));
        r.appendChild(el("div", null, turn.text || ""));
        list.appendChild(r);
      }
      body.appendChild(list);
    } else if (isLive) {
      body.appendChild(el("div", "small-text muted", "Waiting for speech transcript..."));
    }

    const notes = Array.isArray(call.notes_json) ? call.notes_json : [];
    if (notes.length) {
      body.appendChild(el("div", "small-text muted", "Notes: " + notes.slice(-3).map((n) => `${n.title}: ${n.content}`).join(" | ")));
    }
    if (!isLive && !isLang && call.summary_md) {
      body.appendChild(el("div", "small-text muted", "Summary: " + String(call.summary_md).slice(0, 240)));
    }
    return body;
  }

  function buildMobCallCard(call) {
    const cid = call.call_id;
    const isLive = isMobCallLive(call);
    const isLang = isMobCallAwaitingLang(call);
    const hasPq = isLang || !!(isLive && call.pending_question_json && call.pending_question_json.question);
    const wrap = el("div", "wa-chat-card" + (isLive ? " is-live" : "") + (hasPq ? " has-question" : ""));
    wrap.dataset.waMobCardId = cid;
    wrap.dataset.mobKeepFocus = "1";

    const inner = el("div", "wa-chat-card-inner stack-xs");
    inner.appendChild(buildMobCallCardBody(call));
    wrap.appendChild(inner);

    const pqForm = el("form", "wa-chat-pq-form" + (hasPq ? "" : " hidden"));
    const pqIn = el("input");
    pqIn.type = "text";
    pqIn.value = mem.waAnswerMap[cid] || "";
    pqIn.placeholder = isLang ? "Other language (Spanish, Italian...)" : "Reply for Laurent...";
    pqIn.addEventListener("input", () => { mem.waAnswerMap[cid] = pqIn.value; });
    const pqBtn = el("button", "btn primary small", isLang ? "Dial" : "Reply");
    pqBtn.type = "submit";
    pqForm.append(pqIn, pqBtn);
    pqForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!pqIn.value.trim()) return;
      const latest = findMobCall(cid);
      const langMode = isMobCallAwaitingLang(latest);
      const qid = (latest && latest.pending_question_json && latest.pending_question_json.qid) || "";
      const ans = pqIn.value.trim();
      withBusy("mobAnswer", async () => {
        await sendWaCallAction("answer", cid, langMode ? { language: ans, answer: ans, qid } : { answer: ans, qid });
        mem.waAnswerMap[cid] = "";
        pqIn.value = "";
        showToast(langMode ? `Dialing in ${ans}...` : "Sent answer to call agent", "ok");
      }).catch((err) => showToast(err.message, "error"));
    });
    wrap.appendChild(pqForm);

    const wForm = el("form", "wa-chat-whisper-form" + (isLive ? "" : " hidden"));
    const wIn = el("input");
    wIn.type = "text";
    wIn.value = mem.waNudgeMap[cid] || "";
    wIn.placeholder = "Whisper to call agent...";
    wIn.addEventListener("input", () => { mem.waNudgeMap[cid] = wIn.value; });
    const wBtn = el("button", "btn secondary small", "Whisper");
    wBtn.type = "submit";
    wForm.append(wIn, wBtn);
    wForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!wIn.value.trim()) return;
      const txt = wIn.value.trim();
      withBusy("mobNudge", async () => {
        await sendWaCallAction("nudge", cid, { instruction: txt });
        mem.waNudgeMap[cid] = "";
        wIn.value = "";
        showToast("Whispered to call agent", "ok");
      }).catch((err) => showToast(err.message, "error"));
    });
    wrap.appendChild(wForm);
    return wrap;
  }

  function updateMobileCallCardsInDom() {
    const cards = document.querySelectorAll("[data-wa-mob-card-id]");
    const mounted = new Set();
    for (const elCard of cards) {
      const cid = elCard.dataset.waMobCardId || "";
      mounted.add(cid);
      const call = findMobCall(cid);
      if (!call) continue;
      const isLive = isMobCallLive(call);
      const isLang = isMobCallAwaitingLang(call);
      const hasPq = isLang || !!(isLive && call.pending_question_json && call.pending_question_json.question);
      elCard.classList.toggle("is-live", isLive);
      elCard.classList.toggle("has-question", hasPq);
      const inner = elCard.querySelector(".wa-chat-card-inner");
      if (inner) inner.replaceChildren(buildMobCallCardBody(call));
      const pqF = elCard.querySelector(".wa-chat-pq-form");
      if (pqF) {
        pqF.classList.toggle("hidden", !hasPq);
        const pqIn = pqF.querySelector("input");
        if (pqIn) pqIn.placeholder = isLang ? "Other language (Spanish, Italian...)" : "Reply for Laurent...";
        const pqB = pqF.querySelector("button[type='submit']");
        if (pqB) pqB.textContent = isLang ? "Dial" : "Reply";
      }
      const wF = elCard.querySelector(".wa-chat-whisper-form");
      if (wF) wF.classList.toggle("hidden", !isLive);
    }
    const host = document.getElementById("mob-live-wa-host");
    if (host) {
      const active = (mem.waCalls || []).find(isMobCallAttention);
      if (active && !mounted.has(active.call_id) && !host.querySelector("[data-wa-mob-card-id]")) {
        host.replaceChildren(buildMobCallCard(active));
      }
    }
  }

  function renderLivePanel(wrap) {
    const p = el("section", "panel live-panel stack-sm");
    const head = el("div", "row-between");
    const cp = el("div", "stack-xs");
    cp.appendChild(el("h2", "panel-title", "Talk to School Hub"));
    cp.appendChild(el("span", "small-text muted", "Live voice with LangSearch web search, reminders, calendar, and WhatsApp calling."));
    head.appendChild(cp);
    p.appendChild(head);

    const vRow = el("div", "live-voice-row");
    vRow.appendChild(el("span", "small-text muted", "Voice"));
    const vSel = el("select");
    vSel.disabled = live.state === "connecting" || live.state === "live";
    for (const [val, lbl] of MOB_WA_VOICES) {
      const o = el("option", null, lbl);
      o.value = val;
      if ((live.voiceName || "Aoede") === val) o.selected = true;
      vSel.appendChild(o);
    }
    vSel.addEventListener("change", () => {
      live.voiceName = vSel.value;
      try { localStorage.setItem("sh_live_voice", vSel.value); } catch (_e) {}
    });
    vRow.appendChild(vSel);
    p.appendChild(vRow);

    if (live.state === "idle" || live.state === "error") {
      if (live.err) p.appendChild(el("div", "notice error small-text", live.err));
      const b = el("button", "btn primary live-talk", "");
      b.type = "button";
      b.append(svgIcon("bot", 20), el("span", null, "Tap to talk"));
      b.addEventListener("click", () => liveStart());
      p.appendChild(b);
    } else {
      const orb = el("div", "live-orb " + liveVisual());
      orb.id = "live-orb";
      p.appendChild(orb);
      const st = el("p", "live-status", liveStatusText());
      st.id = "live-status";
      const u = el("p", "live-cap you", live.uTxt);
      u.id = "live-u";
      const m = el("p", "live-cap agent", live.mTxt);
      m.id = "live-m";
      const lg = el("div", "live-log");
      lg.id = "live-log";
      p.append(st, u, m, lg);
      const row = el("div", "row-wrap");
      const mute = el("button", "btn secondary small", live.muted ? "Unmute" : "Mute");
      mute.type = "button";
      mute.addEventListener("click", () => { live.muted = !live.muted; render(); });
      const end = el("button", "btn ghost small", "End");
      end.type = "button";
      end.addEventListener("click", () => liveStop(""));
      row.append(mute, end);
      p.appendChild(row);
      liveUi();
    }
    wrap.appendChild(p);
  }

  function parseExtra(card) {
    const x = card && card.extra_json;
    if (x && typeof x === "object") return x;
    try { return JSON.parse(x || "{}"); } catch (_e) { return {}; }
  }
  function isMcqCard(card) {
    const ex = parseExtra(card);
    return ["mcq_drill", "method_mcq", "step_check"].includes(card.card_type) && Array.isArray(ex.options) && ex.options.length >= 2;
  }
  function renderMcqCardStage(wrap, ss, item) {
    const card = item.card;
    const ex = parseExtra(card);
    const opts = ex.options;
    const ci = Number(ex.correct_index || 0);
    const picked = ss.mcq && ss.mcq.key === card.card_key ? ss.mcq : null;
    const stage = el("div", "srs-card-stage");
    const face = el("div", "srs-card-face mcq-face");
    const top = el("div", "row-between");
    const tags = el("div", "row-wrap");
    tags.appendChild(el("span", `subject-pill tone-${subjectToneIndex(card.subject)}`, card.subject));
    tags.appendChild(el("span", "badge neutral", MCQ_LABELS[card.card_type] || "Quick drill"));
    top.append(tags, el("span", "small-text muted", "No paper needed"));
    face.appendChild(top);
    const body = el("div", "srs-card-body prose");
    renderMarkdown(body, card.front_md || "");
    face.appendChild(body);
    const list = el("div", "mcq-list");
    opts.forEach((o, i) => {
      let cls = "mcq-opt";
      if (picked) {
        if (i === ci) cls += " correct";
        else if (i === picked.idx) cls += " wrong";
      }
      const b = el("button", cls);
      b.type = "button";
      b.disabled = !!picked;
      const txt = el("div", "mcq-text prose");
      renderMarkdown(txt, String(o));
      b.append(el("span", "mcq-key", String.fromCharCode(65 + i)), txt);
      b.addEventListener("click", () => {
        ss.mcq = { key: card.card_key, idx: i, ms: Date.now() - (ss.itemStartedMs || Date.now()) };
        render();
      });
      list.appendChild(b);
    });
    face.appendChild(list);
    if (picked) {
      const ok = picked.idx === ci;
      face.appendChild(el("div", "badge " + (ok ? "ok" : "warn"), ok ? "Correct" : "Not quite. The right answer is in green."));
      const expl = el("div", "prose small-text");
      renderMarkdown(expl, card.back_md || "");
      face.appendChild(expl);
    }
    stage.appendChild(face);
    wrap.appendChild(stage);
    if (picked) {
      const ok = picked.idx === ci;
      const last = ss.idx + 1 >= ss.queue.length;
      const nb = el("button", "btn primary", last ? "Finish" : "Next");
      nb.type = "button";
      nb.addEventListener("click", () => withBusy("srsRate", async () => {
        const rating = !ok ? 1 : (picked.ms < 6000 ? 4 : 3);
        ss.mcq = null;
        await rateFlashcard(card, rating);
      }).catch((e) => showToast(e.message, "error")));
      wrap.appendChild(nb);
    }
  }

  function renderTodayTab(wrap) {
    const tl = (mem.meta && mem.meta.timeline_json) || {};
    const wl = (mem.meta && mem.meta.workload_json) || {};
    const tStr = todayIso();
    const srsSnap = computeSrsStatsSnapshot("");

    const sprintHero = el("section", "sprint-hero");
    const shTop = el("div", "row-between");
    const shCopy = el("div", "stack-xs");
    shCopy.appendChild(el("h2", "panel-title", "Got 10 minutes? Quick Spaced Review"));
    const readyCount = srsSnap.dueNow + Math.min(6, srsSnap.newReady) + Math.min(4, srsSnap.weakQuizCount);
    let subMsg = `${srsSnap.dueNow} due cards · ${srsSnap.weakQuizCount} quiz drills · ${srsSnap.streakDays}d streak`;
    if (srsSnap.nextUrgentTest) {
      subMsg += ` · Focus: ${srsSnap.nextUrgentTest.subject} (${srsSnap.nextUrgentTest.due_date})`;
    }
    shCopy.appendChild(el("span", "small-text muted tabular", subMsg));
    shTop.appendChild(shCopy);
    const shBtns = el("div", "row-wrap");
    const goBtn = el("button", "btn primary", readyCount ? `Start 10-Min Review (${Math.min(14, readyCount)})` : "Open Study Studio");
    goBtn.type = "button";
    goBtn.prepend(svgIcon("play", 15));
    goBtn.addEventListener("click", () => {
      if (readyCount) startMixedSprint(10, "");
      else { mem.activeTab = "review"; mem.reviewSubView = "overview"; render(); }
    });
    const decksBtn = el("button", "btn secondary small", "Decks");
    decksBtn.type = "button";
    decksBtn.addEventListener("click", () => { mem.activeTab = "review"; mem.reviewSubView = "overview"; render(); });
    shBtns.append(goBtn, decksBtn);
    shTop.appendChild(shBtns);
    sprintHero.appendChild(shTop);
    wrap.appendChild(sprintHero);
    renderSmartPanels(wrap);

    const sumPanel = el("section", "panel stack-md");
    const head = el("div", "row-between");
    const titleBox = el("div", "stack-xs");
    const stName = (mem.meta && mem.meta.student_name) || "School Hub";
    const stCls = (mem.meta && mem.meta.student_class) || "";
    titleBox.appendChild(el("h2", "panel-title", stCls ? `${stName} — ${stCls}` : stName));
    titleBox.appendChild(el("span", "small-text muted", "Synced from Linux: " + formatEpochClock(mem.meta && mem.meta.last_hub_sync_at)));
    head.appendChild(titleBox);
    sumPanel.appendChild(head);

    const strip = el("div", "meta-strip");
    for (const [k, v] of [
      ["Last Class End", tl.last_class_end ? formatTime(tl.last_class_end) : "No classes"],
      ["Home Arrival", tl.estimated_arrival ? formatTime(tl.estimated_arrival) : "—"],
      ["AI Prep Queue", `${wl.pending_count ?? 0} pending`],
      ["Upcoming Tests", `${mem.homework.filter((h) => h.is_test && h.due_date >= tStr).length}`],
    ]) {
      const cell = el("div", "meta-cell");
      cell.appendChild(el("div", "meta-label", k));
      cell.appendChild(el("div", "meta-value tabular", v));
      strip.appendChild(cell);
    }
    sumPanel.appendChild(strip);
    wrap.appendChild(sumPanel);

    const upcomingTests = mem.homework.filter((h) => h.is_test && h.due_date >= tStr);
    if (upcomingTests.length) {
      const testPanel = el("section", "panel panel-list");
      const tpHead = el("div", "panel-list-head");
      tpHead.appendChild(el("h2", "panel-title", "Upcoming Tests & Contrôles"));
      tpHead.appendChild(el("span", "badge warn tabular", String(upcomingTests.length)));
      testPanel.appendChild(tpHead);
      const tList = el("div", "inset-list");
      for (const tst of upcomingTests.slice(0, 6)) {
        const card = el("div", "inset-row interactive");
        const top = el("div", "row-between");
        top.appendChild(el("span", `subject-pill tone-${subjectToneIndex(tst.subject)}`, tst.subject));
        const badges = el("div", "row-wrap");
        if (tst.study_guide_md) badges.appendChild(el("span", "badge ok", "Study Guide"));
        badges.appendChild(el("span", "badge warn tabular", tst.due_date));
        top.appendChild(badges);
        card.appendChild(top);
        card.appendChild(el("div", "small-text muted", (tst.content_text || tst.title || "").slice(0, 120)));
        card.addEventListener("click", () => {
          mem.selectedHwId = tst.ed_devoir_id;
          mem.hwFilter = "tests";
          mem.activeTab = "homework";
          render();
        });
        tList.appendChild(card);
      }
      testPanel.appendChild(tList);
      wrap.appendChild(testPanel);
    }

    const schedPanel = el("section", "panel panel-list");
    const scHead = el("div", "panel-list-head");
    scHead.appendChild(el("h2", "panel-title", "Today's Classes"));
    const openCalBtn = el("button", "btn secondary small", "Calendar");
    openCalBtn.type = "button";
    openCalBtn.addEventListener("click", () => { mem.activeTab = "calendar"; render(); });
    scHead.appendChild(openCalBtn);
    schedPanel.appendChild(scHead);
    const todayClasses = mem.schedule.filter((ev) => ev.date_str === tStr && String(ev.subject || "").trim());
    if (!todayClasses.length) {
      const emptyBox = el("div", "inset-row");
      emptyBox.appendChild(el("p", "muted small-text", "No classes scheduled for today."));
      schedPanel.appendChild(emptyBox);
    } else {
      const cList = el("div", "inset-list");
      for (const ev of todayClasses) {
        const row = el("div", "inset-row");
        const rWrap = el("div", "row-between");
        const left = el("div", "stack-xs");
        left.appendChild(el("span", `subject-pill tone-${subjectToneIndex(ev.subject)}`, ev.subject));
        const sub = [ev.room ? "Room " + ev.room : "", ev.teacher].filter(Boolean).join(" · ");
        if (sub) left.appendChild(el("span", "small-text muted", sub));
        rWrap.appendChild(left);
        const right = el("div", "row-wrap");
        if (ev.is_cancelled) right.appendChild(el("span", "badge error", "Cancelled"));
        right.appendChild(el("span", "tabular small-text muted", `${formatTime(ev.start_dt)} – ${formatTime(ev.end_dt)}`));
        rWrap.appendChild(right);
        row.appendChild(rWrap);
        cList.appendChild(row);
      }
      schedPanel.appendChild(cList);
    }
    wrap.appendChild(schedPanel);
  }

  function genMobileKey(prefix) {
    const u = (typeof crypto !== "undefined" && crypto.randomUUID)
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(16).slice(2, 10)}`;
    return `${prefix}:${u}`;
  }

  async function createMobileChat(titleText) {
    const sk = genMobileKey("mob");
    const nowEp = Math.floor(Date.now() / 1000);
    const row = {
      user_id: mem.userId,
      session_key: sk,
      local_session_id: 0,
      title: String(titleText || "New Chat").slice(0, 120),
      created_at: nowEp,
      updated_at: nowEp,
    };
    await sbFetch("/rest/v1/schoolhub_agent_sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row),
    });
    mem.agentSessions = [row, ...mem.agentSessions];
    mem.selectedSessionKey = sk;
    return row;
  }

  async function sendMobileAgentPrompt(rawText) {
    const cleanTxt = String(rawText || "").trim();
    if (!cleanTxt) return;
    await withBusy("mobAgent", async () => {
      if (!mem.selectedSessionKey) {
        await createMobileChat(cleanTxt.slice(0, 64));
      }
      const sk = mem.selectedSessionKey;
      const nowEp = Math.floor(Date.now() / 1000);
      const mk = genMobileKey("mob");
      const msgRow = {
        user_id: mem.userId,
        message_key: mk,
        session_key: sk,
        role: "user",
        content_md: cleanTxt,
        tool_calls_json: [],
        model_used: "",
        status: "pending",
        error_text: "",
        created_at: nowEp,
      };
      await sbFetch("/rest/v1/schoolhub_agent_messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify(msgRow),
      });
      mem.agentMessages = [...mem.agentMessages, msgRow];
      mem.agentDraft = "";

      const sess = mem.agentSessions.find((s) => s.session_key === sk);
      if (sess && (!sess.title || sess.title === "New Chat")) {
        const autoT = cleanTxt.replace(/\s+/g, " ").slice(0, 70);
        sess.title = autoT;
        sess.updated_at = nowEp;
        await sbFetch(`/rest/v1/schoolhub_agent_sessions?user_id=eq.${encodeURIComponent(mem.userId)}&session_key=eq.${encodeURIComponent(sk)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
          body: JSON.stringify({ title: autoT, updated_at: nowEp }),
        }).catch(() => {});
      }
      ensureAgentPoll();
    }).catch((e) => showToast(e.message, "error"));
  }

  function inferMobileJumpTab(calls) {
    const names = (calls || []).map((t) => String((t && t.name) || ""));
    if (names.some((n) => n.includes("homework") || n.includes("study_guide") || n.includes("textbook"))) {
      return { tab: "homework", label: "Open Homework" };
    }
    if (names.some((n) => n.includes("flashcard") || n.includes("srs") || n.includes("sprint"))) return { tab: "review", label: "Open Review" };
    if (names.some((n) => n.includes("scan"))) return { tab: "scans", label: "Open Scans" };
    if (names.some((n) => n.includes("quiz"))) return { tab: "quizzes", label: "Open Quizzes" };
    if (names.some((n) => n.includes("schedule") || n.includes("ecoledirecte"))) return { tab: "calendar", label: "Open Calendar" };
    return null;
  }

  function renderAgentTab(wrap) {
    renderLivePanel(wrap);
    const topPanel = el("section", "panel stack-sm");
    const topRow = el("div", "row-between");
    const tBox = el("div", "stack-xs");
    tBox.appendChild(el("h2", "panel-title", "AI Agent (All Hub Tools)"));
    tBox.appendChild(el("span", "small-text muted", "Runs via your home Linux School Hub with your Gemini key & model"));
    topRow.appendChild(tBox);

    const headBtns = el("div", "row-wrap");
    const newBtn = el("button", "btn primary small", "+ New Chat");
    newBtn.type = "button";
    newBtn.addEventListener("click", () => withBusy("mobNewChat", () => createMobileChat("New Chat")).catch((e) => showToast(e.message, "error")));
    headBtns.appendChild(newBtn);

    if (mem.selectedSessionKey) {
      const delBtn = el("button", "btn ghost small", "Delete");
      delBtn.type = "button";
      delBtn.addEventListener("click", () => withBusy("mobDelChat", async () => {
        const sk = mem.selectedSessionKey;
        await sbFetch(`/rest/v1/schoolhub_agent_messages?user_id=eq.${encodeURIComponent(mem.userId)}&session_key=eq.${encodeURIComponent(sk)}`, { method: "DELETE" });
        await sbFetch(`/rest/v1/schoolhub_agent_sessions?user_id=eq.${encodeURIComponent(mem.userId)}&session_key=eq.${encodeURIComponent(sk)}`, { method: "DELETE" });
        mem.agentSessions = mem.agentSessions.filter((s) => s.session_key !== sk);
        mem.agentMessages = mem.agentMessages.filter((m) => m.session_key !== sk);
        mem.selectedSessionKey = mem.agentSessions.length ? mem.agentSessions[0].session_key : "";
      }).catch((e) => showToast(e.message, "error")));
      headBtns.appendChild(delBtn);
    }
    topRow.appendChild(headBtns);
    topPanel.appendChild(topRow);

    if (mem.agentSessions.length) {
      const sel = el("select");
      for (const s of mem.agentSessions) {
        const opt = el("option", null, s.title || "Chat");
        opt.value = s.session_key;
        if (s.session_key === mem.selectedSessionKey) opt.selected = true;
        sel.appendChild(opt);
      }
      sel.addEventListener("change", () => {
        mem.selectedSessionKey = sel.value;
        render();
      });
      topPanel.appendChild(sel);
    }
    wrap.appendChild(topPanel);

    const chatPanel = el("section", "panel stack-md");
    const msgs = mem.agentMessages.filter((m) => m.session_key === mem.selectedSessionKey);
    const hasPending = msgs.some((m) => m.status === "pending" || m.status === "processing");
    if (hasPending) ensureAgentPoll();
    ensureWaCallPoll();

    const activeWa = (mem.waCalls || []).find(isMobCallAttention) || null;
    const shownMobCallIds = new Set();
    const liveWaHost = el("div");
    liveWaHost.id = "mob-live-wa-host";
    chatPanel.appendChild(liveWaHost);

    const toggleMobReaction = async (m, emoji) => {
      const cur = Array.isArray(m.reactions_json) ? m.reactions_json : [];
      const exists = cur.some((r) => r && r.emoji === emoji && r.by === "user");
      const nxt = exists
        ? cur.filter((r) => !(r && r.emoji === emoji && r.by === "user"))
        : [...cur.filter((r) => !(r && r.by === "user")), { emoji, by: "user", at: nowEpoch() }];
      m.reactions_json = nxt;
      render();
      await sbFetch(`/rest/v1/schoolhub_agent_messages?user_id=eq.${encodeURIComponent(mem.userId)}&message_key=eq.${encodeURIComponent(m.message_key)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ reactions_json: nxt }),
      }).catch((e) => showToast(e.message, "error"));
    };

    const buildMobReactionRow = (m) => {
      const rxRow = el("div", "msg-react-row");
      const list = Array.isArray(m.reactions_json) ? m.reactions_json : [];
      for (const r of list) {
        if (!r || !r.emoji) continue;
        const p = el("button", "msg-react-pill" + (r.emoji === "👀" ? " is-eyes" : ""), r.emoji);
        p.type = "button";
        p.addEventListener("click", () => { if (r.emoji !== "👀") toggleMobReaction(m, r.emoji); });
        rxRow.appendChild(p);
      }
      const pk = el("div", "msg-react-picker");
      for (const emo of MOB_TAPBACKS) {
        const rb = el("button", "msg-react-btn", emo);
        rb.type = "button";
        rb.addEventListener("click", () => toggleMobReaction(m, emo));
        pk.appendChild(rb);
      }
      rxRow.appendChild(pk);
      return rxRow;
    };

    const thread = el("div", "agent-thread");
    if (!msgs.length) {
      thread.appendChild(el("p", "muted", "Ask the AI Agent to sync EcoleDirecte/Supabase, search businesses via LangSearch, place WhatsApp voice calls, solve homework, or control your scanner."));
      const starters = el("div", "stack-xs");
      for (const sPrompt of [
        "Sync everything (EcoleDirecte, Gemini Notebook, Supabase)",
        "Search LangSearch for a nearby pizza place and call them on WhatsApp",
        "Show my upcoming tests and build study guides for them",
        "Check pending homework and complete exercises",
        "Start scanning papers or stop scanning",
      ]) {
        const sb = el("button", "agent-starter-btn", sPrompt);
        sb.type = "button";
        sb.disabled = !!mem.busy.mobAgent;
        sb.addEventListener("click", () => sendMobileAgentPrompt(sPrompt));
        starters.appendChild(sb);
      }
      thread.appendChild(starters);
    } else {
      for (const m of msgs) {
        const row = el("div", "agent-msg " + (m.role === "user" ? "user" : "assistant"));
        const col = el("div", "agent-msg-col");
        if (m.role === "user") {
          const b = el("div", "agent-user-bubble");
          b.style.whiteSpace = "pre-wrap";
          b.textContent = m.content_md || "";
          col.appendChild(b);
          col.appendChild(buildMobReactionRow(m));
        } else {
          const card = el("div", "agent-assistant-card stack-sm");
          const calls = Array.isArray(m.tool_calls_json) ? m.tool_calls_json : [];
          if (calls.length) {
            const det = el("details", "agent-trace");
            const sum = el("summary", "small-text");
            sum.appendChild(el("strong", null, `Executed ${calls.length} tool${calls.length > 1 ? "s" : ""}: `));
            sum.appendChild(document.createTextNode(calls.map((c) => c.name).slice(0, 3).join(", ")));
            det.appendChild(sum);
            for (const tc of calls) {
              const tr = el("div", "agent-trace-row small-text");
              const tl = el("div", "row-wrap");
              tl.appendChild(el("span", "badge " + (tc.ok ? "ok" : "error"), tc.ok ? "OK" : "ERR"));
              tl.appendChild(el("strong", null, tc.name));
              if (tc.summary) tl.appendChild(el("span", "muted", tc.summary));
              tr.appendChild(tl);
              tr.appendChild(el("span", "tabular muted", `${tc.duration_ms ?? 0}ms`));
              det.appendChild(tr);
            }
            card.appendChild(det);
          }

          const body = el("div", "prose");
          renderMarkdown(body, m.content_md || "");
          card.appendChild(body);

          for (const cid of extractMobCallIds(calls)) {
            shownMobCallIds.add(cid);
            card.appendChild(buildMobCallCard(findMobCall(cid)));
          }

          const jump = inferMobileJumpTab(calls);
          if (jump) {
            const jr = el("div", "row-wrap");
            const jb = el("button", "btn secondary small", jump.label);
            jb.type = "button";
            jb.addEventListener("click", () => { mem.activeTab = jump.tab; render(); });
            jr.appendChild(jb);
            card.appendChild(jr);
          }
          col.appendChild(card);
          col.appendChild(buildMobReactionRow(m));
        }
        row.appendChild(col);
        thread.appendChild(row);
      }

      if (hasPending) {
        const pRow = el("div", "agent-msg assistant");
        const pCard = el("div", "agent-assistant-card agent-pending-box");
        pCard.appendChild(el("span", "agent-spinner"));
        pCard.appendChild(el("span", "small-text muted", "Waiting for Linux School Hub to run Gemini & tools..."));
        pRow.appendChild(pCard);
        thread.appendChild(pRow);
      }
    }
    if (activeWa && !shownMobCallIds.has(activeWa.call_id)) {
      liveWaHost.appendChild(buildMobCallCard(activeWa));
    }
    chatPanel.appendChild(thread);

    const comp = el("form", "stack-sm");
    comp.dataset.mobKeepFocus = "1";
    const ta = el("textarea");
    ta.id = "mob-agent-ta";
    ta.rows = 2;
    ta.value = mem.agentDraft || "";
    ta.placeholder = "Tell School Hub Agent what to do...";
    ta.addEventListener("input", () => { mem.agentDraft = ta.value; });
    ta.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && !ev.shiftKey) {
        ev.preventDefault();
        if (ta.value.trim()) sendMobileAgentPrompt(ta.value);
      }
    });
    comp.appendChild(ta);

    const cRow = el("div", "row-between");
    const qChips = el("div", "row-wrap");
    for (const [lbl, txt] of [
      ["Sync All", "Sync everything now."],
      ["Start Scan", "Start scanning papers now."],
      ["Stop Scan", "Stop scanning immediately."],
    ]) {
      const qb = el("button", "chip", lbl);
      qb.type = "button";
      qb.addEventListener("click", () => sendMobileAgentPrompt(txt));
      qChips.appendChild(qb);
    }
    const sendBtn = el("button", "btn primary small");
    sendBtn.type = "submit";
    sendBtn.disabled = !!mem.busy.mobAgent;
    sendBtn.appendChild(svgIcon("send", 14));
    sendBtn.appendChild(el("span", null, mem.busy.mobAgent ? "Sending..." : "Send"));
    cRow.append(qChips, sendBtn);
    comp.appendChild(cRow);

    comp.addEventListener("submit", (e) => {
      e.preventDefault();
      if (ta.value.trim()) sendMobileAgentPrompt(ta.value);
    });
    chatPanel.appendChild(comp);
    wrap.appendChild(chatPanel);

    requestAnimationFrame(() => {
      thread.scrollTop = thread.scrollHeight;
    });
  }

  // --- Google Calendar View on Mobile ---

  function normSubjectKey(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, " ")
      .trim();
  }

  function parseHmToMins(dtOrHm) {
    const raw = String(dtOrHm || "");
    const hm = raw.includes(" ") ? raw.split(" ")[1] : (raw.includes("T") ? raw.split("T")[1] : raw);
    const pts = hm.slice(0, 5).split(":");
    if (pts.length !== 2) return 0;
    return Number(pts[0]) * 60 + Number(pts[1]);
  }

  function addDaysIso(isoDate, deltaDays) {
    const d = new Date(isoDate + "T12:00:00");
    d.setDate(d.getDate() + deltaDays);
    return d.toLocaleDateString("sv-SE");
  }

  function getMondayIso(isoDate) {
    const d = new Date(isoDate + "T12:00:00");
    const day = d.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return d.toLocaleDateString("sv-SE");
  }

  function subjectToneIndex(subj) {
    const k = normSubjectKey(subj);
    let h = 0;
    for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
    return h % 8;
  }

  function layoutDayEvents(dayEvents) {
    const sorted = [...dayEvents].sort((a, b) => a._startMin - b._startMin || a._endMin - b._endMin);
    const colEnds = [];
    const placed = [];
    for (const ev of sorted) {
      let col = colEnds.findIndex((endM) => endM <= ev._startMin);
      if (col === -1) { col = colEnds.length; colEnds.push(ev._endMin); }
      else { colEnds[col] = ev._endMin; }
      placed.push(Object.assign({}, ev, { _col: col }));
    }
    for (const item of placed) {
      let maxCol = item._col;
      for (const other of placed) {
        if (other._startMin < item._endMin && other._endMin > item._startMin && other._col > maxCol) maxCol = other._col;
      }
      item._colsTotal = maxCol + 1;
    }
    return placed;
  }

  function renderCalendarTab(wrap) {
    const tStr = todayIso();
    if (!mem.calAnchorDate) mem.calAnchorDate = tStr;
    const mode = mem.calViewMode || "3day";
    let startDate = mem.calAnchorDate;
    let numCols = 3;
    if (mode === "week") { startDate = getMondayIso(mem.calAnchorDate); numCols = 7; }
    else if (mode === "day") { numCols = 1; }
    const colDates = [];
    for (let i = 0; i < numCols; i++) colDates.push(addDaysIso(startDate, i));

    const bar = el("section", "panel stack-sm");
    const rowTop = el("div", "row-between");
    const navBtns = el("div", "row-wrap");
    const tdBtn = el("button", "btn secondary small", "Today");
    tdBtn.type = "button";
    tdBtn.addEventListener("click", () => { mem.calAnchorDate = tStr; render(); });
    const prevBtn = el("button", "btn ghost small");
    prevBtn.type = "button";
    prevBtn.ariaLabel = "Previous";
    prevBtn.appendChild(svgIcon("chevLeft", 15));
    prevBtn.addEventListener("click", () => {
      mem.calAnchorDate = addDaysIso(mem.calAnchorDate, mode === "week" ? -7 : (mode === "3day" ? -3 : -1));
      render();
    });
    const nextBtn = el("button", "btn ghost small");
    nextBtn.type = "button";
    nextBtn.ariaLabel = "Next";
    nextBtn.appendChild(svgIcon("chevRight", 15));
    nextBtn.addEventListener("click", () => {
      mem.calAnchorDate = addDaysIso(mem.calAnchorDate, mode === "week" ? 7 : (mode === "3day" ? 3 : 1));
      render();
    });
    navBtns.append(tdBtn, prevBtn, nextBtn);
    rowTop.appendChild(navBtns);

    const seg = el("div", "segmented");
    for (const [vid, vlbl] of [["day", "Day"], ["3day", "3D"], ["week", "Week"]]) {
      const b = el("button", "seg-btn" + (mode === vid ? " active" : ""), vlbl);
      b.type = "button";
      b.addEventListener("click", () => { mem.calViewMode = vid; render(); });
      seg.appendChild(b);
    }
    rowTop.appendChild(seg);
    bar.appendChild(rowTop);

    const d0 = new Date(colDates[0] + "T12:00:00");
    const d1 = new Date(colDates[colDates.length - 1] + "T12:00:00");
    const rangeTxt = numCols === 1
      ? d0.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })
      : `${d0.toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${d1.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
    const infoRow = el("div", "row-between");
    infoRow.appendChild(el("h2", "panel-title", rangeTxt));
    const leg = el("div", "row-wrap");
    for (const [cls, ic, txt] of [["hw", "doc", "HW"], ["done", "check", "Done"], ["test", "alert", "Test"]]) {
      const c = el("span", `gcal-chip ${cls}`);
      c.append(svgIcon(ic, 11), el("span", null, txt));
      leg.appendChild(c);
    }
    infoRow.appendChild(leg);
    bar.appendChild(infoRow);
    wrap.appendChild(bar);

    if (mem.calDetail) {
      const det = mem.calDetail;
      const dPanel = el("section", "panel stack-sm");
      const dh = el("div", "row-between");
      const dl = el("div", "stack-xs");
      dl.appendChild(el("h2", "panel-title", det.title || "Class"));
      if (det.subtitle) dl.appendChild(el("span", "small-text muted", det.subtitle));
      dh.appendChild(dl);
      const clBtn = el("button", "btn ghost small", "Close");
      clBtn.type = "button";
      clBtn.addEventListener("click", () => { mem.calDetail = null; render(); });
      dh.appendChild(clBtn);
      dPanel.appendChild(dh);

      const hws = det.homeworks || [];
      for (const sev of (det.events || [])) {
        if (sev.description) dPanel.appendChild(el("p", "small-text", sev.description));
        dPanel.appendChild(el("p", "small-text muted", "Source: " + (sev.source_type === "lesson" ? "your lesson recording" : "school message")));
      }
      if (!hws.length && !(det.events || []).length) {
        dPanel.appendChild(el("p", "small-text muted", "No homework or tests attached to this class date."));
      } else {
        for (const hw of hws) {
          const card = el("div", "item-box stack-sm");
          const top = el("div", "row-between");
          const badges = el("div", "row-wrap");
          badges.appendChild(el("strong", null, `${hw.subject} (${hw.due_date})`));
          if (hw.is_test) badges.appendChild(el("span", "badge warn", "Test"));
          if (hw.written_on_paper) badges.appendChild(el("span", "badge ok", "Written"));
          top.appendChild(badges);

          const btns = el("div", "row-wrap");
          const wrBtn = el("button", "btn " + (hw.written_on_paper ? "secondary" : "ok") + " small", hw.written_on_paper ? "Unmark" : "Mark Written");
          wrBtn.type = "button";
          wrBtn.addEventListener("click", () => withBusy("calMark", async () => {
            const nv = !hw.written_on_paper;
            await sbFetch(`/rest/v1/schoolhub_homework?user_id=eq.${encodeURIComponent(mem.userId)}&ed_devoir_id=eq.${encodeURIComponent(hw.ed_devoir_id)}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
              body: JSON.stringify({ written_on_paper: nv, updated_at: new Date().toISOString() }),
            });
            hw.written_on_paper = nv;
          }).catch((e) => showToast(e.message, "error")));
          const openBtn = el("button", "btn primary small", "Open Full Sheet");
          openBtn.type = "button";
          openBtn.addEventListener("click", () => {
            mem.selectedHwId = hw.ed_devoir_id;
            mem.hwFilter = "all";
            mem.activeTab = "homework";
            render();
          });
          btns.append(wrBtn, openBtn);
          top.appendChild(btns);
          card.appendChild(top);

          const pTxt = el("div", "small-text");
          pTxt.style.whiteSpace = "pre-wrap";
          pTxt.textContent = hw.content_text || "(No instructions)";
          card.appendChild(pTxt);

          if (hw.study_guide_md) {
            const gd = el("details", "item-box");
            gd.open = !!hw.is_test;
            gd.appendChild(el("summary", "small-text", "Study Guide"));
            const gp = el("div", "prose small-text");
            renderMarkdown(gp, hw.study_guide_md);
            gd.appendChild(gp);
            card.appendChild(gd);
          }
          if (hw.ai_solution_md) {
            const sd = el("details", "item-box");
            sd.appendChild(el("summary", "small-text", "AI Answer Sheet"));
            const sp = el("div", "prose small-text");
            renderMarkdown(sp, hw.ai_solution_md);
            sd.appendChild(sp);
            card.appendChild(sd);
          }
          dPanel.appendChild(card);
        }
      }
      wrap.appendChild(dPanel);
    }

    const hwByDate = {};
    for (const hw of mem.homework) {
      if (!hw.due_date) continue;
      if (!hwByDate[hw.due_date]) hwByDate[hw.due_date] = [];
      hwByDate[hw.due_date].push(hw);
    }

    let minHour = 7;
    let maxHour = 19;
    const timedByDate = {};
    const allDayByDate = {};
    for (const dStr of colDates) { timedByDate[dStr] = []; allDayByDate[dStr] = []; }
    for (const ev of mem.schedule) {
      const dStr = ev.date_str;
      if (!timedByDate[dStr]) continue;
      const sc = String(ev.subject || "").trim();
      if (!sc) continue;
      if (String(ev.start_dt || "").endsWith("00:00") && String(ev.end_dt || "").endsWith("23:59")) {
        allDayByDate[dStr].push(ev);
        continue;
      }
      const sm = parseHmToMins(ev.start_dt);
      const em = Math.max(sm + 25, parseHmToMins(ev.end_dt));
      if (Math.floor(sm / 60) < minHour) minHour = Math.max(0, Math.floor(sm / 60));
      if (Math.ceil(em / 60) > maxHour) maxHour = Math.min(24, Math.ceil(em / 60));
      timedByDate[dStr].push(Object.assign({}, ev, { _startMin: sm, _endMin: em }));
    }

    const dayStartMin = minHour * 60;
    const HOUR_PX = 52;
    const gridHeight = Math.max(8, maxHour - minHour) * HOUR_PX;

    const matchedIdsByDate = {};
    const eventHwMap = new WeakMap();
    for (const dStr of colDates) {
      const mSet = new Set();
      matchedIdsByDate[dStr] = mSet;
      const dHws = hwByDate[dStr] || [];
      const claimed = new Set();
      for (const ev of timedByDate[dStr]) {
        const nk = normSubjectKey(ev.subject);
        if (!nk || claimed.has(nk)) continue;
        const hits = dHws.filter((h) => normSubjectKey(h.subject) === nk);
        if (hits.length) {
          claimed.add(nk);
          eventHwMap.set(ev, hits);
          for (const h of hits) mSet.add(h.ed_devoir_id);
        }
      }
    }

    const calPanel = el("section", "panel gcal-surface");
    const scroller = el("div", "gcal-scroll");
    const board = el("div", "gcal-board");
    board.style.setProperty("--gcal-cols", String(numCols));

    const hdrRow = el("div", "gcal-header-row");
    hdrRow.appendChild(el("div", "gcal-axis-corner", ""));
    for (const dStr of colDates) {
      const dObj = new Date(dStr + "T12:00:00");
      const hc = el("div", "gcal-day-hdr" + (dStr === tStr ? " is-today" : ""));
      hc.appendChild(el("span", "gcal-day-name", dObj.toLocaleDateString(undefined, { weekday: "short" })));
      hc.appendChild(el("span", "gcal-day-num tabular", String(dObj.getDate())));
      hdrRow.appendChild(hc);
    }
    board.appendChild(hdrRow);

    const evByDate = {};
    for (const sev of (mem.events || [])) {
      if (sev.dismissed) continue;
      (evByDate[sev.date_str] = evByDate[sev.date_str] || []).push(sev);
    }
    const hasAd = colDates.some((d) => allDayByDate[d].length > 0 || (evByDate[d] || []).length > 0 || (hwByDate[d] || []).some((h) => !matchedIdsByDate[d].has(h.ed_devoir_id)));
    if (hasAd) {
      const adRow = el("div", "gcal-allday-row");
      adRow.appendChild(el("div", "gcal-axis-label", "Due"));
      for (const dStr of colDates) {
        const ac = el("div", "gcal-allday-cell");
        for (const ad of allDayByDate[dStr]) ac.appendChild(el("span", "gcal-allday-pill", ad.subject));
        for (const hw of (hwByDate[dStr] || [])) {
          if (matchedIdsByDate[dStr].has(hw.ed_devoir_id)) continue;
          const cls = hw.is_test ? "test" : (hw.written_on_paper ? "done" : "hw");
          const p = el("button", `gcal-chip ${cls} clickable`);
          p.type = "button";
          p.append(svgIcon(hw.is_test ? "alert" : (hw.written_on_paper ? "check" : "doc"), 11), el("span", null, hw.subject));
          p.addEventListener("click", () => {
            mem.calDetail = { title: `${hw.subject} (${hw.due_date})`, subtitle: hw.is_test ? "Test" : "Homework", homeworks: [hw] };
            render();
          });
          ac.appendChild(p);
        }
        for (const sev of (evByDate[dStr] || [])) {
          const ep = el("button", "gcal-chip event clickable");
          ep.type = "button";
          ep.append(svgIcon("clock", 11), el("span", null, (sev.start_hm ? sev.start_hm + " " : "") + sev.title));
          ep.addEventListener("click", () => {
            mem.calDetail = { title: sev.title, subtitle: `${sev.date_str}${sev.start_hm ? " · " + sev.start_hm : ""}${sev.location ? " · " + sev.location : ""}`, homeworks: [], events: [sev] };
            render();
          });
          ac.appendChild(ep);
        }
        adRow.appendChild(ac);
      }
      board.appendChild(adRow);
    }

    const bodyRow = el("div", "gcal-body-row");
    const axis = el("div", "gcal-time-axis");
    axis.style.height = gridHeight + "px";
    for (let hr = minHour; hr < maxHour; hr++) {
      const tk = el("div", "gcal-time-tick tabular", `${String(hr).padStart(2, "0")}:00`);
      tk.style.height = HOUR_PX + "px";
      axis.appendChild(tk);
    }
    bodyRow.appendChild(axis);

    const nowD = new Date();
    const nowMin = nowD.getHours() * 60 + nowD.getMinutes();

    for (const dStr of colDates) {
      const col = el("div", "gcal-day-col" + (dStr === tStr ? " is-today" : ""));
      col.style.height = gridHeight + "px";
      for (let hr = minHour; hr < maxHour; hr++) {
        const sl = el("div", "gcal-hour-slot");
        sl.style.height = HOUR_PX + "px";
        col.appendChild(sl);
      }
      if (dStr === tStr && nowMin >= dayStartMin && nowMin <= maxHour * 60) {
        const nl = el("div", "gcal-now-line");
        nl.style.top = (((nowMin - dayStartMin) / 60) * HOUR_PX) + "px";
        nl.appendChild(el("span", "gcal-now-dot"));
        col.appendChild(nl);
      }
      const placed = layoutDayEvents(timedByDate[dStr]);
      for (const ev of placed) {
        const topPx = ((ev._startMin - dayStartMin) / 60) * HOUR_PX;
        const heightPx = Math.max(26, ((ev._endMin - ev._startMin) / 60) * HOUR_PX - 2);
        const pctW = 100 / ev._colsTotal;
        const card = el("div", `gcal-event tone-${subjectToneIndex(ev.subject)}` + (ev.is_cancelled ? " is-cancelled" : ""));
        card.style.top = topPx + "px";
        card.style.height = heightPx + "px";
        card.style.left = `calc(${ev._col * pctW}% + 2px)`;
        card.style.width = `calc(${pctW}% - 4px)`;

        const origRef = timedByDate[dStr].find((x) => x.event_key === ev.event_key);
        const hits = (origRef && eventHwMap.get(origRef)) || [];
        const timeStr = `${formatTime(ev.start_dt)}–${formatTime(ev.end_dt)}`;

        const topL = el("div", "gcal-ev-top");
        topL.appendChild(el("span", "gcal-ev-title", ev.subject));
        if (heightPx >= 42) topL.appendChild(el("span", "gcal-ev-time tabular", formatTime(ev.start_dt)));
        card.appendChild(topL);

        if (heightPx >= 40) {
          const rm = String(ev.room || "").replace(/^LYC-SALLE-/i, "");
          const sub = [rm, ev.is_cancelled ? "CANCELLED" : ""].filter(Boolean).join(" · ");
          if (sub) card.appendChild(el("div", "gcal-ev-sub", sub));
        }

        if (hits.length) {
          const bRow = el("div", "gcal-ev-badges");
          const tests = hits.filter((h) => h.is_test);
          const regs = hits.filter((h) => !h.is_test);
          if (tests.length) {
            const tb = el("button", "gcal-chip test clickable");
            tb.type = "button";
            tb.append(svgIcon("alert", 11), el("span", null, "Test"));
            tb.addEventListener("click", (e) => {
              e.stopPropagation();
              mem.calDetail = { title: `${ev.subject} — Test (${dStr})`, subtitle: timeStr, homeworks: tests };
              render();
            });
            bRow.appendChild(tb);
          }
          if (regs.length) {
            const doneAll = regs.every((h) => h.written_on_paper);
            const hb = el("button", `gcal-chip ${doneAll ? "done" : "hw"} clickable`);
            hb.type = "button";
            hb.append(svgIcon(doneAll ? "check" : "doc", 11), el("span", null, regs.length > 1 ? `${regs.length} HW` : "HW"));
            hb.addEventListener("click", (e) => {
              e.stopPropagation();
              mem.calDetail = { title: `${ev.subject} — Homework (${dStr})`, subtitle: timeStr, homeworks: regs };
              render();
            });
            bRow.appendChild(hb);
          }
          card.appendChild(bRow);
        }

        card.addEventListener("click", () => {
          mem.calDetail = {
            title: `${ev.subject} (${dStr})`,
            subtitle: [timeStr, ev.room ? "Room " + ev.room : "", ev.teacher, ev.is_cancelled ? "CANCELLED" : ""].filter(Boolean).join(" · "),
            homeworks: hits,
          };
          render();
        });
        col.appendChild(card);
      }
      bodyRow.appendChild(col);
    }
    board.appendChild(bodyRow);
    scroller.appendChild(board);
    calPanel.appendChild(scroller);
    wrap.appendChild(calPanel);
  }

  function renderHomeworkTab(wrap) {
    const tStr = todayIso();
    const filterPanel = el("section", "panel stack-sm");
    const seg = el("div", "segmented");
    for (const [id, lbl] of [["upcoming", "Upcoming"], ["tests", "Tests"], ["ready", "AI Ready"], ["written", "Written"], ["all", "All"]]) {
      const b = el("button", "seg-btn" + (mem.hwFilter === id ? " active" : ""), lbl);
      b.type = "button";
      b.addEventListener("click", () => { mem.hwFilter = id; render(); });
      seg.appendChild(b);
    }
    filterPanel.appendChild(seg);
    wrap.appendChild(filterPanel);

    const filtered = mem.homework.filter((hw) => {
      if (mem.hwFilter === "upcoming") return hw.due_date >= tStr && !hw.written_on_paper && !hw.ed_done;
      if (mem.hwFilter === "tests") return !!hw.is_test;
      if (mem.hwFilter === "ready") return !!(hw.study_guide_md || hw.ai_solution_md);
      if (mem.hwFilter === "written") return !!hw.written_on_paper || !!hw.ed_done;
      return true;
    });

    const split = el("div", "split-view");
    const listPanel = el("section", "panel panel-list");
    const lHead = el("div", "panel-list-head");
    lHead.appendChild(el("h2", "panel-title", `Homework (${filtered.length})`));
    listPanel.appendChild(lHead);
    if (!filtered.length) {
      const emptyR = el("div", "inset-row");
      emptyR.appendChild(el("p", "muted small-text", "No homework items match this filter."));
      listPanel.appendChild(emptyR);
    } else {
      const list = el("div", "inset-list");
      for (const hw of filtered) {
        const card = el("div", "inset-row interactive" + (hw.ed_devoir_id === mem.selectedHwId ? " selected" : ""));
        const top = el("div", "row-between");
        top.appendChild(el("span", `subject-pill tone-${subjectToneIndex(hw.subject)}`, hw.subject));
        const bRow = el("div", "row-wrap");
        if (hw.is_test) bRow.appendChild(el("span", "badge warn", "Test"));
        if (hw.source_type && hw.source_type !== "ecoledirecte") bRow.appendChild(el("span", "badge neutral", hw.source_type === "lesson" ? "Lesson" : hw.source_type === "email" ? "Email" : "You"));
        if (hw.study_guide_md) bRow.appendChild(el("span", "badge info", "Guide"));
        if (hw.written_on_paper) bRow.appendChild(el("span", "badge ok", "Written"));
        else if (hw.ai_solution_md) bRow.appendChild(el("span", "badge info", "Sheet"));
        bRow.appendChild(el("span", "small-text muted tabular", hw.due_date));
        top.appendChild(bRow);
        card.appendChild(top);
        card.appendChild(el("div", "small-text muted", (hw.content_text || hw.title || "").slice(0, 100)));
        card.addEventListener("click", () => {
          mem.selectedHwId = hw.ed_devoir_id;
          render();
        });
        list.appendChild(card);
      }
      listPanel.appendChild(list);
    }
    split.appendChild(listPanel);

    const detailPanel = el("section", "panel stack-md");
    const selected = mem.homework.find((h) => h.ed_devoir_id === mem.selectedHwId) || filtered[0];
    if (!selected) {
      detailPanel.appendChild(el("h2", "panel-title", "Assignment Reader"));
      detailPanel.appendChild(el("p", "muted", "Tap any assignment to read instructions, study guide, textbook chapters, and AI sheets."));
    } else {
      const dHead = el("div", "row-between");
      const tBox = el("div", "stack-xs");
      tBox.appendChild(el("h2", "panel-title", `${selected.subject} — Due ${selected.due_date}`));
      if (selected.teacher) tBox.appendChild(el("span", "small-text muted", "Teacher: " + selected.teacher));
      dHead.appendChild(tBox);

      const toggleBtn = el("button", "btn " + (selected.written_on_paper ? "secondary" : "ok") + " small", mem.busy.toggleHw ? "Saving..." : (selected.written_on_paper ? "Unmark Written" : "Mark Written on Paper"));
      toggleBtn.type = "button";
      toggleBtn.disabled = !!mem.busy.toggleHw;
      toggleBtn.addEventListener("click", () => withBusy("toggleHw", async () => {
        const nextVal = !selected.written_on_paper;
        await sbFetch(`/rest/v1/schoolhub_homework?user_id=eq.${encodeURIComponent(mem.userId)}&ed_devoir_id=eq.${encodeURIComponent(selected.ed_devoir_id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
          body: JSON.stringify({ written_on_paper: nextVal, updated_at: new Date().toISOString() }),
        });
        selected.written_on_paper = nextVal;
        showToast(nextVal ? "Marked written on paper." : "Unmarked.", "ok");
      }).catch((e) => showToast(e.message, "error")));
      dHead.appendChild(toggleBtn);
      if (selected.source_type && selected.source_type !== "ecoledirecte") {
        const rm = el("button", "btn ghost small", "Remove");
        rm.type = "button";
        rm.title = "Not real homework or a duplicate: delete it";
        rm.addEventListener("click", () => withBusy("hwRm", async () => {
          await sbFetch(`/rest/v1/schoolhub_homework?user_id=eq.${enc(mem.userId)}&ed_devoir_id=eq.${enc(selected.ed_devoir_id)}`, { method: "DELETE" });
          mem.homework = mem.homework.filter((h) => h.ed_devoir_id !== selected.ed_devoir_id);
          mem.selectedHwId = null;
          showToast("Removed.", "ok");
        }).catch((e) => showToast(e.message, "error")));
        dHead.appendChild(rm);
      }
      detailPanel.appendChild(dHead);

      const promptBox = el("div", "item-box stack-xs");
      promptBox.appendChild(el("strong", null, "Assignment Prompt"));
      const pTxt = el("div", "prose");
      pTxt.style.whiteSpace = "pre-wrap";
      pTxt.textContent = selected.content_text || "(No instructions)";
      promptBox.appendChild(pTxt);
      detailPanel.appendChild(promptBox);

      if (selected.study_guide_md) {
        const gBox = el("div", "item-box stack-xs");
        gBox.appendChild(el("strong", null, "Study Guide (Fiche de Révision)"));
        const gProse = el("div", "prose");
        renderMarkdown(gProse, selected.study_guide_md);
        gBox.appendChild(gProse);
        detailPanel.appendChild(gBox);
      }

      if (selected.ai_solution_md) {
        const sBox = el("div", "item-box stack-xs");
        sBox.appendChild(el("strong", null, "AI Homework Sheet"));
        const sProse = el("div", "prose");
        renderMarkdown(sProse, selected.ai_solution_md);
        sBox.appendChild(sProse);
        detailPanel.appendChild(sBox);
      }

      if (selected.fetched_context_text) {
        const det = el("details", "item-box");
        det.appendChild(el("summary", "small-text", "Textbook Chapters & References (LeLivreScolaire)"));
        const tbProse = el("div", "prose small-text");
        renderMarkdown(tbProse, selected.fetched_context_text);
        det.appendChild(tbProse);
        detailPanel.appendChild(det);
      }

      if (selected.lesson_content_text) {
        const ldet = el("details", "item-box");
        ldet.appendChild(el("summary", "small-text", "Lesson Notes"));
        const lt = el("p", "small-text muted");
        lt.style.whiteSpace = "pre-wrap";
        lt.textContent = selected.lesson_content_text;
        ldet.appendChild(lt);
        detailPanel.appendChild(ldet);
      }
    }
    split.appendChild(detailPanel);
    wrap.appendChild(split);
  }

  function encodeStoragePath(pathStr) {
    return String(pathStr || "").split("/").map((seg) => encodeURIComponent(seg)).join("/");
  }

  async function fetchScanPdfBlobUrl(scan) {
    if (mem.pdfPreviewMap[scan.scan_id]) return mem.pdfPreviewMap[scan.scan_id];
    if (!scan.storage_path) throw new Error("PDF not synced to Supabase Storage yet.");
    const signPath = `/storage/v1/object/sign/${STORAGE_BUCKET}/${encodeStoragePath(scan.storage_path)}`;
    const signRes = await sbFetch(signPath, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expiresIn: 300 }),
    });
    const relUrl = signRes && (signRes.signedURL || signRes.signedUrl);
    if (!relUrl) throw new Error("Failed to sign PDF URL.");
    const fullUrl = relUrl.startsWith("http") ? relUrl : `${SUPABASE_URL}/storage/v1${relUrl.startsWith("/") ? "" : "/"}${relUrl}`;
    const pdfResp = await fetch(fullUrl);
    if (!pdfResp.ok) throw new Error(`PDF download failed (${pdfResp.status})`);
    const blob = await pdfResp.blob();
    const blobUrl = URL.createObjectURL(blob);
    mem.pdfPreviewMap[scan.scan_id] = blobUrl;
    return blobUrl;
  }

  function renderScansTab(wrap) {
    const fPanel = el("section", "panel stack-sm");
    const srch = el("input");
    srch.type = "search";
    srch.value = mem.scanQuery;
    srch.placeholder = "Search scanned titles, classes, or OCR notes...";
    srch.addEventListener("input", () => {
      mem.scanQuery = srch.value;
      render();
    });
    fPanel.appendChild(srch);

    const clsChips = el("div", "row-wrap");
    const allChip = el("button", "chip" + (!mem.classFilter ? " active" : ""), "All Classes");
    allChip.type = "button";
    allChip.addEventListener("click", () => { mem.classFilter = ""; render(); });
    clsChips.appendChild(allChip);
    for (const c of mem.classes) {
      const b = el("button", "chip" + (mem.classFilter === c.name ? " active" : ""), c.name);
      b.type = "button";
      b.addEventListener("click", () => { mem.classFilter = c.name; render(); });
      clsChips.appendChild(b);
    }
    fPanel.appendChild(clsChips);
    wrap.appendChild(fPanel);

    const q = mem.scanQuery.trim().toLowerCase();
    const filtered = mem.scans.filter((s) => {
      if (mem.classFilter && String(s.subject || "").toUpperCase() !== mem.classFilter.toUpperCase()) return false;
      if (q) {
        const hay = `${s.title} ${s.subject} ${s.ocr_text} ${s.ai_analysis_md}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const split = el("div", "split-view");
    const listPanel = el("section", "panel panel-list");
    const lHead = el("div", "panel-list-head");
    lHead.appendChild(el("h2", "panel-title", `Scanned PDFs (${filtered.length})`));
    listPanel.appendChild(lHead);
    if (!filtered.length) {
      const er = el("div", "inset-row");
      er.appendChild(el("p", "muted small-text", "No synced scans match this filter."));
      listPanel.appendChild(er);
    } else {
      const list = el("div", "inset-list");
      for (const sc of filtered) {
        const card = el("div", "inset-row interactive" + (sc.scan_id === mem.selectedScanId ? " selected" : ""));
        const top = el("div", "row-between");
        top.appendChild(el("strong", null, sc.title));
        top.appendChild(sc.subject ? el("span", `subject-pill tone-${subjectToneIndex(sc.subject)}`, sc.subject) : el("span", "badge neutral", "Unsorted"));
        card.appendChild(top);
        const subRow = el("div", "row-wrap small-text muted");
        subRow.appendChild(el("span", "tabular", `${sc.page_count} page(s)`));
        subRow.appendChild(el("span", null, formatEpochClock(sc.created_at)));
        card.appendChild(subRow);
        card.addEventListener("click", () => { mem.selectedScanId = sc.scan_id; render(); });
        list.appendChild(card);
      }
      listPanel.appendChild(list);
    }
    split.appendChild(listPanel);

    const viewPanel = el("section", "panel stack-md");
    const selected = mem.scans.find((s) => s.scan_id === mem.selectedScanId) || filtered[0];
    if (!selected) {
      viewPanel.appendChild(el("h2", "panel-title", "Document Viewer"));
      viewPanel.appendChild(el("p", "muted", "Select a scanned sheet to preview the PDF and read Gemini Vision notes."));
    } else {
      const vHead = el("div", "row-between");
      const vBox = el("div", "stack-xs");
      vBox.appendChild(el("h2", "panel-title", selected.title));
      vBox.appendChild(el("span", "small-text muted", `${selected.subject || "Unsorted"} · ${selected.page_count} page(s) · Notebook: ${selected.notebook_status || "—"}`));
      vHead.appendChild(vBox);

      const loadPdfBtn = el("button", "btn primary small", mem.busy.pdf ? "Loading PDF..." : (mem.pdfPreviewMap[selected.scan_id] ? "PDF Loaded" : "Load Scan PDF"));
      loadPdfBtn.type = "button";
      loadPdfBtn.disabled = !!mem.busy.pdf || !selected.storage_path;
      loadPdfBtn.addEventListener("click", () => withBusy("pdf", async () => {
        await fetchScanPdfBlobUrl(selected);
        showToast("PDF loaded cleanly.", "ok");
      }).catch((e) => showToast(e.message, "error")));
      vHead.appendChild(loadPdfBtn);
      viewPanel.appendChild(vHead);

      const blobUrl = mem.pdfPreviewMap[selected.scan_id];
      if (blobUrl) {
        const pdfBtns = el("div", "row-wrap");
        const openA = el("a", "btn primary small", "Open Full PDF");
        openA.href = blobUrl;
        openA.target = "_blank";
        openA.rel = "noopener noreferrer";
        const dlA = el("a", "btn secondary small", "Download PDF");
        dlA.href = blobUrl;
        dlA.download = selected.pdf_filename || `${selected.scan_id}.pdf`;
        pdfBtns.append(openA, dlA);
        viewPanel.appendChild(pdfBtns);

        const frm = el("iframe", "pdf-frame");
        frm.title = selected.title;
        frm.src = blobUrl;
        viewPanel.appendChild(frm);
      }

      if (selected.ai_analysis_md) {
        const aBox = el("div", "item-box stack-xs");
        aBox.appendChild(el("strong", null, "Gemini Vision Notes"));
        const aProse = el("div", "prose");
        renderMarkdown(aProse, selected.ai_analysis_md);
        aBox.appendChild(aProse);
        viewPanel.appendChild(aBox);
      }

      if (selected.ocr_text) {
        const det = el("details", "item-box");
        det.appendChild(el("summary", "small-text", "Extracted OCR Text"));
        const pre = el("pre", "small-text");
        pre.style.whiteSpace = "pre-wrap";
        pre.textContent = selected.ocr_text;
        det.appendChild(pre);
        viewPanel.appendChild(det);
      }
    }
    split.appendChild(viewPanel);
    wrap.appendChild(split);
  }

  async function saveQuizAnswers(quiz, ansMap) {
    let correctCnt = 0;
    const questions = Array.isArray(quiz.questions_json) ? quiz.questions_json : [];
    for (const q of questions) {
      const a = ansMap[String(q.id)];
      if (!a) continue;
      if (q.type === "mcq" && Number(a.selected_index) === Number(q.correct_index)) correctCnt += 1;
      if (q.type === "open" && a.self_correct === true) correctCnt += 1;
    }
    const nowEpoch = Math.floor(Date.now() / 1000);
    await sbFetch(`/rest/v1/schoolhub_quizzes?user_id=eq.${encodeURIComponent(mem.userId)}&local_quiz_id=eq.${quiz.local_quiz_id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({
        answers_json: ansMap,
        score_correct: correctCnt,
        score_total: questions.length,
        updated_at: nowEpoch,
      }),
    });
    quiz.answers_json = ansMap;
    quiz.score_correct = correctCnt;
    quiz.score_total = questions.length;
    quiz.updated_at = nowEpoch;
  }

  function renderQuizQuestionCard(q, quiz, ansMap, opts) {
    const o = opts || {};
    const qKey = `${quiz.local_quiz_id}:${q.id}`;
    const curAns = ansMap[String(q.id)] || null;
    const card = el("div", "item-box stack-sm");
    const hdr = el("div", "row-between");
    hdr.appendChild(el("strong", "small-text", o.labelPrefix || `Question ${q.id} (${q.type === "mcq" ? "Multiple Choice" : "Free Response"})`));
    if (o.badgeText) hdr.appendChild(el("span", "badge warn", o.badgeText));
    card.appendChild(hdr);

    const qProse = el("div", "prose");
    renderMarkdown(qProse, q.question || "");
    card.appendChild(qProse);

    if (q.hint) {
      const hintRow = el("div", "row-wrap");
      const hBtn = el("button", "btn ghost small", mem.quizHintMap[qKey] ? "Hide Hint" : "Show Hint");
      hBtn.type = "button";
      hBtn.addEventListener("click", () => { mem.quizHintMap[qKey] = !mem.quizHintMap[qKey]; render(); });
      hintRow.appendChild(hBtn);
      card.appendChild(hintRow);
      if (mem.quizHintMap[qKey]) {
        const hProse = el("div", "notice info small-text");
        renderMarkdown(hProse, q.hint);
        card.appendChild(hProse);
      }
    }

    if (q.type === "mcq" && Array.isArray(q.choices)) {
      const cList = el("div", "stack-xs");
      q.choices.forEach((choiceTxt, idx) => {
        const answered = curAns && curAns.selected_index !== undefined;
        const isSel = answered && Number(curAns.selected_index) === idx;
        const isCorr = Number(q.correct_index) === idx;
        let cls = "quiz-choice";
        if (answered && isCorr) cls += " correct";
        else if (answered && isSel && !isCorr) cls += " wrong";
        const cBtn = el("button", cls);
        cBtn.type = "button";
        cBtn.appendChild(el("strong", null, String.fromCharCode(65 + idx) + "."));
        const span = el("span", "prose");
        appendInlineFormatted(span, String(choiceTxt));
        cBtn.appendChild(span);
        cBtn.addEventListener("click", () => withBusy("qAns", async () => {
          const nextAns = Object.assign({}, ansMap, { [String(q.id)]: { selected_index: idx } });
          await saveQuizAnswers(quiz, nextAns);
          if (o.onAnswered) o.onAnswered(idx === Number(q.correct_index));
        }).catch((e) => showToast(e.message, "error")));
        cList.appendChild(cBtn);
      });
      card.appendChild(cList);
      if (curAns && q.explanation) {
        const expBox = el("div", "notice " + (Number(curAns.selected_index) === Number(q.correct_index) ? "ok" : "warn"));
        renderMarkdown(expBox, q.explanation);
        card.appendChild(expBox);
      }
    } else {
      const ta = el("textarea");
      ta.rows = 3;
      ta.placeholder = "Write your draft answer or notes...";
      ta.value = (curAns && curAns.text) || "";
      card.appendChild(ta);

      const btnRow = el("div", "row-wrap");
      const revBtn = el("button", "btn secondary small", (mem.quizRevealMap[qKey] || (curAns && curAns.self_correct !== undefined)) ? "Hide Answer" : "Reveal Answer");
      revBtn.type = "button";
      revBtn.addEventListener("click", () => { mem.quizRevealMap[qKey] = !mem.quizRevealMap[qKey]; render(); });
      btnRow.appendChild(revBtn);

      const okBtn = el("button", "btn ok small", "Got It Right");
      okBtn.type = "button";
      okBtn.addEventListener("click", () => withBusy("qAns", async () => {
        const nextAns = Object.assign({}, ansMap, { [String(q.id)]: { text: ta.value, self_correct: true } });
        await saveQuizAnswers(quiz, nextAns);
        mem.quizRevealMap[qKey] = true;
        if (o.onAnswered) o.onAnswered(true);
      }).catch((e) => showToast(e.message, "error")));
      btnRow.appendChild(okBtn);

      const missBtn = el("button", "btn secondary small", "Review Again");
      missBtn.type = "button";
      missBtn.addEventListener("click", () => withBusy("qAns", async () => {
        const nextAns = Object.assign({}, ansMap, { [String(q.id)]: { text: ta.value, self_correct: false } });
        await saveQuizAnswers(quiz, nextAns);
        mem.quizRevealMap[qKey] = true;
        if (o.onAnswered) o.onAnswered(false);
      }).catch((e) => showToast(e.message, "error")));
      btnRow.appendChild(missBtn);
      card.appendChild(btnRow);

      if (mem.quizRevealMap[qKey] || (curAns && curAns.self_correct !== undefined)) {
        const ansBox = el("div", "notice info prose");
        renderMarkdown(ansBox, `**Expected Answer:** ${q.expected_answer || ""}\n\n${q.explanation || ""}`);
        card.appendChild(ansBox);
      }
    }
    return card;
  }

  function renderReviewTab(wrap) {
    if (mem.reviewSubView === "session" && mem.sprintSession) {
      const ss = mem.sprintSession;
      const total = ss.queue.length;
      const done = Math.min(ss.idx, total);

      const topBar = el("section", "panel stack-sm");
      const hRow = el("div", "row-between");
      const exitBtn = el("button", "btn secondary small", "Exit Session");
      exitBtn.type = "button";
      exitBtn.addEventListener("click", () => { mem.reviewSubView = "overview"; render(); });
      const titleSpan = el("strong", null, ss.title);
      const clockSpan = el("span", "badge info tabular", `${done}/${total}`);
      clockSpan.id = "sprint-clock";
      const elapsedS = Math.floor((Date.now() - ss.startedAtMs) / 1000);
      const targetS = ss.targetMins * 60;
      const remS = Math.max(0, targetS - elapsedS);
      const remM = String(Math.floor(remS / 60)).padStart(2, "0");
      const remSec = String(remS % 60).padStart(2, "0");
      clockSpan.textContent = `${done}/${total} · ${remM}:${remSec}`;
      hRow.append(exitBtn, titleSpan, clockSpan);
      topBar.appendChild(hRow);

      const track = el("div", "progress-track");
      const fill = el("div", "progress-fill" + (done >= total ? " ok" : ""));
      fill.style.width = `${total ? Math.round((done * 100) / total) : 0}%`;
      track.appendChild(fill);
      topBar.appendChild(track);
      wrap.appendChild(topBar);

      if (ss.idx >= total) {
        const fin = el("section", "panel stack-md");
        fin.appendChild(el("h2", "panel-title", "Session Complete"));
        const ratedTotal = ss.doneRatings[1] + ss.doneRatings[2] + ss.doneRatings[3] + ss.doneRatings[4];
        const goodEasy = ss.doneRatings[3] + ss.doneRatings[4];
        const acc = ratedTotal ? Math.round((goodEasy * 100) / ratedTotal) : 100;
        const mStrip = el("div", "meta-strip");
        for (const [k, v] of [
          ["Cards Rated", String(ratedTotal)],
          ["Recall Rate", `${acc}%`],
          ["Quiz Drills", `${ss.quizDone.correct}/${ss.quizDone.total}`],
          ["Duration", `${Math.max(1, Math.round((Date.now() - ss.startedAtMs) / 60000))} min`],
        ]) {
          const cell = el("div", "meta-cell");
          cell.appendChild(el("div", "meta-label", k));
          cell.appendChild(el("div", "meta-value tabular", v));
          mStrip.appendChild(cell);
        }
        fin.appendChild(mStrip);
        const btnRow = el("div", "row-wrap");
        const moreBtn = el("button", "btn primary", "+5 More Minutes");
        moreBtn.type = "button";
        moreBtn.addEventListener("click", () => startMixedSprint(5, mem.reviewSubjectFilter));
        const doneBtn = el("button", "btn secondary", "Back to Study Overview");
        doneBtn.type = "button";
        doneBtn.addEventListener("click", () => { mem.sprintSession = null; mem.reviewSubView = "overview"; render(); });
        btnRow.append(moreBtn, doneBtn);
        fin.appendChild(btnRow);
        wrap.appendChild(fin);
        return;
      }

      const item = ss.queue[ss.idx];
      if (item.kind === "card" && isMcqCard(item.card)) {
        renderMcqCardStage(wrap, ss, item);
      } else if (item.kind === "card") {
        const card = item.card;
        const stage = el("div", "srs-card-stage");
        const inner = el("div", "srs-card-inner" + (ss.flipped ? " is-flipped" : ""));

        const frontFace = el("div", "srs-card-face srs-card-front");
        const fTop = el("div", "row-between");
        const fTags = el("div", "row-wrap");
        fTags.appendChild(el("span", `subject-pill tone-${subjectToneIndex(card.subject)}`, card.subject));
        if (item.examUrgent) fTags.appendChild(el("span", "badge warn", "Exam Focus"));
        fTags.appendChild(el("span", "badge neutral", card.card_type || "basic"));
        fTop.appendChild(fTags);
        fTop.appendChild(el("span", "small-text muted", "Prompt"));
        frontFace.appendChild(fTop);

        const fBody = el("div", "srs-card-body prose");
        renderMarkdown(fBody, card.front_md || "");
        frontFace.appendChild(fBody);

        const fFoot = el("div", "row-between srs-card-foot");
        if (card.hint_md) {
          const hBtn = el("button", "btn ghost small", ss.hintOpen ? "Hide Hint" : "Show Hint");
          hBtn.type = "button";
          hBtn.addEventListener("click", (ev) => { ev.stopPropagation(); ss.hintOpen = !ss.hintOpen; render(); });
          fFoot.appendChild(hBtn);
        } else {
          fFoot.appendChild(el("span", "small-text muted", item.deckTitle || ""));
        }
        fFoot.appendChild(el("span", "small-text muted", "Tap card to reveal answer"));
        frontFace.appendChild(fFoot);
        if (card.hint_md && ss.hintOpen) {
          const hBox = el("div", "notice info small-text");
          renderMarkdown(hBox, card.hint_md);
          frontFace.appendChild(hBox);
        }

        const backFace = el("div", "srs-card-face srs-card-back");
        const bTop = el("div", "row-between");
        bTop.appendChild(el("span", "badge ok", "Answer"));
        bTop.appendChild(el("span", "small-text muted tabular", `Reps ${card.reps || 0} · Ease ${Number(card.ease_factor || 2.5).toFixed(2)}`));
        backFace.appendChild(bTop);

        const bBody = el("div", "srs-card-body prose");
        renderMarkdown(bBody, card.back_md || "");
        backFace.appendChild(bBody);

        const bFoot = el("div", "row-between srs-card-foot");
        bFoot.appendChild(el("span", "small-text muted", item.deckTitle || ""));
        bFoot.appendChild(el("span", "small-text muted", "Tap card to view prompt"));
        backFace.appendChild(bFoot);

        inner.append(frontFace, backFace);
        inner.addEventListener("click", () => { ss.flipped = !ss.flipped; render(); });
        stage.appendChild(inner);
        wrap.appendChild(stage);

        if (!ss.flipped) {
          const revAction = el("button", "btn primary", "Flip to Reveal Answer");
          revAction.type = "button";
          revAction.prepend(svgIcon("flip", 16));
          revAction.addEventListener("click", () => { ss.flipped = true; render(); });
          wrap.appendChild(revAction);
        } else {
          const nowTs = Math.floor(Date.now() / 1000);
          const dock = el("div", "srs-rate-dock");
          for (const [rNum, rCls, rTitle] of [
            [1, "again", "Again"],
            [2, "hard", "Hard"],
            [3, "good", "Good"],
            [4, "easy", "Easy"],
          ]) {
            const pred = computeSm2Transition(card, rNum, nowTs);
            const rBtn = el("button", `srs-rate-btn ${rCls}`);
            rBtn.type = "button";
            rBtn.disabled = !!mem.busy.srsRate;
            rBtn.appendChild(el("span", "srs-rate-title", rTitle));
            rBtn.appendChild(el("span", "srs-rate-ivl tabular", pred.label));
            rBtn.addEventListener("click", () => withBusy("srsRate", async () => {
              await rateFlashcard(card, rNum);
            }).catch((e) => showToast(e.message, "error")));
            dock.appendChild(rBtn);
          }
          wrap.appendChild(dock);
        }
      } else if (item.kind === "quiz_q") {
        const drillPanel = el("section", "panel stack-md");
        const qCard = renderQuizQuestionCard(item.question, item.quiz, item.quiz.answers_json || {}, {
          labelPrefix: `${item.quiz.subject} · Quick Drill`,
          badgeText: item.missedBefore ? "Missed Previously" : "Practice Question",
          onAnswered: (wasCorrect) => {
            ss.quizDone.total += 1;
            if (wasCorrect) ss.quizDone.correct += 1;
          },
        });
        drillPanel.appendChild(qCard);
        const nxtBtn = el("button", "btn primary", ss.idx + 1 < total ? "Next Review Item" : "Finish Session");
        nxtBtn.type = "button";
        nxtBtn.addEventListener("click", () => {
          ss.idx += 1;
          ss.flipped = false;
          ss.hintOpen = false;
          ss.itemStartedMs = Date.now();
          render();
        });
        drillPanel.appendChild(nxtBtn);
        wrap.appendChild(drillPanel);
      }
      return;
    }

    if (mem.reviewSubView === "deck") {
      const deck = mem.srsDecks.find((d) => d.deck_key === mem.selectedDeckKey) || mem.srsDecks[0];
      if (!deck) {
        mem.reviewSubView = "overview";
      } else {
        const dPanel = el("section", "panel stack-md");
        const topR = el("div", "row-between");
        const backBtn = el("button", "btn secondary small", "All Decks");
        backBtn.type = "button";
        backBtn.prepend(svgIcon("chevLeft", 15));
        backBtn.addEventListener("click", () => { mem.reviewSubView = "overview"; render(); });
        const actR = el("div", "row-wrap");
        const studyBtn = el("button", "btn primary small", "Study Deck");
        studyBtn.type = "button";
        studyBtn.prepend(svgIcon("play", 14));
        studyBtn.addEventListener("click", () => startDeckStudySession(deck.deck_key));
        const addToggle = el("button", "btn secondary small", mem.showNewCardForm ? "Close Form" : "Add Card");
        addToggle.type = "button";
        addToggle.prepend(svgIcon("plus", 14));
        addToggle.addEventListener("click", () => { mem.showNewCardForm = !mem.showNewCardForm; render(); });
        actR.append(studyBtn, addToggle);
        topR.append(backBtn, actR);
        dPanel.appendChild(topR);

        dPanel.appendChild(el("h2", "panel-title", deck.title));
        dPanel.appendChild(el("span", "small-text muted", `${deck.subject}${deck.exam_date ? " · Exam " + deck.exam_date : ""} · ${deck.source_summary || ""}`));

        if (mem.showNewCardForm) {
          const cf = el("form", "item-box stack-sm");
          const tSel = el("select");
          for (const [tv, tl] of [["basic", "Basic Q&A"], ["formula", "Formula / Law"], ["cloze", "Fill-in Concept"]]) {
            const opt = el("option", null, tl);
            opt.value = tv;
            tSel.appendChild(opt);
          }
          const fIn = el("textarea");
          fIn.rows = 2;
          fIn.placeholder = "Front prompt or formula ask (supports $LaTeX$)...";
          const bIn = el("textarea");
          bIn.rows = 3;
          bIn.placeholder = "Back answer / explanation...";
          const hIn = el("input");
          hIn.type = "text";
          hIn.placeholder = "Optional short hint...";
          const subBtn = el("button", "btn primary small", mem.busy.addCard ? "Saving..." : "Save Flashcard");
          subBtn.type = "submit";
          subBtn.disabled = !!mem.busy.addCard;
          cf.append(tSel, fIn, bIn, hIn, subBtn);
          cf.addEventListener("submit", (e) => {
            e.preventDefault();
            withBusy("addCard", async () => {
              await createMobileCard(deck.deck_key, fIn.value, bIn.value, hIn.value, tSel.value);
              mem.showNewCardForm = false;
              showToast("Flashcard added & synced!", "ok");
            }).catch((err) => showToast(err.message, "error"));
          });
          dPanel.appendChild(cf);
        }

        const qIn = el("input");
        qIn.type = "search";
        qIn.placeholder = "Filter cards in this deck...";
        qIn.value = mem.reviewCardFilter;
        qIn.addEventListener("input", () => { mem.reviewCardFilter = qIn.value; render(); });
        dPanel.appendChild(qIn);

        const needle = mem.reviewCardFilter.trim().toLowerCase();
        const cards = mem.srsCards.filter((c) => c.deck_key === deck.deck_key && (!needle || `${c.front_md} ${c.back_md}`.toLowerCase().includes(needle)));
        const nowTs = Math.floor(Date.now() / 1000);
        if (!cards.length) {
          dPanel.appendChild(el("p", "muted", "No flashcards match this filter."));
        } else {
          for (const c of cards) {
            const item = el("div", "item-box stack-xs");
            const rTop = el("div", "row-between");
            const stText = Number(c.interval_days || 0) >= 7 ? "Mastered" : (c.state === "new" ? "New" : (Number(c.due_at || 0) <= nowTs ? "Due Now" : formatIntervalShort(c.interval_days, Number(c.due_at || 0) - nowTs)));
            const stCls = stText === "Mastered" ? "ok" : (stText === "Due Now" ? "warn" : "info");
            rTop.appendChild(el("span", `badge ${stCls} tabular`, `${c.card_type} · ${stText}`));
            const delB = el("button", "btn ghost small", "Delete");
            delB.type = "button";
            delB.addEventListener("click", () => withBusy("delCard", async () => {
              await sbFetch(`/rest/v1/schoolhub_srs_cards?user_id=eq.${encodeURIComponent(mem.userId)}&card_key=eq.${encodeURIComponent(c.card_key)}`, { method: "DELETE" });
              mem.srsCards = mem.srsCards.filter((x) => x.card_key !== c.card_key);
              showToast("Card removed.", "ok");
            }).catch((e) => showToast(e.message, "error")));
            rTop.appendChild(delB);
            item.appendChild(rTop);
            const fp = el("div", "prose small-text");
            renderMarkdown(fp, `**Q:** ${c.front_md}`);
            const bp = el("div", "prose small-text muted");
            renderMarkdown(bp, `**A:** ${c.back_md}`);
            item.append(fp, bp);
            dPanel.appendChild(item);
          }
        }
        wrap.appendChild(dPanel);
        return;
      }
    }

    // Overview & Decks Studio
    const snap = computeSrsStatsSnapshot(mem.reviewSubjectFilter);
    const subjChoices = Array.from(new Set(
      mem.classes.map((c) => c.name).concat(mem.srsDecks.map((d) => d.subject)).concat(mem.quizzes.map((q) => q.subject)).filter(Boolean)
    )).sort();

    const sprintPanel = el("section", "sprint-hero");
    const topHdr = el("div", "row-between");
    const hBox = el("div", "stack-xs");
    hBox.appendChild(el("h2", "panel-title", "Spaced Repetition Studio"));
    hBox.appendChild(el("span", "small-text muted", "Mixed 10-minute review pulls overdue flashcards, upcoming tests, and missed quiz questions."));
    topHdr.appendChild(hBox);
    sprintPanel.appendChild(topHdr);

    const kpiRow = el("div", "meta-strip");
    for (const [k, v] of [
      ["Due Now", String(snap.dueNow)],
      ["New Ready", String(snap.newReady)],
      ["Reviewed Today", String(snap.reviewedToday)],
      ["Streak", `${snap.streakDays}d`],
    ]) {
      const cell = el("div", "meta-cell");
      cell.appendChild(el("div", "meta-label", k));
      cell.appendChild(el("div", "meta-value tabular", v));
      kpiRow.appendChild(cell);
    }
    sprintPanel.appendChild(kpiRow);

    const cfgRow = el("div", "row-between");
    const durSeg = el("div", "segmented");
    for (const m of [5, 10, 15]) {
      const dbBtn = el("button", "seg-btn tabular" + (mem.sprintMinutes === m ? " active" : ""), `${m} min`);
      dbBtn.type = "button";
      dbBtn.addEventListener("click", () => { mem.sprintMinutes = m; render(); });
      durSeg.appendChild(dbBtn);
    }
    const subjSel = el("select");
    subjSel.style.maxWidth = "210px";
    const allOpt = el("option", null, "All Classes");
    allOpt.value = "";
    subjSel.appendChild(allOpt);
    for (const sName of subjChoices) {
      const opt = el("option", null, sName);
      opt.value = sName;
      subjSel.appendChild(opt);
    }
    subjSel.value = mem.reviewSubjectFilter;
    subjSel.addEventListener("change", () => { mem.reviewSubjectFilter = subjSel.value; render(); });
    cfgRow.append(durSeg, subjSel);
    sprintPanel.appendChild(cfgRow);

    const previewPlan = buildMixedSprintItems(mem.sprintMinutes, mem.reviewSubjectFilter);
    const launchBtn = el("button", "btn primary", previewPlan.items.length ? `Start ${mem.sprintMinutes}-Min Mixed Sprint (${previewPlan.items.length} items)` : "No Items Ready Yet — Add or Generate Cards");
    launchBtn.type = "button";
    launchBtn.disabled = !previewPlan.items.length;
    launchBtn.prepend(svgIcon("play", 16));
    launchBtn.addEventListener("click", () => startMixedSprint(mem.sprintMinutes, mem.reviewSubjectFilter));
    sprintPanel.appendChild(launchBtn);
    wrap.appendChild(sprintPanel);

    const fPanel = el("section", "panel stack-sm");
    fPanel.appendChild(el("h2", "panel-title", "7-Day Memory Forecast"));
    const maxDue = Math.max(1, ...snap.forecast.map((f) => f.due_count));
    const fGrid = el("div", "srs-forecast");
    for (const fd of snap.forecast) {
      const col = el("div", "srs-fcol");
      col.appendChild(el("span", "srs-fnum tabular", String(fd.due_count)));
      const bw = el("div", "srs-fbar-wrap");
      const bar = el("div", "srs-fbar" + (fd.is_today ? " is-today" : ""));
      bar.style.height = fd.due_count ? `${Math.max(12, Math.round((fd.due_count * 100) / maxDue))}%` : "4px";
      bw.appendChild(bar);
      col.append(bw, el("span", "srs-flbl", fd.day_label));
      fGrid.appendChild(col);
    }
    fPanel.appendChild(fGrid);
    wrap.appendChild(fPanel);

    const decksPanel = el("section", "panel stack-md");
    const dHdr = el("div", "row-between");
    dHdr.appendChild(el("h2", "panel-title", `Flashcard Decks (${snap.decks.length})`));
    const dActions = el("div", "row-wrap");
    const newD = el("button", "btn secondary small", mem.showNewDeckForm ? "Close" : "New Deck");
    newD.type = "button";
    newD.prepend(svgIcon("plus", 14));
    newD.addEventListener("click", () => { mem.showNewDeckForm = !mem.showNewDeckForm; render(); });
    const aiGenBtn = el("button", "btn secondary small", "AI Build Deck");
    aiGenBtn.type = "button";
    aiGenBtn.prepend(svgIcon("bot", 14));
    aiGenBtn.addEventListener("click", () => {
      const focusSubj = mem.reviewSubjectFilter || (snap.nextUrgentTest ? snap.nextUrgentTest.subject : (subjChoices[0] || ""));
      mem.agentDraft = focusSubj ? `Generate a 12-card spaced repetition flashcard deck for ${focusSubj} from my latest notes, homework, and textbook chapters.` : "Generate spaced repetition flashcards for my next upcoming test.";
      mem.activeTab = "agent";
      render();
    });
    dActions.append(newD, aiGenBtn);
    dHdr.appendChild(dActions);
    decksPanel.appendChild(dHdr);

    if (mem.showNewDeckForm) {
      const nf = el("form", "item-box stack-sm");
      const ns = el("input");
      ns.type = "text";
      ns.placeholder = "Subject (e.g. MATHEMATIQUES, HI GE BFI)";
      ns.value = mem.reviewSubjectFilter || (subjChoices[0] || "");
      const nt = el("input");
      nt.type = "text";
      nt.placeholder = "Deck title (e.g. Chapter 4 Formulas)";
      const ne = el("input");
      ne.type = "date";
      const nb = el("button", "btn primary small", mem.busy.addDeck ? "Creating..." : "Create Deck");
      nb.type = "submit";
      nb.disabled = !!mem.busy.addDeck;
      nf.append(ns, nt, ne, nb);
      nf.addEventListener("submit", (e) => {
        e.preventDefault();
        withBusy("addDeck", async () => {
          await createMobileDeck(ns.value, nt.value, "", ne.value);
          mem.showNewDeckForm = false;
          mem.reviewSubView = "deck";
          showToast("Deck created! Add your first flashcard.", "ok");
        }).catch((err) => showToast(err.message, "error"));
      });
      decksPanel.appendChild(nf);
    }

    if (!snap.decks.length) {
      decksPanel.appendChild(el("p", "muted", "No flashcard decks yet. Tap 'AI Build Deck' to have your Agent generate one from your class materials, save missed Quiz questions as flashcards, or create your own deck."));
    } else {
      for (const dk of snap.decks) {
        const card = el("div", "srs-deck-card");
        const r1 = el("div", "row-between");
        const lft = el("div", "stack-xs");
        lft.appendChild(el("strong", null, dk.title));
        const subTags = el("div", "row-wrap");
        subTags.appendChild(el("span", `subject-pill tone-${subjectToneIndex(dk.subject)}`, dk.subject));
        subTags.appendChild(el("span", "small-text muted tabular", `${dk.total_cards} cards${dk.exam_date ? " · Test " + dk.exam_date : ""}`));
        lft.appendChild(subTags);
        r1.appendChild(lft);
        const badges = el("div", "row-wrap");
        if (dk.due_count) badges.appendChild(el("span", "badge warn tabular", `${dk.due_count} due`));
        if (dk.new_count) badges.appendChild(el("span", "badge info tabular", `${dk.new_count} new`));
        if (!dk.due_count && !dk.new_count && dk.total_cards) badges.appendChild(el("span", "badge ok", "Caught Up"));
        r1.appendChild(badges);
        card.appendChild(r1);

        const pTrack = el("div", "progress-track");
        const pFill = el("div", "progress-fill ok");
        pFill.style.width = `${dk.mastery_pct}%`;
        pTrack.appendChild(pFill);
        card.appendChild(pTrack);

        const r2 = el("div", "row-between");
        r2.appendChild(el("span", "small-text muted tabular", `${dk.mastery_pct}% mastered (${dk.mastered_count}/${dk.total_cards})`));
        const dBtns = el("div", "row-wrap");
        const brBtn = el("button", "btn secondary small", "Browse");
        brBtn.type = "button";
        brBtn.addEventListener("click", () => { mem.selectedDeckKey = dk.deck_key; mem.reviewSubView = "deck"; render(); });
        const stBtn = el("button", "btn primary small", "Study");
        stBtn.type = "button";
        stBtn.addEventListener("click", () => startDeckStudySession(dk.deck_key));
        dBtns.append(brBtn, stBtn);
        r2.appendChild(dBtns);
        card.appendChild(r2);
        decksPanel.appendChild(card);
      }
    }
    wrap.appendChild(decksPanel);
  }

  function renderQuizzesTab(wrap) {
    const split = el("div", "split-view");
    const listPanel = el("section", "panel panel-list");
    const lHead = el("div", "panel-list-head");
    lHead.appendChild(el("h2", "panel-title", `Practice Tests (${mem.quizzes.length})`));
    listPanel.appendChild(lHead);
    if (!mem.quizzes.length) {
      const er = el("div", "inset-row");
      er.appendChild(el("p", "muted small-text", "Generate practice tests on your home School Hub or via AI Agent and they will sync here automatically."));
      listPanel.appendChild(er);
    } else {
      const list = el("div", "inset-list");
      for (const qz of mem.quizzes) {
        const card = el("div", "inset-row interactive" + (qz.local_quiz_id === mem.selectedQuizId ? " selected" : ""));
        const top = el("div", "row-between");
        top.appendChild(el("strong", null, qz.title));
        top.appendChild(el("span", "badge info tabular", `${qz.score_correct}/${qz.score_total || qz.question_count}`));
        card.appendChild(top);
        const metaRow = el("div", "row-wrap");
        metaRow.appendChild(el("span", `subject-pill tone-${subjectToneIndex(qz.subject)}`, qz.subject));
        metaRow.appendChild(el("span", "small-text muted", qz.difficulty));
        card.appendChild(metaRow);
        card.addEventListener("click", () => {
          mem.selectedQuizId = qz.local_quiz_id;
          mem.quizStepIdx = 0;
          mem.quizStartedMs = Date.now();
          render();
        });
        list.appendChild(card);
      }
      listPanel.appendChild(list);
    }
    split.appendChild(listPanel);

    const player = el("section", "panel stack-md");
    const selected = mem.quizzes.find((q) => q.local_quiz_id === mem.selectedQuizId) || mem.quizzes[0];
    if (!selected) {
      player.appendChild(el("h2", "panel-title", "Practice Test Player"));
      player.appendChild(el("p", "muted", "Select a synced practice test to begin."));
    } else {
      const questions = Array.isArray(selected.questions_json) ? selected.questions_json : [];
      const ansMap = Object.assign({}, selected.answers_json || {});
      const answeredCount = questions.filter((q) => !!ansMap[String(q.id)]).length;

      const pHead = el("div", "row-between");
      const pBox = el("div", "stack-xs");
      pBox.appendChild(el("h2", "panel-title", selected.title));
      pBox.appendChild(el("span", "small-text muted", `${selected.subject} · ${selected.difficulty} · ${answeredCount}/${questions.length} answered`));
      pHead.appendChild(pBox);
      pHead.appendChild(el("span", "badge ok tabular", `Score: ${selected.score_correct}/${selected.score_total || selected.question_count}`));
      player.appendChild(pHead);

      const pTrack = el("div", "progress-track");
      const pFill = el("div", "progress-fill ok");
      pFill.style.width = `${questions.length ? Math.round((answeredCount * 100) / questions.length) : 0}%`;
      pTrack.appendChild(pFill);
      player.appendChild(pTrack);

      const modeRow = el("div", "row-between");
      const mSeg = el("div", "segmented");
      for (const [mId, mLbl] of [["focus", "Focus Test Mode"], ["list", "All Questions"]]) {
        const b = el("button", "seg-btn" + (mem.quizPlayMode === mId ? " active" : ""), mLbl);
        b.type = "button";
        b.addEventListener("click", () => { mem.quizPlayMode = mId; render(); });
        mSeg.appendChild(b);
      }
      const saveCardsBtn = el("button", "btn secondary small", mem.busy.toSrs ? "Saving..." : "Missed -> Flashcards");
      saveCardsBtn.type = "button";
      saveCardsBtn.disabled = !!mem.busy.toSrs || !questions.length;
      saveCardsBtn.prepend(svgIcon("layers", 14));
      saveCardsBtn.addEventListener("click", () => withBusy("toSrs", async () => {
        await convertMissedQuizToDeck(selected);
        mem.reviewSubView = "deck";
        mem.activeTab = "review";
      }).catch((e) => showToast(e.message, "error")));
      modeRow.append(mSeg, saveCardsBtn);
      player.appendChild(modeRow);

      if (mem.quizPlayMode === "focus" && questions.length) {
        const curIdx = Math.max(0, Math.min(mem.quizStepIdx, questions.length - 1));
        const navChips = el("div", "row-wrap");
        questions.forEach((qq, i) => {
          const a = ansMap[String(qq.id)];
          let cls = "chip tabular";
          if (i === curIdx) cls += " active";
          const qb = el("button", cls, String(i + 1) + (a ? " ·" : ""));
          qb.type = "button";
          qb.addEventListener("click", () => { mem.quizStepIdx = i; render(); });
          navChips.appendChild(qb);
        });
        player.appendChild(navChips);

        const qItem = questions[curIdx];
        player.appendChild(renderQuizQuestionCard(qItem, selected, ansMap, {
          labelPrefix: `Question ${curIdx + 1} of ${questions.length} (${qItem.type === "mcq" ? "Multiple Choice" : "Free Response"})`,
        }));

        const stepRow = el("div", "row-between");
        const prevQ = el("button", "btn secondary small", "Previous");
        prevQ.type = "button";
        prevQ.disabled = curIdx <= 0;
        prevQ.prepend(svgIcon("chevLeft", 14));
        prevQ.addEventListener("click", () => { mem.quizStepIdx = Math.max(0, curIdx - 1); render(); });
        const nextQ = el("button", "btn primary small", curIdx + 1 < questions.length ? "Next Question" : "Save Missed to Review");
        nextQ.type = "button";
        if (curIdx + 1 < questions.length) nextQ.appendChild(svgIcon("chevRight", 14));
        nextQ.addEventListener("click", () => {
          if (curIdx + 1 < questions.length) {
            mem.quizStepIdx = curIdx + 1;
            render();
          } else {
            withBusy("toSrs", async () => {
              await convertMissedQuizToDeck(selected);
              mem.reviewSubView = "deck";
              mem.activeTab = "review";
            }).catch((e) => showToast(e.message, "error"));
          }
        });
        stepRow.append(prevQ, nextQ);
        player.appendChild(stepRow);
      } else {
        for (const q of questions) {
          player.appendChild(renderQuizQuestionCard(q, selected, ansMap));
        }
      }
    }
    split.appendChild(player);
    wrap.appendChild(split);
  }

  function render() {
    applyTheme();
    const root = document.getElementById("app-root");
    root.replaceChildren();
    if (!mem.accessToken) {
      renderAuth(root);
      return;
    }

    const shell = el("div", "shell");
    const top = el("header", "topbar");
    const topIn = el("div", "topbar-inner");
    const br = el("div", "brand-row");
    const ico = el("img");
    ico.src = "icon.svg";
    ico.alt = "School Hub icon";
    ico.width = 26;
    ico.height = 26;
    br.append(ico, el("h1", "app-title", "School Hub"));
    topIn.appendChild(br);

    const actions = el("div", "row-wrap");
    const themeLabel = mem.themeMode === "dark" ? "Dark" : (mem.themeMode === "light" ? "Light" : "Auto");
    const themeBtn = el("button", "btn ghost small", themeLabel);
    themeBtn.type = "button";
    themeBtn.title = "Switch Light / Dark / Auto theme";
    themeBtn.prepend(svgIcon(mem.themeMode === "dark" ? "moon" : "sun", 14));
    themeBtn.addEventListener("click", cycleTheme);
    actions.appendChild(themeBtn);

    const refBtn = el("button", "btn secondary small", mem.loading ? "Syncing..." : "Sync");
    refBtn.type = "button";
    refBtn.disabled = !!mem.loading;
    refBtn.appendChild(svgIcon("refresh", 15));
    refBtn.addEventListener("click", () => loadAllData().catch((e) => showToast(e.message, "error")));
    actions.appendChild(refBtn);

    const outBtn = el("button", "btn ghost small", "Out");
    outBtn.type = "button";
    outBtn.title = "Sign Out";
    outBtn.appendChild(svgIcon("logout", 15));
    outBtn.addEventListener("click", () => { clearSession(); render(); });
    actions.appendChild(outBtn);

    topIn.appendChild(actions);
    top.appendChild(topIn);
    shell.appendChild(top);

    const nav = el("nav", "bottom-nav");
    nav.ariaLabel = "Primary";
    const srsSnap = computeSrsStatsSnapshot("");
    for (const [id, lbl, ic] of [
      ["today", "Today", "today"],
      ["review", "Review", "layers"],
      ["quizzes", "Quizzes", "quizzes"],
      ["calendar", "Calendar", "clock"],
      ["homework", "Homework", "homework"],
      ["scans", "Scans", "scans"],
      ["agent", "Agent", "bot"],
    ]) {
      const b = el("button", "nav-btn" + (mem.activeTab === id ? " active" : ""));
      b.type = "button";
      b.append(svgIcon(ic, 18), el("span", null, lbl));
      if (id === "review" && srsSnap.dueNow > 0) {
        b.appendChild(el("span", "nav-count tabular", srsSnap.dueNow > 99 ? "99+" : String(srsSnap.dueNow)));
      }
      b.addEventListener("click", () => { if (id !== "agent") liveStop(""); mem.activeTab = id; render(); });
      nav.appendChild(b);
    }
    shell.appendChild(nav);

    const mainWrap = el("main", "main-wrap main-enter");
    if (mem.loading && !mem.meta && !mem.homework.length && !mem.scans.length) {
      const loadingP = el("section", "panel");
      loadingP.appendChild(el("p", "muted", "Loading your synced classes, flashcards, homework, quizzes, and scans..."));
      mainWrap.appendChild(loadingP);
    } else if (mem.activeTab === "today") {
      renderTodayTab(mainWrap);
    } else if (mem.activeTab === "review") {
      renderReviewTab(mainWrap);
    } else if (mem.activeTab === "quizzes") {
      renderQuizzesTab(mainWrap);
    } else if (mem.activeTab === "calendar") {
      renderCalendarTab(mainWrap);
    } else if (mem.activeTab === "homework") {
      renderHomeworkTab(mainWrap);
    } else if (mem.activeTab === "scans") {
      renderScansTab(mainWrap);
    } else if (mem.activeTab === "agent") {
      renderAgentTab(mainWrap);
    }
    shell.appendChild(mainWrap);
    root.appendChild(shell);
  }

  function installTouchLocks() {
    if (typeof document === "undefined" || window.__schoolhubTouchLocked) return;
    window.__schoolhubTouchLocked = true;
    const blockGesture = (e) => { e.preventDefault(); };
    document.addEventListener("gesturestart", blockGesture, { passive: false });
    document.addEventListener("gesturechange", blockGesture, { passive: false });
    document.addEventListener("gestureend", blockGesture, { passive: false });
    document.addEventListener("touchstart", (e) => {
      if (e.touches && e.touches.length > 1) e.preventDefault();
    }, { passive: false });
    document.addEventListener("touchmove", (e) => {
      if (e.touches && e.touches.length > 1) e.preventDefault();
    }, { passive: false });
    document.addEventListener("dblclick", (e) => {
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      e.preventDefault();
    }, { passive: false });
    setInterval(() => {
      const clock = document.getElementById("sprint-clock");
      const ss = mem.sprintSession;
      if (!clock || !ss || ss.idx >= ss.queue.length) return;
      const done = Math.min(ss.idx, ss.queue.length);
      const elapsedS = Math.floor((Date.now() - ss.startedAtMs) / 1000);
      const remS = Math.max(0, ss.targetMins * 60 - elapsedS);
      const remM = String(Math.floor(remS / 60)).padStart(2, "0");
      const remSec = String(remS % 60).padStart(2, "0");
      clock.textContent = `${done}/${ss.queue.length} · ${remM}:${remSec}`;
    }, 1000);
  }

  document.addEventListener("visibilitychange", () => { if (document.hidden) liveStop(""); });
  document.addEventListener("DOMContentLoaded", () => {
    installTouchLocks();
    registerServiceWorker();
    if (location.hash) goToHash(location.hash);
    render();
  });
})();
