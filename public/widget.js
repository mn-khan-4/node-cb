/**
 * nodecb — Embeddable Chatbot Widget
 * Usage: <script src="http://localhost:3500/widget.js" data-server="http://localhost:3500"></script>
 *
 * Attributes on the <script> tag:
 *   data-server   — base URL of your nodecb server  (default: auto-detected from script src)
 *   data-title    — chat window title                (default: "Chat with us")
 *   data-greeting — first bot message                (default: "Hi! How can I help you today?")
 *   data-accent   — accent hex color                 (default: #00d4d4)
 *   data-position — "right" | "left"                 (default: right)
 */
(function () {
  "use strict";

  // ── Config from script tag ──────────────────────────────────────────────
  const scriptTag = document.currentScript;
  const SERVER    = (scriptTag && scriptTag.getAttribute("data-server"))
    ? scriptTag.getAttribute("data-server").replace(/\/$/, "")
    : (scriptTag ? new URL(scriptTag.src).origin : "http://localhost:3500");

  const TITLE    = (scriptTag && scriptTag.getAttribute("data-title"))    || "Chat with us";
  const GREETING = (scriptTag && scriptTag.getAttribute("data-greeting")) || "Hi! How can I help you today?";
  const ACCENT   = (scriptTag && scriptTag.getAttribute("data-accent"))   || "#00d4d4";
  const POSITION = (scriptTag && scriptTag.getAttribute("data-position")) || "right";

  // ── Conversation history ────────────────────────────────────────────────
  let history = [];
  let isOpen  = false;

  // ── Inject styles ───────────────────────────────────────────────────────
  const style = document.createElement("style");
  style.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap');

    :root {
      --cb-accent:   ${ACCENT};
      --cb-bg:       #0d1117;
      --cb-surface:  #161b22;
      --cb-border:   rgba(255,255,255,0.08);
      --cb-text:     #e6edf3;
      --cb-muted:    #8b949e;
      --cb-user-bg:  ${ACCENT};
      --cb-bot-bg:   #1f2937;
      --cb-radius:   16px;
      --cb-font:     'Outfit', sans-serif;
    }

    #nodecb-toggle {
      position: fixed;
      bottom: 28px;
      ${POSITION}: 28px;
      width: 58px;
      height: 58px;
      border-radius: 50%;
      background: var(--cb-accent);
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 0 0 rgba(0,212,212,0.4);
      animation: cb-pulse 2.5s infinite;
      z-index: 99998;
      transition: transform 0.2s ease;
    }
    #nodecb-toggle:hover { transform: scale(1.1); }
    #nodecb-toggle svg { width: 26px; height: 26px; fill: #0d1117; }

    @keyframes cb-pulse {
      0%   { box-shadow: 0 0 0 0 rgba(0,212,212,0.4); }
      70%  { box-shadow: 0 0 0 14px rgba(0,212,212,0); }
      100% { box-shadow: 0 0 0 0 rgba(0,212,212,0); }
    }

    #nodecb-window {
      position: fixed;
      bottom: 100px;
      ${POSITION}: 28px;
      width: 370px;
      max-height: 560px;
      display: flex;
      flex-direction: column;
      background: var(--cb-bg);
      border: 1px solid var(--cb-border);
      border-radius: var(--cb-radius);
      box-shadow: 0 24px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(0,212,212,0.1);
      font-family: var(--cb-font);
      z-index: 99999;
      overflow: hidden;
      transform: scale(0.92) translateY(12px);
      opacity: 0;
      pointer-events: none;
      transition: transform 0.25s cubic-bezier(.34,1.56,.64,1), opacity 0.2s ease;
    }
    #nodecb-window.cb-open {
      transform: scale(1) translateY(0);
      opacity: 1;
      pointer-events: all;
    }

    /* Header */
    #nodecb-header {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 14px 16px;
      background: var(--cb-surface);
      border-bottom: 1px solid var(--cb-border);
      user-select: none;
    }
    .cb-avatar {
      width: 36px; height: 36px;
      border-radius: 50%;
      background: var(--cb-accent);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .cb-avatar svg { width: 18px; height: 18px; fill: #0d1117; }
    .cb-header-info { flex: 1; }
    .cb-header-title { font-size: 14px; font-weight: 600; color: var(--cb-text); }
    .cb-status {
      font-size: 11px; color: var(--cb-accent);
      display: flex; align-items: center; gap: 4px;
    }
    .cb-dot {
      width: 6px; height: 6px; border-radius: 50%;
      background: var(--cb-accent);
      animation: cb-blink 1.4s infinite;
    }
    @keyframes cb-blink {
      0%,100% { opacity: 1; } 50% { opacity: 0.3; }
    }
    #nodecb-close {
      background: none; border: none; cursor: pointer;
      color: var(--cb-muted); font-size: 20px; line-height: 1;
      padding: 2px 6px; border-radius: 6px;
      transition: color 0.15s, background 0.15s;
    }
    #nodecb-close:hover { color: var(--cb-text); background: rgba(255,255,255,0.06); }

    /* Messages */
    #nodecb-messages {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      scrollbar-width: thin;
      scrollbar-color: rgba(255,255,255,0.1) transparent;
    }
    #nodecb-messages::-webkit-scrollbar { width: 4px; }
    #nodecb-messages::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }

    .cb-msg {
      display: flex;
      flex-direction: column;
      max-width: 82%;
      animation: cb-fade-up 0.2s ease;
    }
    @keyframes cb-fade-up {
      from { opacity: 0; transform: translateY(6px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    .cb-msg.cb-user { align-self: flex-end; align-items: flex-end; }
    .cb-msg.cb-bot  { align-self: flex-start; align-items: flex-start; }

    .cb-bubble {
      padding: 10px 14px;
      border-radius: 14px;
      font-size: 13.5px;
      line-height: 1.55;
      word-break: break-word;
    }
    .cb-user .cb-bubble {
      background: var(--cb-user-bg);
      color: #0d1117;
      font-weight: 500;
      border-bottom-right-radius: 4px;
    }
    .cb-bot .cb-bubble {
      background: var(--cb-bot-bg);
      color: var(--cb-text);
      border-bottom-left-radius: 4px;
      border: 1px solid var(--cb-border);
    }
    .cb-time {
      font-size: 10px;
      color: var(--cb-muted);
      margin-top: 3px;
      padding: 0 2px;
    }

    /* Typing indicator */
    .cb-typing {
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 10px 14px;
      background: var(--cb-bot-bg);
      border: 1px solid var(--cb-border);
      border-radius: 14px;
      border-bottom-left-radius: 4px;
      width: fit-content;
    }
    .cb-typing span {
      width: 6px; height: 6px; border-radius: 50%;
      background: var(--cb-muted);
      animation: cb-bounce 1.2s infinite;
    }
    .cb-typing span:nth-child(2) { animation-delay: 0.15s; }
    .cb-typing span:nth-child(3) { animation-delay: 0.3s; }
    @keyframes cb-bounce {
      0%,60%,100% { transform: translateY(0); }
      30% { transform: translateY(-5px); }
    }

    /* Input */
    #nodecb-form {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 14px;
      background: var(--cb-surface);
      border-top: 1px solid var(--cb-border);
    }
    #nodecb-input {
      flex: 1;
      background: rgba(255,255,255,0.05);
      border: 1px solid var(--cb-border);
      border-radius: 10px;
      padding: 9px 13px;
      font-size: 13.5px;
      font-family: var(--cb-font);
      color: var(--cb-text);
      outline: none;
      transition: border-color 0.2s;
      resize: none;
    }
    #nodecb-input:focus { border-color: var(--cb-accent); }
    #nodecb-input::placeholder { color: var(--cb-muted); }
    #nodecb-send {
      width: 38px; height: 38px;
      border-radius: 10px;
      background: var(--cb-accent);
      border: none;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
      transition: background 0.2s, transform 0.15s;
    }
    #nodecb-send:hover { filter: brightness(1.15); transform: scale(1.05); }
    #nodecb-send:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }
    #nodecb-send svg { width: 16px; height: 16px; fill: #0d1117; }

    /* Responsive */
    @media (max-width: 420px) {
      #nodecb-window { width: calc(100vw - 32px); ${POSITION}: 16px; bottom: 90px; }
      #nodecb-toggle { ${POSITION}: 16px; bottom: 20px; }
    }
  `;
  document.head.appendChild(style);

  // ── Build DOM ────────────────────────────────────────────────────────────
  const chatIcon = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z"/></svg>`;
  const sendIcon  = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>`;
  const closeIcon = "✕";

  const toggle = document.createElement("button");
  toggle.id = "nodecb-toggle";
  toggle.setAttribute("aria-label", "Open chat");
  toggle.innerHTML = chatIcon;

  const win = document.createElement("div");
  win.id = "nodecb-window";
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-label", "Chat window");
  win.innerHTML = `
    <div id="nodecb-header">
      <div class="cb-avatar">${chatIcon}</div>
      <div class="cb-header-info">
        <div class="cb-header-title">${TITLE}</div>
        <div class="cb-status"><span class="cb-dot"></span>Online</div>
      </div>
      <button id="nodecb-close" aria-label="Close chat">${closeIcon}</button>
    </div>
    <div id="nodecb-messages" role="log" aria-live="polite"></div>
    <div id="nodecb-form">
      <textarea id="nodecb-input" placeholder="Type a message..." rows="1" maxlength="1000"></textarea>
      <button id="nodecb-send" aria-label="Send">${sendIcon}</button>
    </div>
  `;

  document.body.appendChild(toggle);
  document.body.appendChild(win);

  const messagesEl = document.getElementById("nodecb-messages");
  const inputEl    = document.getElementById("nodecb-input");
  const sendBtn    = document.getElementById("nodecb-send");

  // ── Helpers ──────────────────────────────────────────────────────────────
  function timestamp() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function addMessage(role, text) {
    const wrap = document.createElement("div");
    wrap.className = `cb-msg cb-${role}`;
    wrap.innerHTML = `<div class="cb-bubble">${escapeHtml(text)}</div><span class="cb-time">${timestamp()}</span>`;
    messagesEl.appendChild(wrap);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return wrap;
  }

  function showTyping() {
    const el = document.createElement("div");
    el.className = "cb-msg cb-bot";
    el.id = "cb-typing-indicator";
    el.innerHTML = `<div class="cb-typing"><span></span><span></span><span></span></div>`;
    messagesEl.appendChild(el);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function removeTyping() {
    const el = document.getElementById("cb-typing-indicator");
    if (el) el.remove();
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br>");
  }

  // ── Toggle open/close ────────────────────────────────────────────────────
  function openChat() {
    isOpen = true;
    win.classList.add("cb-open");
    toggle.setAttribute("aria-label", "Close chat");
    toggle.innerHTML = closeIcon;
    inputEl.focus();
    if (messagesEl.children.length === 0) {
      addMessage("bot", GREETING);
    }
  }

  function closeChat() {
    isOpen = false;
    win.classList.remove("cb-open");
    toggle.setAttribute("aria-label", "Open chat");
    toggle.innerHTML = chatIcon;
  }

  toggle.addEventListener("click", () => isOpen ? closeChat() : openChat());
  document.getElementById("nodecb-close").addEventListener("click", closeChat);

  // ── Send message ─────────────────────────────────────────────────────────
  async function sendMessage() {
    const text = inputEl.value.trim();
    if (!text) return;

    inputEl.value = "";
    inputEl.style.height = "auto";
    sendBtn.disabled = true;

    addMessage("user", text);
    history.push({ role: "user", content: text });

    showTyping();

    try {
      const res = await fetch(`${SERVER}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });

      const data = await res.json();
      removeTyping();

      if (data.reply) {
        addMessage("bot", data.reply);
        history.push({ role: "assistant", content: data.reply });
        // Cap history to last 20 turns to avoid token bloat
        if (history.length > 20) history = history.slice(-20);
      } else {
        addMessage("bot", data.error || "Something went wrong. Please try again.");
      }
    } catch (err) {
      removeTyping();
      addMessage("bot", "Connection error. Please check your internet and try again.");
    }

    sendBtn.disabled = false;
    inputEl.focus();
  }

  sendBtn.addEventListener("click", sendMessage);

  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  // Auto-resize textarea
  inputEl.addEventListener("input", () => {
    inputEl.style.height = "auto";
    inputEl.style.height = Math.min(inputEl.scrollHeight, 100) + "px";
  });

})();
