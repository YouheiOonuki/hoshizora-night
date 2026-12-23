// フル版のページを 1 つのひな形から作る（手で 26 枚を直さないため）。
//   node tools/build-pages.mjs           index.html・en/index.html・m/01〜12/・en/m/01〜12/・poster/（K43）・guide.html（使い方）・sitemap.xml を書く
//   node tools/build-pages.mjs --check   書いてあるものと 1 バイトでも違えば終了コード 1（tests/pages.test.js も同じことを見る）
// m/MM/ は「この空を共有」の URL（OG 画像がその月のもの。ROADMAP 7.15.1 の 8）。中身は入口と同じ画面で、検索には出さない（canonical は入口）
// 画面の文字列は render/look.js の TEXT から入れる（英語の語数を 1 か所で数えるため）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const L = require('../render/look.js');
const W = require('../render/wow.js');   // 企画書 75（フル版だけの機能）の文字
const ART_CREDIT = require('../render/art.js').CREDIT;   // 星座絵の出典（企画書 75 の 3。art.js は画面では押したときに初めて読む）
const OG = JSON.parse(fs.readFileSync(path.join(ROOT, 'og', 'og.json'), 'utf8'));

const SITE = 'https://yorozu-craft.com';
export const BASE = `${SITE}/hoshizora-night/`;
const BEACON = `<!-- Cloudflare Web Analytics（Cookie を使わないアクセス解析） --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "b79bf821e1fd4b6683866d493b1de426"}'></script><!-- End Cloudflare Web Analytics -->`;
/** 生成物の印（yorozu-plans D670・D1294）。html は doctype、sitemap.xml は XML の宣言が 1 行目なので 2 行目に置く。作る道具が出す（出来たページに手で足さない） */
const MARK = '<!-- 生成物。正本は hoshizora-night の tools/build-pages.mjs（node tools/build-pages.mjs で作る。ここは手で直さない） -->\n';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const META = {
  ja: {
    title: 'ほしぞらさんぽ フル版｜今夜の星空を大きな画面で｜yorozu-craft',
    desc: '星空さんぽと同じ計算で、今夜の星空を濃紺の空とにじむ星の光で描きます。時間が流れ、星がゆっくり動きます。街明かり・星座絵・双眼鏡を切り替えられます。',
    monthTitle: (m) => `ほしぞらさんぽ フル版｜${m}月の星空`,
    locale: 'ja_JP',
  },
  en: {
    title: 'Night Sky Tonight, Full Version | yorozu-craft',
    desc: 'Tonight’s sky for your place, drawn large: a deep blue sky, softly glowing stars and the slow turn of the night. Same calculations as the light version.',
    monthTitle: (m) => `Night Sky Tonight, Full Version: the sky in ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]}`,
    locale: 'en_US',
  },
};

const LINES_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18l5-8 6 3 5-9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="4" cy="18" r="1.8"/><circle cx="9" cy="10" r="1.8"/><circle cx="15" cy="13" r="1.8"/><circle cx="20" cy="4" r="1.8"/></svg>';
/** ボタンの文字。日本語は [おとな, ひらがな] を .ad・.kd に（ひらがなモードで切りかえる。軽量版と同じ） */
const lbl = (v) => Array.isArray(v) ? `<span class="ad">${v[0]}</span><span class="kd">${v[1]}</span>` : v;
const PLAY_SVG = '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg><svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';

