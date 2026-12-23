// The page that floats over the world: map, story sheets, résumé, letter.
import { STONES, TOUR, byId, ME, RESUME } from './content.js';
import { GEMS } from './gems.js';
import { V, clamp, smooth, beside } from './kit.js';

const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Plain words for anyone who has never met these projects.
const DESC = { ruby: 'Who I am, my story so far', topaz: 'Animated films, 30 million views', emerald: 'Forecasting energy with AI', diamond: 'My physics research', pearl: 'An app that turns stories into songs', coral: 'A racing game you can play here', hessonite: 'First place, AI for skin care', sapphire: 'A machine that searches for jobs', cat: 'Quantum computing hackathon' };
const OUT = 'target="_blank" rel="noopener noreferrer"', link = l => `<a href="${esc(l[1])}" ${/^http/.test(l[1]) ? OUT : ''}>${esc(l[0])}</a>`;
const name = id => id === 'ruby' ? 'About me' : byId[id].short;
const INK = { ruby: ['#ffecef', '#a3245c'], topaz: ['#ffe9b8', '#8a4a00'], emerald: ['#d5f0dc', '#04603c'], diamond: ['#e8f1f3', '#1c5a78'], pearl: ['#fae3e0', '#7d2f4e'], coral: ['#ffe0d2', '#a83a12'], hessonite: ['#fbe0c4', '#7c3508'], sapphire: ['#dbe5fb', '#173a9c'], cat: ['#efebc4', '#565008'] };
const ART = {
  ruby: '<path d="M7 1h10l6 8-11 14L1 9z" fill="#ff6f9c"/><path d="M1 9h22L12 23z" fill="#ffae4a"/><path d="M7 9l5 14 5-14z" fill="#ff8a78"/><path d="M7 1h10l-5 8z" fill="#ffb3c9"/>', topaz: '<ellipse cx="12" cy="12" rx="11" ry="8.5" fill="#ffc62e"/><path d="M6 8h12l3 4-3 4H6l-3-4z" fill="#ffe48c"/>', emerald: '<path d="M6 1h12l4 4v14l-4 4H6l-4-4V5z" fill="#12a066"/><path d="M8 6h8l2 2v8l-2 2H8l-2-2V8z" fill="#5fdba6"/>', diamond: '<path d="M6 3h12l5 7-11 12L1 10z" fill="#dcebf0"/><path d="M1 10h22M8 10l4 12 4-12-4-7z" fill="#fff" stroke="#9fb9c2" stroke-width=".7"/>', pearl: '<circle cx="12" cy="12" r="10" fill="#f1dcd8"/><circle cx="8.5" cy="8" r="3" fill="#fff"/>', coral: '<path d="M12 23V12m0 4L5 9V4m0 5H1m11 3l6-6V1m0 5l5 1M12 12V5" stroke="#f0472c" stroke-width="3.4" stroke-linecap="round" fill="none"/>', hessonite: '<rect x="2" y="3" width="20" height="18" rx="7" fill="#d9772b"/><rect x="7" y="7.5" width="10" height="9" rx="3" fill="#f7b165"/>', sapphire: '<path d="M7 1h10l5 5v12l-5 5H7l-5-5V6z" fill="#2f5fe0"/><path d="M9 6h6l3 3v6l-3 3H9l-3-3V9z" fill="#83a4ff"/>', cat: '<ellipse cx="12" cy="12" rx="11" ry="9" fill="#9b8f2a"/><path d="M12 3q3 9 0 18-3-9 0-18" fill="#fffbd0"/>'
};
export function createUI({ S, audio, goto, leave, start, next }) {
  const intro = $('#intro'), go = $('#go'), top = $('#top'), am = $('#menu'), list = $('#list'), mopen = $('#mopen'), help = $('#help'), panel = $('#panel'), scroll = panel.querySelector('.scroll'), prompt = $('#prompt'), hint = $('#hint'), toast = $('#toast'), tools = $('#tools'), res = $('#resume'), let_ = $('#letter'), title = $('#title'), B = document.body.classList;
  list.innerHTML = ['ruby', ...TOUR.filter(i => i !== 'ruby')].map(id => `<button data-id="${id}"><svg viewBox="0 0 24 24" aria-hidden="true">${ART[id]}</svg><span><b>${esc(name(id))}</b>${esc(DESC[id])}</span><i>Seen</i></button>`).join('');
  const menu = v => { B.toggle('menu-open', v); mopen.setAttribute('aria-expanded', v); mopen.textContent = v ? 'Hide the list' : 'Projects'; };
  mopen.onclick = () => menu(!B.contains('menu-open')); list.onclick = e => { const b = e.target.closest('button'); if (b) { if (S.tour) S.ctx.tour(false); menu(false); goto(b.dataset.id); b.blur(); } };
  let kb = false; addEventListener('keydown', e => { if (e.key === 'Tab') kb = true; }, true); addEventListener('pointerdown', () => kb = false, true); // moving by keyboard? then focus follows the story
  const show = d => { if (!d.open) { d.showModal(); d.scrollTop = 0; } S.ctx?.mark?.(); }; $('#how').onclick = $('#how2').onclick = () => show(help); $('#helpgo').onclick = () => { help.close(); if (S.mode === 'fly') { menu(true); if (kb) list.querySelector('button').focus(); } }; $('#helptour').onclick = () => { help.close(); S.ctx.tour(true); };
  const cap = $('#caption');
  const labels = STONES.map(s => { const d = document.createElement('div'); d.innerHTML = `${esc(name(s.id))}<small>${esc(DESC[s.id])}</small>`; $('#labels').append(d); return { s, d, t: d.querySelector('small'), v: V() }; });

  const begin = brief => { toggleSound(true); audio.welcome(); S.ctx?.guide?.greet(brief); };
  go.onclick = () => { start(); begin(!!S.want); if (S.want) return goto(S.want); setTimeout(() => { if (S.mode === 'fly' && !S.auto && !S.tour && !document.querySelector('dialog[open]')) show(help); }, 1500); };
  $('#plain').onclick = () => resume(true); $('#ride').onclick = () => { S.ctx.tour(true); begin(true); }; $('#res').onclick = () => resume(true); $('#hi').onclick = () => letter(true); $('#home').onclick = () => goto('ruby'); $('#off').onclick = () => leave(); $('#nxt').onclick = () => next(); prompt.onclick = () => S.near && goto(S.near.id); 
  $('#rise').onclick = () => S.ctx.chart(S.mode !== 'map');
  $('#fold').onclick = () => { const s = panel.classList.toggle('shut'); B.toggle('sheet-in', !s); $('#fold').setAttribute('aria-label', s ? 'Open the story' : 'Fold the story away'); };
  // Pressing start turns the sound on; the button in the corner, and its twin in the help card, turn it off.
  const sounds = document.querySelectorAll('.snd'), SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9h5l6-5v16l-6-5H2z"/><path class="hear" d="M16.5 8.5q3 3.5 0 7M19.5 5.5q5.5 6.5 0 13"/><path class="mute" d="M16.5 9l6 6m0-6l-6 6"/></svg>';
  function showSound() { sounds.forEach(b => { b.classList.toggle('off', !audio.on); b.setAttribute('aria-label', audio.on ? 'Turn sound off' : 'Turn sound on'); b.innerHTML = SPEAKER + (audio.on ? '<span>Turn sound off</span><span class="tiny">Mute</span>' : '<span>Turn sound on</span><span class="tiny">Unmute</span>'); }); }
  function toggleSound(v) { audio.toggle(v); showSound(); }
  sounds.forEach(b => b.onclick = () => toggleSound()); showSound();

  // ---- résumé
  res.innerHTML = `<button class="close">Close</button><header><h2>Manik Sharma</h2><p>Computer science and physics graduate who builds AI products end to end, from vision and language pipelines to the web apps that ship them. Open to full-time new grad and entry-level roles.</p><p>Boston, MA &nbsp; <a href="mailto:${ME.email}">${ME.email}</a> &nbsp; ${link(['LinkedIn', ME.linkedin])} &nbsp; ${link(['GitHub', ME.github])}</p></header>
  <div class="cols"><section><h3>Projects</h3>${TOUR.filter(i => i !== 'ruby').map(i => byId[i]).map(s => `<h4>${esc(s.title)}</h4><p class="when">${esc(s.line)}</p><ul>${s.facts.filter(f => s.id !== 'coral').map(f => `<li><b>${esc(f[0])}</b> ${esc(f[1])}</li>`).join('')}<li>${esc(s.stack.join(', '))}</li></ul>${s.links.map(link).join(' &nbsp; ')}`).join('')}</section>
  <section><h3>Experience</h3>${RESUME.exp.map(e => `<h4>${esc(e[0])}</h4><p class="when">${esc(e[1])}<br>${esc(e[2])}</p><ul>${e[3].map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}<h3>Education</h3><h4>${esc(RESUME.edu[0])}</h4><p>${esc(RESUME.edu[1])}</p><p>${esc(RESUME.edu[2])}</p><h3>Awards</h3><ul class="plainlist">${RESUME.awards.map(a => `<li>${esc(a)}</li>`).join('')}</ul><h3>Skills</h3>${RESUME.skills.map(k => `<h4>${esc(k[0])}</h4><p class="when">${esc(k[1])}</p>`).join('')}</section></div>`;
  function resume(on) { on ? (show(res), res.scrollTop = 0) : res.close(); }
  let_.innerHTML = `<button class="close">Close</button><h2>Write to me</h2><p>Hiring, building something, or just enjoyed the visit? I read every letter.</p><label for="msg">Your letter</label><textarea id="msg" placeholder="Dear Manik," maxlength="6000"></textarea><div class="row"><button class="strong" id="send">Fold and send</button><a class="quiet" id="gm" href="https://mail.google.com/" ${OUT}>Open in Gmail</a><button class="quiet" id="copy">Copy my address</button></div><p>It opens in your own email app, addressed to <span class="addr">${ME.email}</span>. You can also find me on ${link(['LinkedIn', ME.linkedin])}.</p>`;
  function letter(on) { if (on) { let_.classList.remove('folding'); show(let_); $('#msg').focus(); } else let_.close(); }
  $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(ME.email); $('#copy').textContent = 'Copied'; } catch { $('#copy').textContent = 'Select it below'; } setTimeout(() => $('#copy').textContent = 'Copy my address', 1800); };
  // Long links are cut off or refused by some mail apps, so a long letter goes by clipboard instead.
  const SUBJECT = encodeURIComponent('Hello from your website'), mail = t => `mailto:${ME.email}?subject=${SUBJECT}&body=${encodeURIComponent(t)}`; let sending = false;
  $('#gm').onpointerdown = $('#gm').onfocus = $('#gm').onclick = () => { const t = encodeURIComponent($('#msg').value); $('#gm').href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(ME.email)}&su=${SUBJECT}&body=${t.length < 6000 ? t : ''}`; };
  $('#send').onclick = async () => {
    if (sending) return; sending = true; const m = $('#msg').value.trim(), long = mail(m).length > 1900; let copied = false; if (long) try { await navigator.clipboard.writeText(m); copied = true; } catch { }
    let_.classList.add('folding'); audio.fold(); setTimeout(() => { const a = document.createElement('a'); a.href = mail(long ? '' : m); a.click(); }, 800);
    setTimeout(() => { sending = false; let_.close(); let_.classList.remove('folding'); S.ctx?.wonders?.plane(); say(copied ? 'Your letter is on the clipboard, because it is too long for a mail link. Paste it into the email that opened.' : long ? `That letter is too long for a mail link. It is still under Write to me, so you can copy it and send it to ${ME.email}.` : `Your letter is in the air. If no email app opened, write to ${ME.email}.`, 9000); }, 1150);
  };
  for (const d of [res, let_, help]) { d.addEventListener('close', () => S.ctx?.mark?.()); (d.querySelector('.close') || {}).onclick = () => d.close(); d.addEventListener('click', e => { if (e.target === d && e.detail) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } }); }

  let ht, tt; const say = (t, ms = 5000) => { hint.textContent = t; hint.classList.add('show'); clearTimeout(ht); ht = setTimeout(() => hint.classList.remove('show'), ms); };
  // u is a link to open, or something to do
  function note(t, d, u, ms = 9000, verb = 'Have a look') {
    const act = typeof u === 'function'; toast.className = 'act show'; toast.innerHTML = `<b>${esc(t)}</b>${esc(d)}${act ? `<br><button>${esc(verb)}</button>` : u ? `<br><a href="${esc(u)}" ${OUT}>${esc(verb)}</a>` : ''}`; if (act) toast.querySelector('button').onclick = u;
    const hide = () => { if (toast.matches(':hover,:focus-within')) tt = setTimeout(hide, 1500); else toast.className = ''; }; clearTimeout(tt); tt = setTimeout(hide, ms);
  }
  const touch = matchMedia('(pointer:coarse)').matches; let shown = null, busy = false; am.addEventListener('pointerenter', () => busy = true); am.addEventListener('pointerleave', () => busy = false); top.addEventListener('pointerover', () => busy = true); top.addEventListener('pointerout', () => busy = false);
  return {
    say, note, resume, letter, toggleSound, reading: () => res.open || let_.open || help.open, busy: () => busy || res.open || let_.open || help.open, panelOpen: () => !panel.hidden && !panel.classList.contains('shut'),
    loaded(id, k) { am.querySelector(`[data-id=${id}]`).classList.add('built'); go.style.setProperty('--load', k); },
    ready() { go.disabled = $('#ride').disabled = false; go.querySelector('span').textContent = 'Explore my website'; B.remove('booting'); },
    // someone followed a link to one project: the same start button takes them straight there
    want(id) { S.want = id; const s = go.querySelector('small'); s.hidden = !id; if (id) s.textContent = `Starts at ${name(id)}`; },
    fail(webgl) { go.hidden = $('#ride').hidden = $('.loud').hidden = true; B.remove('booting'); $('#plain').className = 'gem-btn'; $('#plain').style.setProperty('--load', 1); $('.lede').textContent = webgl ? 'This browser can’t draw the 3D world, which needs WebGL. Everything in it is also in my résumé.' : 'The 3D world did not load this time. Reloading the page usually helps. Everything in it is also in my résumé.'; },
    intro(on) { intro.classList.toggle('gone', !on); top.hidden = am.hidden = on; B.toggle('flying', !on); },
    hints() { },
    travel(id) { menu(false); B.toggle('touring', !!S.tour); title.classList.remove('on'); cap.classList.remove('show'); panel.hidden = tools.hidden = true; B.remove('docked', 'sheet-in'); B.add('flying'); if (id) { document.documentElement.style.setProperty('--hue', GEMS[id].css); hint.classList.remove('show'); } },
    map(on) { menu(false); labels.forEach(l => l.w = 0); hint.classList.remove('show'); B.toggle('map', on); $('#rise').textContent = on ? 'Back down' : 'See it all from above'; tools.innerHTML = ''; tools.hidden = !on; if (on) { const R = document.documentElement.style; R.setProperty('--hue', '#ffc46b'); R.setProperty('--on', '#10224a'); S.ctx.setting.tools(tools); } },
    prompt(id) { if (id === shown) return; shown = id; prompt.hidden = !id; if (id) { prompt.textContent = id === 'ruby' ? 'Read about me' : `Visit ${byId[id].short}`; prompt.style.setProperty('--hue', GEMS[id].css); prompt.classList.toggle('dark', ['diamond', 'pearl', 'topaz', 'cat'].includes(id)); } },
    dock(id) {
      menu(false);
      hint.classList.remove('show');
      const s = byId[id], [sheet, deep] = INK[id], g = GEMS[id], w = S.w[id], R = document.documentElement.style; R.setProperty('--hue', g.css); R.setProperty('--on', ['diamond', 'pearl', 'topaz', 'cat'].includes(id) ? '#10224a' : '#fff'); panel.style.setProperty('--sheet', sheet); panel.style.setProperty('--deep', deep);
      if (S.tour) { cap.innerHTML = `<b>${esc(s.title)}</b><span>${esc(s.line)}</span><em>${esc(s.facts[0].join(' '))}</em>`; setTimeout(() => S.tour && S.at === id && cap.classList.add('show'), 900); setTimeout(() => { if (S.tour && S.at === id && ['topaz', 'diamond', 'sapphire'].includes(id)) { w.tools(tools); tools.querySelector('button')?.click(); } }, 2300); }
      title.textContent = id === 'ruby' || S.tour ? '' : s.short; title.classList.remove('on'); void title.offsetWidth; title.classList.add('on');
      scroll.innerHTML = `<h2>${esc(s.title)}</h2><p class="line">${esc(s.line)}</p>${S.ctx?.guide ? `<button id="hear" class="snd">${SPEAKER}<span>Hear me explain it</span></button>` : ''}${s.body.map(b => `<p>${esc(b)}</p>`).join('')}<ul class="facts">${s.facts.map(f => `<li><b>${esc(f[0])}</b><span>${esc(f[1])}</span></li>`).join('')}</ul>${s.stack ? `<p class="stack">${esc(s.stack.join(', '))}</p>` : ''}<div class="links">${s.links.map(link).join('')}</div><p class="lore">${esc(g.name)} sits in the ${s.dir === null ? 'center' : s.dirName} of the setting and belongs to ${g.planet === 'Sun' || g.planet === 'Moon' ? 'the ' : ''}${g.planet}.${id === 'ruby' ? ` Campus footprints © OpenStreetMap contributors.${S.ctx?.guide ? ' My figure here was measured from photos of me. The voice is a ready-made one from ElevenLabs.' : ''}` : ''}</p>`;
      const hear = $('#hear'); if (hear) hear.onclick = () => S.ctx.guide.toggle(); scroll.scrollTop = 0; const n = TOUR[(TOUR.indexOf(id) + 1) % TOUR.length]; $('#nxt').textContent = `Next: ${name(n)}`;
      setTimeout(() => { if (S.at !== id || S.tour) return; cap.classList.remove('show'); panel.hidden = false; panel.classList.remove('shut', 'in'); void panel.offsetWidth; panel.classList.add('in'); if (kb) scroll.focus({ preventScroll: true }); setTimeout(() => panel.classList.remove('in'), 950); B.add('sheet-in'); w.tools?.(tools); tools.hidden = !w.tools; }, S.snap || S.t < 1 ? 0 : id === 'coral' ? 700 : 1300);
      B.add('docked'); B.remove('flying'); B.toggle('touring', !!S.tour); prompt.hidden = true; shown = null; am.querySelectorAll('button').forEach(b => b.classList.toggle('here', b.dataset.id === id));
    },
    undock() { if (innerWidth > 860 && innerHeight > 520 && !S.tour) menu(true); if (kb) mopen.focus(); panel.hidden = tools.hidden = true; tools.innerHTML = ''; B.remove('docked', 'sheet-in'); B.add('flying'); B.toggle('touring', !!S.tour); am.querySelectorAll('.here').forEach(b => b.classList.remove('here')); },
    shut(v) { panel.classList.toggle('shut', v); B.toggle('sheet-in', !v); },
    collect(id, n) { am.querySelector(`[data-id=${id}]`).classList.add('found'); if (n > 1 && n < 9) setTimeout(() => S.at === id && !S.ctx.guide?.talking && say(`You have seen ${n} of 9 projects.`, 4200), 1500); },
    hearing(on) { const b = $('#hear'); if (b) { b.classList.toggle('off', on); b.querySelector('span').textContent = on ? 'Stop talking' : 'Hear me explain it'; } },
    closeTop() { if (toast.classList.contains('act')) { toast.className = ''; return true; } return false; },
    paint([night, warm]) { const s = document.documentElement.style, k = c => Math.round(c * 255); const [a, b] = [night, warm].map(c => { const o = c.clone().convertLinearToSRGB(); return `${k(o.r)} ${k(o.g)} ${k(o.b)}`; }); s.setProperty('--n', a); s.setProperty('--gold', `rgb(${b})`); },
    update(dt, camera, worlds) {
      if (S.mode === 'boot' || S.mode === 'intro') return;
      const W = innerWidth, H = innerHeight; for (const l of labels) {
        const w = worlds[l.s.id]; if (!w) continue; l.v.copy(w.pos).y += l.s.id === 'ruby' ? 50 : 62; const d = l.v.distanceTo(camera.position); l.v.project(camera); const map = S.mode === 'map', on = (map || (S.mode === 'fly' && camera.position.y > -120)) && l.v.z < 1 && Math.abs(l.v.x) < 1.1 && Math.abs(l.v.y) < 1.15 && (!S.auto || S.auto.id === l.s.id);
        l.o = clamp((l.o || 0) + (on ? dt * 3 : -dt * 4)); const o = l.o * (map ? (S.ctx.setting.lit(l.s.id) ? 1 : .28) : smooth(780, 560, d) * smooth(50, 90, d)); l.d.style.opacity = o; if (o > .01) { l.d.style.transform = `translate(${(map && W < 600 ? clamp((l.v.x * .5 + .5) * W, (l.w ||= l.d.offsetWidth * .36) + 4, W - 4 - l.w) : (l.v.x * .5 + .5) * W).toFixed(1)}px,${((-l.v.y * .5 + .5) * H).toFixed(1)}px) translate(-50%,-100%) scale(${map ? (W < 600 ? .7 : .95) : clamp(1.25 - d / 900, .62, 1.1).toFixed(3)})`; }
      }
    }
  };
}
