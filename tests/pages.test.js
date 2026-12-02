'use strict';
// ページの決まり（ACCEPTANCE A4・ROADMAP 7.15.1 の受け入れのうち、ファイルを読めば確かめられるもの）。
// 画面の動き（reduced motion・外向きの要求・iPhone の表示・fps の段階）は tools/check-k132.cjs（Playwright）で見る
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const L = require('../render/look.js');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const APP = ['index.html', 'en/index.html', ...MONTHS.map((m) => `m/${m}/index.html`), ...MONTHS.map((m) => `en/m/${m}/index.html`)];
const POSTER = ['poster/index.html'];   // K43（企画書 72）
const GUIDE = ['guide.html'];   // 使い方の頁（yorozu-plans Q-1581）
const LAB = ['tech/index.html', 'sketches/a.html', 'sketches/b.html', 'sketches/c.html'];
const BEACON = `data-cf-beacon='{"token": "b79bf821e1fd4b6683866d493b1de426"}'`;
const BASE = 'https://yorozu-craft.com/hoshizora-night/';
const meta = (html, prop) => { const m = html.match(new RegExp(`<meta (?:property|name)="${prop}" content="([^"]*)"`)); return m && m[1]; };

for (const p of [...APP, ...POSTER, ...GUIDE, ...LAB]) {
  test(`${p}: 広告の script なし・所有確認の meta・計測のビーコン`, () => {
    const html = read(p);
    assert.ok(!/adsbygoogle|pagead2\.googlesyndication|doubleclick/.test(html), '広告の script がある');
    assert.strictEqual(html.split('<meta name="google-adsense-account" content="ca-pub-5375267956079717">').length, 2);
    assert.strictEqual(html.split(BEACON).length, 2);
    // 外へ読みに行く script は Cloudflare のビーコンだけ
    const ext = [...html.matchAll(/<script[^>]+src=['"](https?:)?\/\/([^'"/]+)/g)].map((m) => m[2]);
    assert.deepStrictEqual(ext, ['static.cloudflareinsights.com']);
  });
}

test('試し描き・技術確認は検索に出さない', () => {
  for (const p of LAB) assert.ok(/<meta name="robots" content="noindex/.test(read(p)), p);
});

test('入口（日英）は検索に出す: index, follow・canonical・hreflang 3 行・OGP・JSON-LD', () => {
  for (const [p, self] of [['index.html', BASE], ['en/index.html', `${BASE}en/`]]) {
    const html = read(p);
    assert.strictEqual(meta(html, 'robots'), 'index, follow', p);
    assert.ok(html.includes(`<link rel="canonical" href="${self}">`), p);
    for (const [hl, href] of [['ja', BASE], ['en', `${BASE}en/`], ['x-default', BASE]]) assert.ok(html.includes(`<link rel="alternate" hreflang="${hl}" href="${href}">`), `${p} ${hl}`);
    assert.strictEqual(meta(html, 'og:url'), self);
    assert.ok(meta(html, 'og:image').startsWith(`${BASE}og/`));
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
    assert.strictEqual(ld['@type'], 'WebApplication');
    assert.ok(meta(html, 'description').length > 20);
  }
});

test('月ごとのページ（共有の URL）は検索に出さず、canonical は入口。OG 画像はその月', () => {
  for (const m of MONTHS) for (const en of [false, true]) {
    const p = `${en ? 'en/' : ''}m/${m}/index.html`, html = read(p);
    assert.strictEqual(meta(html, 'robots'), 'noindex, follow', p);
    assert.ok(html.includes(`<link rel="canonical" href="${BASE}${en ? 'en/' : ''}">`), p);
    assert.strictEqual(meta(html, 'og:image'), `${BASE}og/${m}.jpg`, p);
    assert.strictEqual(meta(html, 'og:url'), `${BASE}${en ? 'en/' : ''}m/${m}/`, p);
  }
});

test('ページはひな形（tools/build-pages.mjs）から作ったものと同じ', async () => {
  const { outputs } = await import('../tools/build-pages.mjs');
  for (const [rel, body] of outputs()) assert.strictEqual(read(rel), body, `${rel} が古い（node tools/build-pages.mjs）`);
});

// 全画面の印（yorozu-plans QUEUE Q-601・条件 28・38）: 下へ送れないページは <body> の data-fullscreen で名乗る。
// ひな形 page() が書く 26 枚が全部名乗り、ほかのページ（ポスター・技術確認・試し描き・404）は名乗らない。root の build-near.mjs がこの印を読む
test('全画面の印 data-fullscreen は page() が書く 26 枚だけ', () => {
  const all = [...APP, ...POSTER, ...GUIDE, ...LAB, '404.html'];
  const marked = all.filter((p) => /<body[^>]*\sdata-fullscreen[\s>]/.test(read(p)));
  assert.deepStrictEqual(marked, APP);
  assert.strictEqual(marked.length, 26);
  assert.ok(!/<body[^>]*data-fullscreen/.test(read('poster/index.html')));
});

test('sitemap: 入口の日英とポスターと使い方（月ごとのページは載せない）・hreflang つき', () => {
  const xml = read('sitemap.xml');
  assert.deepStrictEqual([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]), [BASE, `${BASE}en/`, `${BASE}poster/`, `${BASE}guide.html`]);
  assert.ok(!xml.includes('/m/'));
  assert.ok(xml.includes('hreflang="en"'));
  // 生成物の印（D670・D1294）: 1 行目は XML の宣言のまま、2 行目に印
  const lines = xml.split('\n');
  assert.strictEqual(lines[0], '<?xml version="1.0" encoding="UTF-8"?>');
  assert.strictEqual(lines[1], '<!-- 生成物。正本は hoshizora-night の tools/build-pages.mjs（node tools/build-pages.mjs で作る。ここは手で直さない） -->');
});

test('OG 画像: 月ごとに 12 枚、1200×630 の JPEG、合わせて 1 MB 以内', () => {
  const og = JSON.parse(read('og/og.json'));
  assert.strictEqual(og.months.length, 12);
  let total = 0;
  for (const m of og.months) {
    const buf = fs.readFileSync(path.join(ROOT, m.file));
    total += buf.length;
    assert.ok(buf[0] === 0xff && buf[1] === 0xd8, `${m.file} は JPEG ではない`);
    // SOF0/SOF2 から寸法を読む
    let i = 2, size = null;
    while (i < buf.length) {
      const marker = buf[i + 1], len = buf.readUInt16BE(i + 2);
      if (marker === 0xc0 || marker === 0xc2) { size = [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)]; break; }
      i += 2 + len;
    }
    assert.deepStrictEqual(size, [1200, 630], m.file);
  }
  assert.ok(total <= 1024 * 1024, `${total} バイト`);
  console.log(`  OG 画像 12 枚 合計 ${(total / 1024).toFixed(0)} KB`);
});

test('初回の読み込み: JS は gzip 後 600 KB 以内、画像は 1 MB 以内', () => {
  const html = read('index.html');
  let js = 0, raw = 0;
  for (const m of html.matchAll(/<script src="\/hoshizora-night\/([^"]+)"/g)) {
    const b = fs.readFileSync(path.join(ROOT, m[1])); raw += b.length; js += zlib.gzipSync(b, { level: 9 }).length;
  }
  for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) js += zlib.gzipSync(Buffer.from(m[1])).length;
  js += zlib.gzipSync(Buffer.from(html)).length;
  assert.ok(js <= 600 * 1024, `${js} バイト`);
  // 画面が読む画像はアイコンだけ（OG 画像は SNS が読む。上の試験で別に 1 MB 以内）
  const imgs = [...html.matchAll(/<link rel="(?:icon|apple-touch-icon)" href="\/hoshizora-night\/([^"]+)"/g)].map((m) => fs.statSync(path.join(ROOT, m[1])).size);
  const img = imgs.reduce((a, b) => a + b, 0);
  assert.ok(img <= 1024 * 1024, `${img} バイト`);
  console.log(`  JS ${(raw / 1024).toFixed(0)} KB → gzip 後 ${(js / 1024).toFixed(0)} KB（HTML を含む）、画像 ${(img / 1024).toFixed(0)} KB`);
});