/** 1 ページ。lang: ja/en、month: null（入口）か 1〜12 */
export function page(lang, month) {
  const en = lang === 'en', T = L.TEXT[lang], M = META[lang], WT = W.TEXT[lang];
  const self = `${BASE}${en ? 'en/' : ''}${month ? `m/${String(month).padStart(2, '0')}/` : ''}`;
  const canonical = `${BASE}${en ? 'en/' : ''}`;
  const og = month ? OG.months[month - 1] : OG.months[OG.entryMonth - 1];
  const title = month ? M.monthTitle(month) : M.title;
  const light = en ? '/hoshizora-sanpo/en/' : '/hoshizora-sanpo/';
  // h1 の文。JSON-LD の name も同じ文（yorozu-plans ROADMAP 7.181・Q-074）
  const h1 = en ? 'Web Planetarium' : M.title.replace(/\s*｜\s*yorozu-craft$/, '');
  const ld = {
    '@context': 'https://schema.org', '@type': 'WebApplication', name: h1,
    url: canonical, applicationCategory: 'EducationalApplication', operatingSystem: 'Any', inLanguage: lang,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' }, description: M.desc,
  };
  return `<!DOCTYPE html>
${MARK}<html lang="${lang}" data-skin="base">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(M.desc)}">
<meta name="robots" content="${month ? 'noindex, follow' : 'index, follow'}">
<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="ja" href="${BASE}">
<link rel="alternate" hreflang="en" href="${BASE}en/">
<link rel="alternate" hreflang="x-default" href="${BASE}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(M.desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${self}">
<meta property="og:locale" content="${M.locale}">
<meta property="og:image" content="${BASE}${og.file}">
<meta property="og:image:width" content="${OG.width}">
<meta property="og:image:height" content="${OG.height}">
<meta property="og:image:alt" content="${esc(en ? og.altEn : og.alt)}">
<meta property="og:site_name" content="yorozu-craft">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#050a1e">
<!-- Google AdSense: フル版は広告なし（ROADMAP 7.15 の要件 2・7.15.1 の 10）。サイト所有確認の meta だけ（D118） -->
<meta name="google-adsense-account" content="ca-pub-5375267956079717">
<link rel="icon" href="/hoshizora-night/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/hoshizora-night/apple-touch-icon.png">
<link rel="stylesheet" href="/hoshizora-night/night.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body class="app" data-fullscreen>
<main>
<canvas id="sky" tabindex="0" aria-label="${T.skyLabel}"></canvas>
<div id="labels" class="labels" aria-hidden="true"></div>
<div id="scopeMask" class="scopemask" aria-hidden="true" hidden></div>
<div id="aim" class="aim" aria-hidden="true" hidden></div>
<div id="dirs" class="dirs" aria-hidden="true">${T.dirs.map((d, i) => `<span class="${i % 2 ? 'sub' : 'main'}">${d}</span>`).join('')}</div>
<header class="hud">
  <h1 class="visually-hidden">${esc(h1)}</h1>
  <p class="clock"><span id="date"></span><span id="time"></span></p>
  <button id="place" type="button" class="chip" aria-expanded="false" aria-controls="places"></button>
  <span id="placeSub" class="placesub" hidden></span>
  <span id="facing" class="facing"></span>
</header>
<div class="corner"><button id="helpBtn" type="button" class="round" aria-label="${T.helpLabel}">?</button></div>
<ul id="tonight" class="tonight"></ul>
<div id="quizBar" class="quizbar" role="status" hidden><span class="qt"><span class="qn" id="qNum"></span><span id="qText"></span></span><button id="qHint" type="button">${lbl(T.hint)}</button></div>
<div id="eventBar" class="quizbar evbar" role="status" hidden><span class="qt" id="evText"></span><button id="evStop" type="button">${lbl(WT.evStop)}</button></div>
<div class="bottom">
  <div class="row">
    <button id="play" type="button" class="icon" aria-label="${T.pause}">${PLAY_SVG}</button>
    <input id="slider" type="range" min="0" max="1439" step="1" value="1260" aria-label="${T.time}">
    <button id="now" type="button">${T.now}</button>
  </div>
  <nav id="dock" class="dock" aria-label="${T.menu}">
    <button id="gyro" type="button" class="wow" aria-pressed="false" hidden>${lbl(WT.bGyro)}</button>
    <button id="lightBtn" type="button" class="wow" aria-pressed="false" aria-controls="lightPanel">${lbl(WT.bLight)}</button>
    <button id="artBtn" type="button" class="wow" aria-pressed="false">${lbl(WT.bArt)}</button>
    <button id="dsoBtn" type="button" class="wow" aria-pressed="false" aria-controls="dsoPanel">${lbl(WT.bDso)}</button>
    <button id="trailBtn" type="button" class="wow" aria-pressed="false">${lbl(WT.bTrail)}</button>
    <button id="scopeBtn" type="button" class="wow" aria-pressed="false">${lbl(WT.bScope)}</button>
    <button id="eventBtn" type="button" class="wow" aria-pressed="false" aria-controls="eventPanel">${lbl(WT.bEvent)}</button>
    <button id="lines" type="button" aria-pressed="true">${lbl(T.bLines)}</button>
    <button id="names" type="button" aria-pressed="true">${lbl(T.bNames)}</button>
    <button id="timeBtn" type="button" aria-pressed="false" aria-controls="timePanel">${lbl(T.bTime)}</button>
    ${en ? `<button id="moonBtn" type="button">${T.bMoon}</button>` : ''}
    <button id="quiz" type="button" aria-pressed="false">${lbl(T.bQuiz)}</button>
    ${en ? '' : `<button id="kids" type="button" aria-pressed="false">${lbl(T.bKids)}</button>`}
    <button id="aster" type="button" aria-pressed="false">${lbl(T.bAst)}</button>
    <button id="red" type="button" aria-pressed="false">${lbl(T.bRed)}</button>
    <button id="share" type="button">${lbl(T.bShare)}</button>
    <a id="light" href="${light}">${T.light}</a>
  </nav>
  <p class="credit"><a href="${L.CREDITS.milky.href}" rel="noopener">${L.CREDITS.milky[lang]}</a> · <a href="${L.CREDITS.moon.href}" rel="noopener">${L.CREDITS.moon[lang]}</a><span id="hipCredit" hidden> · <a href="https://www.cosmos.esa.int/web/hipparcos/catalogues" rel="noopener">${lbl(WT.hipCredit)}</a></span><span id="artCredit" hidden> · <a href="${ART_CREDIT.href}" rel="noopener">${ART_CREDIT[lang]}</a></span></p>
</div>
<div id="timePanel" class="panel" role="group" aria-label="${T.timePanel}" hidden>
  <div class="panel-top"><span id="tpNow" class="tpnow"></span><button type="button" class="icon close" data-close="timePanel" aria-label="${T.close}">×</button></div>
  <div class="tprow"><button type="button" data-month="-1">${lbl(T.monthPrev)}</button><button type="button" data-d="-1">${lbl(T.dayPrev)}</button><button type="button" data-d="1">${lbl(T.dayNext)}</button><button type="button" data-month="1">${lbl(T.monthNext)}</button></div>
  <div class="tprow"><button type="button" id="tpNowBtn" class="gold">${lbl(T.backNow)}</button><button type="button" id="tpPlay" aria-pressed="false"></button><button type="button" id="tpSpeed"></button></div>
</div>
<div id="lightPanel" class="panel" role="group" aria-label="${en ? WT.bLight : WT.bLight[0]}" hidden>
  <div class="panel-top"><h2>${lbl(WT.bLight)}</h2><button type="button" class="icon close" data-close="lightPanel" aria-label="${T.close}">×</button></div>
  <input id="lightSlider" type="range" min="0" max="${W.LIGHT.steps}" step="1" value="0" aria-label="${en ? WT.bLight : WT.bLight[0]}">
  <div class="lightscale">${[0, 1, 2].map((i) => `<span>${en ? WT.lightLabels[i] : lbl([WT.lightLabels[0][i], WT.lightLabels[1][i]])}</span>`).join('')}</div>
  <p id="lightRead" class="tpnow"></p>
  <p class="note">${lbl(WT.lightNote)}</p>
</div>
<div id="dsoPanel" class="panel" role="group" aria-label="${en ? WT.bDso : WT.bDso[0]}" hidden>
  <div class="panel-top"><h2>${lbl(WT.dsoTitle)}</h2><button type="button" class="icon close" data-close="dsoPanel" aria-label="${T.close}">×</button></div>
  <div id="dsoList" class="list"></div>
</div>
<div id="eventPanel" class="panel" role="group" aria-label="${en ? WT.bEvent : WT.bEvent[0]}" hidden>
  <div class="panel-top"><h2>${lbl(WT.evTitle)}</h2><button type="button" class="icon close" data-close="eventPanel" aria-label="${T.close}">×</button></div>
  <div id="eventList" class="evlist"></div>
</div>
<div id="places" class="panel" role="dialog" aria-label="${T.placePanel}" hidden>
  <div class="panel-top"><h2>${lbl(T.whose)}</h2><button id="closePlaces" type="button" class="icon close" aria-label="${T.close}">×</button></div>
  <button id="geo" type="button" class="wide">${lbl(T.locHere)}</button>
  <div id="placeList" class="list"></div>
  ${en ? `<form id="locForm" class="locform"><label>${T.lat}<input id="locLat" type="number" inputmode="decimal" step="any" min="-90" max="90" placeholder="51.5"></label><label>${T.lon}<input id="locLon" type="number" inputmode="decimal" step="any" min="-180" max="180" placeholder="-0.1"></label><button type="submit" class="gold">${T.go}</button></form>` : ''}
  <p class="note">${lbl(T.locNote)}</p>
</div>
<section id="sheet" class="sheet" role="dialog" aria-label="${T.sheetLabel}" hidden>
  <button id="sheetClose" type="button" class="icon close" aria-label="${T.close}">×</button>
  <div id="sheetBody" aria-live="polite"></div>
</section>
<div id="help" class="help" hidden>
  <div class="helpcard" role="dialog" aria-labelledby="helpTitle">
    <h2 id="helpTitle">${en ? 'Web Planetarium' : 'ほしぞらさんぽ'}</h2>
    <ul${en ? '' : ' class="ad"'}>${T.help.map(([k, v]) => `<li><span class="k">${k}</span><span>${v}</span></li>`).join('')}</ul>
    ${en ? '' : `<ul class="kd">${T.helpKana.map(([k, v]) => `<li><span class="k">${k}</span><span>${v}</span></li>`).join('')}</ul>`}
    <button id="helpStart" type="button" class="gold">${lbl(T.helpStart)}</button>
    <p class="links">${en
      ? `<a href="/hoshizora-sanpo/en/calendar/">${T.links.calendar}</a> · <a href="/hoshizora-sanpo/en/planisphere/">${T.links.planisphere}</a> · <a href="/hoshizora-sanpo/en/guide.html">${T.guide}</a> · <a href="/en/about.html">${T.about}</a> · <a href="/en/privacy-policy.html">${T.privacy}</a> · <a href="/hoshizora-night/" hreflang="ja" lang="ja">日本語</a>`
      : `<a href="/hoshizora-sanpo/zukan/">${T.links.zukan}</a> · <a href="/hoshizora-sanpo/calendar/">${T.links.calendar}</a> · <a href="/hoshizora-sanpo/tsuki/">${T.links.tsuki}</a> · <a href="/hoshizora-sanpo/shinwa/">${T.links.shinwa}</a> · <a href="/hoshizora-sanpo/hayamiban/">${T.links.hayamiban}</a> · <a href="/hoshizora-night/poster/">${T.links.poster}</a> · <a href="/hoshizora-night/guide.html">${T.guide}</a> · <a href="/about.html">${T.about}</a> · <a href="/privacy-policy.html">${T.privacy}</a> · <a href="/hoshizora-night/en/" hreflang="en" lang="en">English</a>`}</p>${en ? `
    <p class="links translation-note">${T.translationNote[0]} <a href="/hoshizora-night/" hreflang="ja">${T.translationNote[1]}</a>${T.translationNote[2]}</p>` : ''}
  </div>
</div>
<p id="toast" class="toast" role="status" aria-live="polite" hidden></p>
<div id="redFilter" class="redfilter"></div>
<p id="slow" class="slow" hidden><a href="${light}">${T.light}</a></p>
<p id="nogl" class="nogl" hidden><a href="${light}">${T.light}</a></p>
</main>
<script src="/hoshizora-night/render/gate.js"></script>
<script src="/hoshizora-night/engine/astro.js"></script>
<script src="/hoshizora-night/engine/catalog.js"></script>
<script src="/hoshizora-night/engine/data.js"></script>
<script src="/hoshizora-night/engine/text.js"></script>
<script>window.module = { exports: {} };</script>
<script src="/hoshizora-night/engine/official-events.js"></script>
<script>window.NightEvents = window.module.exports; delete window.module;</script>
<script src="/hoshizora-night/render/sky.js"></script>
<script src="/hoshizora-night/render/look.js"></script>
<script src="/hoshizora-night/render/wmm.js"></script>
<script src="/hoshizora-night/render/wow.js"></script>
<script src="/hoshizora-night/render/dso.js"></script>
<script src="/hoshizora-night/render/info.js"></script>
<script src="/hoshizora-night/render/catalog-extra.js"></script>
<script src="/hoshizora-night/render/prefectures.js"></script>
<script src="/hoshizora-night/render/night-gl.js"></script>
<script src="/hoshizora-night/app/night.js"></script>
${BEACON}
</body>
</html>
`;
}

