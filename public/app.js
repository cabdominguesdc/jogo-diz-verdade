/* =====================================================================
   DIZ LÁ A VERDADE! — aplicação do jogador (telemóvel)
   Jogo criado por Sandra Domingues
   ===================================================================== */
'use strict';
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const app = $('#app');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LS = {
    get(k) { try { return localStorage.getItem((window.DLV_LS_PREFIX || '') + k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem((window.DLV_LS_PREFIX || '') + k, v); } catch (e) {} },
  };
  const params = new URLSearchParams(location.search);
  let code = (params.get('sala') || (location.pathname.match(/^\/s\/([A-Za-z0-9]+)/) || [])[1] || '').toUpperCase();

  const AUTORA = 'Sandra Domingues';
  const S = {
    step: 'splash', state: null, offset: 0, es: null, pid: null, hostKey: null,
    setup: { mode: 'individual', nTeams: 2, target: 100, temas: ['natal'], email: LS.get('dlv:email') || '' },
    share: null,
    lastHtml: '', roomError: '', joinCode: '',
  };
  function loadIds() { if (!code) return; S.pid = LS.get(`dlv:${code}:pid`); S.hostKey = LS.get(`dlv:${code}:host`); }
  loadIds();
  const srvNow = () => Date.now() + S.offset;
  const RAIZ = window.DLV_PATH || '/';   // endereço da página do jogo (muda só no modo de experiência)
  const link = () => `${location.origin}/?sala=${code}`;

  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
  }

  // ===================================================================
  //  SONS — sintetizados no próprio telemóvel (sem ficheiros).
  //  Para usar sons próprios, coloque ficheiros em public/sons/ com
  //  estes nomes: certo, ohhh, riso, hohoho, mham, bacalhau, rabanadas,
  //  flash, vencedor, palmas, tambor  (.mp3, .ogg ou .wav)
  // ===================================================================
  const Snd = {
    ctx: null, files: {}, bufs: {}, raw: {}, base: '/sons/', voice: null, muted: LS.get('dlv:mute') === '1',
    unlock() {
      try {
        if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (this.ctx.state === 'suspended') this.ctx.resume();
        Object.keys(this.raw).forEach((k) => this.decode(k));
      } catch (e) {}
      if ('speechSynthesis' in window && !this._warm) {
        this._warm = true;
        const pickVoice = () => {
          const vs = speechSynthesis.getVoices();
          this.voice = vs.find((v) => /pt[-_]PT/i.test(v.lang)) || vs.find((v) => /^pt/i.test(v.lang)) || null;
        };
        pickVoice(); speechSynthesis.onvoiceschanged = pickVoice;
        const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u);
      }
    },
    // os ficheiros de som são descodificados para o sistema de áudio do telemóvel,
    // para tocarem a qualquer momento (o iPhone bloqueia sons que não venham de um toque)
    async loadFiles(list) {
      try { list = list || await (await fetch('/api/sons')).json(); } catch (e) { return; }
      for (const f of list) {
        const k = f.replace(/\.[^.]+$/, '').toLowerCase();
        this.files[k] = f;
        fetch(this.base + f).then((r) => r.arrayBuffer()).then((ab) => { this.raw[k] = ab; this.decode(k); }).catch(() => {});
      }
    },
    decode(k) {
      if (!this.ctx || !this.raw[k] || this.bufs[k]) return;
      const ab = this.raw[k]; this.raw[k] = null;
      try { this.ctx.decodeAudioData(ab, (b) => { this.bufs[k] = b; }, () => {}); } catch (e) {}
    },
    file(name) {
      const k = String(name).toLowerCase();
      if (this.bufs[k] && this.ctx) {
        try { const src = this.ctx.createBufferSource(); src.buffer = this.bufs[k]; src.connect(this.ctx.destination); src.start(); return true; } catch (e) {}
      }
      const f = this.files[k]; if (!f) return false;
      try { const a = new Audio(this.base + f); a.play().catch(() => {}); return true; } catch (e) { return false; }
    },
    tone(freq, t0, dur, { type = 'sine', gain = 0.18, to = null, vib = 0 } = {}) {
      const c = this.ctx; if (!c) return;
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 6; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur); }
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
    },
    noise(t0, dur, { gain = 0.25, freq = 3000, q = 1, type = 'bandpass' } = {}) {
      const c = this.ctx; if (!c) return;
      const len = Math.max(1, Math.floor(c.sampleRate * dur)), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + t0;
      s.buffer = b; f.type = type; f.frequency.value = freq; f.Q.value = q;
      g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(c.destination); s.start(t); s.stop(t + dur);
    },
    say(text, { pitch = 1, rate = 1, delay = 0 } = {}) {
      if (this.muted || !('speechSynthesis' in window)) return;
      setTimeout(() => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'pt-PT'; if (this.voice) u.voice = this.voice;
        u.pitch = pitch; u.rate = rate; u.volume = 1;
        speechSynthesis.cancel(); speechSynthesis.speak(u);
      }, delay);
    },
    santa(text, delay = 0) { this.say(text, { pitch: 0.1, rate: 0.78, delay }); },   // voz grossa e rouca
    play(name) {
      if (this.muted) return;
      this.unlock();
      if (this.file(name)) {
        if (name === 'vencedor') this.say('Temos um vencedor!', { pitch: 0.9, rate: 0.95, delay: 5200 });
        return;
      }
      const T = this.tone.bind(this), N = this.noise.bind(this);
      switch (name) {
        case 'pop': T(660, 0, 0.08, { type: 'triangle', gain: 0.12, to: 990 }); break;
        case 'tick': T(1200, 0, 0.05, { type: 'square', gain: 0.06 }); break;
        case 'nova': T(523, 0, 0.12, { type: 'triangle' }); T(784, 0.1, 0.18, { type: 'triangle' }); break;
        case 'suaVez': [784, 988, 1175, 1568].forEach((f, i) => T(f, i * 0.08, 0.2, { type: 'triangle', gain: 0.15 })); N(0, 0.6, { freq: 9000, gain: 0.05 }); break;
        case 'certo': [523, 659, 784, 1047].forEach((f, i) => T(f, i * 0.09, 0.25, { type: 'triangle', gain: 0.2 })); break;
        case 'ohhh':   // trombone triste «uá-uá-uá-uáááá» + voz
          [[392, 0], [370, 0.35], [349, 0.7]].forEach(([f, t]) => T(f, t, 0.32, { type: 'sawtooth', gain: 0.09 }));
          T(330, 1.05, 1.1, { type: 'sawtooth', gain: 0.1, vib: 8 });
          this.say('Óóóóhhh… tenta de novo!', { pitch: 0.5, rate: 0.85, delay: 300 });
          break;
        case 'riso':   // gargalhada
          for (let i = 0; i < 9; i++) { T(520 - i * 18, i * 0.13, 0.1, { type: 'sawtooth', gain: 0.07, to: 380 - i * 15 }); N(i * 0.13, 0.09, { freq: 1100, q: 3, gain: 0.12 }); }
          T(300, 1.25, 0.3, { type: 'triangle', to: 900, gain: 0.12 });
          this.say('Ah! Ah! Ah! Ah! Ah! Ah! Ah!', { pitch: 1.6, rate: 1.25 });
          break;
        case 'hohoho':
          for (let i = 0; i < 8; i++) N(i * 0.14, 0.08, { freq: 7000, q: 6, gain: 0.12 });
          this.santa('Ho! Ho! Ho!');
          break;
        case 'mham': this.say('Mham, mham… que delícia!', { pitch: 1.1, rate: 0.9 }); break;
        case 'bacalhau': this.santa('Teu bacalhau é mesmo uma beleza, és a portuguesa com teu prato especial!'); break;
        case 'rabanadas': this.santa('Queremos rabanadas quentinhas e douradas!'); break;
        case 'flash': N(0, 0.04, { freq: 5000, q: 0.5, gain: 0.5 }); T(2400, 0.02, 0.04, { type: 'square', gain: 0.08 }); N(0.05, 0.35, { freq: 8000, gain: 0.08 }); break;
        case 'tambor': for (let i = 0; i < 26; i++) N(i * 0.07, 0.06, { freq: 180, q: 0.8, gain: 0.35, type: 'lowpass' }); N(1.85, 0.5, { freq: 6000, gain: 0.3 }); T(98, 1.85, 0.5, { type: 'sine', gain: 0.4 }); break;
        case 'palmasCurta': for (let i = 0; i < 9; i++) N(i * 0.05 + Math.random() * 0.03, 0.045, { freq: 1800 + Math.random() * 1500, q: 1.5, gain: 0.22 }); break;
        case 'bravo':
          for (let i = 0; i < 30; i++) N(i * 0.06 + Math.random() * 0.04, 0.05, { freq: 1800 + Math.random() * 1500, q: 1.5, gain: 0.18 });
          this.say('Bravo! Bravo!', { pitch: 0.8, rate: 0.85, delay: 200 });
          break;
        case 'podio':
        case 'palmas': for (let i = 0; i < 30; i++) N(i * 0.06 + Math.random() * 0.04, 0.05, { freq: 1800 + Math.random() * 1500, q: 1.5, gain: 0.25 }); break;
        case 'vencedor':
          [[523, 0, 0.15], [523, 0.16, 0.15], [523, 0.32, 0.15], [659, 0.5, 0.5], [587, 1.0, 0.18], [659, 1.2, 0.18], [784, 1.4, 0.9]].forEach(([f, t, d]) => { T(f, t, d, { type: 'square', gain: 0.08 }); T(f / 2, t, d, { type: 'triangle', gain: 0.1 }); });
          this.say('Temos um vencedor!', { pitch: 0.9, rate: 0.95, delay: 2300 });
          break;
        default: break;
      }
    },
  };
  Snd.loadFiles();
  window.DLV_SONS = Snd;            // usado pela página de teste de sons (sons.html)
  if (!app) return;

  // sons natalícios conforme o texto da resposta escolhida
  function natalSound(txt) {
    const t = String(txt || '').toLowerCase();
    if (/pai natal|pais natais/.test(t)) return 'hohoho';
    if (/bacalhau/.test(t)) return 'bacalhau';
    if (/rabanad/.test(t)) return 'rabanadas';
    if (/sobremesa|bolo|doces|pastel|bolacha|leite-creme|delícia|leitão/.test(t)) return 'mham';
    if (/fotografia|fotos?\b|câmara|feed|redes sociais/.test(t)) return 'flash';
    return null;
  }
  const splitOpt = (o) => { const i = o.indexOf(' — '); return i < 0 ? [o, ''] : [o.slice(0, i), o.slice(i + 3)]; };

  function confetti() {
    const box = document.createElement('div'); box.className = 'confetti';
    const cols = ['#f6c445', '#b3202e', '#fff7e8', '#1f9d55', '#ffffff', '#e2515c'];
    for (let i = 0; i < 90; i++) {
      const el = document.createElement('i');
      el.style.left = `${Math.random() * 100}%`; el.style.background = cols[i % cols.length];
      el.style.animationDuration = `${2.5 + Math.random() * 3}s`; el.style.animationDelay = `${Math.random() * 1.2}s`;
      el.style.transform = `rotate(${Math.random() * 360}deg)`;
      box.appendChild(el);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 7000);
  }

  // ===================================================================
  //  LIGAÇÃO AO SERVIDOR
  // ===================================================================
  async function api(path, body, method = 'POST') {
    const r = await fetch(`/api/${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: method === 'POST' ? JSON.stringify(body || {}) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || 'Erro de ligação. Tenta outra vez.'); e.status = r.status; throw e; }
    return j;
  }
  const act = (type, extra = {}) => api(`${code}/acao`, { pid: S.pid, type, ...extra }).catch((e) => toast(e.message));

  function connect() {
    if (S.es) S.es.close();
    const es = new EventSource(`/api/${code}/eventos${S.pid ? `?pid=${encodeURIComponent(S.pid)}` : ''}`);
    S.es = es;
    es.onmessage = (e) => {
      const st = JSON.parse(e.data);
      S.offset = st.now - Date.now();
      onState(st);
    };
    es.onerror = async () => {
      if (es.readyState !== 2) return;            // o navegador volta a tentar sozinho
      try { await api(`${code}/existe`, null, 'GET'); setTimeout(connect, 1500); }
      catch (e) {
        if (e.status === 404) { S.roomError = e.message; render(true); }
        else setTimeout(connect, 2500);           // sem rede por momentos (túnel, Wi-Fi a mudar…): tenta outra vez
      }
    };
  }

  function onState(st) {
    const prev = S.state;
    if (S.pid && !st.me) { S.pid = null; LS.set(`dlv:${code}:pid`, ''); }
    S.state = st;
    if (S.step === 'game') triggerSounds(prev, st);
    render();
  }

  function triggerSounds(p, s) {
    if (!p || !s.me) return;
    const r = s.round, pr = p.round;
    if (s.phase === 'lobby' && p.players.length < s.players.length) Snd.play('pop');
    if (s.phase === 'intro' && p.phase !== 'intro') introSounds(s);
    if (s.phase === 'question' && (p.phase !== 'question' || !pr || pr.n !== r.n)) {
      Snd.play(r.isFocus ? 'suaVez' : 'nova');
      if (r.isFocus && navigator.vibrate) navigator.vibrate([90, 60, 90]);
    }
    if (s.phase === 'reveal' && (p.phase !== 'reveal' || !pr || pr.n !== r.n)) revealSounds(s);
    if (r && pr && pr.n === r.n && ((r.taps || 0) > (pr.taps || 0) || (r.repTaps || 0) > (pr.repTaps || 0))) clapSound();
    if (s.phase === 'reveal' && r.performer && r.performer.id === s.me.id && !(pr && pr.performer)) { if (navigator.vibrate) navigator.vibrate(200); }
    if (s.phase === 'winner' && p.phase !== 'winner') { Snd.play('vencedor'); confetti(); }
    if (s.phase === 'final' && p.phase !== 'final') { Snd.play('podio'); confetti(); }
  }
  function clapSound() {                // palmas curtas, no máximo 2 vezes por segundo
    const t = Date.now(); if (t - (clapSound.t || 0) < 450) return;
    clapSound.t = t; Snd.play('palmasCurta');
  }
  function revealSounds(s) {
    const res = s.round.result, me = s.me.id;
    if (res.passou) return Snd.play('ohhh');
    if (res.todosIguais) return Snd.play('riso');
    if (res.tipo === 'escolha' || res.tipo === 'simnao') {
      if (res.semResposta || res.ninguem) return Snd.play('ohhh');
      const g = res.myGuess;
      return Snd.play(g && !g.correct ? 'ohhh' : 'certo');
    }
    if (res.tipo === 'desafio') {
      if (res.fa && res.fa.pid === me) { Snd.play('palmas'); setTimeout(() => Snd.play('bravo'), 1700); if (navigator.vibrate) navigator.vibrate([100, 80, 100]); return; }
      return Snd.play('palmas');
    }
    Snd.play('certo');
  }
  function introSounds(s) {
    const n = s.players.length, el = srvNow() - s.introStart;
    for (let i = 0; i < n; i++) { const d = i * 1300 - el; if (d >= -100) setTimeout(() => Snd.play('tick'), Math.max(0, d)); }
    const dd = n * 1300 - el; if (dd >= 0) setTimeout(() => Snd.play('tambor'), dd);
  }

  // ===================================================================
  //  ECRÃS
  // ===================================================================
  // flocos de neve a cair do céu (posição, tamanho e velocidade ao acaso)
  const FLOCOS = Array.from({ length: 46 }, () => {
    const size = (2 + Math.random() * 5).toFixed(1), dur = (5 + Math.random() * 7).toFixed(1);
    return `<i style="left:${(Math.random() * 100).toFixed(1)}%;width:${size}px;height:${size}px;animation-duration:${dur}s,${(2 + Math.random() * 3).toFixed(1)}s;animation-delay:-${(Math.random() * 12).toFixed(1)}s,-${(Math.random() * 3).toFixed(1)}s;opacity:${(0.55 + Math.random() * 0.45).toFixed(2)}"></i>`;
  }).join('');
  const HERO = `
  <div class="scene" data-act="casa-riso" role="img" aria-label="Casa de Natal coberta de neve, com gargalhadas a sair das janelas, e um elfo sentado à frente">
    <img class="casa" src="/casa.webp" alt="" draggable="false">
    <div class="elfo"><img class="corpo" src="/elfo-corpo.webp" alt="" draggable="false"><img class="cabeca" src="/elfo-cabeca.webp" alt="" draggable="false"></div>
    <div class="flocos" aria-hidden="true">${FLOCOS}</div>
    <span class="lol" style="left:73%;top:30%;animation-delay:0s">Ah ah ah!</span>
    <span class="lol" style="left:52%;top:13%;animation-delay:.8s">😂</span>
    <span class="lol" style="left:68%;top:51%;animation-delay:1.6s">Ha ha ha!</span>
    <span class="lol" style="left:45%;top:62%;animation-delay:2.4s">Hi hi hi!</span>
    <span class="lol" style="left:80%;top:66%;animation-delay:3.2s">🤣</span>
    <span class="lol" style="left:40%;top:34%;animation-delay:4s">Ho ho ho!</span>
  </div>`;

  function timerHtml(deadline, total) {
    return `<div class="timer"><div class="bar"><div class="fill" data-deadline="${deadline}" data-total="${total}"></div></div><div class="secs" data-deadline-secs="${deadline}"></div></div>`;
  }
  function optHtml(o, i, cls, act2 = 'answer') {
    const [b, s] = splitOpt(o);
    return `<button class="opt ${cls}" data-act="${act2}" data-i="${i}"><b>${esc(b)}</b>${s ? `<span>${esc(s)}</span>` : ''}</button>`;
  }
  const nameOf = (st, id) => (st.players.find((p) => p.id === id) || {}).name || '?';
  const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  function screenSplash() {
    return `<div class="grow stack center fade-in" style="display:flex;flex-direction:column;justify-content:center">
      <div class="logo">🎄🎉 DIZ LÁ A VERDADE!<small>Será que me conheces? 🤔😂</small></div>
      ${HERO}
      <div class="spacer"></div>
      <button class="btn" data-act="splash-go">${code ? 'Vamos a isso! 🎉' : 'Começar 🎉'}</button>
      ${S.pid && code ? '' : '<p class="small" style="margin:14px 0 0">Primeiro, uma explicação rápida de como se joga. 😉</p>'}
      <p class="small" style="margin:0;opacity:.8">👆 Toca no ecrã para ouvires as gargalhadas da casa!</p>
      <p class="small muted">🔊 <b>Liga o som</b> e desliga o modo silencioso — o Pai Natal tem coisas para dizer!</p>
      <p class="credit">Um jogo criado por ${AUTORA}</p>
    </div>`;
  }

  // ---------- ecrã de entusiasmo: o objetivo é rir e conviver
  function screenMotiva() {
    return `<div class="stack fade-in">
      <div class="h2 center">🎉 Atenção, atenção: aqui ninguém está a fazer um exame!</div>
      <div class="card stack">
        <p style="margin:0">O objetivo deste jogo não é ganhar, nem acertar em tudo, nem provar que és a pessoa mais esperta da mesa. O objetivo é <b>rir até doer a barriga</b>, conviver e descobrir aquelas coisas que nunca pensaste saber sobre quem está ao teu lado. 😏</p>
        <div class="hint"><b>Por isso, regras de ouro:</b>
          <ul style="margin:6px 0 0;padding-left:18px">
            <li>😂 Rir é obrigatório. Rir alto ainda é melhor.</li>
            <li>🙈 Fazer figuras tristes é altamente recomendado.</li>
            <li>🤝 Os pontos contam… mas as gargalhadas contam muito mais.</li>
            <li>📵 O telemóvel é só para jogar: os olhos ficam na mesa, onde está a diversão!</li>
          </ul></div>
        <p style="margin:0">No fim, o pódio é só um pormenor. O verdadeiro prémio é a história que vais contar amanhã: <i>«Nem imaginas o que a Fulana respondeu!»</i> 🤣</p>
      </div>
      <p class="center" style="margin:0;font-weight:900;font-size:18px">Preparados? Então sorriam, aqueçam as cordas vocais… e que comecem as gargalhadas! 🎄✨</p>
      <button class="btn" data-act="motiva-go">Bora rir! 😂</button>
    </div>`;
  }

  // ---------- ecrã informativo: o que é o jogo e como se joga
  function screenInfo() {
    return `<div class="stack fade-in">
      <div class="h2 center">🎄 O que é o «Diz lá a verdade!»?</div>
      <p class="center" style="margin:0">Um jogo social para jogar <b>à mesa, ao vivo</b>, com amigos, família ou colegas — cada pessoa no seu telemóvel. O objetivo é rir, surpreender e descobrir <b>se conheces mesmo quem está ao teu lado</b>. 😏</p>
      <div class="facts">
        <div><b>3 a 30</b>jogadores</div>
        <div><b>20–45 min</b>de gargalhadas</div>
        <div><b>📱</b>só precisas do telemóvel</div>
        <div><b>🔊</b>som ligado: o Pai Natal fala!</div>
      </div>
      <div class="card glass center" style="border-color:var(--gold)"><b style="font-size:18px">🔊 Importante: joga com o som ligado!</b><br>Sobe o volume do telemóvel e <b>desliga o modo silencioso</b> (no iPhone, o botão de lado). O jogo tem gargalhadas, aplausos, rufar de tambores e o Pai Natal a falar — sem som perde metade da graça! 🎅</div>
      <div class="card">
        <h3>🎲 Como se joga</h3>
        <ul class="steps">
          <li><span class="ic">✍️</span><div><b>Entra com o teu nome.</b> Quem se inscreve primeiro, joga primeiro!</div></li>
          <li><span class="ic">🟢</span><div><b>Na tua vez</b>, aparece-te uma pergunta divertida. Responde com sinceridade… ninguém a vê até ao momento da revelação!</div></li>
          <li><span class="ic">🔴</span><div><b>Os outros tentam adivinhar</b> o que respondeste. Quem acerta mais depressa ganha mais pontos.</div></li>
          <li><span class="ic">🤫</span><div><b>Tudo anónimo:</b> no fim de cada pergunta só aparece a resposta de quem tem a vez. Ninguém vê o que os outros tentaram adivinhar — cada um só sabe, no seu telemóvel, se acertou. Nas votações aparece quantos votos cada pessoa recebeu, mas nunca quem votou em quem.</div></li>
          <li><span class="ic">🙈</span><div><b>Pergunta difícil? Podes passar!</b> Mas há castigo: na ronda seguinte não ganhas pontos — nem votos, nem palmas. As votações não se podem passar.</div></li>
          <li><span class="ic">👉</span><div>Há também <b>votações</b> («Quem é mais provável?») e <b>desafios</b> para representar — aí, as palmas dão pontos. 👏</div></li>
          <li><span class="ic">🏆</span><div><b>No fim:</b> pódio, títulos da noite e uma imagem para partilhares no <b>Instagram</b>, WhatsApp ou Facebook.</div></li>
        </ul>
      </div>
      <div class="card stack">
        <h3>🎁 Perguntas em 5 categorias</h3>
        <p style="margin:0">Quem cria a sala escolhe o tema: <b>🎄 Natal</b> (100 perguntas) ou um dos outros 20 temas, com 20 perguntas cada — do <b>💼 Escritório</b> aos <b>🎉 Santos Populares</b>, das <b>🎬 Séries</b> à <b>👨‍👩‍👧 Família</b>. Pode escolher <b>vários temas ao mesmo tempo</b>, ou <b>🎲 Todos</b>!</p>
        <div class="cats"><span>🪞 A minha personalidade</span><span>☕ Situações do quotidiano</span><span>🤫 Confessa lá!</span><span>👉 Quem é mais provável?</span><span>🎁 Surpresa e desafios</span></div>
        <p style="margin:0;color:var(--muted)">Nada de cultura geral nem perguntas constrangedoras: só humor, para todas as idades adultas. Os pontos ficam secretos até ao fim! 🤫</p>
      </div>
      <button class="btn" data-act="info-go">Percebido, vamos jogar! 🎉</button>
    </div>`;
  }

  function screenHome() {
    return `<div class="stack fade-in">
      <div class="logo" style="font-size:42px">DIZ LÁ A VERDADE!</div>
      <div class="card stack">
        <h3>🎅 Organizar um jogo</h3>
        <p style="margin:0">Cria uma sala e envia o link a quem vai jogar.</p>
        <button class="btn red" data-act="go-setup">Criar novo jogo</button>
      </div>
      <div class="card stack">
        <h3>📱 Entrar num jogo</h3>
        <label class="lbl" for="joincode">Código da sala</label>
        <input id="joincode" type="text" maxlength="200" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="characters" placeholder="Ex.: K7RQ2" style="text-transform:uppercase;letter-spacing:4px">
        <button class="btn" data-act="join-code">Entrar</button>
      </div>
    </div>`;
  }

  // ---------- lista de temas (vem do servidor)
  const TEMAS_BASE = [{ id: 'natal', nome: 'Natal', emoji: '🎄', grupo: 'Temas principais', descricao: 'as perguntas originais para a mesa de Natal', total: 100 }];
  S.temas = TEMAS_BASE;
  fetch('/api/temas').then((r) => r.json()).then((t) => { if (Array.isArray(t) && t.length) { S.temas = t; if (S.step === 'setup') render(true); } }).catch(() => {});
  // ---------- escolha de vários temas
  const temasReais = () => S.temas.filter((t) => t.id !== 'mistura');
  const totalEscolhido = () => temasReais().filter((t) => S.setup.temas.includes(t.id)).reduce((n, t) => n + t.total, 0);
  function temaChips() {
    const sel = S.setup.temas, grupos = [];
    for (const t of temasReais()) { let g = grupos.find((x) => x.nome === t.grupo); if (!g) grupos.push(g = { nome: t.grupo, temas: [] }); g.temas.push(t); }
    return grupos.map((g) => `<div class="tgrupo">${esc(g.nome)}</div><div class="tchips">${g.temas.map((t) =>
      `<button class="tchip ${sel.includes(t.id) ? 'on' : ''}" data-act="toggle-tema" data-v="${esc(t.id)}" aria-pressed="${sel.includes(t.id)}">${t.emoji} ${esc(t.nome)}</button>`).join('')}</div>`).join('');
  }
  function temaResumo() {
    const sel = S.setup.temas, todos = temasReais().length;
    if (!sel.length) return '⚠️ Escolhe pelo menos um tema.';
    const n = totalEscolhido();
    const quais = sel.length === todos ? 'todos os temas' : sel.length === 1 ? '1 tema' : `${sel.length} temas`;
    return `✅ ${quais} · <b>${n} perguntas</b>${n <= 40 ? ' · com poucas perguntas, sugerimos 60 pontos para vencer.' : ''}`;
  }
  function ajustarPontos() {
    const n = totalEscolhido();
    if (n <= 40 && S.setup.target === 100) S.setup.target = 60;
    if (n > 40 && S.setup.target === 60) S.setup.target = 100;
  }

  function screenSetup() {
    const s = S.setup;
    return `<div class="stack fade-in">
      <div class="h2 center">Novo jogo 🎄</div>
      <div class="card stack">
        <div><label class="lbl">Temas das perguntas <span style="font-weight:600;color:var(--muted)">(podes escolher vários)</span></label>
          <div class="row" style="margin:2px 0 4px"><button class="tsel" data-act="temas-todos">🎲 Todos</button><button class="tsel" data-act="temas-limpar">✖ Limpar</button></div>
          ${temaChips()}
          <p class="small" style="color:var(--muted);margin:10px 0 0">${temaResumo()}</p></div>
        <div><label class="lbl">Modo de jogo</label>
          <div class="seg"><button data-act="set-mode" data-v="individual" class="${s.mode === 'individual' ? 'on' : ''}">🙋 Individual</button><button data-act="set-mode" data-v="equipas" class="${s.mode === 'equipas' ? 'on' : ''}">👥 Equipas</button></div>
        </div>
        ${s.mode === 'equipas' ? `<div><label class="lbl">Número de equipas</label>
          <div class="seg">${[2, 3, 4].map((n) => `<button data-act="set-teams" data-v="${n}" class="${s.nTeams === n ? 'on' : ''}">${n}</button>`).join('')}</div>
          <p class="small" style="color:var(--muted);margin:8px 0 0">A app sorteia as equipas — ninguém escolhe ninguém. Equipas com menos pessoas recebem bónus no final.</p></div>` : ''}
        <div><label class="lbl">Pontos para vencer</label>
          <div class="seg">${[60, 100, 150].map((n) => `<button data-act="set-target" data-v="${n}" class="${s.target === n ? 'on' : ''}">${n}</button>`).join('')}</div></div>
        <div><label class="lbl" for="hemail">O teu email <span style="font-weight:600;color:var(--muted)">(opcional)</span></label>
          <input id="hemail" type="text" inputmode="email" autocomplete="email" placeholder="para receberes o pódio final" value="${esc(s.email)}">
          <p class="small" style="color:var(--muted);margin:6px 0 0">📧 No fim do jogo enviamos-te o pódio e a classificação completa.</p></div>
        <button class="btn red" data-act="create">Criar sala 🎁</button>
      </div>
      <button class="btn ghost" data-act="back-home">Voltar</button>
    </div>`;
  }

  function screenWelcome() {
    return `<div class="stack fade-in">
      <div class="h2 center">🎅 Bem-vindos!</div>
      <div class="card stack">
        <p style="margin:0"><b>Bem-vindos ao jogo onde a verdade pode ser surpreendente… e as gargalhadas são praticamente obrigatórias!</b></p>
        <p style="margin:0">Acham que conhecem bem as pessoas que estão sentadas à vossa mesa? Ah, pois… vamos ver! 😏</p>
        <p style="margin:0">Preparem-se para perguntas inesperadas, respostas disparatadas, desafios de coragem e revelações que podem deixar alguém de boca aberta… ou debaixo da mesa a rir! 🤣</p>
        <p style="margin:0">📱 Peguem nos telemóveis, afinem a pontaria e preparem-se para meter os outros em sarilhos!</p>
        <div class="hint"><b>🎁 Regras da noite</b><ul style="margin:6px 0 0;padding-left:18px">
          <li>É permitido rir até doer a barriga!</li>
          <li>Fazer figuras tristes dá pontos imaginários!</li>
          <li>Dizer «Eu nunca faria isso!» é altamente suspeito!</li>
          <li>E atenção… o Pai Natal pode estar a tomar notas! 🎅📝</li></ul></div>
        <p style="margin:0">🔥 <b>A grande questão é:</b> conheces mesmo quem está ao teu lado… ou só sabes o que costuma pedir para comer?</p>
      </div>
      <button class="btn" data-act="welcome-go">Que comece a diversão! 🥳</button>
    </div>`;
  }

  function rulesCard(st) {
    const N = st ? Math.max(st.players.length, 2) : 8;
    return `<div class="card stack small" style="font-size:15px">
      <h3>📜 Regras do jogo</h3>
      <ul>
        <li>🔊 <b>Joga com o som ligado</b> e o modo silencioso desligado — há sons em quase todas as jogadas!</li>
        <li>Na tua vez, aparece uma pergunta só para ti: <b>responde com sinceridade</b> (o teu ecrã fica <b style="color:var(--ok)">verde</b>).</li>
        <li>Os outros (ecrã <b style="color:var(--red)">vermelho</b>) tentam <b>adivinhar o que respondeste</b> — e podem responder logo, <b>mesmo antes de ti</b>. Não há volta atrás: a resposta escolhida fica bloqueada.</li>
        <li>⏱️ Há <b>1 minuto e meio</b> para responder a cada pergunta. A pergunta só fecha quando todos responderem ou o tempo acabar.</li>
        <li>🤫 <b>As tentativas são anónimas:</b> só se revela a resposta de quem tem a vez; cada um vê apenas se acertou. Nas votações, ninguém sabe quem votou em quem.</li>
        <li>Em <b>«Quem é mais provável?»</b> toda a gente vota num jogador.</li>
        <li>🙈 <b>Podes passar a pergunta</b> na tua vez, mas <b>na ronda seguinte não ganhas pontos</b> (nem votos, nem palmas). As votações não se podem passar.</li>
        <li>Nos <b>desafios</b>, quem tem a vez representa e os outros dão palmas 👏.</li>
        <li>A pontuação fica <b>secreta até ao fim</b>! 🤫</li>
        <li>O jogo acaba quando alguém chega aos <b>${st ? st.target : 100} pontos</b> ou quando 2/3 dos jogadores carregarem em «Terminar».</li>
      </ul>
      <h3>🏆 Como ganhar pontos?</h3>
      <ul>
        <li>⚡ Quanto mais rápido acertares, mais pontos ganhas!</li>
        <li>🥇 1.º a acertar: pontos iguais ao número de jogadores · 🥈 2.º: menos 1 · 🥉 3.º: menos 2… até 1 ponto.</li>
        <li>❌ Resposta errada? ZERO pontos!</li>
        <li>👉 «Quem é mais provável?»: 1 ponto por cada voto que recebes.</li>
        <li>👏 Desafios: ${st ? st.cfg.pontosPalma : 2} pontos por cada pessoa que aplaude (podes bater palmas muitas vezes: quem der mais ouve «Bravo! Bravo!») · 🏅 Prémio especial: +${st ? st.cfg.bonusPremio : 5} pontos.</li>
      </ul>
      <p style="margin:0">🎯 Exemplo: com ${N} jogadores, o primeiro a acertar ganha ${N} pontos, o segundo ${N - 1}, o terceiro ${Math.max(1, N - 2)}…</p>
      <p style="margin:0">😂 Aqui, pensar depressa vale pontos… pensar mal dá conversa para o resto do Natal!</p>
    </div>`;
  }

  function screenName(st) {
    if (st.phase === 'winner' || st.phase === 'final') {
      return `<div class="stack center fade-in"><div class="h2">Este jogo já terminou 🎄</div><button class="btn" data-act="new-game">Criar um jogo novo</button></div>`;
    }
    const late = st.phase !== 'lobby';
    return `<div class="stack fade-in">
      <div class="h2 center">🎄 Quem entra primeiro, joga primeiro! 🎮</div>
      ${late ? '<div class="card glass center"><b>O jogo já começou!</b><br>Escreve o teu nome e entras no fim da fila. 🏃</div>'
        : '<div class="card glass center">⏳ Sem pressa! As inscrições ficam abertas até toda a gente entrar.</div>'}
      <div class="card stack">
        <p style="margin:0">😏 Chegou a hora de dar a cara… ou pelo menos o nome! Aqui não há cunhas nem lugares reservados: <b>a ordem de inscrição é a ordem de jogo!</b> 🏁</p>
        <label class="lbl" for="pname">✍️ O teu nome</label>
        <input id="pname" type="text" maxlength="20" autocomplete="given-name" placeholder="Escreve aqui o teu nome">
        <button class="btn red" data-act="join">🎮 Entrar no jogo!</button>
        ${st.players.length ? `<p class="small" style="margin:0;color:var(--muted)">Já cá estão: ${st.players.map((p) => esc(p.name)).join(', ')}</p>` : ''}
      </div>
      ${rulesCard(st)}
    </div>`;
  }

  function shareBlock() {
    return `<div class="card stack center">
      <h3>📨 Convida os outros</h3>
      <div class="code">${esc(code)}</div>
      <div class="linkbox">${esc(link())}</div>
      <div class="row">
        <button class="btn small" data-act="copy">📋 Copiar</button>
        <button class="btn small red" data-act="share">📤 Enviar</button>
      </div>
      <button class="btn small ig" data-act="insta-convite">📸 Convite para o Instagram</button>
    </div>`;
  }

  function screenLobby(st) {
    const me = st.me;
    prepareInvite();
    return `<div class="stack fade-in">
      <div class="h2 center">Inscrições abertas! ✍️</div>
      ${st.tema ? `<p class="center" style="margin:-4px 0 0"><span class="catchip">${st.tema.emoji} ${st.tema.lista && st.tema.lista.length > 1 ? 'Temas' : 'Tema'}: ${esc(st.tema.lista && st.tema.lista.length > 4 && st.tema.id !== 'mistura' ? `${st.tema.lista.length} temas escolhidos` : st.tema.nome)}</span></p>` : ''}
      ${me.host ? '<p class="center muted small" style="margin-top:2px">⏳ Sem limite de tempo: tu dás início ao jogo quando toda a gente estiver cá.</p>' : ''}
      <div class="card">
        <span class="ribbon">${st.players.length} ${st.players.length === 1 ? 'jogador' : 'jogadores'}</span>
        <ul class="plist" style="margin-top:8px">${st.players.map((p, i) => `<li class="${p.on ? '' : 'off'}"><span class="num">${i + 1}</span><span class="${p.id === me.id ? 'me' : ''}">${esc(p.name)}</span>${p.id === me.id ? '<span class="tag">tu</span>' : ''}</li>`).join('')}</ul>
      </div>
      ${st.mode === 'equipas' ? '<p class="center small muted">👥 Modo equipas: a app sorteia as equipas quando o jogo começar.</p>' : ''}
      ${me.host ? `<button class="btn red" data-act="start" ${st.players.length < 2 ? 'disabled' : ''}>Começar o jogo! 🚀</button>${st.players.length < 2 ? '<p class="center small muted" style="margin:6px 0 0">São precisos pelo menos 2 jogadores.</p>' : '<p class="center small muted" style="margin:6px 0 0">Carrega só quando toda a gente estiver na lista 👆</p>'}` : `<p class="center muted">⏳ À espera que ${esc(st.hostName || 'quem criou a sala')} comece o jogo…</p>`}
      ${shareBlock()}
      ${rulesCard(st)}
    </div>`;
  }

  function screenIntro(st) {
    const n = st.players.length, el = srvNow() - st.introStart;
    const shown = Math.min(n, Math.floor(el / 1300) + 1);
    const rev = st.players.slice().reverse();
    const emojis = ['🎯', '😜', '🤪', '😏', '🙈', '🤭', '😎', '🥸', '🤓', '😇'];
    let names = '';
    for (let i = 0; i < shown && i < n - 1; i++) names += `${i ? '<div class="arrow">⬇️</div>' : ''}<div class="introname ${i < shown - 1 ? 'old' : ''}">${esc(rev[i].name)} ${emojis[i % emojis.length]}</div>`;
    const finale = el >= n * 1300, firstOut = el >= n * 1300 + 1900;
    const myTeam = st.teams && st.me.team != null ? st.teams[st.me.team] : null;
    return `<div class="stack center fade-in">
      <div class="h2">🎄 Preparados? Agora é que vai ser! 🚀</div>
      <p class="muted" style="margin:0">😏 Já ninguém pode fugir… os nomes estão registados e a sorte está lançada!</p>
      ${myTeam ? `<div class="card glass"><b>Fazes parte da ${esc(myTeam)}</b></div>` : ''}
      <div class="introlist">${names}</div>
      ${finale ? `<div class="title" style="font-size:24px">🎉 E o primeiro a enfrentar a verdade é…</div>` : ''}
      ${finale && !firstOut ? '<div class="drum">🥁🥁🥁</div>' : ''}
      ${firstOut ? `<div class="firstname">${esc(st.players[0].name)}! 🎤</div><p>😂 Prepara-te! A tua reputação está prestes a ser posta à prova!</p>` : ''}
    </div>`;
  }

  function topbar(st) {
    const r = st.round;
    return `<div class="topbar">
      <button class="endbtn ${st.iVotedEnd ? 'on' : ''}" data-act="end">⏹ Terminar <small>${st.endVotes}/${st.endNeeded}</small></button>
      ${r ? `<span class="roundno">#${r.n}</span>` : ''}
      ${r ? `<div class="turnchip">${r.isFocus ? 'É a tua vez!' : 'Vez de:'}<b>${esc(r.focus ? r.focus.name : '')}</b></div>` : '<span></span>'}
    </div>`;
  }

  function screenQuestion(st) {
    const r = st.round, q = r.q, me = st.me, fn = esc(r.focus ? r.focus.name : '');
    const total = ((st.cfg.tempo || {})[q.tipo] || 90) * 1000;
    let body = '', banner = '';
    if (q.tipo === 'escolha' || q.tipo === 'simnao') {
      const mine = r.myChoice;
      banner = r.isFocus ? '🟢 <b>É a tua vez!</b> Responde com sinceridade… os outros vão tentar adivinhar!'
        : `🔴 <b>O que é que ${fn} vai responder?</b> Podes responder já, não precisas de esperar — quanto mais rápido, mais pontos!`;
      const cls = (i) => (mine === null ? '' : mine === i ? 'sel' : 'dim');
      body = q.tipo === 'simnao'
        ? `<div class="yn opts ${mine !== null ? 'locked' : ''}">${r.options.map((o, i) => `<button class="opt ${cls(i)}" data-act="answer" data-i="${i}"><b>${i === 0 ? '👍 Sim' : '👎 Não'}</b></button>`).join('')}</div>`
        : `<div class="opts ${mine !== null ? 'locked' : ''}">${r.options.map((o, i) => optHtml(o, i, cls(i))).join('')}</div>`;
      if (mine !== null) body += `<div class="lockmsg">🔒 Resposta registada!${!r.isFocus && !r.focusAnswered ? ` ${fn} ainda está a pensar…` : ''}</div>`;
    } else if (q.tipo === 'votacao') {
      banner = r.isFocus ? '📣 <b>Lê a pergunta em voz alta!</b> Depois vota — toda a gente vota.' : `👉 <b>Toda a gente vota!</b> Escolhe quem achas que é mais provável.`;
      const others = st.players.filter((p) => p.id !== me.id);
      body = `<div class="people opts ${r.myVote ? 'locked' : ''}">${others.map((p) => `<button class="opt ${r.myVote ? (r.myVote === p.id ? 'sel' : 'dim') : ''}" data-act="vote" data-id="${p.id}"><b>${esc(p.name)}</b></button>`).join('')}</div>`;
      if (r.myVote) body += '<div class="lockmsg">🗳️ Voto registado!</div>';
    } else if (q.tipo === 'premio') {
      if (r.isFocus && !r.prize) {
        banner = '🏅 <b>É a tua vez!</b> Inventa um prémio divertido. Depois todos votam em quem o merece.';
        body = `<div class="card stack"><label class="lbl" for="prize">Nome do prémio</label><input id="prize" type="text" maxlength="60" placeholder="Ex.: Rei/Rainha da Rabanada"><button class="btn red" data-act="prize">Anunciar prémio 🎺</button></div>`;
      } else if (!r.prize) {
        banner = `🏅 <b>${fn}</b> está a inventar um prémio…`;
        body = '<div class="drum">🎁</div>';
      } else {
        banner = `🏅 Prémio: <b>«${esc(r.prize)}»</b> — quem é que o merece? Vota! (+${st.cfg.bonusPremio} pontos para o mais votado)`;
        const others = st.players.filter((p) => p.id !== me.id);
        body = `<div class="people opts ${r.myVote ? 'locked' : ''}">${others.map((p) => `<button class="opt ${r.myVote ? (r.myVote === p.id ? 'sel' : 'dim') : ''}" data-act="vote" data-id="${p.id}"><b>${esc(p.name)}</b></button>`).join('')}</div>`;
        if (r.myVote) body += '<div class="lockmsg">🗳️ Voto registado!</div>';
      }
    } else if (q.tipo === 'desafio') {
      if (r.isFocus) {
        banner = '🎤 <b>É a tua vez!</b> Faz o desafio para toda a gente. Quanto mais palmas, mais pontos!';
        body = `${r.exemplo ? `<div class="hint"><b>💡 Inspiração:</b> ${esc(r.exemplo)}</div>` : ''}
          <div class="status">👏 ${r.taps} ${r.taps === 1 ? 'palma' : 'palmas'} de ${r.responded} ${r.responded === 1 ? 'pessoa' : 'pessoas'} até agora</div>
          <div class="spacer"></div><button class="btn" data-act="done">Terminei! ✅</button>`;
      } else {
        banner = `👀 <b>Olhos em ${fn}!</b> Se gostares da atuação, dá-lhe palmas.`;
        body = `${r.exemplo ? `<div class="hint"><b>💡 Inspiração para ${fn}:</b> ${esc(r.exemplo)}</div>` : ''}
          <button class="clap ${r.iClapped ? 'done' : ''}" data-act="palmas" aria-label="Dar palmas">👏</button>
          <div class="status">${r.myTaps ? `Deste ${r.myTaps} ${r.myTaps === 1 ? 'palma' : 'palmas'}! Continua… quem der mais palmas ganha um «Bravo!» 🎉` : 'Toca (muitas vezes!) para dar palmas'} · ${r.taps} no total</div>
          ${me.host ? '<div class="spacer"></div><button class="btn ghost small" data-act="done">Terminar desafio</button>' : ''}`;
      }
    }
    const counter = (q.tipo !== 'desafio' && (q.tipo !== 'premio' || r.prize)) ? `<div class="status">${r.responded} de ${r.expected} já responderam</div>` : '';
    const canPass = r.isFocus && q.tipo !== 'votacao' && r.myChoice === null && !r.prize;
    const passBtn = canPass ? '<div class="spacer"></div><button class="btn ghost small" data-act="pass">🙈 Passar a pergunta</button><p class="small center muted" style="margin:6px 0 0">Se passares, na próxima ronda não ganhas pontos.</p>' : '';
    const pen = r.penalized ? `<div class="mailnote" style="margin-bottom:12px">${r.penalized.id === me.id ? '⛔ Passaste a pergunta anterior: <b>nesta ronda não ganhas pontos!</b>' : `⛔ ${esc(r.penalized.name)} passou a pergunta anterior e nesta ronda não ganha pontos. 😈`}</div>` : '';
    return `<div class="fade-in">
      ${topbar(st)}
      <span class="catchip">${q.catEmoji} ${esc(q.catNome)}</span>
      <div class="qtext">${esc(q.texto)}</div>
      ${timerHtml(r.deadline, total)}
      ${pen}
      <div class="rolebanner">${banner}</div>
      ${body}
      ${counter}
      ${passBtn}
    </div>`;
  }

  function screenReveal(st) {
    const r = st.round, q = r.q, res = r.result, me = st.me, fn = esc(r.focus ? r.focus.name : '');
    let head = '', main = '';
    if (res.passou) {
      head = `🙈 ${fn} passou a pergunta!`;
      main += `<div class="mine neu">${r.isFocus ? 'Passaste… 😅 Castigo: na próxima ronda não ganhas pontos (nem votos, nem palmas)!' : `Castigo: na próxima ronda, ${fn} não ganha pontos (nem votos, nem palmas)! 😈`}</div>`;
    } else if (res.tipo === 'escolha' || res.tipo === 'simnao') {
      if (res.semResposta) head = `⏰ ${fn} não respondeu a tempo!`;
      else if (res.todosIguais && res.ninguem) head = '🤣 Toda a gente pensou o mesmo… e falhou!';
      else if (res.todosIguais) head = '🤣 Toda a gente pensou o mesmo!';
      else if (res.ninguem) head = '😱 A resposta que ninguém esperava!';
      else head = '🎉 A verdade!';
      if (!res.semResposta) {
        const [b, s] = splitOpt(r.options[res.correct]);
        main += `<div class="card truth"><div class="who">A verdade de ${fn}</div><div class="ans"><b>${esc(q.tipo === 'simnao' ? (res.correct === 0 ? '👍 Sim!' : '👎 Não!') : b)}</b>${s ? esc(s) : ''}</div></div>`;
      }
      const g = res.myGuess;
      if (r.isFocus && !res.semResposta) main += `<div class="mine neu">${res.ninguem ? 'Ninguém adivinhou a tua resposta! 🕵️' : 'Esta foi a tua resposta! 😏 As tentativas dos outros ficam em segredo.'}</div>`;
      else if (g && g.correct) main += `<div class="mine ok">✅ Acertaste! ${g.rank === 1 ? '🥇 Foste o mais rápido!' : `Foste o ${g.rank}.º a acertar.`}</div>`;
      else if (g) main += `<div class="mine ko">❌ Ohhh… tenta de novo!</div>`;
      else if (!r.isFocus) main += `<div class="mine neu">Não respondeste a tempo ⏰</div>`;
    } else if (res.tipo === 'votacao' || res.tipo === 'premio') {
      const max = res.tally.length ? res.tally[0].v : 0;
      if (res.tipo === 'premio') {
        head = `🏅 «${esc(res.prize)}»`;
        main += res.premiados.length
          ? `<div class="card truth center"><div class="who">O prémio vai para…</div><div class="ans"><b>${res.premiados.map((id) => esc(nameOf(st, id))).join(' e ')}!</b>+${st.cfg.bonusPremio} pontos 🎁</div></div>`
          : '<div class="mine neu">Ninguém votou… o prémio fica guardado para o ano! 🎁</div>';
      } else {
        const tops = res.tally.filter((t) => t.v === max).map((t) => esc(nameOf(st, t.pid)));
        head = res.todosIguais ? `🤣 Unanimidade total: ${tops[0]}!` : !max ? '🤷 Ninguém votou!' : tops.length > 1 ? `⚖️ Empate: ${tops.join(' e ')}!` : `👉 ${tops[0]}!`;
      }
      if (res.tally.length) main += `<div class="card bars">${res.tally.map((t) => `<div class="b"><div class="lbl2"><span>${esc(nameOf(st, t.pid))}${t.pid === me.id ? ' (tu)' : ''}</span><span>${t.v} ${t.v === 1 ? 'voto' : 'votos'}</span></div><div class="track"><div class="val" style="width:${Math.round(t.v / max * 100)}%"></div></div></div>`).join('')}</div>`;
    } else if (res.tipo === 'desafio') {
      head = `👏 ${res.taps || 0} ${res.taps === 1 ? 'palma' : 'palmas'} para ${fn}!`;
      main += `<div class="mine neu">${res.palmas ? `Grande atuação! 🌟 ${res.palmas} ${res.palmas === 1 ? 'pessoa aplaudiu' : 'pessoas aplaudiram'}.` : 'Plateia difícil esta noite… 😅'}</div>`;
      if (res.fa) main += res.fa.pid === me.id
        ? `<div class="mine ok" style="font-size:24px">🗣️ Bravo! Bravo!<br><span style="font-size:16px">Foste quem deu mais palmas (${res.fa.n})! 👏</span></div>`
        : `<div class="mine neu">🥇 Fã n.º 1: <b>${esc(nameOf(st, res.fa.pid))}</b>, com ${res.fa.n} palmas! 👏</div>`;
    }
    if (r.performer && r.rep) {
      const isMe = r.performer.id === me.id;
      main += `<div class="card repcard stack">
        <span class="ribbon">🎭 Versão com representação</span>
        <p style="margin:8px 0 0"><b>${isMe ? 'A app escolheu-te a ti! Levanta-te e representa:' : `${esc(r.performer.name)} foi escolhido/a para representar:`}</b></p>
        <div class="hint">${esc(r.rep)}</div>
        ${isMe ? `<div class="status" style="color:var(--ink)">👏 ${r.repPalmas} palmas</div>` : `<button class="clap ${r.iRepClapped ? 'done' : ''}" data-act="palmas" aria-label="Dar palmas">👏</button><div class="status" style="color:var(--ink)">${r.iRepClapped ? 'Palmas dadas!' : 'Palmas para a representação!'} · ${r.repPalmas}</div>`}
      </div>`;
    }
    const free = srvNow() > r.revealAt + st.cfg.proximaLivreSeg * 1000;
    const nextBtn = (r.canNext || free) ? '<button class="btn" data-act="next">Próxima pergunta ➡️</button>' : `<p class="center muted">⏳ À espera que ${fn} avance…</p>`;
    return `<div class="fade-in stack">
      ${topbar(st)}
      <div class="qtext" style="font-size:20px;opacity:.85;margin:0">${esc(q.texto)}</div>
      <div class="bigbanner">${head}</div>
      ${main}
      <div class="spacer"></div>
      ${nextBtn}
    </div>`;
  }

  function screenWinner(st) {
    const left = st.winnerUntil - srvNow();
    const why = st.final && st.final.reason === 'terminado' ? 'O grupo decidiu terminar o jogo!' : st.final && st.final.reason === 'perguntas' ? 'Acabaram-se as perguntas!' : 'Alguém chegou à meta!';
    return `<div class="grow stack center fade-in" style="display:flex;flex-direction:column;justify-content:center">
      <div class="trophy">🏆</div>
      <div class="logo" style="font-size:46px">Temos um vencedor!</div>
      <p class="muted">${why}</p>
      <div class="drum">🥁</div>
      <p class="small muted">Resultados daqui a <b data-winner="${st.winnerUntil}">${Math.max(0, Math.ceil(left / 1000))}</b> segundos…</p>
    </div>`;
  }

  function screenFinal(st) {
    const f = st.final, me = st.me, R = f.ranking;
    const mine = R.find((x) => x.pid === me.id);
    const pod = (i, cls, med) => R[i] ? `<div class="pod ${cls}"><div class="med">${med}</div><div class="nm">${esc(R[i].name)}</div><div class="pts">${R[i].score} pts</div><div class="blk">${R[i].pos}</div></div>` : '<div></div>';
    return `<div class="stack fade-in">
      <div class="logo" style="font-size:40px">🏆 Resultados</div>
      <div class="podium">${pod(1, 'p2', '🥈')}${pod(0, 'p1', '🥇')}${pod(2, 'p3', '🥉')}</div>
      ${mine ? `<div class="mine ${mine.msg ? 'neu' : 'ok'}">Ficaste em ${mine.pos}.º lugar com ${mine.score} ${mine.score === 1 ? 'ponto' : 'pontos'} ${mine.pos === 1 ? '👑' : mine.msg ? '🎄' : '🎉'}${mine.msg ? `<br><span style="font-weight:700;font-size:16px">${esc(mine.msg)}</span>` : ''}</div>` : ''}
      ${f.teams ? `<div class="card"><h3>👥 Equipas</h3><ul class="glist">${f.teams.map((t, i) => `<li><span class="nm">${i === 0 ? '🏆 ' : ''}${esc(t.name)} <small style="color:var(--muted)">(${t.size})</small></span><span class="ch"><b style="color:var(--ink)">${t.total} pts</b>${t.bonus ? `<br><small>inclui +${t.bonus} de bónus</small>` : ''}</span></li>`).join('')}</ul></div>` : ''}
      ${f.titles.length ? `<div class="card"><h3>🎖️ Títulos da noite</h3><div class="titles">${f.titles.map((t) => `<div class="titlecard"><span class="ic">${t.icon}</span><div><b>${esc(t.title)}</b>${esc(t.name)} <small>· ${esc(t.why)}</small></div></div>`).join('')}</div></div>` : ''}
      ${R.length > 3 ? `<div class="card"><h3>💪 Fora do pódio… por agora!</h3><ul class="glist rank fora">${R.slice(3).map((x) => `<li class="${x.pid === me.id ? 'me' : ''}"><div><span class="nm">${x.pos}.º ${esc(x.name)}${x.pid === me.id ? ' (tu)' : ''}</span><small>${esc(x.msg || '')}</small></div><span class="ch"><b>${x.score} pts</b></span></li>`).join('')}</ul></div>` : ''}
      ${shareSection(st)}
      ${emailNote(st)}
      ${me.host ? '<button class="btn red" data-act="restart">Jogar outra vez 🔁</button>' : '<p class="center muted">Obrigado por jogarem! 🎄 Boas Festas!</p>'}
      <button class="btn ghost" data-act="new-game">Criar um jogo novo</button>
      <p class="credit">«Diz lá a verdade!» · jogo criado por ${AUTORA}</p>
    </div>`;
  }

  function emailNote(st) {
    const e = st.email; if (!e) return '';
    const msg = {
      'a-enviar': `📧 A enviar os resultados para ${esc(e.para)}…`,
      enviado: `📧 Resultados enviados para ${esc(e.para)} ✅`,
      'sem-config': '📧 O envio de email ainda não está configurado no servidor — os resultados ficaram guardados no registo.',
      erro: '📧 Não foi possível enviar o email — os resultados ficaram guardados no registo do servidor.',
    }[e.status];
    return msg ? `<div class="mailnote">${msg}</div>` : '';
  }

  function shareSection(st) {
    prepareShare(st);
    prepareStory(st, S.share.key);
    return `<div class="card stack">
      <h3>📣 Partilha o teu resultado!</h3>
      ${S.share && S.share.url ? `<img class="shareprev" src="${S.share.url}" alt="Imagem do pódio para partilhar">` : '<p class="center" style="color:var(--muted);margin:0">A preparar a imagem… 🎨</p>'}
      <button class="btn ig" data-act="insta-resultado">📸 Partilhar no Instagram</button>
      <button class="btn red" data-act="share-img">📲 Partilhar imagem</button>
      <div class="sharegrid">
        <button class="btn wa" data-act="share-wa">WhatsApp</button>
        <button class="btn fb" data-act="share-fb">Facebook</button>
        <button class="btn line" data-act="share-x">X / Twitter</button>
        <button class="btn line" data-act="share-dl">⬇️ Guardar</button>
      </div>
      <p class="small" style="color:var(--muted);margin:0">📸 No Instagram: escolhe «História» ou «Publicação». A legenda com as hashtags fica copiada — é só colar!</p>
    </div>`;
  }

  // ---------- imagem de partilha (pódio), desenhada no próprio telemóvel
  function shareText(st) {
    const R = st.final.ranking, mine = R.find((x) => x.pid === st.me.id);
    const site = `${location.origin}/`;
    const me = mine ? (mine.pos === 1 ? `ganhei com ${mine.score} pontos! 👑` : `fiquei em ${mine.pos}.º lugar com ${mine.score} pontos!`) : 'foi uma noite épica!';
    return { site, text: `🎄 Joguei «Diz lá a verdade!» e ${me} 🏆 Vencedor: ${R[0].name}. Será que os teus amigos te conhecem mesmo? 😏 Experimenta: ${site}` };
  }
  function prepareShare(st) {
    const key = `${code}|${st.final.ranking.map((x) => `${x.pid}:${x.score}`).join(',')}|${st.me.id}`;
    if (S.share && S.share.key === key) return;
    S.share = { key, url: null, blob: null };
    drawShare(st).then((blob) => {
      if (S.share.key !== key) return;
      S.share.blob = blob; S.share.url = URL.createObjectURL(blob); render(true);
    }).catch(() => {});
  }
  function rrect(g, x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
    g.fill();
  }
  async function drawShare(st) {
    try { await Promise.all([document.fonts.load('80px "Lilita One"'), document.fonts.load('900 40px Nunito')]); } catch (e) {}
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), T = '"Lilita One", "Arial Black", sans-serif', F = 'Nunito, Arial, sans-serif';
    const R = st.final.ranking, mine = R.find((x) => x.pid === st.me.id);
    const bg = g.createRadialGradient(W / 2, 0, 50, W / 2, 300, 1300);
    bg.addColorStop(0, '#1f7a52'); bg.addColorStop(0.55, '#0d3b2c'); bg.addColorStop(1, '#06231a');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 140; i++) { g.beginPath(); g.arc((i * 211) % W, (i * 137) % H, 2 + (i % 4), 0, 7); g.fill(); }
    const txt = (s, x, y, font, color, shadow) => { g.font = font; g.textAlign = 'center'; if (shadow) { g.fillStyle = shadow; g.fillText(s, x, y + 7); } g.fillStyle = color; g.fillText(s, x, y); };
    const fit = (s, max, size, fam) => { let z = size; g.font = `${z}px ${fam}`; while (g.measureText(s).width > max && z > 20) { z -= 2; g.font = `${z}px ${fam}`; } return `${z}px ${fam}`; };
    g.save(); g.translate(W / 2, 170); g.rotate(-0.04); txt('DIZ LÁ A VERDADE!', 0, 0, `112px ${T}`, '#f6c445', '#7d1420'); g.restore();
    txt('Será que me conheces? 🤔😂', W / 2, 260, `900 46px ${F}`, '#fff7e8');
    const base = 900;
    const cols = [{ i: 1, x: 220, h: 230, col: '#dfe6ee', m: '🥈' }, { i: 0, x: 540, h: 330, col: '#f6c445', m: '🥇' }, { i: 2, x: 860, h: 170, col: '#e9a46a', m: '🥉' }];
    for (const p of cols) {
      const r = R[p.i]; if (!r) continue;
      const top = base - p.h;
      g.fillStyle = p.col; rrect(g, p.x - 140, top, 280, p.h, [24, 24, 0, 0]);
      txt(String(r.pos), p.x, top + 110, `96px ${T}`, '#2b1a12');
      txt(p.m, p.x, top - 150, `80px ${F}`, '#fff');
      txt(r.name, p.x, top - 75, fit(r.name, 290, 50, T), '#fff7e8', 'rgba(0,0,0,.35)');
      txt(`${r.score} pts`, p.x, top - 25, `900 36px ${F}`, '#f6c445');
    }
    g.fillStyle = '#fff7e8'; g.fillRect(60, base, W - 120, 10);
    if (mine) {
      g.fillStyle = mine.pos === 1 ? '#f6c445' : '#b3202e'; rrect(g, 90, 960, W - 180, 130, 30);
      const line = mine.pos === 1 ? `${mine.name}: venci! 👑` : `${mine.name}: ${mine.pos}.º lugar, ${mine.score} pts 🎉`;
      txt(line, W / 2, 1045, fit(line, W - 240, 56, T), mine.pos === 1 ? '#2b1a12' : '#fff');
    }
    txt('Joga também com os teus amigos! 🎄', W / 2, 1180, `900 44px ${F}`, '#fff7e8');
    txt(location.host, W / 2, 1245, `900 38px ${F}`, '#f6c445');
    txt(`Um jogo criado por ${AUTORA}`, W / 2, 1315, `600 26px ${F}`, 'rgba(255,247,232,.7)');
    return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('imagem'))), 'image/png'));
  }
  // ---------- Instagram: imagem vertical (formato história 1080×1920)
  const HASHTAGS = '#DizLaAVerdade #SeraQueMeConheces #JogoDeNatal #Natal #JantarDeNatal';
  async function drawStory(kind, st) {
    try { await Promise.all([document.fonts.load('80px "Lilita One"'), document.fonts.load('900 40px Nunito')]); } catch (e) {}
    const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), T = '"Lilita One", "Arial Black", sans-serif', F = 'Nunito, Arial, sans-serif';
    const bg = g.createRadialGradient(W / 2, 0, 50, W / 2, 500, 1900);
    bg.addColorStop(0, '#1f7a52'); bg.addColorStop(0.55, '#0d3b2c'); bg.addColorStop(1, '#06231a');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 200; i++) { g.beginPath(); g.arc((i * 211) % W, (i * 157) % H, 2 + (i % 4), 0, 7); g.fill(); }
    const txt = (s, x, y, font, color, shadow) => { g.font = font; g.textAlign = 'center'; if (shadow) { g.fillStyle = shadow; g.fillText(s, x, y + 8); } g.fillStyle = color; g.fillText(s, x, y); };
    const fit = (s, max, size, fam) => { let z = size; g.font = `${z}px ${fam}`; while (g.measureText(s).width > max && z > 20) { z -= 2; g.font = `${z}px ${fam}`; } return `${z}px ${fam}`; };
    // título
    g.save(); g.translate(W / 2, 330); g.rotate(-0.04);
    txt('DIZ LÁ A', 0, -110, `140px ${T}`, '#f6c445', '#7d1420'); txt('VERDADE!', 0, 40, `150px ${T}`, '#f6c445', '#7d1420'); g.restore();
    txt('Será que me conheces? 🤔😂', W / 2, 480, `900 54px ${F}`, '#fff7e8');
    if (kind === 'convite') {
      // balão com «?!»
      g.fillStyle = '#fff7e8'; rrect(g, 240, 600, 600, 420, 60);
      g.beginPath(); g.moveTo(420, 1010); g.lineTo(380, 1110); g.lineTo(520, 1010); g.fill();
      txt('?!', W / 2, 920, `260px ${T}`, '#b3202e');
      txt('Vem jogar comigo! 🎄', W / 2, 1230, fit('Vem jogar comigo! 🎄', 960, 84, T), '#fff7e8', 'rgba(0,0,0,.35)');
      txt('Código da sala', W / 2, 1360, `900 46px ${F}`, 'rgba(255,247,232,.8)');
      g.fillStyle = '#f6c445'; rrect(g, 220, 1395, 640, 170, 40);
      txt(code, W / 2, 1520, `130px ${T}`, '#2b1a12');
      txt(location.host, W / 2, 1680, `900 52px ${F}`, '#f6c445');
    } else {
      const R = st.final.ranking, mine = R.find((x) => x.pid === st.me.id);
      const base = 1300;
      const cols = [{ i: 1, x: 220, h: 300, col: '#dfe6ee', m: '🥈' }, { i: 0, x: 540, h: 420, col: '#f6c445', m: '🥇' }, { i: 2, x: 860, h: 220, col: '#e9a46a', m: '🥉' }];
      for (const p of cols) {
        const r = R[p.i]; if (!r) continue;
        const top = base - p.h;
        g.fillStyle = p.col; rrect(g, p.x - 140, top, 280, p.h, [24, 24, 0, 0]);
        txt(String(r.pos), p.x, top + 130, `110px ${T}`, '#2b1a12');
        txt(p.m, p.x, top - 170, `90px ${F}`, '#fff');
        txt(r.name, p.x, top - 85, fit(r.name, 290, 56, T), '#fff7e8', 'rgba(0,0,0,.35)');
        txt(`${r.score} pts`, p.x, top - 30, `900 40px ${F}`, '#f6c445');
      }
      g.fillStyle = '#fff7e8'; g.fillRect(60, base, W - 120, 12);
      if (mine) {
        g.fillStyle = mine.pos === 1 ? '#f6c445' : '#b3202e'; rrect(g, 90, 1380, W - 180, 160, 36);
        const line = mine.pos === 1 ? `${mine.name}: venci! 👑` : `${mine.name}: ${mine.pos}.º lugar, ${mine.score} pts 🎉`;
        txt(line, W / 2, 1485, fit(line, W - 240, 66, T), mine.pos === 1 ? '#2b1a12' : '#fff');
      }
      txt('Joga também com os teus amigos! 🎄', W / 2, 1650, `900 52px ${F}`, '#fff7e8');
      txt(location.host, W / 2, 1730, `900 46px ${F}`, '#f6c445');
    }
    txt('#DizLaAVerdade', W / 2, 1810, `900 40px ${F}`, 'rgba(255,247,232,.85)');
    txt(`Um jogo criado por ${AUTORA}`, W / 2, 1880, `600 28px ${F}`, 'rgba(255,247,232,.65)');
    return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('imagem'))), 'image/png'));
  }
  // as imagens são preparadas antes do toque, para a partilha abrir de imediato
  function prepareInvite() {
    if (S.invite && S.invite.code === code) return;
    S.invite = { code, blob: null };
    drawStory('convite').then((b) => { if (S.invite.code === code) S.invite.blob = b; }).catch(() => {});
  }
  function prepareStory(st, key) {
    if (S.story && S.story.key === key) return;
    S.story = { key, blob: null };
    drawStory('resultado', st).then((b) => { if (S.story.key === key) S.story.blob = b; }).catch(() => {});
  }
  function shareInsta(kind) {
    const st = S.state;
    const blob = kind === 'convite' ? S.invite && S.invite.blob : S.story && S.story.blob;
    if (!blob) { toast('A imagem ainda está a ser preparada… tenta daqui a um segundo 🎨'); return; }
    const caption = kind === 'convite'
      ? `🎄 Vem jogar «Diz lá a verdade!» comigo! Será que me conheces? 😏 Entra com o código ${code} em ${location.host} ${HASHTAGS}`
      : `${shareText(st).text} ${HASHTAGS}`;
    // a legenda vai para a área de transferência (o Instagram não aceita texto vindo de outras apps)
    try { if (navigator.clipboard) navigator.clipboard.writeText(caption).catch(() => {}); } catch (e) {}
    const file = new File([blob], kind === 'convite' ? 'diz-la-a-verdade-convite.png' : 'diz-la-a-verdade-historia.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file] })
        .then(() => toast('📸 Legenda copiada — cola-a no Instagram!'))
        .catch(() => {});
      return;
    }
    // computador ou navegador sem partilha: guarda a imagem e explica
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast('📸 Imagem guardada e legenda copiada! Abre o Instagram → História → escolhe a imagem.');
  }

  async function doShare(kind) {
    const st = S.state, { text, site } = shareText(st);
    const open = (u) => window.open(u, '_blank', 'noopener');
    if (kind === 'wa') return open(`https://wa.me/?text=${encodeURIComponent(text)}`);
    if (kind === 'fb') return open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(site)}`);
    if (kind === 'x') return open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`);
    const blob = S.share && S.share.blob;
    if (!blob) return toast('A imagem ainda está a ser preparada… 🎨');
    const file = new File([blob], 'diz-la-a-verdade-podio.png', { type: 'image/png' });
    if (kind === 'img' && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text, title: 'Diz lá a verdade!' }); } catch (e) {}
      return;
    }
    if (kind === 'img' && navigator.share) { try { await navigator.share({ text, url: site, title: 'Diz lá a verdade!' }); } catch (e) {} return; }
    const a = document.createElement('a'); a.href = S.share.url; a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove();
    toast('Imagem guardada! 📸');
  }


  function screenError() {
    return `<div class="grow stack center fade-in" style="display:flex;flex-direction:column;justify-content:center">
      <div style="font-size:70px">🎅❓</div><div class="h2">Ups!</div><p>${esc(S.roomError)}</p>
      <button class="btn" data-act="new-game">Ir para o início</button></div>`;
  }

  // ===================================================================
  //  RENDER
  // ===================================================================
  function build() {
    if (S.roomError) return screenError();
    if (S.step === 'splash') return screenSplash();
    if (S.step === 'home') return screenHome();
    if (S.step === 'setup') return screenSetup();
    if (S.step === 'welcome') return screenWelcome();
    if (S.step === 'info') return screenInfo();
    if (S.step === 'motiva') return screenMotiva();
    const st = S.state;
    if (!st) return '<div class="grow center" style="display:grid;place-items:center"><div class="drum">🎄</div></div>';
    if (!st.me) return screenName(st);
    switch (st.phase) {
      case 'lobby': return screenLobby(st);
      case 'intro': return screenIntro(st);
      case 'question': return screenQuestion(st);
      case 'reveal': return screenReveal(st);
      case 'winner': return screenWinner(st);
      case 'final': return screenFinal(st);
      default: return '';
    }
  }

  function render(force) {
    const html = build();
    const st = S.state, r = st && st.round;
    document.body.className = (S.step === 'game' && st && st.me && r && ['question', 'reveal'].includes(st.phase)) ? (r.isFocus ? 'role-focus' : 'role-guess') : '';
    if (!force && html === S.lastHtml) return tick();
    // preservar o que está a ser escrito
    const vals = {}; document.querySelectorAll('input[id]').forEach((i) => { vals[i.id] = i.value; });
    const act0 = document.activeElement && document.activeElement.id;
    const scroll = window.scrollY;
    const same = S.lastScreen === screenKey();
    app.classList.toggle('still', same);
    app.innerHTML = html; S.lastHtml = html;
    Object.entries(vals).forEach(([id, v]) => { const i = document.getElementById(id); if (i) i.value = v; });
    if (act0) { const i = document.getElementById(act0); if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) {} } }
    if (same) window.scrollTo(0, scroll); else window.scrollTo(0, 0);
    S.lastScreen = screenKey();
    tick();
  }
  const screenKey = () => { const st = S.state; return `${S.step}|${st ? st.phase : ''}|${st && st.round ? st.round.n : ''}`; };

  function tick() {
    const t = srvNow();
    document.querySelectorAll('[data-deadline]').forEach((el) => {
      const left = +el.dataset.deadline - t, total = +el.dataset.total;
      el.style.width = `${Math.max(0, Math.min(100, left / total * 100))}%`;
      el.classList.toggle('hurry', left < 8000);
    });
    document.querySelectorAll('[data-deadline-secs]').forEach((el) => { el.textContent = `${Math.max(0, Math.ceil((+el.dataset.deadlineSecs - t) / 1000))} s`; });
    document.querySelectorAll('[data-winner]').forEach((el) => { el.textContent = Math.max(0, Math.ceil((+el.dataset.winner - t) / 1000)); });
  }
  setInterval(() => { if (S.step === 'game' && S.state && (S.state.phase === 'intro' || S.state.phase === 'reveal')) render(); else tick(); }, 250);

  // ===================================================================
  //  AÇÕES
  // ===================================================================
  async function doJoin() {
    const inp = $('#pname'); const name = inp ? inp.value.trim() : '';
    if (!name) { toast('Escreve o teu nome 🙂'); if (inp) inp.focus(); return; }
    try {
      const j = await api(`${code}/entrar`, { name, hostKey: S.hostKey });
      S.pid = j.pid; LS.set(`dlv:${code}:pid`, j.pid);
      if (j.name !== name) toast(`Já havia um ${name} — ficas «${j.name}» 😉`);
      connect();
    } catch (e) { toast(e.message); }
  }
  function goGame() {
    S.step = 'game';
    history.replaceState(null, '', `${RAIZ}?sala=${code}`);
    connect(); render(true);
  }

  app.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act, st = S.state;
    Snd.unlock();
    switch (a) {
      case 'splash-go':
        Snd.play('riso');            // a gargalhada sai da casa logo no primeiro toque
        elfoRi();
        if (S.pid && code) return goGame();
        if (code) connect();
        S.step = 'motiva'; return render();
      case 'motiva-go':
        Snd.play('suaVez');
        S.step = 'info'; return render();
      case 'info-go':
        S.step = code ? 'welcome' : 'home'; return render();
      case 'casa-riso': Snd.play('riso'); elfoRi(); return;
      case 'go-setup': S.step = 'setup'; return render();
      case 'back-home': S.step = 'home'; return render();
      case 'set-mode': S.setup.mode = b.dataset.v; return render();
      case 'set-teams': S.setup.nTeams = +b.dataset.v; return render();
      case 'set-target': S.setup.target = +b.dataset.v; return render();
      case 'toggle-tema': {
        const v = b.dataset.v, l = S.setup.temas;
        S.setup.temas = l.includes(v) ? l.filter((x) => x !== v) : [...l, v];
        ajustarPontos(); return render(true);
      }
      case 'temas-todos': S.setup.temas = temasReais().map((t) => t.id); ajustarPontos(); return render(true);
      case 'temas-limpar': S.setup.temas = []; return render(true);
      case 'create':
        try {
          if (!S.setup.temas.length) return toast('Escolhe pelo menos um tema 🎯');
          S.setup.email = ($('#hemail').value || '').trim();
          if (S.setup.email) LS.set('dlv:email', S.setup.email);
          const j = await api('criar', S.setup);
          code = j.code; S.hostKey = j.hostKey; S.pid = null;
          LS.set(`dlv:${code}:host`, j.hostKey);
          history.replaceState(null, '', `${RAIZ}?sala=${code}`);
          S.step = 'welcome'; connect(); render();
        } catch (err) { toast(err.message); }
        return;
      case 'join-code': {
        const bruto = ($('#joincode').value || '').trim();
        const v = ((bruto.match(/sala=([A-Za-z0-9]+)/) || [])[1] || bruto).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
        if (v.length < 4) return toast('Escreve o código da sala');
        try { await api(`${v}/existe`, null, 'GET'); } catch (err) { return toast(err.message); }
        code = v; loadIds(); history.replaceState(null, '', `${RAIZ}?sala=${code}`);
        if (S.pid) return goGame();
        S.step = 'welcome'; connect(); return render();
      }
      case 'welcome-go': return goGame();
      case 'join': return doJoin();
      case 'copy':
        try { await navigator.clipboard.writeText(link()); toast('Link copiado! 📋'); } catch (err) { toast(link()); }
        return;
      case 'share': {
        const text = `🎄 Vem jogar «Diz lá a verdade!» comigo! Entra aqui: ${link()}`;
        if (navigator.share) { try { await navigator.share({ title: 'Diz lá a verdade!', text, url: link() }); } catch (err) {} }
        else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
        return;
      }
      case 'start': return act('start');
      case 'answer': {
        const r = st.round, i = +b.dataset.i;
        if (r.myChoice !== null) return;
        const txt = r.options[i];
        if (r.q.falar) Snd.santa(splitOpt(txt)[0]);
        else { const ns = natalSound(txt); Snd.play(ns || 'pop'); }
        r.myChoice = i; render();          // resposta imediata no ecrã
        return act('answer', { choice: i });
      }
      case 'vote': {
        if (st.round.myVote) return;
        Snd.play('pop'); st.round.myVote = b.dataset.id; render();
        return act('vote', { target: b.dataset.id });
      }
      case 'prize': {
        const v = ($('#prize').value || '').trim();
        if (!v) return toast('Dá um nome ao prémio 🏅');
        Snd.play('vencedor');
        return act('prize', { text: v });
      }
      case 'palmas': clapSound.t = Date.now(); Snd.play('palmasCurta'); if (navigator.vibrate) navigator.vibrate(30); return act('palmas');
      case 'done': return act('done');
      case 'pass':
        if (!confirm('Queres mesmo passar esta pergunta? Na próxima ronda não ganhas pontos (nem votos, nem palmas).')) return;
        return act('pass');
      case 'next': return act('next');
      case 'end':
        if (!st.iVotedEnd && !confirm('Queres votar para terminar o jogo? (São precisos 2/3 dos jogadores.)')) return;
        return act('end');
      case 'restart': return act('restart');
      case 'new-game': location.href = RAIZ; return;
      case 'share-img': return doShare('img');
      case 'share-wa': return doShare('wa');
      case 'share-fb': return doShare('fb');
      case 'share-x': return doShare('x');
      case 'share-dl': return doShare('dl');
      case 'insta-resultado': return shareInsta('resultado');
      case 'insta-convite': return shareInsta('convite');
      default: return;
    }
  });
  app.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (e.target.id === 'pname') doJoin();
    if (e.target.id === 'prize') $('[data-act="prize"]').click();
    if (e.target.id === 'joincode') $('[data-act="join-code"]').click();
  });
  // ao voltar ao separador, garantir a ligação
  // sinal de vida de 4 em 4 minutos: alguns alojamentos gratuitos (ex.: Render) adormecem ao fim de 15 min sem pedidos
  setInterval(() => { if (code && S.step === 'game') fetch(`/api/${code}/existe`, { cache: 'no-store' }).catch(() => {}); }, 4 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.step === 'game' && S.es && S.es.readyState === 2) connect(); });

  // o elfo ri-se às gargalhadas (cabeça a abanar com força) enquanto toca o som
  function elfoRi() {
    const e = document.querySelector('.scene .elfo'); if (!e) return;
    e.classList.remove('rindo'); void e.offsetWidth; e.classList.add('rindo');
    clearTimeout(elfoRi.t); elfoRi.t = setTimeout(() => e.classList.remove('rindo'), 4000);
  }
  // a gargalhada toca logo no primeiro toque no ecrã inicial (os telemóveis não deixam antes)
  const firstTouch = (e) => {
    if (S.step !== 'splash') return;
    if (e.target.closest && e.target.closest('[data-act="casa-riso"],[data-act="splash-go"]')) return;  // esses já tocam
    Snd.unlock(); Snd.play('riso'); elfoRi();
    document.removeEventListener('pointerdown', firstTouch);
  };
  document.addEventListener('pointerdown', firstTouch);

  render(true);
})();
