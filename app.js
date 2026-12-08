const $ = (selector) => document.querySelector(selector);

const els = {
  id: $("#advice-id"),
  quote: $(".quote"),
  text: $("#advice-text"),
  status: $("#status"),
  roll: $("#roll"),
  favToggle: $("#fav-toggle"),
  copy: $("#copy"),
  share: $("#share"),
  favoritesBtn: $("#favorites-btn"),
  favCount: $("#fav-count"),
  sheet: $("#favorites"),
  sheetClose: $("#favorites-close"),
  favList: $("#fav-list"),
  favEmpty: $("#fav-empty"),
  themeBtn: $("#theme-btn"),
  themeColor: $('meta[name="theme-color"]'),
  install: $("#install-btn"),
  iosHint: $("#ios-hint"),
  toast: $("#toast"),
};

// ---------- Storage ----------

const store = {
  get(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value ?? fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage full or blocked: the app still works, it just won't remember */
    }
  },
};

const HISTORY_KEY = "advice-history"; // advice seen online, for offline use
const FAVORITES_KEY = "advice-favorites";
const HISTORY_MAX = 50;

// ---------- Toast ----------

let toastTimer;
const toast = (message) => {
  els.toast.textContent = message;
  els.toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove("is-visible"), 2200);
};

// ---------- Showing advice ----------

let current = null;

const show = (slip) => {
  current = slip;
  els.id.textContent = `No. ${slip.id}`;
  els.text.textContent = slip.advice;

  // Restart the fade-in animation.
  els.quote.classList.remove("is-in");
  void els.quote.offsetWidth;
  els.quote.classList.add("is-in");

  els.favToggle.disabled = false;
  els.copy.disabled = false;
  els.share.disabled = false;
  updateFavToggle();
};

const setStatus = (message) => {
  els.status.textContent = message || "";
  els.status.hidden = !message;
};

const remember = (slip) => {
  const history = store.get(HISTORY_KEY, []).filter((s) => s.id !== slip.id);
  history.unshift(slip);
  store.set(HISTORY_KEY, history.slice(0, HISTORY_MAX));
};

const requestSlip = async () => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    // The API repeats its last answer for ~2 seconds; a unique URL avoids that.
    const res = await fetch(`https://api.adviceslip.com/advice?t=${Date.now()}`, {
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { slip } = await res.json();
    return { id: slip.id, advice: slip.advice };
  } finally {
    clearTimeout(timer);
  }
};

const showSavedAdvice = () => {
  const pool = [...store.get(HISTORY_KEY, []), ...store.get(FAVORITES_KEY, [])].filter(
    (s) => s.id !== current?.id
  );
  if (pool.length === 0) {
    if (!current) els.text.textContent = "Can't reach the advice server right now.";
    setStatus("You're offline. Connect once and advice will be saved for later.");
    return;
  }
  show(pool[Math.floor(Math.random() * pool.length)]);
  setStatus("Offline — showing advice you've seen before.");
};

const roll = async () => {
  if (els.roll.disabled) return;
  els.roll.disabled = true;
  els.roll.classList.add("is-rolling");

  try {
    let slip = await requestSlip();
    if (slip.id === current?.id) slip = await requestSlip();
    show(slip);
    remember(slip);
    setStatus("");
  } catch {
    showSavedAdvice();
  } finally {
    els.roll.disabled = false;
    els.roll.classList.remove("is-rolling");
  }
};

els.roll.addEventListener("click", roll);

// Space or N anywhere on the page rolls the dice.
document.addEventListener("keydown", (event) => {
  if (els.sheet.open || event.metaKey || event.ctrlKey || event.altKey) return;
  const onControl = event.target.closest("button, a, input, textarea, select");
  if ((event.code === "Space" && !onControl) || event.key.toLowerCase() === "n") {
    event.preventDefault();
    roll();
  }
});

// ---------- Favorites ----------

const getFavorites = () => store.get(FAVORITES_KEY, []);
const isFavorite = (id) => getFavorites().some((s) => s.id === id);

const updateFavToggle = () => {
  const saved = current ? isFavorite(current.id) : false;
  els.favToggle.setAttribute("aria-pressed", String(saved));
  els.favToggle.setAttribute("aria-label", saved ? "Remove from saved" : "Save this advice");
  els.favToggle.title = saved ? "Saved" : "Save";
};