test('外向きの要求を出すコードが無い（fetch・XMLHttpRequest・sendBeacon・WebSocket・EventSource）', () => {
  for (const f of ['app/night.js', 'app/poster.js', 'render/poster.js', 'render/look.js', 'render/wow.js', 'render/wmm.js', 'render/info.js', 'render/night-gl.js', 'render/sky.js', 'render/gate.js', 'render/prefectures.js', 'render/catalog-extra.js']) {
    const src = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.ok(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|https?:\/\//.test(src), f);
  }
});

test('通常版と相互リンク: 「軽い版」は日本語 → /hoshizora-sanpo/、英語 → /hoshizora-sanpo/en/', () => {
  assert.ok(read('index.html').includes('<a id="light" href="/hoshizora-sanpo/">軽い版</a>'));
  assert.ok(read('en/index.html').includes('<a id="light" href="/hoshizora-sanpo/en/">Light version</a>'));
});

test('英語の画面の文字は TEXT.en・企画書 75 の NightWow.TEXT.en（オーナー承認待ち）と出典の行のものだけ（文の出どころは tests/look.test.js・tests/wow.test.js）', () => {
  const html = read('en/index.html');
  const body = html.slice(html.indexOf('<body')).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '');
  const texts = [...body.matchAll(/>([^<]+)</g)].map((m) => m[1].trim()).filter((s) => s && s !== '·' && s !== '×' && s !== '?');
  const attrs = [...body.matchAll(/aria-label="([^"]+)"/g)].map((m) => m[1]);
  const flat = (v) => (v && typeof v === 'object') ? Object.values(v).flatMap(flat) : [v];
  const W = require('../render/wow.js');
  const allowed = new Set([...flat(L.TEXT.en), ...flat(W.TEXT.en), require('../render/art.js').CREDIT.en, '日本語', 'Web Planetarium', L.CREDITS.milky.en, L.CREDITS.moon.en]);
  for (const s of [...texts, ...attrs]) assert.ok(allowed.has(s), `TEXT.en に無い文字列: ${s}`);
});

