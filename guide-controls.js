(() => {
  const host = document.querySelector(".guide-visitor");
  if (!host || !window.BrothforgeVisitor || document.documentElement.dataset.redirecting) return;
  const english = document.documentElement.lang === "en";
  if (english && document.querySelector("script[data-missing]")) document.title = "Page not found · NextRound";
  // A Chinese guide reached with an explicit URL can run on an English
  // browser that cannot save preferences. Its open/brand links must agree.
  const isMissing = document.querySelector("script[data-missing]");
  const requested = new URL(location.href).searchParams.has("lang");
  for (const link of document.querySelectorAll("a.brand, a.open")) {
    if (isMissing && link.matches(".brand") && english) link.href = "/en/app/";
    if (!english && (requested || isMissing)) {
      const target = new URL(link.href);
      target.searchParams.set("lang","zh-CN");
      link.href = target.href;
    }
  }
  const language = host.parentElement.querySelector(english ? '[hreflang="zh-CN"]' : '[hreflang="en"]');
  const tools = window.BrothforgeVisitor.mount(host, {
    dark: false,
    lang: () => document.documentElement.lang,
    rows: [{ id:"language", type:"action", label:["语言","Language"], run: () => {
      if (window.nextRoundLanguage) window.nextRoundLanguage.switchLanguage();
      else language?.click();
    } }],
  });
  if (tools) host.parentElement.classList.add("has-visitor");
})();
