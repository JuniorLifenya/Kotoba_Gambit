import { createWorld } from "./Kotoba_world.js";

// Connections to your site
const HOME = '/';                  // your projects page
const BOARD1 = '/Kotoba_Arena';    // your Board I page

const $ = id => document.getElementById(id);
const ui = $('ui'), bubble = $('bubble'), meter = $('meter');
const preview = !location.hostname || /claude/.test(location.hostname);
$('home').href = HOME;

const world = createWorld($('gl'), bubble);

// ---- Demo: build your own sentence from your kit ----
const TURNS = [
  { ask: '', hint: 'Someone is waiting. Open the conversation.', kit: ['こんにちは', 'どうも', 'はじめまして'], ok: {
    'こんにちは': [10, 'こんにちは！', 'Hello!'],
    'どうも': [4, 'あ、どうも。', 'Oh, hi.'],
    'はじめまして': [18, 'はじめまして、花です。', 'Nice to meet you, I’m Hana.'],
    'どうもはじめまして': [22, 'こちらこそ。花です。', 'Likewise. I’m Hana.'],
    'こんにちははじめまして': [20, 'はじめまして、花です！', 'Nice to meet you, I’m Hana!'] } },
  { ask: 'お名前は？', hint: 'She asks your name. You are Alex (アレックス).', kit: ['私は', 'アレックス', 'です', 'よろしく'], ok: {
    'アレックスです': [14, 'アレックスさんですね。', 'So you’re Alex.'],
    '私はアレックスです': [10, 'アレックスさんですね。', 'So you’re Alex. (Japanese often drops 私は.)'],
    'アレックスですよろしく': [22, 'こちらこそ、よろしく！', 'Good to meet you too!'],
    '私はアレックスですよろしく': [18, 'よろしくね！', 'Good to meet you!'] } },
  { ask: '', hint: 'Keep her talking, or say goodbye.', kit: ['趣味は', '何', 'ですか', 'またね'], ok: {
    '趣味は何ですか': [22, '読書です。', 'Reading.'],
    '趣味は何': [6, 'えっと…読書。', 'Um… reading. (Casual for a first meeting.)'],
    'またね': [-10, 'え、もう？またね。', 'Oh, already? See you.'] } }
];

let view = 'welcome', turn, bond, words, note;
const speak = (ja, en) => { bubble.innerHTML = `<span lang="ja">${ja}</span><small>${en}</small>`; };
const reset = () => { turn = 0; bond = 30; words = []; note = TURNS[0].hint; speak('……', 'She hasn’t noticed you yet.'); };
const btn = (label, data, cls = '') => `<button class="${cls}" ${data}>${label}</button>`;

const VIEWS = {
  welcome: () => `<h1 lang="ja">言葉</h1><p>Welcome. Learn by actually constructing your own language.</p>${btn('Play the demo', 'data-go="demo"', 'go')}`,
  demo: () => {
    const t = TURNS[turn];
    if (!t || bond < 20) return `<h2>${bond < 20 ? 'The conversation faded.' : 'You reached the end.'}</h2><p>Bond ${bond}. ${turn} of 3 turns held. ${bond * turn} XP.</p>${btn('Try again', 'data-act="again"')}${btn('Meet your sensei', 'data-go="sensei"', 'go')}`;
    return `<p>${note}</p><p class="say" lang="ja">${words.join('')}</p><div>${t.kit.map(w => btn(w, `data-w="${w}" lang="ja"`)).join('')}</div>${btn('Undo', 'data-act="undo"')}${btn('Say it', 'data-act="say"', 'go')}`;
  },
  sensei: () => `<h2>Your senseis</h2><div class="cols"><div><b>Daniel Sensei</b>序盤. How a conversation begins.</div><div><b>？？？</b>中盤. Appears when you can disagree.</div><div><b>？？？</b>終盤. Not yet ready to be seen.</div></div>${btn('See the two paths', 'data-go="modes"', 'go')}`,
  modes: () => `<h2>Two paths</h2><div class="cols"><div><b>縁 Connect</b>Two players, one bond. Go as far as you can, timed or endless.</div><div><b>試練 Trials</b>Side by side against your partner’s parents, the principal or an interviewer.</div></div><a class="btn go" data-out href="${BOARD1}">Start Board I</a>${btn('Replay the demo', 'data-go="demo"')}`
};

function render() {
  document.body.dataset.scene = view;
  meter.hidden = bubble.hidden = view !== 'demo';
  meter.querySelector('i').style.width = bond + '%';
  $('bond').textContent = bond;
  world.go(view);
  ui.innerHTML = VIEWS[view]();
}

function say() {
  const line = words.join('');
  if (!line) return;
  const hit = TURNS[turn].ok[line];
  const gain = hit ? hit[0] : -6;
  bond = Math.max(0, Math.min(100, bond + gain));
  words = [];
  if (hit) {
    const next = TURNS[++turn];
    speak(hit[1] + (next?.ask || ''), hit[2]);
    note = `縁 ${gain > 0 ? '+' : ''}${gain}. ${next ? next.hint : ''}`;
  } else {
    speak('？', 'She didn’t catch that.');
    note = `縁 ${gain}. Try another combination.`;
  }
}

document.addEventListener('click', e => {
  const out = e.target.closest('a[data-out]');
  if (out && preview) { e.preventDefault(); out.textContent = `${out.getAttribute('href')} works on your site`; return; }
  const b = e.target.closest('button');
  if (!b) return;
  const { w, act, go } = b.dataset;
  if (go) { location.hash = go; return; }
  if (w) words.push(w);
  if (act === 'undo') words.pop();
  if (act === 'say') say();
  if (act === 'again') reset();
  render();
});
function route() {
  const h = location.hash.slice(1);
  view = VIEWS[h] ? h : 'welcome';
  if (view === 'demo') reset();
  render();
}
addEventListener('hashchange', route);

reset(); route();