test('軽量版の画面の機能が全部ある（企画書 74 の棚卸し）: ボタン・パネル・シート・使い方', () => {
  for (const [p, en] of [['index.html', false], ['en/index.html', true]]) {
    const html = read(p);
    const ids = ['sky', 'labels', 'dirs', 'date', 'time', 'place', 'facing', 'tonight', 'helpBtn', 'quizBar', 'qHint', 'play', 'slider', 'now',
      'lines', 'names', 'timeBtn', 'quiz', 'aster', 'red', 'share', 'light', 'timePanel', 'tpNowBtn', 'tpPlay', 'tpSpeed', 'places', 'geo', 'placeList',
      'sheet', 'sheetBody', 'help', 'helpStart', 'redFilter', 'toast', ...(en ? ['moonBtn', 'locForm', 'locLat', 'locLon'] : ['kids'])];
    for (const id of ids) assert.ok(html.includes(`id="${id}"`), `${p} に #${id} が無い`);
    assert.strictEqual((html.match(/data-d="-?1"/g) || []).length, 2, p);
    assert.strictEqual((html.match(/data-month="-?1"/g) || []).length, 2, p);
    // 使い方から軽量版の読みもの（図鑑・カレンダー・月の出・神話・早見盤）へ
    const links = en ? ['/hoshizora-sanpo/en/calendar/', '/hoshizora-sanpo/en/planisphere/', '/hoshizora-sanpo/en/guide.html']
      : ['/hoshizora-sanpo/zukan/', '/hoshizora-sanpo/calendar/', '/hoshizora-sanpo/tsuki/', '/hoshizora-sanpo/shinwa/', '/hoshizora-sanpo/hayamiban/'];
    for (const l of links) assert.ok(html.includes(`href="${l}"`), `${p} ${l}`);
    assert.ok(html.includes('/hoshizora-night/engine/text.js') && html.includes('/hoshizora-night/render/info.js'), p);
  }
  // キーボードで星を選ぶ（Q-438）: まん中の的と、説明の箱は読み上げに届く。Enter・Space はまん中の点を handleTap に渡す（星を決める計算を 2 つ持たない）
  for (const p of ['index.html', 'en/index.html']) {
    const html = read(p);
    assert.ok(html.includes('<div id="aim" class="aim" aria-hidden="true" hidden></div>') && html.includes('<div id="sheetBody" aria-live="polite"></div>'), p);
  }
  const app = read('app/night.js');
  assert.ok(app.includes("(e.key === 'Enter' || e.key === ' ')") && app.includes('handleTap(b.left + b.width / 2, b.top + b.height / 2)'));
  assert.strictEqual((app.match(/function handleTap\(/g) || []).length, 1);
  // ひらがなモードは軽量版と同じく .ad・.kd の切りかえ
  assert.ok(read('index.html').includes('<span class="ad">星座線</span><span class="kd">せいざの せん</span>'));
  assert.match(read('night.css'), /body:not\(\.kids\) \.kd, body\.kids \.ad \{ display: none !important; \}/);
});

test('保存しない（7.15.1）・音なし: localStorage・Audio を使うコードが無い', () => {
  for (const f of ['app/night.js', 'render/info.js', 'render/night-gl.js', 'render/look.js']) {
    const src = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|new Audio|AudioContext|<audio/.test(src), f);
  }
});

