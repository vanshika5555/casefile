/**
 * Spoiler-free share cards: a JSON summary and a 1200×630 PNG for link previews
 * (WhatsApp, LinkedIn, X...). The killer is never named, so a shared daily result spoils nothing.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const assets = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets');
const FONTS = ['IMFellEnglish_400Regular.ttf', 'IMFellEnglish_400Regular_Italic.ttf', 'SpecialElite_400Regular.ttf'].map((f) => path.join(assets, 'fonts', f));
const LABEL = { easy: 'Easy', normal: 'Normal', nightmare: 'Nightmare' };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);

function wrap(text, max, lines) {
  const out = [];
  let cur = '';
  for (const w of String(text).split(/\s+/)) {
    if ((cur + ' ' + w).trim().length > max) {
      out.push(cur.trim());
      cur = w;
    } else cur += ' ' + w;
  }
  if (cur.trim()) out.push(cur.trim());
  if (out.length > lines) {
    out.length = lines;
    out[lines - 1] = out[lines - 1].replace(/.{0,2}$/, '…');
  }
  return out;
}

function portraitData(id) {
  try {
    if (!/^[a-z0-9-]+$/.test(id || '')) return null;
    return `data:image/jpeg;base64,${fs.readFileSync(path.join(assets, 'portraits', `${id}.jpg`)).toString('base64')}`;
  } catch {
    return null;
  }
}

/** what anyone with the link may see */
export function shareSummary(doc, owner) {
  const f = doc.file;
  const via = Object.values(doc.unlocked || {});
  return {
    id: String(doc._id),
    title: f.title,
    tagline: f.tagline,
    setting: { name: f.setting.name, era: f.setting.era },
    victim: { name: f.victim.name, portraitId: f.victim.portraitId || null },
    player: owner ? { displayName: owner.displayName, username: owner.username } : null,
    squad: (doc.members || []).length > 0,
    correct: !!doc.accusation?.correct,
    score: doc.accusation?.score || 0,
    difficulty: doc.difficulty || 'normal',
    daily: doc.daily || null,
    at: doc.accusation?.at || doc.updatedAt,
    stats: { rooms: (doc.searchedRooms || []).length, puzzles: via.filter((v) => v === 'solved').length },
  };
}

const cache = new Map();

export function shareCardPng(s, siteHost) {
  const hit = cache.get(s.id);
  if (hit) return hit;

  const title = wrap(s.title, 24, 2);
  const img = portraitData(s.victim.portraitId);
  const verdict = s.correct ? 'KILLER CAUGHT' : 'THE KILLER ESCAPED';
  const vw = verdict.length * 25 + 48;
  const meta = [s.daily ? `Daily case · ${s.daily}` : null, `${LABEL[s.difficulty]} difficulty`, `${s.stats.puzzles} puzzles cracked`].filter(Boolean).join('   ·   ');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="bg" cx="30%" cy="40%" r="80%"><stop offset="0" stop-color="#2a0b0d"/><stop offset="0.55" stop-color="#0d0707"/><stop offset="1" stop-color="#050505"/></radialGradient>
    <filter id="gray"><feColorMatrix type="saturate" values="0"/></filter>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <g transform="rotate(-3 230 330)">
    <rect x="70" y="105" width="320" height="420" fill="#e9e1cf"/>
    ${img ? `<image href="${img}" x="86" y="121" width="288" height="350" preserveAspectRatio="xMidYMid slice" filter="url(#gray)"/>` : '<rect x="86" y="121" width="288" height="350" fill="#151515"/>'}
    <rect x="86" y="121" width="288" height="350" fill="#500004" opacity="0.18"/>
    <text x="230" y="505" text-anchor="middle" font-family="Special Elite" font-size="20" fill="#1a1410">${esc(s.victim.name.toUpperCase())}</text>
    <g transform="rotate(-8 230 440)"><rect x="150" y="420" width="160" height="40" fill="none" stroke="#c4141f" stroke-width="4"/><text x="230" y="448" text-anchor="middle" font-family="Special Elite" font-size="22" letter-spacing="4" fill="#c4141f">DECEASED</text></g>
  </g>
  <text x="460" y="112" font-family="Special Elite" font-size="26" letter-spacing="10" fill="#e9e1cf">CASE<tspan fill="#c4141f">FILE</tspan></text>
  ${title.map((l, i) => `<text x="460" y="${195 + i * 70}" font-family="IM Fell English" font-size="64" fill="#efe6d2">${esc(l)}</text>`).join('')}
  <text x="460" y="${195 + title.length * 70 - 12}" font-family="IM Fell English" font-style="italic" font-size="28" fill="#c9a07a">${esc(wrap(s.tagline, 56, 1)[0])}</text>
  <g transform="rotate(-4 ${460 + vw / 2} 395)">
    <rect x="460" y="368" width="${vw}" height="56" fill="none" stroke="${s.correct ? '#c4141f' : '#8c847a'}" stroke-width="5"/>
    <text x="${460 + vw / 2}" y="406" text-anchor="middle" font-family="Special Elite" font-size="32" letter-spacing="5" fill="${s.correct ? '#c4141f' : '#8c847a'}">${verdict}</text>
  </g>
  <text x="460" y="505" font-family="IM Fell English" font-size="84" fill="#efe6d2">${s.score.toLocaleString('en-IN')}<tspan dx="14" font-size="34" fill="#8c847a">points</tspan></text>
  <text x="460" y="548" font-family="Special Elite" font-size="20" fill="#8c847a">${esc(meta)}</text>
  <text x="460" y="592" font-family="Special Elite" font-size="20" fill="#c9a07a">${s.player ? `${esc(s.player.displayName)}${s.squad ? ' and squad' : ''} · ` : ''}Can you do better? ${esc(siteHost)}</text>
</svg>`;

  const png = new Resvg(svg, { font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'IM Fell English' } }).render().asPng();
  if (cache.size > 200) cache.delete(cache.keys().next().value);
  cache.set(s.id, png);
  return png;
}