/* ---------- K43 生まれた日の星空ポスター（企画書 72）。日本語だけ。設定 → 出力（SCREEN 1.2） ---------- */
export const POSTER = {
  title: '生まれた日の星空ポスター｜日付と場所の星空を印刷用 PDF に｜yorozu-craft',
  desc: '生まれた日や記念日の日付・時刻・場所の星空を、A4・A3・B5 の印刷用 PDF と PNG（300・350 dpi）にします。星の位置は星空さんぽと同じ計算。入力は端末の外に出ません。',
  url: `${BASE}poster/`,
};
function posterPage() {
  const ld = { '@context': 'https://schema.org', '@type': 'WebApplication', name: '生まれた日の星空ポスター', url: POSTER.url, applicationCategory: 'DesignApplication',
    operatingSystem: 'Any', inLanguage: 'ja', offers: { '@type': 'Offer', price: '0', priceCurrency: 'JPY' }, description: POSTER.desc };
  const opt = (v, t, sel) => `<option value="${v}"${sel ? ' selected' : ''}>${t}</option>`;
  return `<!DOCTYPE html>
${MARK}<html lang="ja" data-skin="base">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(POSTER.title)}</title>
<meta name="description" content="${esc(POSTER.desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${POSTER.url}">
<meta property="og:title" content="${esc(POSTER.title)}">
<meta property="og:description" content="${esc(POSTER.desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${POSTER.url}">
<meta property="og:locale" content="ja_JP">
<meta property="og:image" content="${BASE}${OG.months[OG.entryMonth - 1].file}">
<meta property="og:image:width" content="${OG.width}">
<meta property="og:image:height" content="${OG.height}">
<meta property="og:image:alt" content="${esc(OG.months[OG.entryMonth - 1].alt)}">
<meta property="og:site_name" content="yorozu-craft">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#050a1e">
<!-- Google AdSense: ポスターも広告なし（K132 と同じ。企画書 72）。サイト所有確認の meta だけ（D118） -->
<meta name="google-adsense-account" content="ca-pub-5375267956079717">
<link rel="icon" href="/hoshizora-night/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/hoshizora-night/apple-touch-icon.png">
<link rel="stylesheet" href="/hoshizora-night/poster/poster.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body class="poster">
<div id="bar" class="topbar" hidden><span>星空ポスター</span><button id="barPdf" type="button">PDF をダウンロード</button></div>
<main>
<h1>生まれた日の星空ポスター</h1>
<p class="lead">入力した文字は端末の外に出ません。</p>
<p id="nogl" class="nogl" hidden>この端末では作れません（WebGL が使えません）。<a href="/hoshizora-sanpo/">星空さんぽ</a>で星空を見られます。</p>
<form id="form" onsubmit="return false">
<fieldset class="box">
<legend>いつ・どこの空</legend>
<div class="row">
<label>日付<input id="date" type="date" min="1900-01-01" max="2100-12-31" required></label>
<label>時刻<input id="time" type="time" step="60" required></label>
</div>
<label>場所（都道府県庁）<select id="place"></select></label>
<div id="customBox" class="row" hidden>
<label>緯度<input id="lat" type="number" step="0.01" min="-90" max="90" inputmode="decimal" placeholder="35.69"></label>
<label>経度<input id="lon" type="number" step="0.01" min="-180" max="180" inputmode="decimal" placeholder="139.69"></label>
<label>UTC との差（時間）<input id="tz" type="number" step="0.5" min="-12" max="14" value="9"></label>
</div>
<div class="paper" role="radiogroup" aria-label="紙">
${['A4', 'A3', 'B5'].map((p, i) => `<label><input type="radio" name="paper" value="${p}"${i ? '' : ' checked'}><span>${p}</span></label>`).join('')}
</div>
</fieldset>
<div class="actions">
<button id="pdf" type="button">PDF をダウンロード</button>
<button id="png" type="button" class="sub">PNG</button>
</div>
<p id="status" class="status" aria-live="polite"></p>
<p id="dpiWarn" class="warn" hidden>この端末では、選んだ解像度より低くなります。</p>
<p id="dayNote" class="note" hidden>この時刻は昼か薄明です。ポスターには星を夜と同じように描きます。</p>
<div class="frame"><canvas id="preview" aria-label="ポスターのプレビュー"></canvas></div>
<details class="box">
<summary>文字（題名・日付・場所の行）</summary>
<label>題名<input id="title" type="text" maxlength="40" placeholder="例: 生まれた日の空"></label>
<label>日付の行<input id="dateLine" type="text" maxlength="60"></label>
<label>場所の行<input id="placeLine" type="text" maxlength="60"></label>
<label class="check"><input id="credit" type="checkbox" checked>下に小さく出典の行</label>
</details>
<details class="box">
<summary>紙・余白・解像度・色</summary>
<div class="row">
<label>余白<select id="margin">${[10, 15, 20, 25].map((m) => opt(m, `${m} mm`, m === 15)).join('')}</select></label>
<label>解像度<select id="dpi">${opt(350, '350 dpi', true)}${opt(300, '300 dpi')}</select></label>
</div>
<div class="row">
<label>紙の色<select id="theme">${opt('navy', '濃紺', true)}${opt('white', '白（空だけ濃紺）')}</select></label>
<label>書体<select id="font">${opt('mincho', '明朝', true)}${opt('gothic', 'ゴシック')}</select></label>
</div>
<label class="check"><input id="bleed" type="checkbox">塗り足し 3 mm（印刷所に出すとき）</label>
<label class="check"><input id="lines" type="checkbox" checked>星座線</label>
<label class="check"><input id="names" type="checkbox" checked>星座と惑星の名前</label>
<label class="check"><input id="dirs" type="checkbox" checked>方位</label>
</details>
</form>
<p class="links"><a href="/hoshizora-night/">フル版で今夜の空を見る</a> · <a href="/hoshizora-night/guide.html">使い方</a> · <a href="/about.html">運営者情報</a> · <a href="/privacy-policy.html">プライバシーポリシー</a></p>
</main>
<script src="/hoshizora-night/render/gate.js"></script>
<script src="/hoshizora-night/engine/astro.js"></script>
<script src="/hoshizora-night/engine/catalog.js"></script>
<script src="/hoshizora-night/engine/data.js"></script>
<script src="/hoshizora-night/render/sky.js"></script>
<script src="/hoshizora-night/render/look.js"></script>
<script src="/hoshizora-night/render/catalog-extra.js"></script>
<script src="/hoshizora-night/render/prefectures.js"></script>
<script src="/hoshizora-night/render/night-gl.js"></script>
<script src="/hoshizora-night/render/poster.js"></script>
<script src="/hoshizora-night/app/poster.js"></script>
${BEACON}
</body>
</html>
`;
}