test('WebGL を使うページはすべて gate.js で通常版へ送れる', () => {
  for (const p of [...APP, ...LAB]) {
    const html = read(p), en = p.startsWith('en/');
    assert.ok(html.includes('render/gate.js') && html.includes('id="nogl"') && html.includes(`href="${en ? '/hoshizora-sanpo/en/' : '/hoshizora-sanpo/'}"`), p);
  }
});

test('ページは engine/ の写しを読む（通常版の計算を別に持たない）', () => {
  for (const p of [...APP, ...POSTER, ...LAB]) {
    const html = read(p);
    assert.ok(/engine\/astro\.js/.test(html) && /engine\/catalog\.js/.test(html), p);
  }
  for (const f of ['render/sky.js', 'render/look.js', 'render/night-gl.js', 'render/info.js', 'app/night.js', 'render/poster.js', 'app/poster.js']) {
    assert.ok(!/2306\.2181|18\.697374558|24\.0657098|125\.1228|0\.9856474/.test(read(f)), `${f} に天文計算の定数がある`);
  }
});

test('ポスター（K43）: 検索に出す・canonical・名前などの文字を URL に書くコードが無い・フル版の描画器と星表を読む', () => {
  const html = read('poster/index.html');
  assert.strictEqual(meta(html, 'robots'), 'index, follow');
  assert.ok(html.includes(`<link rel="canonical" href="${BASE}poster/">`));
  for (const f of ['render/night-gl.js', 'render/sky.js', 'engine/catalog.js', 'render/catalog-extra.js', 'render/poster.js', 'app/poster.js']) assert.ok(html.includes(`/hoshizora-night/${f}"`), f);
  const src = read('app/poster.js').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  assert.ok(!/history\.(push|replace)State|location\.hash\s*=|location\.(href|search)\s*=|localStorage|sessionStorage|indexedDB|document\.cookie/.test(src), 'URL・保存に書くコードがある');
  // 日本語の入口から 1 行でつなぐ
  assert.ok(read('index.html').includes('<a href="/hoshizora-night/poster/">星空ポスター</a>'));
  assert.ok(!read('en/index.html').includes('/poster/'));
});

