// Shared by the app and the two pre-rendered user guides.
function legalItems(english) {
  const home = "https://www.brothforge.com/" + (english ? "en/" : "");
  const contact = english ? "Contact the Keeper" : "联系店长";
  const terms = english ? "Terms of Service" : "服务条款";
  const privacy = english ? "Privacy Policy" : "隐私政策";
  const refund = english ? "Refund Policy" : "退款政策";
  const ai = english ? "Includes AI-generated or AI-assisted content" : "含 AI 生成/辅助内容";
  const items = [
    ["copyright", "© Brothforge", "©", english ? "Copyright and Use · © Brothforge" : "版权与使用说明 · © Brothforge"],
    ["", ai, "AI", ai],
    ["terms", terms, english ? "Terms" : "条款", terms],
    ["privacy", privacy, english ? "Privacy" : "隐私", privacy],
    ["refund", refund, english ? "Refunds" : "退款", refund],
    ["contact", contact, english ? "Contact" : "联系", contact],
  ];
  return items.map(([path, title, short, label]) => ({ href: path && home + path, title, short, label }));
}

export function aboutLegalMarkup(english = false) {
  const [credit, notice, ...policies] = legalItems(english);
  const link = ({ href, label, title }) =>
    `<a href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${label}">${title}</a>`;
  return `<div class="about-legal">
    ${link(credit)}
    <span role="note" tabindex="0">${notice.title}</span>
    <div class="about-policies">${policies.map(link).join("")}</div>
  </div>`;
}

export function legalMarkup(english = false) {
  const links = legalItems(english).map(({ href, title, short, label }) => {
    const tag = href ? "a" : "span";
    const props = href ? `target="_top" href="${href}"` : 'role="note" tabindex="0"';
    return `<${tag} class="legal-item" ${props} title="${title}" aria-label="${label}"><span class="legal-full">${title}</span><span class="legal-short" aria-hidden="true">${short}</span><span class="legal-tip" aria-hidden="true">${title}</span></${tag}>`;
  });
  return `<footer class="site-legal" data-bfv-footer aria-label="${english ? "Copyright, AI, terms, privacy, refunds and contact" : "版权、AI、服务条款、隐私政策、退款政策与联系"}">${links.join('<span class="legal-dot" aria-hidden="true">|</span>')}</footer>`;
}
