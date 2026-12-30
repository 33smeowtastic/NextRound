import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { seoArtifacts, productionUrl, verificationMetadata } from "../scripts/seo.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("the app and both guides link the same Brothforge publisher and distinguish the app language from the page language", async () => {
  const files = await seoArtifacts(root);
  const home = JSON.parse(files.get("seo.config.json")).siteUrl;
  for (const [path, lang] of [["", "zh-CN"], ["about/", "zh-CN"], ["en/", "en"], ["en/app/", "en"]]) {
    const html = files.get(path + "index.html").toString();
    const records = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
    assert.equal(records.length, 2);
    const [app, page] = records;
    assert.equal(app["@id"], home + "#app");
    assert.deepEqual(app.inLanguage, ["zh-CN","en"]);
    assert.equal(app.publisher["@id"], "https://www.brothforge.com/#organization");
    assert.equal(app.publisher.name, "骨汤造物所");
    assert.equal(app.publisher.alternateName, "Brothforge");
    assert.equal(page.publisher["@id"], app.publisher["@id"]);
    assert.equal(page["@type"], path === "en/app/" ? "WebPage" : path ? "AboutPage" : "WebSite");
    assert.equal(page.url, home + path);
    assert.equal(page.inLanguage, lang);
    assert.equal(page.about["@id"], app["@id"]);
    assert.equal(path ? page.isPartOf["@id"] : page["@id"], home + "#website");
    assert.match(html, /<h1[ >]/);
    assert.ok(html.includes('href="https://www.brothforge.com/'+(lang === "en" ? "en/" : "")+'"'));
    const footer = html.match(/<footer[\s\S]*?<\/footer>/)[0];
    const links = [...footer.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(links,["copyright","terms","privacy","refund","contact"].map(p=>"https://www.brothforge.com/"+(lang==="en"?"en/":"")+p));
    assert.match(footer, /data-bfv-footer/);
    const labels = lang === "en"
      ? ["Terms of Service", "Terms", "Privacy Policy", "Privacy", "Refund Policy", "Refunds"]
      : ["服务条款", "条款", "隐私政策", "隐私", "退款政策", "退款"];
    for (const label of labels) assert.ok(footer.includes(">" + label + "<"));
    assert.ok(footer.includes(lang==="en"?"Contact the Keeper":"联系店长"));
    assert.ok(footer.includes('© Brothforge'));
    if (path === "en/" || path === "about/") assert.ok(html.includes('href="https://chora.brothforge.com/market?lang='+lang+'#next"'));
  }
});

