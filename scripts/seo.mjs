import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { legalMarkup } from "../site-legal.js";
import { fileURLToPath } from "node:url";

export const SEO_PUBLIC_FILES = ["about/index.html", "en/index.html", "en/app/index.html", "manifest.en.webmanifest", "seo.css", "robots.txt", "sitemap.xml", "examples/interview-prep.json", "examples/interview-prep.md", "examples/interview-prep.en.json", "examples/interview-prep.en.md"];
const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const verificationNames = Object.freeze({ google: "google-site-verification", bing: "msvalidate.01", baidu: "baidu-site-verification" });
/** These are public ownership tokens, never API credentials or session data. */
export function verificationMetadata(verification) {
  if (verification === undefined) return "";
  if (!verification || typeof verification !== "object" || Array.isArray(verification) || ![Object.prototype, null].includes(Object.getPrototypeOf(verification))) throw new Error("SEO verification must be a public-token object");
  for (const key of Object.keys(verification)) {
    if (!Object.hasOwn(verificationNames, key)) throw new Error("Unsupported SEO verification provider");
    if (typeof verification[key] !== "string" || !/^[A-Za-z0-9_-]{1,256}$/.test(verification[key])) throw new Error("Invalid public SEO verification token");
  }
  return Object.entries(verificationNames)
    .filter(([provider]) => Object.hasOwn(verification, provider))
    .map(([provider, name]) => `<meta name="${name}" content="${escape(verification[provider])}">`)
    .join("");
}
export function productionUrl(value) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) throw new Error("SEO site URL must be a public HTTPS directory without credentials, query or fragment");
  if (!url.pathname.endsWith("/")) url.pathname += "/";
  return url;
}
const copy = {
  zh: {
    lang: "zh-CN", locale: "zh_CN", title: "下一场 · NextRound 使用说明｜面试训练与资料备份",
    description: "下一场是骨汤造物所的本地面试训练工具。整理岗位和题库，导入外部 AI 对话，计时练习、录音和复盘。档案保存在当前浏览器，支持完整备份。",
    guideDescription: "通过虚构示例学习怎样导入面试资料、计时练习、回听录音和导出备份。了解下一场在本机保存哪些记录、如何配合外部 AI 使用。",
    publisher: "骨汤造物所", market: "发条市集中的下一场",
    action: "打开 NextRound", eyebrow: "下一场 · NextRound", heading: "让面试准备留下可以反复练习的资产。",
    intro: "NextRound 是本地优先、离线可用的个人面试训练与备考工作区，适用于企业求职、公务员及事业单位招录。应用和说明页均提供简体中文和英文，默认跟随浏览器语言，您也可以手动切换。",
    featuresTitle: "当前可以做什么", features: ["整理岗位和招录单位、题目、答案、自我介绍及内容卡片。", "按天堂、人间、地狱难度抽题，计时练习、本地录音，并保存手动自评与复盘。", "关联面试现场问题与准备资料，追溯反馈并按透明规则比较岗位。", "预览统一 JSON 后再导入，保留重复/冲突边界；完整备份包含录音与附件。"],
    workflowTitle: "AI 与应用如何配合", workflow: ["下载训练协议，在您选择的外部 AI 工具中完成首轮训练。", "让 AI 使用整理模板输出结构化 JSON；核对内容，并移除不希望提供的个人信息。", "回到 NextRound 预览导入，再进行本地复练、编辑和记录。"],
    privacyTitle: "数据留在哪里", privacy: "业务记录保存在当前浏览器来源的 IndexedDB。应用没有账号、云同步、内置模型调用、统计埋点或自动上传业务记录。向外部 AI 提供材料是用户主动操作，适用该服务的规则。", risk: "清除浏览器站点数据、使用隐私窗口或更换设备可能让您无法继续访问原记录。完整 JSON 备份未加密，请妥善保管并定期导出。",
    exampleTitle: "先用虚构示例试一遍", example: "示例包含三道完全虚构题，覆盖天堂、人间、地狱，不需要提供真实简历。下载后在应用的 JSON 导入入口预览确认，再进入训练室。", download: "下载虚构 JSON 示例", guide: "阅读示例说明", protocol: "下载 AI 训练协议", template: "下载 AI 整理模板",
    limitsTitle: "当前边界", limits: "当前没有独立的熟练度算法或间隔重复系统；自评由用户填写。Ritual 入口仍在建设中。真实手机传感器、真实麦克风与操作系统安装仍需对应环境验证。", license: "代码采用 MIT；插画、BGM 和品牌素材按独立条款随本项目分发。", licensing: "查看素材条款", version: "应用版本"
  },
  en: {
    lang: "en", locale: "en_US", title: "NextRound guide | Interview practice and backups",
    description: "NextRound is Brothforge’s local interview practice tool. Organize questions, rehearse with a timer, record answers and back up your files.",
    guideDescription: "Try NextRound with a fictional interview. Learn how to import notes from an external AI tool, practice, record answers and back up your local data.",
    publisher: "Brothforge", market: "NextRound at Stall &amp; Sprocket",
    action: "Open NextRound", eyebrow: "NextRound", heading: "Keep interview preparation ready for the next rehearsal.",
    intro: "NextRound is a local-first, offline-capable workspace for personal interview preparation, including company applications and public-sector recruitment. Both the app and guide are available in English and Simplified Chinese.",
    featuresTitle: "What is available", features: ["Organize roles, organizations, questions, answers, introductions and reusable content cards.", "Practice questions at Heaven, Earth and Hell difficulty, use timers and local recordings, and save manual self-ratings and reviews.", "Connect actual interview questions with preparation records, trace feedback and compare opportunities using transparent rules.", "Preview unified JSON before import and preserve duplicate/conflict boundaries. Full backups include recordings and attachments."],
    workflowTitle: "How AI and the app work together", workflow: ["Download the training protocol and practice in an external AI tool of your choice.", "Ask that tool to produce structured JSON with the organization template. Review the content and remove information you do not want to share.", "Preview and confirm the import in NextRound, then rehearse, edit and review locally."],
    privacyTitle: "Where your data stays", privacy: "Business records are stored in IndexedDB for the current browser origin. The app has no account, cloud sync, built-in model API, analytics or automatic upload of business records. Sharing materials with an external AI is your own action and is subject to that service's rules.", risk: "Clearing site data, using private browsing or changing devices can remove access to your records. Full JSON backups are not encrypted: keep them secure and export them regularly.",
    exampleTitle: "Try a fictional example first", example: "The example contains three entirely fictional questions at Heaven, Earth and Hell difficulty. No real resume is required. Download it, preview and confirm it in the app's JSON import flow, then open the training room.", download: "Download fictional JSON", guide: "Read the example guide", protocol: "AI training protocol (Chinese original)", template: "AI organization template (Chinese original)",
    limitsTitle: "Current boundaries", limits: "There is no independent mastery algorithm or spaced repetition system; self-ratings are entered manually. Ritual is still under construction. Real phone sensors, real microphones and OS installation require checks in their target environments.", license: "Code is MIT-licensed. Illustrations, BGM and branding use separate project-scoped asset terms.", licensing: "Read the asset terms", version: "Application version"
  }
};
const englishTitle = "NextRound | Interview practice and review · Brothforge";
const appTitle = "下一场 · NextRound｜本地面试训练与复盘 · 骨汤造物所";
function jsonLd(record) {
  const json = JSON.stringify({ "@context": "https://schema.org", ...record }).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${json}</script>`;
}
function metadata(site, route, language, version) {
  const c = copy[language], canonical = new URL(route, site).href;
  const guide = route === "about/" || route === "en/";
  const zh = new URL(guide ? "about/" : "./",site).href;
  const en = new URL(guide ? "en/" : "en/app/",site).href;
  const alternatives = `<link rel="alternate" hreflang="zh-CN" href="${zh}"><link rel="alternate" hreflang="en" href="${en}"><link rel="alternate" hreflang="x-default" href="${zh}">`;
  const publisher = {
    "@type": "Organization", "@id": "https://www.brothforge.com/#organization",
    name: "骨汤造物所", alternateName: "Brothforge", url: "https://www.brothforge.com/",
  };
  const app = {
    "@type": "SoftwareApplication", "@id": site.href + "#app", name: "NextRound", alternateName: "下一场",
    url: site.href, applicationCategory: "BusinessApplication", operatingSystem: "Web browser",
    softwareVersion: version, description: c.description, inLanguage: ["zh-CN","en"], isAccessibleForFree: true, publisher,
  };
  const title = guide ? c.title : language === "en" ? englishTitle : appTitle;
  const description = guide ? c.guideDescription : c.description;
  const website = { "@id": site.href + "#website" };
  const page = {
    ...(route ? { "@type": guide ? "AboutPage" : "WebPage", "@id": canonical + "#page", name: title, isPartOf: website }
      : { "@type": "WebSite", ...website, name: "NextRound", alternateName: "下一场" }),
    url: canonical, description, inLanguage: c.lang, publisher: { "@id": publisher["@id"] }, about: { "@id": app["@id"] },
  };
  return `<link rel="canonical" href="${escape(canonical)}">${alternatives}<meta name="robots" content="index,follow,max-image-preview:large"><meta property="og:type" content="website"><meta property="og:site_name" content="NextRound"><meta property="og:locale" content="${c.locale}"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${escape(canonical)}"><meta property="og:image" content="${new URL("assets/icon-512.png", site).href}"><meta name="twitter:card" content="summary">${jsonLd(app)}${jsonLd(page)}`;
}
function introPage(site, language, version) {
  const c = copy[language], route = language === "zh" ? "about/" : "en/";
  const sample = language === "en" ? "interview-prep.en" : "interview-prep";
  return `<!doctype html><html lang="${c.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${escape(c.title)}</title><meta name="description" content="${escape(c.guideDescription)}"><link rel="icon" href="../assets/icon.svg"><script data-guide src="../language-route.js"></script><link rel="stylesheet" href="../corner-ui.css"><link rel="stylesheet" href="../seo.css"><link rel="stylesheet" href="../bf-visitor.css"><script src="../bf-visitor.js" defer></script><script src="../guide-controls.js" defer></script>${metadata(site, route, language, version)}</head><body><header><a class="brand" href="${language === "en" ? "./app/" : "../"}">NextRound</a><nav aria-label="Language"><a href="../about/" lang="zh-CN" hreflang="zh-CN">中文</a><a href="../en/" lang="en" hreflang="en">English</a></nav><div class="guide-visitor"></div></header><main><h1>${c.heading}</h1><p class="lead">${c.intro}</p><p><a class="open" href="${language === "en" ? "./app/" : "../"}">${c.action}<span aria-hidden="true"> →</span></a></p><section><h2>${c.featuresTitle}</h2><ul>${c.features.map(text => `<li>${text}</li>`).join("")}</ul></section><section><h2>${c.workflowTitle}</h2><ol>${c.workflow.map(text => `<li>${text}</li>`).join("")}</ol><p><a href="../assets/通用AI面试训练协议_公开版_V1.0.md" download>${c.protocol}</a> · <a href="../assets/NextRound_AI整理与一键导入通用模板_V1.5.md" download>${c.template}</a></p></section><section><h2>${c.exampleTitle}</h2><p>${c.example}</p><p><a href="../examples/${sample}.json" download>${c.download}</a> · <a href="../examples/${sample}.md">${c.guide}</a></p></section><section><h2>${c.privacyTitle}</h2><p>${c.privacy}</p><p>${c.risk}</p></section><section><h2>${c.limitsTitle}</h2><p>${c.limits}</p><p>${c.license} <a href="../ASSET-LICENSE.md">${c.licensing}</a></p></section><p class="version">${c.version} ${escape(version)} · <a href="https://www.brothforge.com/${language === "en" ? "en/" : ""}">${c.publisher}</a> · <a href="https://chora.brothforge.com/market?lang=${c.lang}#next">${c.market}</a> · <a href="../LICENSE">MIT</a></p></main>${legalMarkup(language === "en")}</body></html>\n`;
}
function englishApp(index,site,version) {
  // Both documents load the same modules, assets, storage, and service worker.
  return index.replace(/<!-- nextround:seo:start -->[\s\S]*?<!-- nextround:seo:end -->/,
      () => `<!-- nextround:seo:start -->\n    ${metadata(site,"en/app/","en",version)}\n    <!-- nextround:seo:end -->`)
    .replace('<html lang="zh-CN"', '<html lang="en"')
    .replace(/<title>[^<]*<\/title>/, `<title>${escape(englishTitle)}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${escape(copy.en.description)}">`)
    .replace(/<footer class="site-legal"[\s\S]*?<\/footer>/, () => legalMarkup(true))
    .replace('aria-label="下一场加载"', 'aria-label="Loading NextRound"')
    .replace('aria-label="首屏准备进度"', 'aria-label="Loading progress"')
    .replace('下一场 · NextRound</h1>', 'NextRound</h1>')
    .replace('正在打开下一场','Opening NextRound')
    .replace('准备 · 训练 · 记录 · 复盘','Prepare · Practice · Record · Review')
    .replace('重新打开</button','Reopen</button')
    .replace('先进入</button','Enter now</button')
    .replace(/请启用 JavaScript [^\n]+/, 'Enable JavaScript to open your records in this browser.<br><a href="./en/">English guide</a> · <a href="./about/" lang="zh-CN">中文指南</a> · <a href="https://www.brothforge.com/en/">Brothforge</a>')
    .replace('href="./manifest.webmanifest"', 'href="./manifest.en.webmanifest"')
    .replace(/(src|href)="\.\//g,'$1="../../');
}
export async function seoArtifacts(directory) {
  const config = JSON.parse(await readFile(path.join(directory, "seo.config.json"), "utf8"));
  const site = productionUrl(process.env.NEXTROUND_SITE_URL || config.siteUrl);
  if (config.searchAccess !== "allow" || !["disallow", "allow"].includes(config.trainingAccess)) throw new Error("Unsupported crawler policy");
  const verification = verificationMetadata(config.verification);
  const { version } = JSON.parse(await readFile(path.join(directory, "package.json"), "utf8"));
  const files = new Map();
  files.set("seo.config.json", Buffer.from(JSON.stringify({ ...config, siteUrl: site.href }, null, 2) + "\n"));
  let index = await readFile(path.join(directory, "index.html"), "utf8");
  index = index.replace(/\s*<!-- nextround:seo:start -->[\s\S]*?<!-- nextround:seo:end -->\s*/g, "\n");
  index = index.replace(/<title>[^<]*<\/title>/, `<title>${escape(appTitle)}</title>`);
  index = index.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/, `<meta name="description" content="${escape(copy.zh.description)}">`);
  index = index.replace("</head>", `    <!-- nextround:seo:start -->\n    ${metadata(site, "", "zh", version)}${verification}\n    <!-- nextround:seo:end -->\n  </head>`);
  files.set("index.html", Buffer.from(index));
  files.set("en/app/index.html", Buffer.from(englishApp(index,site,version)));
  files.set("about/index.html", Buffer.from(introPage(site, "zh", version)));
  files.set("en/index.html", Buffer.from(introPage(site, "en", version)));
  const denied = config.trainingAccess === "disallow" ? ["GPTBot", "ClaudeBot", "Google-Extended", "CCBot"].map(bot => `User-agent: ${bot}\nDisallow: /\n`).join("\n") : "";
  files.set("robots.txt", Buffer.from(`# Search and AI retrieval allowed; training preferences are separate.\n${denied}\nUser-agent: *\nAllow: /\n\nSitemap: ${new URL("sitemap.xml", site).href}\n`));
  const alternatives = `<xhtml:link rel="alternate" hreflang="zh-CN" href="${new URL("about/", site).href}"/><xhtml:link rel="alternate" hreflang="en" href="${new URL("en/", site).href}"/><xhtml:link rel="alternate" hreflang="x-default" href="${new URL("about/", site).href}"/>`;
  const appLinks = `<xhtml:link rel="alternate" hreflang="zh-CN" href="${site.href}"/><xhtml:link rel="alternate" hreflang="en" href="${new URL("en/app/",site).href}"/><xhtml:link rel="alternate" hreflang="x-default" href="${site.href}"/>`;
  files.set("sitemap.xml", Buffer.from(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${["", "en/app/", "about/", "en/"].map(route => `<url><loc>${new URL(route, site).href}</loc>${!route || route==="en/app/" ? appLinks : alternatives}</url>`).join("")}</urlset>\n`));
  return files;
}
export async function syncSeo(directory) {
  const files = await seoArtifacts(directory);
  for (const [relative, bytes] of files) { const destination = path.join(directory, relative); await mkdir(path.dirname(destination), { recursive: true }); await writeFile(destination, bytes); }
  return files;
}
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = await syncSeo(root);
  console.log(JSON.stringify({ generated: [...files.keys()], siteUrl: productionUrl(process.env.NEXTROUND_SITE_URL || JSON.parse(await readFile(path.join(root, "seo.config.json"), "utf8")).siteUrl).href }));
}