/* ---------- 使い方の頁（yorozu-plans Q-1581。型は yorozu-template の guide.html）。日本語だけ。広告なし ----------
   書くのは画面・data・README で確かめられる事だけ（天文の説明は書かない）。確認日は data の CHECKED から入れる（日付の控えを持たない）。
   見た目はポスターと同じ poster/poster.css（型の style.css はこの repo に無い） */
const SRC = JSON.parse(fs.readFileSync(path.join(ROOT, 'engine', 'SOURCE.json'), 'utf8'));
const EVENTS_CHECKED = require('../engine/official-events.js').CHECKED;
const PREFS_CHECKED = require('../render/prefectures.js').CHECKED;
const jaDate = (d) => { const [y, m, day] = d.split('-'); return `<time datetime="${d}">${y}年${+m}月${+day}日</time>`; };
export const GUIDE = {
  title: '使い方・よくある質問｜ほしぞらさんぽ フル版｜yorozu-craft',
  h1: 'ほしぞらさんぽ フル版の使い方',
  desc: 'ほしぞらさんぽ フル版（今夜の星空を大きな画面で描くプラネタリウム）と、生まれた日の星空ポスターの使い方、データの出典と確認日、よくある質問、入力の扱いをまとめています。',
  url: `${BASE}guide.html`,
  published: '2026-12-03',
  /** よくある質問（画面の #faq と FAQPage の JSON-LD を同じ配列から書く） */
  faq: [
    ['無料で使えますか？', 'はい。会員登録やインストールは要らず、ブラウザだけで使えます。'],
    ['入力した場所や日時は保存されますか？', '保存しません。共有するときだけ、場所と時刻が URL の「#」の後ろに入ります。'],
    ['WebGL が使えない端末ではどうなりますか？', '同じ計算の軽い版（ほしぞらさんぽ）へ移ります。'],
  ],
};
function guidePage() {
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: GUIDE.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  const og = OG.months[OG.entryMonth - 1];
  return `<!DOCTYPE html>
${MARK}<html lang="ja" data-skin="base">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(GUIDE.title)}</title>
<meta name="description" content="${esc(GUIDE.desc)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${GUIDE.url}">
<meta property="og:title" content="${esc(GUIDE.title)}">
<meta property="og:description" content="${esc(GUIDE.desc)}">
<meta property="og:type" content="article">
<meta property="og:url" content="${GUIDE.url}">
<meta property="og:locale" content="ja_JP">
<meta property="og:image" content="${BASE}${og.file}">
<meta property="og:image:width" content="${OG.width}">
<meta property="og:image:height" content="${OG.height}">
<meta property="og:image:alt" content="${esc(og.alt)}">
<meta property="og:site_name" content="yorozu-craft">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#050a1e">
<!-- Google AdSense: 使い方の頁も広告なし（フル版の全ページと同じ。root の tools/ad-lists.mjs の META_ONLY_PREFIXES）。サイト所有確認の meta だけ（D118） -->
<meta name="google-adsense-account" content="ca-pub-5375267956079717">
<link rel="icon" href="/hoshizora-night/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/hoshizora-night/apple-touch-icon.png">
<link rel="stylesheet" href="/hoshizora-night/poster/poster.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body class="guide">
<main>
<header>
<h1>${GUIDE.h1}</h1>
<p class="lead">使い方・ポスターの印刷・データの出典・よくある質問・ご利用上の注意</p>
</header>
<p class="to-tool"><a href="/hoshizora-night/">ほしぞらさんぽ フル版を使う</a> · <a href="/hoshizora-night/poster/">星空ポスターを作る</a></p>

<article class="box" id="howto">
<h2>使い方</h2>
<ol>
<li>空をドラッグで見まわし、ピンチかホイールで拡大します。</li>
<li>星座・星・月・惑星をタップすると、説明が開きます。</li>
<li>「日時を変更」と下のつまみで、日時を動かします。</li>
<li>上の場所のボタンで、都道府県庁か今いる場所を選びます。</li>
</ol>
<p>下のメニューで、星座線・名まえ・大三角・クイズ・ひらがなモード・赤いライトを切り替えます。街明かり・星座絵・星雲・星団・星の軌跡・双眼鏡・天文イベントは、フル版だけの機能です。ジャイロはスマホでだけ出ます。</p>
<p>「この空を共有」を押すと、いまの場所と時刻で開く URL を作ります。</p>
</article>

<article class="box" id="poster">
<h2>星空ポスターの印刷</h2>
<ol>
<li>日付・時刻・場所（都道府県庁 47 か所、または緯度・経度と UTC との差）を入れます。</li>
<li>紙を A4・A3・B5 から選びます。余白や解像度は「紙・余白・解像度・色」で変えます。</li>
<li>題名・日付の行・場所の行は「文字」で書き換えます。</li>
<li>「PDF をダウンロード」か「PNG」で書き出して印刷します。印刷所に出すときは「塗り足し 3 mm」に印を付けます。</li>
</ol>
<p class="note">昼や薄明の時刻を選んでも、星は夜と同じように描きます。</p>
</article>

<article class="box" id="basis">
<h2>データの出典と確認日</h2>
<dl class="info">
<dt>星の位置・計算</dt><dd>Yale Bright Star Catalogue 第5版（Hoffleit &amp; Warren 1991）。計算と星表は「ほしぞらさんぽ」と同じもの（写しの確認日 ${jaDate(SRC.checked)}）</dd>
<dt>天文イベントの日付</dt><dd>流星群・満月・月食などは、国立天文台の発表を書き写した表（確認日 ${jaDate(EVENTS_CHECKED)}）。月食の時刻はこのサイトの計算で、発表と数分ずれることがあります</dd>
<dt>都道府県庁の位置</dt><dd>国土数値情報の住所を、地理院地図の住所検索で引いたもの（確認日 ${jaDate(PREFS_CHECKED)}）</dd>
<dt>画像</dt><dd>${L.CREDITS.milky.ja}（CC BY 4.0）、${L.CREDITS.moon.ja}、${ART_CREDIT.ja}、星雲・星団: ESA/Hubble（CC BY 4.0）</dd>
<dt>双眼鏡の暗い星</dt><dd>ヒッパルコス星表（Credit: ESA、CC BY-NC 3.0 IGO）</dd>
<dt>ジャイロの方位</dt><dd>WMM2025（NOAA）</dd>
</dl>
</article>

<article class="box" id="faq">
<h2>よくある質問</h2>
<dl class="faq">
${GUIDE.faq.map(([q, a]) => `<dt>${q}</dt>\n<dd>${a}</dd>`).join('\n')}
</dl>
</article>

<article class="box" id="notes">
<h2>ご利用上の注意・データの扱い</h2>
<ul>
<li><strong>位置情報</strong>：「いまいる場所の空」を押したときだけ使い、緯度・経度を 0.1° に丸めて星空の計算にだけ使います。どこにも送信しません。</li>
<li><strong>保存</strong>：場所・時刻・設定はブラウザに保存しません。</li>
<li><strong>共有リンク</strong>：URL の「#」の後ろに、場所の緯度・経度と時刻が入ります。「#」以降はサーバーに送られません。</li>
<li><strong>ポスター</strong>：入れた日付・場所・文字は端末の外に出ません。</li>
</ul>
<p>軽い版の使い方：<a href="/hoshizora-sanpo/about.html">ほしぞらさんぽについて</a></p>
<p><a href="/post/?from=/hoshizora-night/guide.html">ご要望・不具合の報告</a>：いただいた内容をもとに直します。お返事はしていません。</p>
<p>サイト全体の運営者情報・免責事項は<a href="/about.html">こちら</a>、プライバシーポリシーは<a href="/privacy-policy.html">こちら</a>です（すべてのツールで共通）。</p>
</article>

<article class="box" id="changelog">
<h2>更新履歴</h2>
<ul>
<li>${jaDate(GUIDE.published)} 使い方のページを公開</li>
</ul>
</article>

<nav class="links" aria-label="フッターナビゲーション">
<ul>
<li><a href="/">yorozu-craft トップ</a></li>
<li><a href="/hoshizora-night/">ほしぞらさんぽ フル版</a></li>
<li><a href="/hoshizora-night/poster/">星空ポスター</a></li>
<li><a href="/hoshizora-night/guide.html" aria-current="page">使い方・よくある質問</a></li>
<li><a href="/about.html">運営者情報</a></li>
<li><a href="/privacy-policy.html">プライバシーポリシー</a></li>
</ul>
</nav>
</main>
${BEACON}
</body>
</html>
`;
}

