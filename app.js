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
    activeTab: "today",
    loading: false,
    meta: null,
    classes: [],
    schedule: [],
    homework: [],
    scans: [],
    quizzes: [],
    hwFilter: "upcoming",
    classFilter: "",
    scanQuery: "",
    selectedHwId: null,
    selectedScanId: null,
    selectedQuizId: null,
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
  };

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

  function clearSession() {
    stopAgentPoll();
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
    mem.agentSessions = [];
    mem.agentMessages = [];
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
    const [asRows, amRows] = await Promise.all([
      sbFetch("/rest/v1/schoolhub_agent_sessions?select=*&order=updated_at.desc"),
      sbFetch("/rest/v1/schoolhub_agent_messages?select=*&order=created_at.asc,message_key.asc"),
    ]);
    mem.agentSessions = Array.isArray(asRows) ? asRows : [];
    mem.agentMessages = Array.isArray(amRows) ? amRows : [];
    if (!mem.selectedSessionKey && mem.agentSessions.length) {
      mem.selectedSessionKey = mem.agentSessions[0].session_key;
    }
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
        const stillPending = mem.agentMessages.some((m) => m.status === "pending" || m.status === "processing");
        if (!stillPending) {
          stopAgentPoll();
          await loadAllData();
          return;
        }
        render();
      } catch (_e) {}
    }, 1800);
  }

  async function loadAllData() {
    if (!mem.accessToken) return;
    mem.loading = true;
    render();
    try {
      const [metaRows, clsRows, schRows, hwRows, scRows, qzRows, asRows, amRows] = await Promise.all([
        sbFetch("/rest/v1/schoolhub_meta?select=*&limit=1"),
        sbFetch("/rest/v1/schoolhub_classes?select=*&order=name.asc"),
        sbFetch("/rest/v1/schoolhub_schedule?select=*&order=start_dt.asc"),
        sbFetch("/rest/v1/schoolhub_homework?select=*&order=due_date.asc"),
        sbFetch("/rest/v1/schoolhub_scans?select=*&order=created_at.desc"),
        sbFetch("/rest/v1/schoolhub_quizzes?select=*&order=updated_at.desc"),
        sbFetch("/rest/v1/schoolhub_agent_sessions?select=*&order=updated_at.desc").catch(() => []),
        sbFetch("/rest/v1/schoolhub_agent_messages?select=*&order=created_at.asc,message_key.asc").catch(() => []),
      ]);
      mem.meta = (Array.isArray(metaRows) && metaRows[0]) || null;
      mem.classes = Array.isArray(clsRows) ? clsRows : [];
      mem.schedule = Array.isArray(schRows) ? schRows : [];
      mem.homework = Array.isArray(hwRows) ? hwRows : [];
      mem.scans = Array.isArray(scRows) ? scRows : [];
      mem.quizzes = Array.isArray(qzRows) ? qzRows : [];
      mem.agentSessions = Array.isArray(asRows) ? asRows : [];
      mem.agentMessages = Array.isArray(amRows) ? amRows : [];

      if (!mem.selectedHwId && mem.homework.length) mem.selectedHwId = mem.homework[0].ed_devoir_id;
      if (!mem.selectedScanId && mem.scans.length) mem.selectedScanId = mem.scans[0].scan_id;
      if (!mem.selectedQuizId && mem.quizzes.length) mem.selectedQuizId = mem.quizzes[0].local_quiz_id;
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

  function renderTodayTab(wrap) {
    const tl = (mem.meta && mem.meta.timeline_json) || {};
    const wl = (mem.meta && mem.meta.workload_json) || {};
    const tStr = todayIso();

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
      const testPanel = el("section", "panel stack-sm");
      testPanel.appendChild(el("h2", "panel-title", "Upcoming Tests & Contrôles"));
      for (const tst of upcomingTests.slice(0, 6)) {
        const card = el("div", "item-box interactive stack-xs");
        const top = el("div", "row-between");
        top.appendChild(el("strong", null, tst.subject));
        const badges = el("div", "row-wrap");
        if (tst.study_guide_md) badges.appendChild(el("span", "badge ok", "Study Guide Ready"));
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
        testPanel.appendChild(card);
      }
      wrap.appendChild(testPanel);
    }

    const schedPanel = el("section", "panel stack-sm");
    const scHead = el("div", "row-between");
    scHead.appendChild(el("h2", "panel-title", "Today's Classes"));
    const openCalBtn = el("button", "btn secondary small", "Open Google Calendar");
    openCalBtn.type = "button";
    openCalBtn.addEventListener("click", () => { mem.activeTab = "calendar"; render(); });
    scHead.appendChild(openCalBtn);
    schedPanel.appendChild(scHead);
    const todayClasses = mem.schedule.filter((ev) => ev.date_str === tStr && String(ev.subject || "").trim());
    if (!todayClasses.length) {
      schedPanel.appendChild(el("p", "muted", "No classes scheduled for today."));
    } else {
      for (const ev of todayClasses) {
        const row = el("div", "item-box row-between");
        const left = el("div", "stack-xs");
        left.appendChild(el("strong", null, ev.subject));
        const sub = [ev.room ? "Room " + ev.room : "", ev.teacher].filter(Boolean).join(" · ");
        if (sub) left.appendChild(el("span", "small-text muted", sub));
        row.appendChild(left);
        const right = el("div", "row-wrap");
        if (ev.is_cancelled) right.appendChild(el("span", "badge error", "Cancelled"));
        right.appendChild(el("span", "tabular small-text", `${formatTime(ev.start_dt)} – ${formatTime(ev.end_dt)}`));
        row.appendChild(right);
        schedPanel.appendChild(row);
      }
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
    if (names.some((n) => n.includes("scan"))) return { tab: "scans", label: "Open Scans" };
    if (names.some((n) => n.includes("quiz"))) return { tab: "quizzes", label: "Open Quizzes" };
    if (names.some((n) => n.includes("schedule") || n.includes("ecoledirecte"))) return { tab: "calendar", label: "Open Calendar" };
    return null;
  }

  function renderAgentTab(wrap) {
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

    const thread = el("div", "agent-thread");
    if (!msgs.length) {
      thread.appendChild(el("p", "muted", "Ask the AI Agent to sync EcoleDirecte/Supabase, solve homework, build study guides, generate quizzes, turn on your printer plug, or start/stop scanning."));
      const starters = el("div", "stack-xs");
      for (const sPrompt of [
        "Sync everything (EcoleDirecte, Gemini Notebook, Supabase)",
        "Show my upcoming tests and build study guides for them",
        "Check pending homework and complete exercises",
        "Turn printer smart plug ON and check Canon scanner",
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
        if (m.role === "user") {
          const b = el("div", "agent-user-bubble");
          b.style.whiteSpace = "pre-wrap";
          b.textContent = m.content_md || "";
          row.appendChild(b);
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

          const jump = inferMobileJumpTab(calls);
          if (jump) {
            const jr = el("div", "row-wrap");
            const jb = el("button", "btn secondary small", jump.label);
            jb.type = "button";
            jb.addEventListener("click", () => { mem.activeTab = jump.tab; render(); });
            jr.appendChild(jb);
            card.appendChild(jr);
          }
          row.appendChild(card);
        }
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
    chatPanel.appendChild(thread);

    const comp = el("form", "stack-sm");
    const ta = el("textarea");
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
      if (!hws.length) {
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

    const hasAd = colDates.some((d) => allDayByDate[d].length > 0 || (hwByDate[d] || []).some((h) => !matchedIdsByDate[d].has(h.ed_devoir_id)));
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
    const listPanel = el("section", "panel stack-sm");
    listPanel.appendChild(el("h2", "panel-title", `Homework (${filtered.length})`));
    if (!filtered.length) {
      listPanel.appendChild(el("p", "muted", "No homework items match this filter."));
    } else {
      for (const hw of filtered) {
        const card = el("div", "item-box interactive stack-xs" + (hw.ed_devoir_id === mem.selectedHwId ? " selected" : ""));
        const top = el("div", "row-between");
        top.appendChild(el("strong", null, hw.subject));
        const bRow = el("div", "row-wrap");
        if (hw.is_test) bRow.appendChild(el("span", "badge warn", "Test"));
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
        listPanel.appendChild(card);
      }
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
    const listPanel = el("section", "panel stack-sm");
    listPanel.appendChild(el("h2", "panel-title", `Scanned PDFs (${filtered.length})`));
    if (!filtered.length) {
      listPanel.appendChild(el("p", "muted", "No synced scans match this filter."));
    } else {
      for (const sc of filtered) {
        const card = el("div", "item-box interactive stack-xs" + (sc.scan_id === mem.selectedScanId ? " selected" : ""));
        const top = el("div", "row-between");
        top.appendChild(el("strong", null, sc.title));
        top.appendChild(el("span", "badge info", sc.subject || "Unsorted"));
        card.appendChild(top);
        const subRow = el("div", "row-wrap small-text muted");
        subRow.appendChild(el("span", "tabular", `${sc.page_count} page(s)`));
        subRow.appendChild(el("span", null, formatEpochClock(sc.created_at)));
        card.appendChild(subRow);
        card.addEventListener("click", () => { mem.selectedScanId = sc.scan_id; render(); });
        listPanel.appendChild(card);
      }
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

  function renderQuizzesTab(wrap) {
    const split = el("div", "split-view");
    const listPanel = el("section", "panel stack-sm");
    listPanel.appendChild(el("h2", "panel-title", `Practice Quizzes (${mem.quizzes.length})`));
    if (!mem.quizzes.length) {
      listPanel.appendChild(el("p", "muted", "Generate quizzes on your home School Hub and they will sync here automatically."));
    } else {
      for (const qz of mem.quizzes) {
        const card = el("div", "item-box interactive stack-xs" + (qz.local_quiz_id === mem.selectedQuizId ? " selected" : ""));
        const top = el("div", "row-between");
        top.appendChild(el("strong", null, qz.title));
        top.appendChild(el("span", "badge info tabular", `${qz.score_correct}/${qz.score_total || qz.question_count}`));
        card.appendChild(top);
        card.appendChild(el("div", "small-text muted", `${qz.subject} · ${qz.difficulty}`));
        card.addEventListener("click", () => { mem.selectedQuizId = qz.local_quiz_id; render(); });
        listPanel.appendChild(card);
      }
    }
    split.appendChild(listPanel);

    const player = el("section", "panel stack-md");
    const selected = mem.quizzes.find((q) => q.local_quiz_id === mem.selectedQuizId) || mem.quizzes[0];
    if (!selected) {
      player.appendChild(el("h2", "panel-title", "Quiz Player"));
      player.appendChild(el("p", "muted", "Select a synced quiz to practice on your phone."));
    } else {
      const pHead = el("div", "row-between");
      const pBox = el("div", "stack-xs");
      pBox.appendChild(el("h2", "panel-title", selected.title));
      pBox.appendChild(el("span", "small-text muted", `${selected.subject} · ${selected.source_summary || ""}`));
      pHead.appendChild(pBox);
      pHead.appendChild(el("span", "badge ok tabular", `Score: ${selected.score_correct}/${selected.score_total || selected.question_count}`));
      player.appendChild(pHead);

      const questions = Array.isArray(selected.questions_json) ? selected.questions_json : [];
      const ansMap = Object.assign({}, selected.answers_json || {});

      for (const q of questions) {
        const qKey = `${selected.local_quiz_id}:${q.id}`;
        const curAns = ansMap[String(q.id)] || null;
        const card = el("div", "item-box stack-sm");
        card.appendChild(el("strong", "small-text", `Question ${q.id} (${q.type === "mcq" ? "Multiple Choice" : "Free Response"})`));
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
              await saveQuizAnswers(selected, nextAns);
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
            await saveQuizAnswers(selected, nextAns);
            mem.quizRevealMap[qKey] = true;
          }).catch((e) => showToast(e.message, "error")));
          btnRow.appendChild(okBtn);

          const missBtn = el("button", "btn secondary small", "Review Again");
          missBtn.type = "button";
          missBtn.addEventListener("click", () => withBusy("qAns", async () => {
            const nextAns = Object.assign({}, ansMap, { [String(q.id)]: { text: ta.value, self_correct: false } });
            await saveQuizAnswers(selected, nextAns);
            mem.quizRevealMap[qKey] = true;
          }).catch((e) => showToast(e.message, "error")));
          btnRow.appendChild(missBtn);
          card.appendChild(btnRow);

          if (mem.quizRevealMap[qKey] || (curAns && curAns.self_correct !== undefined)) {
            const ansBox = el("div", "notice info prose");
            renderMarkdown(ansBox, `**Expected Answer:** ${q.expected_answer || ""}\n\n${q.explanation || ""}`);
            card.appendChild(ansBox);
          }
        }
        player.appendChild(card);
      }
    }
    split.appendChild(player);
    wrap.appendChild(split);
  }

  function render() {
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
    const refBtn = el("button", "btn secondary small", mem.loading ? "Syncing..." : "Refresh");
    refBtn.type = "button";
    refBtn.disabled = !!mem.loading;
    refBtn.appendChild(svgIcon("refresh", 15));
    refBtn.addEventListener("click", () => loadAllData().catch((e) => showToast(e.message, "error")));
    actions.appendChild(refBtn);

    const outBtn = el("button", "btn ghost small", "Sign Out");
    outBtn.type = "button";
    outBtn.appendChild(svgIcon("logout", 15));
    outBtn.addEventListener("click", () => { clearSession(); render(); });
    actions.appendChild(outBtn);

    topIn.appendChild(actions);
    top.appendChild(topIn);
    shell.appendChild(top);

    const nav = el("nav", "bottom-nav");
    nav.ariaLabel = "Primary";
    for (const [id, lbl, ic] of [
      ["today", "Today", "today"],
      ["agent", "Agent", "bot"],
      ["calendar", "Calendar", "today"],
      ["homework", "Homework", "homework"],
      ["scans", "Scans", "scans"],
      ["quizzes", "Quizzes", "quizzes"],
    ]) {
      const b = el("button", "nav-btn" + (mem.activeTab === id ? " active" : ""));
      b.type = "button";
      b.append(svgIcon(ic, 19), el("span", null, lbl));
      b.addEventListener("click", () => { mem.activeTab = id; render(); });
      nav.appendChild(b);
    }
    shell.appendChild(nav);

    const mainWrap = el("main", "main-wrap");
    if (mem.loading && !mem.meta && !mem.homework.length && !mem.scans.length) {
      const loadingP = el("section", "panel");
      loadingP.appendChild(el("p", "muted", "Loading your synced classes, homework, study guides, quizzes, and scans..."));
      mainWrap.appendChild(loadingP);
    } else if (mem.activeTab === "today") {
      renderTodayTab(mainWrap);
    } else if (mem.activeTab === "agent") {
      renderAgentTab(mainWrap);
    } else if (mem.activeTab === "calendar") {
      renderCalendarTab(mainWrap);
    } else if (mem.activeTab === "homework") {
      renderHomeworkTab(mainWrap);
    } else if (mem.activeTab === "scans") {
      renderScansTab(mainWrap);
    } else if (mem.activeTab === "quizzes") {
      renderQuizzesTab(mainWrap);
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
  }

  document.addEventListener("DOMContentLoaded", () => {
    installTouchLocks();
    render();
  });
})();
