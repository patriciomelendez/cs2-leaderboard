(function () {
  "use strict";

  const LEADERBOARD_POLL_MS = 4000;

  // ---------- Tabs ----------
  const tabBtns = document.querySelectorAll(".tab-btn");
  const panels = {
    register: document.getElementById("panel-register"),
    leaderboard: document.getElementById("panel-leaderboard"),
  };

  function activateTab(name) {
    tabBtns.forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
    Object.entries(panels).forEach(([key, el]) => el.classList.toggle("active", key === name));
    if (name === "leaderboard") {
      loadLeaderboard();
      startPolling();
    } else {
      stopPolling();
    }
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => activateTab(btn.dataset.tab));
  });

  // ---------- API helper ----------
  // Apps Script Web Apps don't handle CORS preflight (OPTIONS), so POST bodies
  // are sent as text/plain to keep the request a CORS "simple request".
  async function apiGet(params) {
    const url = new URL(APPS_SCRIPT_URL);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = await fetch(url.toString(), { method: "GET" });
    return res.json();
  }

  async function apiPost(payload) {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    });
    return res.json();
  }

  // ---------- Register flow ----------
  const stepForm = document.getElementById("step-form");
  const stepScore = document.getElementById("step-score");
  const registerForm = document.getElementById("register-form");
  const scoreForm = document.getElementById("score-form");
  const formStatus = document.getElementById("form-status");
  const scoreStatus = document.getElementById("score-status");
  const scorePlayerName = document.getElementById("score-player-name");
  const btnCancelScore = document.getElementById("btn-cancel-score");

  let currentPlayer = null; // { id, fullName }

  function setStatus(el, msg, type) {
    el.textContent = msg || "";
    el.className = "status-msg" + (type ? " " + type : "");
  }

  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = registerForm.querySelector("button[type=submit]");
    submitBtn.disabled = true;
    setStatus(formStatus, "Saving…", "");

    const payload = {
      action: "register",
      fullName: registerForm.fullName.value.trim(),
      email: registerForm.email.value.trim(),
      phone: registerForm.phone.value.trim(),
      telegram: registerForm.telegram.value.trim(),
    };

    try {
      if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL.includes("PASTE_YOUR")) {
        throw new Error("Set APPS_SCRIPT_URL in config.js first");
      }
      const res = await apiPost(payload);
      if (!res.ok) throw new Error(res.error || "Could not register player");

      currentPlayer = { id: res.id, fullName: payload.fullName };
      scorePlayerName.textContent = payload.fullName;
      setStatus(formStatus, "", "");
      registerForm.reset();
      stepForm.style.display = "none";
      stepScore.style.display = "block";
      document.getElementById("score").focus();
    } catch (err) {
      setStatus(formStatus, err.message, "error");
    } finally {
      submitBtn.disabled = false;
    }
  });

  scoreForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = scoreForm.querySelector("button[type=submit]");
    submitBtn.disabled = true;
    setStatus(scoreStatus, "Saving…", "");

    try {
      const res = await apiPost({
        action: "updateScore",
        id: currentPlayer.id,
        score: Number(scoreForm.score.value),
      });
      if (!res.ok) throw new Error(res.error || "Could not save score");

      backToForm();
    } catch (err) {
      setStatus(scoreStatus, err.message, "error");
    } finally {
      submitBtn.disabled = false;
    }
  });

  btnCancelScore.addEventListener("click", backToForm);

  function backToForm() {
    currentPlayer = null;
    scoreForm.reset();
    setStatus(scoreStatus, "", "");
    setStatus(formStatus, "", "");
    stepScore.style.display = "none";
    stepForm.style.display = "block";
  }

  // ---------- Leaderboard ----------
  const lbList = document.getElementById("lb-list");
  let pollTimer = null;

  function renderLeaderboard(rows) {
    if (!rows || rows.length === 0) {
      lbList.innerHTML = '<div class="lb-empty">No scores yet — be the first!</div>';
      return;
    }
    lbList.innerHTML = rows
      .map((row, i) => {
        const rank = i + 1;
        return `
          <div class="lb-row rank-${rank}">
            <div class="lb-rank">${rank}</div>
            <div class="lb-name">${escapeHtml(row.fullName)}</div>
            <div class="lb-score">${row.score}</div>
          </div>`;
      })
      .join("");
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  async function loadLeaderboard() {
    try {
      if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL.includes("PASTE_YOUR")) return;
      const res = await apiGet({ action: "leaderboard" });
      if (res.ok) renderLeaderboard(res.leaderboard);
    } catch (err) {
      // Silent fail on a display screen — keep showing the last known board.
      console.error("Leaderboard fetch failed:", err);
    }
  }

  function startPolling() {
    stopPolling();
    pollTimer = setInterval(loadLeaderboard, LEADERBOARD_POLL_MS);
  }

  function stopPolling() {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = null;
  }

  // Deep link: index.html#leaderboard opens straight to the display tab (kiosk screen),
  // hiding the tab bar so the board uses the full 1080x1920 canvas edge-to-edge.
  // This runs last so every const/function above (lbList, loadLeaderboard, etc.)
  // is already initialized before activateTab() can reach for them.
  if (window.location.hash === "#leaderboard") {
    document.body.classList.add("kiosk");
    activateTab("leaderboard");
  }
})();