export function sitemap() {
  const url = (loc) => `  <url>
    <loc>${loc}</loc>
    <xhtml:link rel="alternate" hreflang="ja" href="${BASE}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${BASE}en/"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${BASE}"/>
  </url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
${MARK}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${url(BASE)}
${url(`${BASE}en/`)}
  <url>
    <loc>${POSTER.url}</loc>
  </url>
  <url>
    <loc>${GUIDE.url}</loc>
  </url>
</urlset>
`;
}

// 脚の終わりの、ジャンルへ戻る道の印（間の字は本館の tools/sync-common.mjs --foot が入れるので、今の頁の字を引き継ぐ）
const GENRE = /<!-- yorozu-foot:begin genre mid -->.*?<!-- yorozu-foot:end -->/;
function withGenre(rel, html) {
  const f = path.join(ROOT, rel), now = fs.existsSync(f) && fs.readFileSync(f, 'utf8').match(GENRE);
  return html.replace(/<p class="links">.*?(?=<\/p>)/, (m) => m + (now ? now[0] : '<!-- yorozu-foot:begin genre mid --><!-- yorozu-foot:end -->'));
}

/** 書くもの: [相対パス, 中身] */
export function outputs() {
  const out = [['index.html', withGenre('index.html', page('ja', null))], ['en/index.html', page('en', null)], ['sitemap.xml', sitemap()], ['poster/index.html', withGenre('poster/index.html', posterPage())], ['guide.html', guidePage()]];
  for (let m = 1; m <= 12; m++) {
    const mm = String(m).padStart(2, '0');
    out.push([`m/${mm}/index.html`, page('ja', m)], [`en/m/${mm}/index.html`, page('en', m)]);
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  let ng = 0;
  for (const [rel, body] of outputs()) {
    const f = path.join(ROOT, rel);
    if (check) { const cur = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; if (cur !== body) { ng++; console.log(`NG ${rel}（node tools/build-pages.mjs で作り直す）`); } }
    else { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, body); }
  }
  if (check) { console.log(ng ? `${ng} 件が古い` : 'ページはひな形と同じ'); if (ng) process.exit(1); } else console.log(`${outputs().length} 件を書きました`);
}
