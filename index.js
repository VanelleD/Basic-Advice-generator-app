const adviceBtn = document.querySelector(".advice-btn");
const adviceId = document.querySelector(".advice-id");
const adviceText = document.querySelector(".advice-text");
const adviceStatus = document.querySelector(".advice-status");
const installBtn = document.querySelector(".install-btn");
const installHint = document.querySelector(".install-hint");

// ---------- Advice ----------

// Advice seen online is kept here so the app still has something to show offline.
const STORE_KEY = "advice-history";
const STORE_MAX = 50;

const loadHistory = () => {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || [];
  } catch {
    return [];
  }
};

const remember = (slip) => {
  const history = loadHistory().filter((s) => s.id !== slip.id);
  history.unshift(slip);
  localStorage.setItem(STORE_KEY, JSON.stringify(history.slice(0, STORE_MAX)));
};

let currentId = null;

const show = (slip) => {
  currentId = slip.id;
  adviceId.textContent = `#${slip.id}`;
  adviceText.textContent = `“${slip.advice}”`;
};

const setStatus = (message) => {
  adviceStatus.textContent = message || "";
  adviceStatus.hidden = !message;
};

const requestSlip = async () => {
  // The API caches its answer for ~2 seconds; the timestamp and no-store skip that.
  const res = await fetch(`https://api.adviceslip.com/advice?t=${Date.now()}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { slip } = await res.json();
  return slip;
};

const showSavedAdvice = () => {
  const others = loadHistory().filter((s) => s.id !== currentId);
  if (others.length === 0) {
    setStatus("You're offline and no advice is saved yet. Connect once to stock up.");
    return;
  }
  show(others[Math.floor(Math.random() * others.length)]);
  setStatus("Offline: showing advice you've seen before.");
};

const fetchAdvice = async () => {
  if (adviceBtn.disabled) return;
  adviceBtn.disabled = true;
  adviceBtn.classList.add("is-rolling");

  try {
    let slip = await requestSlip();
    // Avoid showing the same advice twice in a row.
    if (slip.id === currentId) slip = await requestSlip();
    show(slip);
    remember(slip);
    setStatus("");
  } catch {
    showSavedAdvice();
  } finally {
    adviceBtn.disabled = false;
    adviceBtn.classList.remove("is-rolling");
  }
};

adviceBtn.addEventListener("click", fetchAdvice);
fetchAdvice();

// ---------- Install (PWA) ----------

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

const isInstalled =
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;

// Chrome, Edge, Samsung Internet, Android: show our own Install button.
let installPrompt = null;

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  installBtn.hidden = false;
});

installBtn.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installBtn.hidden = true;
});

window.addEventListener("appinstalled", () => {
  installBtn.hidden = true;
  installHint.hidden = true;
});

// iPhone/iPad Safari has no install prompt, so explain the Share menu instead.
const isIOS =
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

if (isIOS && !isInstalled) installHint.hidden = false;