// 使い方の頁（yorozu-plans Q-1581）: 道具の 2 頁（入口と月ごとの日本語 13 枚・ポスター）の「使い方」はこの頁へ、この頁から 2 頁へ戻る。
// 軽い版の使い方（/hoshizora-sanpo/about.html）への道は、この頁の中に 1 つだけ残す。英語の画面は軽い版の英語の使い方のまま
test('使い方の頁と道具の往復: 「使い方」は guide.html へ、guide.html から入口とポスターへ', () => {
  const ja = ['index.html', ...MONTHS.map((m) => `m/${m}/index.html`), 'poster/index.html'];
  for (const p of ja) {
    const html = read(p);
    assert.strictEqual(html.split('<a href="/hoshizora-night/guide.html">使い方</a>').length, 2, p);
    assert.ok(!html.includes('/hoshizora-sanpo/about.html'), `${p} に軽い版の使い方への道が残っている`);
  }
  for (const p of ['en/index.html', ...MONTHS.map((m) => `en/m/${m}/index.html`)]) {
    const html = read(p);
    assert.ok(html.includes('<a href="/hoshizora-sanpo/en/guide.html">How it works</a>') && !html.includes('/hoshizora-night/guide.html'), p);
  }
  const g = read('guide.html');
  const hrefs = [...g.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(g.includes('<a href="/hoshizora-night/">ほしぞらさんぽ フル版を使う</a>') && g.includes('<a href="/hoshizora-night/poster/">星空ポスターを作る</a>'));
  assert.strictEqual(hrefs.filter((h) => h === '/hoshizora-sanpo/about.html').length, 1);
  for (const h of ['/about.html', '/privacy-policy.html', '/post/?from=/hoshizora-night/guide.html']) assert.ok(hrefs.includes(h), h);
});

test('使い方の頁の形: 検索に出す・canonical・h1・よくある質問と FAQPage の問いが同じ・確認日は data から', async () => {
  const g = read('guide.html');
  assert.strictEqual(meta(g, 'robots'), 'index, follow');
  assert.ok(g.includes(`<link rel="canonical" href="${BASE}guide.html">`));
  assert.strictEqual(meta(g, 'og:url'), `${BASE}guide.html`);
  assert.ok(meta(g, 'description').length >= 70 && meta(g, 'description').length <= 120);
  assert.strictEqual((g.match(/<h1>/g) || []).length, 1);
  assert.ok(g.includes('<html lang="ja" data-skin="base">') && g.includes('/hoshizora-night/poster/poster.css'));
  const ld = JSON.parse(g.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]);
  assert.strictEqual(ld['@type'], 'FAQPage');
  const faq = g.slice(g.indexOf('<h2>よくある質問</h2>'), g.indexOf('</dl>', g.indexOf('<h2>よくある質問</h2>')));
  const dts = [...faq.matchAll(/<dt>([^<]+)<\/dt>/g)].map((m) => m[1]);
  assert.deepStrictEqual(ld.mainEntity.map((q) => q.name), dts);
  assert.ok(dts.length >= 1 && dts.length <= 5);
  // 確認日は写しの記録（engine/SOURCE.json）・天文イベントの表・都道府県庁の表の CHECKED と同じ日
  const days = [JSON.parse(read('engine/SOURCE.json')).checked, require('../engine/official-events.js').CHECKED, require('../render/prefectures.js').CHECKED];
  for (const d of days) assert.ok(g.includes(`<time datetime="${d}">`), d);
  // 使い方の手順は 4 つまで（WRITING 1 章の道具の上限）
  const ol = g.match(/<ol>([\s\S]*?)<\/ol>/)[1];
  assert.ok((ol.match(/<li>/g) || []).length <= 4);
});
