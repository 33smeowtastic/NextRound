// Runs before the loading screen. The URL selects a document, never a stored preference.
(() => {
  const root = document.documentElement;
  const storageKey = "nextround:language";
  const url = new URL(location.href);
  const base = new URL("./", document.currentScript.src);
  const language = value => /^zh(?:[-_]|$)/i.test(value) ? "zh-CN" : /^en(?:[-_]|$)/i.test(value) ? "en" : undefined;
  const requested = language(url.searchParams.get("lang"));
  let saved;
  try { saved = language(localStorage.getItem(storageKey)); } catch {}
  const first = [...(navigator.languages || []), navigator.language].map(language).find(Boolean);
  const missing = document.currentScript.hasAttribute("data-missing");
  const guide = document.currentScript.hasAttribute("data-guide");
  const current = root.lang;
  const route = current === "en" || (missing && /^\/en\//.test(url.pathname)) ? "en" : undefined;
  const preferred = requested || route || saved || first || "zh-CN";
  const page = lang => {
    const target = missing ? new URL(url) :
      new URL(guide ? (lang === "en" ? "en/" : "about/") : (lang === "en" ? "en/app/" : "./"),base);
    target.search = location.search;
    target.hash = location.hash;
    return target;
  };
  if (missing) root.lang = preferred;
  else if (preferred !== current) {
    const target = page(preferred);
    if (target.href !== url.href) {
      root.dataset.redirecting = "true";
      location.replace(target);
    }
  }
  window.nextRoundLanguage = {
    switchLanguage() {
      const next = root.lang === "en" ? "zh-CN" : "en";
      const event = new Event("nextround:beforelanguagechange", {cancelable:true});
      if (!window.dispatchEvent(event)) return;
      const target = page(next);
      let stored = false;
      try {
        localStorage.setItem(storageKey, next);
        stored = localStorage.getItem(storageKey) === next;
      } catch {}
      if (stored && !missing) target.searchParams.delete("lang");
      else target.searchParams.set("lang",next);
      location.replace(target);
    }
  };
})();
