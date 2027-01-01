// Plays the recordings in voice/, one line after another, and marks on the page what is being read.
// Packs are plain scripts, so the game also works when opened straight from a folder.
const VOICE = (name, clips) => { Object.assign(Voice.clips, clips); };
const Voice = (() => {
  const packs = {}, urls = {}, audio = new Audio(), V = { clips: {}, on: true, missing: [], log: [] };
  let turn = 0, marked = null;
  const SILENCE = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA==';
  V.load = name => packs[name] = packs[name] || new Promise(done => { const s = document.createElement('script'); s.src = `voice/${name}.js`; s.onload = done; s.onerror = () => { delete packs[name]; done(); }; document.head.append(s); });
  // Phones only allow sound that starts with a tap, so the first tap plays a moment of silence through the same player.
  const prime = () => { removeEventListener('pointerup', prime, true); removeEventListener('keydown', prime, true); if (audio.src) return; audio.src = SILENCE; audio.play().catch(() => {}); };
  addEventListener('pointerup', prime, true); addEventListener('keydown', prime, true);
  const mark = e => { if (marked) marked.classList.remove('reading'); marked = e || null; if (e) { e.classList.add('reading'); if (e.closest('#sheet')) e.scrollIntoView({ block: 'nearest' }); } };
  const url = key => urls[key] = urls[key] || URL.createObjectURL(new Blob([Uint8Array.from(atob(V.clips[key]), c => c.charCodeAt(0))], { type: 'audio/mpeg' }));
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function clip(key) { return new Promise(done => { audio.onended = audio.onerror = () => done(true); audio.src = url(key); audio.play().catch(() => done(false)); V.cancel = () => done(false); }); }
  function device(text) { return new Promise(done => { // no recording yet: the phone or computer's own voice
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return done(true);
    const u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; u.onend = u.onerror = () => done(true); V.cancel = () => done(false); speechSynthesis.cancel(); speechSynthesis.speak(u); setTimeout(() => done(true), 1500 + text.length * 110); }); }
  V.stop = () => { turn++; mark(); audio.onended = audio.onerror = null; audio.pause(); if (window.speechSynthesis) speechSynthesis.cancel(); if (V.cancel) V.cancel(); V.cancel = null; };
  // lines: [who, text, element]. delay leaves room for a chime.
  V.say = async (lines, { delay = 120, force } = {}) => {
    V.stop(); if (!V.on && !force) return; const mine = turn;
    await wait(delay);
    for (const [who, text, e] of lines) {
      if (mine !== turn) return;
      const key = `${who}|${text}`;
      if (!V.clips[key]) await Promise.race([Promise.all(Object.values(packs)), wait(4000)]);
      if (mine !== turn) return;
      mark(e); V.log.push(key);
      if (V.clips[key]) { if (!await clip(key)) { if (mine === turn) mark(); return; } } else { V.missing.push(key); await device(text); }
      if (mine !== turn) return;
      await wait(140);
    }
    if (mine === turn) mark();
  };
  return V;
})();
