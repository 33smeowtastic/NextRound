import test from 'node:test';
import assert from 'node:assert/strict';
import { cornerMarkup, workspaceCornerMarkup } from '../corner-ui.js';
import { aboutLegalMarkup } from '../site-legal.js';

function lampForTheme(theme) {
  const previous = globalThis.document;
  try {
    globalThis.document = { body: { classList: { contains: name => name === `theme-${theme}` } } };
    return cornerMarkup({ includeTheme: true }).match(/<button[^>]*data-action="toggle-theme"[^>]*>[\s\S]*?<\/button>/)[0];
  } finally {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  }
}

test('fresh heaven markup depicts the same sun state as subsequent theme updates', () => {
  const lamp = lampForTheme('light');
  assert.match(lamp, /aria-pressed="true"/);
  assert.match(lamp, /关灯，切换地狱主题/);
  assert.match(lamp, /<circle cx="12" cy="12" r="4"\/>/);
  assert.doesNotMatch(lamp, /A8\.5 8\.5/);
});

test('fresh hell markup depicts the same crescent state as subsequent theme updates', () => {
  const lamp = lampForTheme('dark');
  assert.match(lamp, /aria-pressed="false"/);
  assert.match(lamp, /开灯，切换天堂主题/);
  assert.match(lamp, /M20\.5 14\.2A8\.5 8\.5 0 0 1 9\.8 3\.5a8\.5 8\.5 0 1 0 10\.7 10\.7Z/);
  assert.doesNotMatch(lamp, /<circle/);
});

test('feedback gift shows one custom tooltip while retaining its accessible name', () => {
  const gift = cornerMarkup().match(/<a[^>]*class="icon-button gift-link"[\s\S]*?<\/a>/)?.[0];
  assert.ok(gift);
  assert.match(gift, /aria-label="填写反馈赢「月度共创礼」"/);
  assert.match(gift, /<span class="gift-tip" aria-hidden="true">填写反馈赢「月度共创礼」<\/span>/);
  assert.doesNotMatch(gift, /\btitle=/);
});

test("the portal has one visitor host, five public destinations and a plain AI notice", () => {
  for (const opts of [{ includeTheme:true },{ includeShare:false }]) {
    const html = cornerMarkup(opts);
    assert.equal(html.split('class="visitor-host"').length, 2);
    const footer = html.split('<footer')[1];
    assert.deepEqual([...footer.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),
      ['copyright','terms','privacy','refund','contact'].map(p=>'https://www.brothforge.com/'+p));
    assert.match(footer, /<span class="legal-item" role="note"[^>]+>.*含 AI 生成/);
    assert.match(footer, /© Brothforge/);
    assert.match(footer, /data-bfv-footer/);
    for (const label of ['服务条款','条款','隐私政策','隐私','退款政策','退款']) {
      assert.ok(footer.includes('>' + label + '<'));
    }
    assert.doesNotMatch(footer, /© 20|\/faq\//);
  }
});

test("workspace keeps visitor controls, with bilingual site information in About only", () => {
  const chrome = workspaceCornerMarkup();
  assert.equal(chrome.split('class="visitor-host"').length, 2);
  assert.doesNotMatch(chrome, /data-bfv-footer|site-legal|<footer/);
  for (const english of [false, true]) {
    const content = aboutLegalMarkup(english);
    assert.deepEqual([...content.matchAll(/href="([^"]+)"/g)].map(m => m[1]),
      ['copyright','terms','privacy','refund','contact'].map(p => 'https://www.brothforge.com/' + (english ? 'en/' : '') + p));
    assert.ok(content.includes('© Brothforge'));
    assert.ok(content.includes(english ? 'Includes AI-generated or AI-assisted content' : '含 AI 生成/辅助内容'));
    assert.match(content, /<span role="note" tabindex="0">/);
    assert.doesNotMatch(content, /data-bfv-footer|bfv-foot-toggle/);
  }
});