test("SEO artifacts expose matching, static bilingual descriptions with optional local controls and real application facts", async () => {
  const files = await seoArtifacts(root);
  for (const [relative, language] of [["about/index.html", "zh-CN"], ["en/index.html", "en"]]) {
    const html = files.get(relative).toString();
    assert.ok(html.includes(`lang="${language}"`));
    assert.ok(html.includes('<link rel="canonical"'));
    for (const lang of ["zh-CN", "en", "x-default"]) assert.ok(html.includes(`hreflang="${lang}"`));
    assert.ok(html.includes(language === "en" ? "examples/interview-prep.en.json" : "examples/interview-prep.json"));
    const enhancement = [...html.matchAll(/<script(?![^>]*type="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/gi)];
    assert.deepEqual(enhancement.map(([tag])=>tag),['<script data-guide src="../language-route.js"></script>',...["bf-visitor.js","guide-controls.js"].map(file=>`<script src="../${file}" defer></script>`)]);
    const staticHtml = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
    assert.ok(staticHtml.includes('<h1>') && staticHtml.includes('<a class="open" href="'+(language==="en"?"./app/":"../")+'">'));
    assert.ok(staticHtml.includes('href="../about/"') && staticHtml.includes('href="../en/"'));
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(schema["@type"], "SoftwareApplication");
    assert.equal(schema.softwareVersion, JSON.parse(await readFile(path.join(root, "package.json"))).version);
    assert.deepEqual(schema.inLanguage, ["zh-CN","en"]);
    assert.equal(schema.aggregateRating, undefined);
  }
});

test("search is allowed while explicitly chosen training bots are restricted", async () => {
  const files = await seoArtifacts(root), robots = files.get("robots.txt").toString();
  for (const bot of ["GPTBot", "ClaudeBot", "Google-Extended", "CCBot"]) assert.ok(robots.includes(`User-agent: ${bot}\nDisallow: /`));
  assert.ok(robots.includes("User-agent: *\nAllow: /"));
  for (const bot of ["OAI-SearchBot", "Claude-SearchBot", "Googlebot", "bingbot", "Baiduspider"]) assert.ok(!robots.includes(`User-agent: ${bot}\nDisallow: /`));
  const sitemap = files.get("sitemap.xml").toString();
  assert.equal((sitemap.match(/<loc>/g) || []).length, 4);
  assert.ok(sitemap.includes("/en/app/</loc>"));
  assert.ok(!sitemap.includes("#/"));
  assert.ok(!sitemap.includes("space=demo"));
});

test("SEO directory validation rejects insecure, credentialed and private development origins", () => {
  for (const value of ["http://example.org/", "https://user:password@example.org/", "https://example.org/?private=1", "https://example.org/#/private", "https://localhost/", "https://127.0.0.1/"]) assert.throws(() => productionUrl(value));
  assert.equal(productionUrl("https://example.org/project").href, "https://example.org/project/");
});

test("build SEO is deterministic and does not alter the application document", async () => {
  const before = await readFile(path.join(root, "index.html"));
  const first = await seoArtifacts(root), second = await seoArtifacts(root);
  for (const [relative, bytes] of first) assert.deepEqual(bytes, second.get(relative), relative);
  assert.deepEqual(await readFile(path.join(root, "index.html")), before);
  assert.equal((first.get("index.html").toString().match(/rel="canonical"/g) || []).length, 1);
});

test("public ownership tags use fixed provider names and omit unconfigured providers", () => {
  assert.equal(verificationMetadata(), "");
  assert.equal(verificationMetadata({}), "");
  assert.equal(verificationMetadata({ bing: "Bing_123", google: "Google-123" }), '<meta name="google-site-verification" content="Google-123"><meta name="msvalidate.01" content="Bing_123">');
  assert.equal(verificationMetadata({ baidu: "codeva-123" }), '<meta name="baidu-site-verification" content="codeva-123">');
});

test("ownership metadata rejects unsupported fields and malformed token values", () => {
  for (const value of [null, [], "google", { apiToken: "not-a-real-api-token" }, { google: 'token"><script>alert(1)</script>' }, { bing: "has spaces" }, { baidu: "" }, { google: "x".repeat(257) }, { bing: 123 }, { google: null }, JSON.parse('{"__proto__":"not-a-provider"}'), Object.create({ google: "inherited" })]) assert.throws(() => verificationMetadata(value), /verification/);
});

test("configured ownership tags are generated only in the homepage head without mutating inputs", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "nextround-seo-verification-"));
  try {
    const original = '<!doctype html><html><head><title>Fixture</title></head><body>Fixture</body></html>';
    const config = { siteUrl: "https://example.org/", searchAccess: "allow", trainingAccess: "disallow", verification: { google: "Google-123", bing: "Bing_123", baidu: "codeva-123" } };
    await Promise.all([
      writeFile(path.join(directory, "index.html"), original),
      writeFile(path.join(directory, "package.json"), JSON.stringify({ version: "1.0.0" })),
      writeFile(path.join(directory, "seo.config.json"), JSON.stringify(config)),
    ]);
    const files = await seoArtifacts(directory), second = await seoArtifacts(directory);
    const html = files.get("index.html").toString();
    for (const name of ["google-site-verification", "msvalidate.01", "baidu-site-verification"]) {
      assert.equal((html.match(new RegExp(`name="${name.replaceAll(".", "\\.")}"`, "g")) || []).length, 1);
      assert.ok(html.indexOf(`name="${name}"`) < html.indexOf("</head>"));
      assert.ok(!files.get("about/index.html").toString().includes(`name="${name}"`));
      assert.ok(!files.get("en/index.html").toString().includes(`name="${name}"`));
    }
    for (const [relative, bytes] of files) assert.deepEqual(bytes, second.get(relative), relative);
    assert.equal(await readFile(path.join(directory, "index.html"), "utf8"), original);
    assert.deepEqual(JSON.parse(await readFile(path.join(directory, "seo.config.json"), "utf8")), config);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