const updateFavCount = () => {
  const count = getFavorites().length;
  els.favCount.textContent = count;
  els.favCount.hidden = count === 0;
  els.favoritesBtn.setAttribute("aria-label", `Saved advice (${count})`);
};

const renderFavorites = () => {
  const favorites = getFavorites();
  els.favList.replaceChildren();
  els.favEmpty.hidden = favorites.length > 0;

  for (const slip of favorites) {
    const item = document.createElement("li");
    item.className = "fav-item";

    const showBtn = document.createElement("button");
    showBtn.type = "button";
    showBtn.className = "fav-show";
    const quote = document.createElement("q");
    quote.textContent = slip.advice;
    const number = document.createElement("small");
    number.textContent = `No. ${slip.id}`;
    showBtn.append(quote, number);
    showBtn.addEventListener("click", () => {
      show(slip);
      setStatus("");
      els.sheet.close();
    });

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "icon-btn";
    removeBtn.setAttribute("aria-label", `Remove “${slip.advice}”`);
    removeBtn.title = "Remove";
    removeBtn.innerHTML = '<svg><use href="#i-close" /></svg>';
    removeBtn.addEventListener("click", () => {
      store.set(FAVORITES_KEY, getFavorites().filter((s) => s.id !== slip.id));
      renderFavorites();
      updateFavCount();
      updateFavToggle();
    });

    item.append(showBtn, removeBtn);
    els.favList.append(item);
  }
};

els.favToggle.addEventListener("click", () => {
  if (!current) return;
  const favorites = getFavorites();
  if (isFavorite(current.id)) {
    store.set(FAVORITES_KEY, favorites.filter((s) => s.id !== current.id));
    toast("Removed from saved");
  } else {
    store.set(FAVORITES_KEY, [current, ...favorites]);
    toast("Saved");
  }
  updateFavToggle();
  updateFavCount();
});

els.favoritesBtn.addEventListener("click", () => {
  renderFavorites();
  els.sheet.showModal();
});

els.sheetClose.addEventListener("click", () => els.sheet.close());

// Clicking the dimmed backdrop closes the sheet.
els.sheet.addEventListener("click", (event) => {
  if (event.target === els.sheet) els.sheet.close();
});

// ---------- Copy & share ----------

const shareText = () => `“${current.advice}” — Advice No. ${current.id}`;

els.copy.addEventListener("click", async () => {
  if (!current) return;
  try {
    await navigator.clipboard.writeText(shareText());
    toast("Copied to clipboard");
  } catch {
    toast("Couldn't copy — try selecting the text");
  }
});

if (navigator.share) {
  els.share.hidden = false;
  els.share.addEventListener("click", async () => {
    if (!current) return;
    try {
      await navigator.share({ title: "Advice", text: shareText(), url: location.href });
    } catch {
      /* the person closed the share menu */
    }
  });
}

// ---------- Theme ----------

const applyTheme = (theme) => {
  document.documentElement.dataset.theme = theme;
  els.themeColor.content = theme === "dark" ? "#16130F" : "#F4EEE3";
  const next = theme === "dark" ? "light" : "dark";
  els.themeBtn.setAttribute("aria-label", `Switch to ${next} mode`);
  els.themeBtn.title = `Switch to ${next} mode`;
};

applyTheme(document.documentElement.dataset.theme);

els.themeBtn.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try {
    localStorage.setItem("theme", next);
  } catch {}
});

// Follow the device setting until the person picks a theme themselves.
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (event) => {
  let saved = null;
  try {
    saved = localStorage.getItem("theme");
  } catch {}
  if (!saved) applyTheme(event.matches ? "dark" : "light");
});

// ---------- Install (PWA) ----------

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}

const isInstalled =
  window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

let installPrompt = null;

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  els.install.hidden = false;
});

els.install.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  els.install.hidden = true;
});

window.addEventListener("appinstalled", () => {
  els.install.hidden = true;
  els.iosHint.hidden = true;
  toast("Installed — find Advice with your apps");
});

// iPhone and iPad have no install prompt, so explain the Share menu instead.
const isIOS =
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
if (isIOS && !isInstalled) els.iosHint.hidden = false;

// ---------- Start ----------

updateFavCount();

// Show the last advice straight away, then roll a fresh one.
const last = store.get(HISTORY_KEY, [])[0];
if (last) show(last);
roll();
