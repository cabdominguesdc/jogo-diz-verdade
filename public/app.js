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
    setup: { mode: 'individual', nTeams: 2, duracao: 'medio', cores: 'natal', pessoais: true, distancia: false, temas: ['natal'] },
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
    ctx: null, files: {}, bufs: {}, raw: {}, base: '/sons/', voice: null, muted: LS.get('dlv:mute') === '1', vol: 1, master: null,
    out() { if (!this.master) { this.master = this.ctx.createGain(); this.master.gain.value = this.vol; this.master.connect(this.ctx.destination); } return this.master; },
    volume(v) { this.vol = v; if (this.master) this.master.gain.value = v; },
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
        try { const src = this.ctx.createBufferSource(); src.buffer = this.bufs[k]; src.connect(this.out()); src.start(); return true; } catch (e) {}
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
      o.connect(g).connect(this.out()); o.start(t); o.stop(t + dur + 0.05);
    },
    noise(t0, dur, { gain = 0.25, freq = 3000, q = 1, type = 'bandpass' } = {}) {
      const c = this.ctx; if (!c) return;
      const len = Math.max(1, Math.floor(c.sampleRate * dur)), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + t0;
      s.buffer = b; f.type = type; f.frequency.value = freq; f.Q.value = q;
      g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(this.out()); s.start(t); s.stop(t + dur);
    },
    say(text, { pitch = 1, rate = 1, delay = 0 } = {}) {
      if (this.muted || !('speechSynthesis' in window)) return;
      setTimeout(() => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'pt-PT'; if (this.voice) u.voice = this.voice;
        u.pitch = pitch; u.rate = rate; u.volume = this.vol;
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
  // estatísticas (Umami): só eventos e números — nunca nomes, respostas nem emails
  const track = (nome, dados) => { try { if (window.umami && window.umami.track) window.umami.track(nome, dados); } catch (e) {} };
  const act = (type, extra = {}) => api(`${code}/acao`, { pid: S.pid, type, ...extra }).catch((e) => toast(e.message));

  function connect() {
    if (S.es) S.es.close();
    const es = new EventSource(`/api/${code}/eventos${S.pid ? `?pid=${encodeURIComponent(S.pid)}` : ''}`);
    S.es = es; S.ultimoSinal = Date.now();
    es.addEventListener('ping', () => { S.ultimoSinal = Date.now(); });
    es.onmessage = (e) => {
      S.ultimoSinal = Date.now();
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

  // segunda via: se a ligação em tempo real ficar calada (redes com filtros, proxies), o telemóvel pede o estado de 2,5 em 2,5 s
  setInterval(async () => {
    if (!code || !S.es || !S.ultimoSinal) return;
    const calado = Date.now() - S.ultimoSinal > 25000;
    if (!calado) { S.recurso = false; return; }
    S.recurso = true;
    try {
      const r = await fetch(`/api/${code}/estado${S.pid ? `?pid=${encodeURIComponent(S.pid)}` : ''}`, { cache: 'no-store' });
      if (r.ok) { const st = await r.json(); if (!S.state || st.now >= S.state.now) { S.offset = st.now - Date.now(); onState(st); } }
    } catch (e) {}
    if (Date.now() - (S.religa || 0) > 30000) { S.religa = Date.now(); connect(); S.ultimoSinal = Date.now() - 25000; }   // de vez em quando tenta voltar ao tempo real
  }, 2500);

  // «Jogar outra vez»: passa este telemóvel para a sala do novo jogo, com o mesmo nome
  async function mudarSala(nova, nome, hostKey) {
    if (S.mudando) return; S.mudando = true;
    try {
      code = nova; S.pid = null; S.hostKey = hostKey || null; S.state = null;
      if (hostKey) LS.set(`dlv:${code}:host`, hostKey);
      const j = await api(`${code}/entrar`, { name: nome, hostKey: hostKey || null });
      S.pid = j.pid; LS.set(`dlv:${code}:pid`, j.pid);
      history.replaceState(null, '', `${RAIZ}?sala=${code}`);
      S.step = 'game'; connect(); render(true);
      if (!hostKey) toast('🔁 Novo jogo! Já estás inscrito/a 🎉');
    } catch (e) { toast(e.message); }
    S.mudando = false;
  }
  function onState(st) {
    const prev = S.state;
    if (st.novaSala && st.me && st.phase === 'final' && !S.hostKey && !S.mudando) { mudarSala(st.novaSala, st.me.name); return; }
    if (S.pid && !st.me) { if (prev && prev.me) toast('Saíste do jogo (quem criou a sala retirou-te). Podes voltar a entrar.'); S.pid = null; LS.set(`dlv:${code}:pid`, ''); }
    S.state = st;
    Snd.volume(st.distancia ? 0.45 : 1);   // à distância, todos numa videochamada: sons mais baixos para não fazer eco
    document.documentElement.classList.toggle("em-pausa", !!st.pausa);
    mostrarReacoes(st, !prev);
    if (S.step === 'game') triggerSounds(prev, st);
    render();
  }

  // ---------- reações com emojis (flutuam no ecrã de todos)
  const REACOES = ['😂', '😮', '👏', '❤️'];
  function mostrarReacoes(st, primeira) {
    const l = st.reacoes || []; if (!l.length) return;
    if (primeira || !S.reacaoVista) { S.reacaoVista = Math.max(...l.map((x) => x.id)); return; }   // não repetir as antigas
    let camada = document.getElementById('reacoes');
    if (!camada) { camada = document.createElement('div'); camada.id = 'reacoes'; camada.setAttribute('aria-hidden', 'true'); document.body.appendChild(camada); }
    for (const x of l) {
      if (x.id <= S.reacaoVista) continue;
      S.reacaoVista = x.id;
      const el = document.createElement('span'); el.className = 'reacao'; el.textContent = x.e;
      el.style.left = `${8 + Math.random() * 84}%`; el.style.animationDuration = `${2.4 + Math.random() * 1.2}s`; el.style.fontSize = `${30 + Math.random() * 18}px`;
      camada.appendChild(el); setTimeout(() => el.remove(), 3800);
    }
  }
  const barraReacoes = () => `<div class="reacoesbar" role="group" aria-label="Reagir">${REACOES.map((e) => `<button data-act="reagir" data-e="${e}" aria-label="Reagir ${e}">${e}</button>`).join('')}</div>`;

  // ---------- controlos de quem criou a sala (⚙️)
  function pausaHtml(st) {
    if (!st.pausa) return '';
    return `<div class="pausacard"><div class="pz">⏸️</div><div class="h2" style="font-size:28px">Jogo em pausa</div>
      <p style="margin:4px 0 0">O tempo está parado. ${st.me && st.me.host ? 'Carrega em «Continuar» quando estiverem prontos.' : 'Aproveitem para comer, brindar e rir! 🥂'}</p>
      ${st.me && st.me.host ? '<button class="btn" data-act="continuar" style="margin-top:12px">▶️ Continuar o jogo</button>' : ''}</div>`;
  }
  function painelHost(st) {
    if (!S.painel || !st.me || !st.me.host) return '';
    const r = st.round;
    return `<div class="card stack painelhost">
      <h3 style="margin:0">⚙️ Controlos de quem criou a sala</h3>
      ${['question', 'reveal'].includes(st.phase) && !st.pausa ? '<button class="btn" data-act="pausa">⏸️ Pausa (parar o tempo)</button>' : ''}
      ${st.phase === 'question' ? '<button class="btn red small" data-act="saltar">⏭ Saltar esta pergunta</button><p class="small muted" style="margin:12px 0 0">Ninguém ganha pontos e passa-se à seguinte.</p>' : ''}
      <div><b>Retirar um jogador</b> <span class="small muted">(ex.: saiu do jantar)</span>
        <ul class="plist small" style="margin-top:6px">${st.players.filter((p) => p.id !== st.me.id).map((p) => `<li><span>${esc(p.name)}</span><button class="tsel" style="flex:none;width:auto;margin-left:auto" data-act="retirar" data-id="${p.id}" data-nome="${esc(p.name)}">✖ Retirar</button></li>`).join('')}</ul></div>
      <button class="btn ghost small" data-act="painel">Fechar</button>
    </div>`;
  }

  function triggerSounds(p, s) {
    if (!p || !s.me) return;
    const r = s.round, pr = p.round;
    if (s.phase === 'lobby' && p.players.length < s.players.length) Snd.play('pop');
    if (s.phase === 'intro' && p.phase !== 'intro') { introSounds(s); if (s.me.host) track('jogo-comecou', { jogadores: s.players.length, modo: s.mode, distancia: !!s.distancia, meta: s.target }); }
    if (s.phase === 'final' && p.phase !== 'final' && s.me.host) track('jogo-terminou', { jogadores: s.players.length, motivo: s.final && s.final.reason });
    if (s.phase === 'question' && (p.phase !== 'question' || !pr || pr.n !== r.n)) {
      Snd.play(r.isFocus ? 'suaVez' : 'nova');
      if (r.isFocus && navigator.vibrate) navigator.vibrate([90, 60, 90]);
    }
    if (s.phase === 'reveal' && (p.phase !== 'reveal' || !pr || pr.n !== r.n)) revealSounds(s);
    if (r && pr && pr.n === r.n && ((r.taps || 0) > (pr.taps || 0) || (r.repTaps || 0) > (pr.repTaps || 0))) clapSound();
    if (s.phase === 'reveal' && r.performer && r.performer.id === s.me.id && !(pr && pr.performer)) { if (navigator.vibrate) navigator.vibrate(200); }
    if (s.phase === 'winner' && p.phase !== 'winner') {
      Snd.play('vencedor'); confetti();
      clearTimeout(S.tamborT);   // o rufar acaba mesmo quando aparece o pódio
      S.tamborT = setTimeout(() => { if (S.state && S.state.phase === 'winner') Snd.play('tambor'); }, Math.max(0, s.winnerUntil - srvNow() - 4600));
    }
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
      if (res.fa && res.fa.pid === me) { Snd.play('palmas'); if (navigator.vibrate) navigator.vibrate([100, 80, 100]); return; }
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
    return `<button class="opt letra ${cls}" data-act="${act2}" data-i="${i}"><i class="ltr">${'ABCD'[i] || i + 1}</i><b>${esc(b)}</b>${s ? `<span>${esc(s)}</span>` : ''}</button>`;
  }
  const nameOf = (st, id) => (st.players.find((p) => p.id === id) || {}).name || '?';
  const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  function screenSplash() {
    return `<div class="grow stack center fade-in" style="display:flex;flex-direction:column;justify-content:center">
      <div class="logo">${ehAno() ? '🥂🎆' : '🎄🎉'} DIZ LÁ A VERDADE!<small>Será que me conheces? 🤔😂</small></div>
      ${HERO}
      <div class="spacer"></div>
      <button class="btn" data-act="splash-go">${code ? 'Vamos a isso! 🎉' : 'Começar 🎉'}</button>
      ${S.pid && code ? '' : '<p class="small" style="margin:14px 0 0">Primeiro, uma explicação rápida de como se joga. 😉</p>'}
      <p class="small" style="margin:0;opacity:.8">👆 Toca no ecrã para ouvires as gargalhadas da casa!</p>
      <p class="small muted">🔊 <b>Liga o som</b> e desliga o modo silencioso — ${ehAno() ? 'há gargalhadas e surpresas à tua espera!' : 'o Pai Natal tem coisas para dizer!'}</p>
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
      <p class="center" style="margin:0">Um jogo para jogar <b>em grupo</b>, cada um no seu telemóvel: descobre <b>se conheces mesmo quem está ao teu lado</b> — e ri muito pelo caminho. 😏</p>
      <div class="facts">
        <div><b>2 a 30</b>jogadores</div>
        <div><b>20–45 min</b>de gargalhadas</div>
        <div><b>📱</b>só o telemóvel</div>
        <div><b>🔊</b>som ligado!</div>
      </div>
      <div class="card">
        <h3>🎲 Em resumo</h3>
        <ul class="steps">
          <li><span class="ic">🟢</span><div><b>Na tua vez</b>, respondes com sinceridade a uma pergunta divertida.</div></li>
          <li><span class="ic">🔴</span><div><b>Os outros adivinham</b> o que respondeste. Quem acerta mais depressa ganha mais pontos.</div></li>
          <li><span class="ic">🤫</span><div><b>Tudo anónimo:</b> só se revela a resposta de quem tem a vez.</div></li>
          <li><span class="ic">👏</span><div>Há <b>votações</b> e <b>desafios</b>: cada um tem <b>20 palmas</b> para o jogo todo.</div></li>
          <li><span class="ic">🏆</span><div>No fim: <b>pódio</b>, títulos da noite e imagem para partilhar.</div></li>
        </ul>
      </div>
      <p class="center small" style="margin:0;color:var(--muted)">🔊 Sobe o volume e desliga o modo silencioso — sem som perde metade da graça!</p>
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
    return `✅ ${quais} · <b>${n} perguntas</b>`;
  }
  function ajustarPontos() {
    const n = totalEscolhido();
    return n;
  }

  function screenSetup() {
    const s = S.setup;
    return `<div class="stack fade-in">
      <div class="h2 center">Novo jogo 🎄</div>
      ${S.novoDe ? '<div class="card glass center small">🔁 <b>Jogar outra vez:</b> escolhe tudo de novo. Quem estava na sala entra sozinho no novo jogo, a foto mantém-se e as perguntas não se repetem.</div>' : ''}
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
        <div><label class="lbl">📍 Onde vão jogar?</label>
          <div class="seg"><button data-act="set-distancia" data-v="0" class="${!s.distancia ? 'on' : ''}">🍽️ Juntos</button><button data-act="set-distancia" data-v="1" class="${s.distancia ? 'on' : ''}">🌍 À distância</button></div>
          <p class="small" style="color:var(--muted);margin:8px 0 0">${s.distancia ? 'À distância, as perguntas de representar (desafios e representações) não entram no jogo. Aconselhamos uma videochamada ao mesmo tempo.' : 'Todos no mesmo sítio: com desafios de representar e palmas.'}</p></div>
        <div><label class="lbl">📷 Foto da sala <span style="font-weight:600;color:var(--muted)">(opcional)</span></label>
          ${s.foto ? `<div class="fotoprev" style="background-image:url('${s.foto}')"><button class="tsel" data-act="foto-tirar" style="width:auto">✖ Remover</button></div>` : ''}
          <div class="row" style="gap:8px;margin-top:${s.foto ? 8 : 0}px"><label class="tsel fotobtn" for="foto-cam">📸 ${s.foto ? 'Tirar outra' : 'Tirar foto agora'}</label><label class="tsel fotobtn" for="foto-in">🖼️ Galeria</label></div>
          <input id="foto-cam" type="file" accept="image/*" capture="environment" data-foto="setup" hidden>
          <input id="foto-in" type="file" accept="image/*" data-foto="setup" hidden>
          <p class="small" style="color:var(--muted);margin:8px 0 0">A mesa de Natal, a sala, o escritório… Aparece enquanto as pessoas entram e no pódio — para parecer que estão todos no mesmo sítio, mesmo à distância. É apagada 1 hora depois do fim do jogo.</p></div>
        <div><label class="lbl">🙋 Perguntas personalizadas</label>
          <div class="seg"><button data-act="set-pessoais" data-v="1" class="${s.pessoais ? 'on' : ''}">Sim</button><button data-act="set-pessoais" data-v="0" class="${!s.pessoais ? 'on' : ''}">Não</button></div>
          <p class="small" style="color:var(--muted);margin:8px 0 0">Enquanto esperam, cada jogador responde a 3 perguntas rápidas (comida preferida, uma mania…). As respostas aparecem no jogo: «Quem disse isto?» e «Qual é a resposta de…?».</p></div>
        <div><label class="lbl">🎨 Cores do jogo</label>
          ${coresBotoes(s.cores, 'set-cores')}
          <p class="small" style="color:var(--muted);margin:8px 0 0">As cores valem para todos os telemóveis. As 🥂 são para a passagem de ano: brilhos dourados em vez de neve.</p></div>
        <div><label class="lbl">⏱️ Duração do jogo</label>
          <div class="seg">${DUR.map(([v, n]) => `<button data-act="set-duracao" data-v="${v}" class="${s.duracao === v ? 'on' : ''}">${n}</button>`).join('')}</div>
          <p class="small" style="color:var(--muted);margin:8px 0 0">Os pontos para vencer são calculados quando o jogo começar, conforme o número de jogadores (ex.: com 10 jogadores — curto 50, médio 75, longo 150 pontos).</p></div>
        <button class="btn red" data-act="create">Criar sala 🎁</button>
      </div>
      <button class="btn ghost" data-act="back-home">Voltar</button>
    </div>`;
  }

  const DUR = [['curto', '⚡ Curto'], ['medio', '🎯 Médio'], ['longo', '🏆 Longo']];
  // meta de pontos nas inscrições (muda conforme entram jogadores)
  function metaHtml(st) {
    const m = st.metas || {}, d = st.duracao || 'medio', nome = (DUR.find((x) => x[0] === d) || DUR[1])[1];
    const R = st.rondasPlano || {};
    return `<div class="card glass center small">🏁 <b>${st.metaEquipa ? 'Meta da equipa' : 'Meta'}: ${m[d] || st.target} pontos ou ${R[d] || '?'} rondas</b> (${nome}, cerca de ${R[d] || '?'} min, com ${st.players.length} ${st.players.length === 1 ? 'jogador' : 'jogadores'})
      ${st.me && st.me.host ? `<div class="seg" style="margin-top:8px">${DUR.map(([v, n]) => `<button data-act="duracao" data-v="${v}" class="${d === v ? 'on' : ''}">${n}<br><small>${R[v] || ''} rondas · ${m[v] || ''} pts</small></button>`).join('')}</div>` : ''}
      <div style="opacity:.8;margin-top:4px">${st.metaEquipa ? 'Ganha a primeira equipa a chegar aos pontos (somando os de todos); ' : 'Ganha quem chegar primeiro aos pontos; '}se ninguém lá chegar, ganha quem tiver mais pontos no fim das rondas. Tudo se ajusta ao número de jogadores e fica fixo quando o jogo começar.</div></div>`;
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
      <h3>📜 Regras em resumo</h3>
      <ul>
        <li>🟢 <b>Na tua vez</b>, responde com sinceridade. 🔴 Os outros tentam adivinhar — e podem responder antes de ti.</li>
        <li>⏱️ <b>1 minuto e meio</b> por pergunta. Respostas A, B, C ou D, sem volta atrás.</li>
        <li>🤫 <b>Anónimo:</b> cada um só vê se acertou; nas votações ninguém sabe quem votou em quem.</li>
        <li>👉 <b>Votações:</b> toda a gente vota — até em si própria.</li>
        <li>👏 <b>Desafios:</b> tens <b>${st ? st.cfg.palmasPorJogador || 20 : 20} palmas</b> para o jogo todo. Gasta-as bem!</li>
        <li>🎓 A <b>1.ª pergunta é de treino</b>: não conta pontos, é só para aprender.</li>
        <li>🙈 <b>Passar</b> a pergunta? Pode ser, mas na ronda seguinte não ganhas pontos.</li>
        ${st && st.distancia ? '<li>🌍 <b>Jogo à distância:</b> sem desafios de representar. Usem as reações 😂 😮 👏 ❤️ para se rirem juntos!</li>' : '<li>😂 Na revelação e no pódio, toca nos emojis para reagir — aparecem no ecrã de todos!</li>'}
        ${st && st.pessoais ? '<li>🙋 <b>Perguntas personalizadas:</b> as vossas respostas aparecem no jogo — «Quem disse isto?» (quem escreveu ganha pontos se ninguém o descobrir) e «Qual é a resposta de…?».</li>' : ''}
      </ul>
      <h3>🏆 Pontos (secretos até ao fim)</h3>
      <ul>
        <li>⚡ Acertar: o 1.º ganha ${N} pontos, o 2.º ${N - 1}, o 3.º ${Math.max(1, N - 2)}… Errar: 0.</li>
        <li>👉 1 ponto por voto recebido · 👏 ${st ? st.cfg.pontosPalma : 2} pontos por cada pessoa que te aplaude · 🏅 Prémio: +${st ? st.cfg.bonusPremio : 5}.</li>
        <li>🏁 Fim ${st && st.metaEquipa ? 'quando uma equipa chegar aos' : 'aos'} <b>${st ? st.target : 100} pontos</b>, no fim das <b>${st && (st.maxRondas || (st.rondasPlano || {})[st.duracao || 'medio']) || ''} rondas</b> ou quando 2/3 carregarem em «Terminar».</li>
      </ul>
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
      ${me.host ? '<p class="center muted small" style="margin-top:2px">⏳ Sem limite de tempo: tu dás início ao jogo quando toda a gente estiver cá.</p>' : `<div class="card glass center espera-topo">⏳ <b>À espera que ${esc(st.hostName || 'quem criou a sala')} comece o jogo…</b>${st.pessoais && st.pessoais.minhas && st.pessoais.minhas.some((x) => !x.feita) ? '<br><small>Entretanto, responde às perguntas rápidas aqui em baixo 👇</small>' : ''}</div>`}
      ${fotoHtml(st, '📸 Estamos todos aqui!')}
      ${st.distancia ? '<div class="card glass center">🌍 <b>Jogo à distância:</b> abram uma videochamada (WhatsApp, Teams, Zoom…) para se verem e ouvirem as gargalhadas! Neste modo não há desafios de representar.</div>' : ''}
      ${me.host ? `<div class="row" style="justify-content:center;gap:8px;flex-wrap:wrap"><span class="small" style="width:100%;text-align:center">📷 ${st.foto ? 'Trocar a foto da sala:' : 'Pôr uma foto da sala:'}</span><label class="tsel" for="foto-cam-lobby" style="flex:none;width:auto;cursor:pointer">📸 Tirar agora</label><label class="tsel" for="foto-in-lobby" style="flex:none;width:auto;cursor:pointer">🖼️ Galeria</label>${st.foto ? '<button class="tsel" style="flex:none;width:auto" data-act="foto-sala-tirar">✖ Remover</button>' : ''}<input id="foto-cam-lobby" type="file" accept="image/*" capture="environment" data-foto="sala" hidden><input id="foto-in-lobby" type="file" accept="image/*" data-foto="sala" hidden></div>` : ''}
      ${pessoaisCard(st)}
      ${metaHtml(st)}
      ${me.host ? `<details class="card glass small"><summary style="cursor:pointer;font-weight:800">🎨 Cores do jogo: ${esc((TEMAS_CORES[st.cores] || TEMAS_CORES.natal).nome)}</summary>${coresBotoes(st.cores, 'cores')}</details>` : ''}
      <div class="card">
        <span class="ribbon">${st.players.length} ${st.players.length === 1 ? 'jogador' : 'jogadores'}</span>
        <ul class="plist" style="margin-top:8px">${st.players.map((p, i) => `<li class="${p.on ? '' : 'off'}">${me.host && p.id !== me.id ? `<button class="xbtn" data-act="retirar" data-id="${p.id}" data-nome="${esc(p.name)}" aria-label="Retirar ${esc(p.name)}">✖</button>` : ''}<span class="num">${i + 1}</span><span class="${p.id === me.id ? 'me' : ''}">${esc(p.name)}</span>${p.id === me.id ? '<span class="tag">tu</span>' : ''}</li>`).join('')}</ul>
      </div>
      ${st.mode === 'equipas' ? '<p class="center small muted">👥 Modo equipas: a app sorteia as equipas quando o jogo começar.</p>' : ''}
      ${me.host ? `<button class="btn red" data-act="start" ${st.players.length < 2 ? 'disabled' : ''}>Começar o jogo! 🚀</button>${st.players.length < 2 ? '<p class="center small muted" style="margin:6px 0 0">São precisos pelo menos 2 jogadores.</p>' : '<p class="center small muted" style="margin:6px 0 0">Carrega só quando toda a gente estiver na lista 👆</p>'}` : ''}
      ${shareBlock()}
      ${rulesCard(st)}
    </div>`;
  }

  // perguntas personalizadas: cada jogador responde a 3 enquanto espera
  function pessoaisCard(st) {
    const P = st.pessoais; if (!P) return '';
    const falta = P.minhas.filter((x) => !x.feita), feitas = P.minhas.length - falta.length;
    let html = '';
    if (falta.length) {
      const q = falta[0];
      html = `<div class="card stack pessoal">
        <span class="ribbon">🙋 ${feitas + 1} de ${P.minhas.length}</span>
        <h3 style="margin:6px 0 0">Enquanto esperamos… responde rápido!</h3>
        <label class="lbl" for="pessoal-txt" style="font-size:18px">${esc(q.pergunta)}</label>
        <input id="pessoal-txt" type="text" maxlength="30" autocomplete="off" placeholder="Resposta curta (máx. 30 letras)" data-qid="${esc(q.id)}">
        <div class="row"><button class="btn red" data-act="pessoal-ok" data-qid="${esc(q.id)}">Guardar ✍️</button><button class="btn ghost small" style="width:auto" data-act="pessoal-saltar" data-qid="${esc(q.id)}">Saltar</button></div>
        <p class="small" style="margin:28px 0 0;color:var(--muted)">🤫 Ninguém vê de quem é cada resposta. Vão aparecer misturadas no jogo!</p>
      </div>`;
    } else if (P.minhas.length) html = `<div class="card glass center">✅ Respostas guardadas! Vão aparecer no jogo… 🤫</div>`;
    if (P.lista && P.lista.length) {
      html += `<details class="card pessoal-lista"><summary>👀 Ver as respostas do grupo (${P.lista.length}) — sem nomes</summary>
        <p class="small" style="margin:6px 0;color:var(--muted)">Se alguma não for adequada, retira-a e não aparece no jogo.</p>
        <ul>${P.lista.map((x) => `<li><span><small>${esc(x.curta)}</small><br>${esc(x.texto)}</span><button class="tsel" style="flex:none;width:auto" data-act="pessoal-retirar" data-id="${esc(x.id)}">✖ Retirar</button></li>`).join('')}</ul></details>`;
    }
    return html;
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
      <div style="display:flex;gap:6px"><button class="endbtn ${st.iVotedEnd ? 'on' : ''}" data-act="end">⏹ Terminar <small>${st.endVotes}/${st.endNeeded}</small></button>${st.me && st.me.host ? `<button class="endbtn ${S.painel ? 'on' : ''}" data-act="painel" aria-label="Controlos">⚙️</button>` : ''}</div>
      ${r ? `<span class="roundno">${r.treino ? 'Treino' : st.maxRondas ? `${r.nConta} de ${st.maxRondas}` : `#${r.n}`}</span>` : ''}
      ${r ? (r.q.pessoal === 'quem' ? '<div class="turnchip">Todos jogam<b>🙋</b></div>' : `<div class="turnchip">${r.isFocus ? 'É a tua vez!' : 'Vez de:'}<b>${esc(r.focus ? r.focus.name : '')}</b></div>`) : '<span></span>'}
    </div>`;
  }

  // lista de votação: toda a gente, incluindo o próprio jogador (pode votar em si)
  function votosHtml(st, r, me) {
    const lista = st.players.slice().sort((a, b) => (a.id === me.id) - (b.id === me.id));
    return `<div class="people opts ${r.myVote ? 'locked' : ''}">${lista.map((p) => `<button class="opt ${r.myVote ? (r.myVote === p.id ? 'sel' : 'dim') : ''}" data-act="vote" data-id="${p.id}"><b>${esc(p.name)}${p.id === me.id ? ' <span class="eu">(eu 🙋)</span>' : ''}</b></button>`).join('')}</div>`
      + (r.myVote ? '<div class="lockmsg">🗳️ Voto registado!</div>' : '');
  }
  const palmasTxt = (n) => n > 0 ? `Tens <b>${n}</b> ${n === 1 ? 'palma' : 'palmas'} para o jogo todo` : 'Já deste as tuas palmas todas! 🙌';
  function screenQuestion(st) {
    const r = st.round, q = r.q, me = st.me, fn = esc(r.focus ? r.focus.name : '');
    const total = ((st.cfg.tempo || {})[q.tipo] || 90) * 1000;
    let body = '', banner = '';
    if (q.pessoal === 'quem') {
      const mine = r.myChoice;
      banner = r.souAutor ? '🤫 <b>Esta resposta é tua!</b> Faz cara de inocente… ganhas pontos por cada pessoa que não te descobrir.'
        : '🕵️ <b>Quem escreveu isto?</b> Quanto mais depressa acertares, mais pontos!';
      body = `<div class="card truth center" style="margin-bottom:10px"><div class="who">${esc(q.curta)} · «${esc(q.pergunta)}»</div><div class="ans"><b>«${esc(q.resposta)}»</b></div></div>`;
      if (!r.souAutor) body += `<div class="people opts ${mine !== null ? 'locked' : ''}">${r.options.map((n, i) => `<button class="opt ${mine === null ? '' : mine === i ? 'sel' : 'dim'}" data-act="answer" data-i="${i}"><b>${esc(n)}</b></button>`).join('')}</div>`
        + (mine !== null ? '<div class="lockmsg">🔒 Palpite registado!</div>' : '');
    } else if (q.pessoal === 'sobre') {
      const mine = r.myChoice;
      banner = r.souAutor ? '😏 <b>Esta pergunta é sobre ti!</b> Escreveste esta resposta no início… vamos ver se te conhecem!'
        : `🔴 <b>O que é que ${fn} respondeu no início do jogo?</b> As outras opções são respostas de colegas!`;
      body = `<div class="opts locked-auto ${mine !== null || r.souAutor ? 'locked' : ''}">${r.options.map((o, i) => optHtml(o, i, r.souAutor ? (i === mine ? 'sel' : 'dim') : mine === null ? '' : mine === i ? 'sel' : 'dim')).join('')}</div>`;
      if (mine !== null && !r.souAutor) body += '<div class="lockmsg">🔒 Resposta registada!</div>';
    } else if (q.tipo === 'escolha' || q.tipo === 'simnao') {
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
      body = votosHtml(st, r, me);
    } else if (q.tipo === 'premio') {
      if (r.isFocus && !r.prize) {
        banner = '🏅 <b>É a tua vez!</b> Inventa um prémio divertido. Depois todos votam em quem o merece.';
        body = `<div class="card stack"><label class="lbl" for="prize">Nome do prémio</label><input id="prize" type="text" maxlength="60" placeholder="Ex.: Rei/Rainha da Rabanada"><button class="btn red" data-act="prize">Anunciar prémio 🎺</button></div>`;
      } else if (!r.prize) {
        banner = `🏅 <b>${fn}</b> está a inventar um prémio…`;
        body = '<div class="drum">🎁</div>';
      } else {
        banner = `🏅 Prémio: <b>«${esc(r.prize)}»</b> — quem é que o merece? Vota! (+${st.cfg.bonusPremio} pontos para o mais votado)`;
        body = votosHtml(st, r, me);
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
          <div class="palmabolsa">👏 ${palmasTxt(me.palmas)}</div>
          <button class="clap ${r.iClapped ? 'done' : ''} ${me.palmas > 0 ? '' : 'vazio'}" data-act="palmas" aria-label="Dar palmas" ${me.palmas > 0 ? '' : 'disabled'}>👏</button>
          <div class="status">${r.myTaps ? `Deste ${r.myTaps} ${r.myTaps === 1 ? 'palma' : 'palmas'} nesta atuação! Quem der mais ganha um «Bravo!» 🎉` : 'Toca para dar palmas — mas guarda algumas para os próximos desafios!'} · ${r.taps} no total</div>
          ${me.host ? '<div class="spacer"></div><button class="btn ghost small" data-act="done">Terminar desafio</button>' : ''}`;
      }
    }
    if (r.bloqueioAte && srvNow() < r.bloqueioAte) {
      banner = '⏳ <b>Pausa das palmas!</b> Tira os dedos do ecrã… a pergunta abre daqui a pouco.';
      body = `<div class="pausa"><div class="num" data-desbloqueio="${r.bloqueioAte}">${Math.ceil((r.bloqueioAte - srvNow()) / 1000)}</div></div>`;
    }
    const counter = (q.tipo !== 'desafio' && (q.tipo !== 'premio' || r.prize)) ? `<div class="status">${r.responded} de ${r.expected} já responderam</div>` : '';
    const canPass = r.isFocus && !q.pessoal && q.tipo !== 'votacao' && r.myChoice === null && !r.prize && !(r.bloqueioAte && srvNow() < r.bloqueioAte);
    const passBtn = canPass ? '<div class="spacer"></div><button class="btn ghost small" data-act="pass">🙈 Passar a pergunta</button><p class="small center muted" style="margin:6px 0 0">Se passares, na próxima ronda não ganhas pontos.</p>' : '';
    const pen = r.penalized ? `<div class="mailnote" style="margin-bottom:12px">${r.penalized.id === me.id ? '⛔ Passaste a pergunta anterior: <b>nesta ronda não ganhas pontos!</b>' : `⛔ ${esc(r.penalized.name)} passou a pergunta anterior e nesta ronda não ganha pontos. 😈`}</div>` : '';
    return `<div class="fade-in">
      ${topbar(st)}
      <span class="catchip">${q.catEmoji} ${esc(q.catNome)}</span>
      <div class="qtext">${esc(q.texto)}</div>
      ${timerHtml(r.deadline, total)}
      ${pen}
      ${pausaHtml(st)}
      ${r.treino ? '<div class="treino">🎓 <b>Ronda de treino</b> — esta não conta pontos. Experimenta à vontade!</div>' : ''}
      ${st.avisoSalto ? '<div class="mailnote" style="margin-bottom:10px">⏭ A pergunta anterior foi saltada por quem criou a sala.</div>' : ''}
      <div class="rolebanner">${banner}</div>
      ${body}
      ${counter}
      ${passBtn}
      ${painelHost(st)}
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
      if (q.pessoal === 'quem') {
        head = res.ninguem ? `🙊 Ninguém adivinhou! Foi ${esc(res.autor ? res.autor.name : '')}!` : `🙊 Foi ${esc(res.autor ? res.autor.name : '')}!`;
        main += `<div class="card truth center"><div class="who">${esc(q.curta)}</div><div class="ans"><b>«${esc(q.resposta)}»</b>escrito por ${esc(res.autor ? res.autor.name : '')}</div></div>`;
      } else if (!res.semResposta) {
        const [b, s] = splitOpt(r.options[res.correct]);
        main += `<div class="card truth"><div class="who">A verdade de ${fn}</div><div class="ans"><b>${esc(q.tipo === 'simnao' ? (res.correct === 0 ? '👍 Sim!' : '👎 Não!') : `${'ABCD'[res.correct] || ''}. ${b}`)}</b>${s ? esc(s) : ''}</div></div>`;
      }
      const g = res.myGuess;
      if (r.souAutor && q.pessoal === 'quem') main += `<div class="mine ok">${res.enganados ? `🤫 Enganaste ${res.enganados} ${res.enganados === 1 ? 'pessoa' : 'pessoas'}! +${Math.min(5, res.enganados)} ${Math.min(5, res.enganados) === 1 ? 'ponto' : 'pontos'}` : '😅 Toda a gente te descobriu!'}</div>`;
      else if (r.isFocus && !res.semResposta) main += `<div class="mine neu">${res.ninguem ? 'Ninguém adivinhou a tua resposta! 🕵️' : 'Esta foi a tua resposta! 😏 As tentativas dos outros ficam em segredo.'}</div>`;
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
        ? `<div class="mine ok" style="font-size:24px">👏 Bravo! Bravo!<br><span style="font-size:16px">Foste quem deu mais palmas (${res.fa.n})! 👏</span></div>`
        : `<div class="mine neu">🥇 Fã n.º 1: <b>${esc(nameOf(st, res.fa.pid))}</b>, com ${res.fa.n} palmas! 👏</div>`;
    }
    if (r.performer && r.rep) {
      const isMe = r.performer.id === me.id;
      main += `<div class="card repcard stack">
        <span class="ribbon">🎭 Versão com representação</span>
        <p style="margin:8px 0 0"><b>${isMe ? 'A app escolheu-te a ti! Levanta-te e representa:' : `${esc(r.performer.name)} foi escolhido/a para representar:`}</b></p>
        <div class="hint">${esc(r.rep)}</div>
        ${isMe ? `<div class="status" style="color:var(--ink)">👏 ${r.repPalmas} palmas</div>` : `<div class="palmabolsa">👏 ${palmasTxt(me.palmas)}</div><button class="clap ${r.iRepClapped ? 'done' : ''} ${me.palmas > 0 ? '' : 'vazio'}" data-act="palmas" aria-label="Dar palmas" ${me.palmas > 0 ? '' : 'disabled'}>👏</button><div class="status" style="color:var(--ink)">${r.iRepClapped ? 'Palmas dadas!' : 'Palmas para a representação!'} · ${r.repPalmas}</div>`}
      </div>`;
    }
    const nextBtn = r.canNext ? '<button class="btn" data-act="next">Próxima pergunta ➡️</button>' : `<p class="center muted">⏳ À espera que ${fn} avance…</p>`;
    return `<div class="fade-in stack">
      ${topbar(st)}
      <div class="qtext" style="font-size:20px;opacity:.85;margin:0">${esc(q.texto)}</div>
      <div class="bigbanner">${head}</div>
      ${pausaHtml(st)}
      ${r.treino ? '<div class="treino">🎓 Foi só treino — os pontos a sério começam agora! 💪</div>' : ''}
      ${main}
      ${barraReacoes()}
      <div class="spacer"></div>
      ${nextBtn}
      ${painelHost(st)}
    </div>`;
  }

  function screenWinner(st) {
    const left = st.winnerUntil - srvNow();
    const why = st.final && st.final.reason === 'terminado' ? 'O grupo decidiu terminar o jogo!' : st.final && st.final.reason === 'perguntas' ? 'Acabaram-se as perguntas!' : st.final && st.final.reason === 'rondas' ? 'Chegámos à última ronda!' : 'Alguém chegou à meta!';
    return `<div class="grow stack center fade-in" style="display:flex;flex-direction:column;justify-content:center">
      <div class="trophy">🏆</div>
      <div class="logo" style="font-size:46px">Temos um vencedor!</div>
      <p class="muted">${why}</p>
      <div class="drum">🥁</div>
      <p class="small muted">Resultados daqui a <b data-winner="${st.winnerUntil}">${Math.max(0, Math.ceil(left / 1000))}</b> segundos…</p>
    </div>`;
  }

  // pódio: equipas (jogo por equipas) ou jogadores
  function podioItens(st) {
    const f = st.final;
    if (f.teams) return f.teams.map((t) => ({ name: t.name, score: t.total, pos: t.pos || 1, membros: t.membros || [] }));
    return f.ranking;
  }
  function minhaLinha(st) {   // frase «eu» para as imagens de partilha
    const f = st.final, me = st.me, mine = f.ranking.find((x) => x.pid === me.id);
    if (f.teams) { const t = f.teams.find((x) => (x.membros || []).some((m) => m.pid === me.id)); return t ? { pos: t.pos, txt: t.pos === 1 ? `${me.name}: a minha equipa venceu! 👑` : `${me.name}: ${t.name}, ${t.pos}.º lugar 🎉` } : null; }
    return mine ? { pos: mine.pos, txt: mine.pos === 1 ? `${mine.name}: venci! 👑` : `${mine.name}: ${mine.pos}.º lugar, ${mine.score} pts 🎉` } : null;
  }
  // ---------- foto da sala
  const fotoUrl = (st) => st && st.foto ? `/api/${code}/foto?v=${st.foto}` : null;
  async function reduzirFoto(file) {   // reduz no telemóvel antes de enviar (máx. 1000 px)
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
      const k = Math.min(1, 1000 / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.72);
    } finally { URL.revokeObjectURL(url); }
  }
  async function enviarFoto(foto) {
    const hk = S.hostKey || LS.get(`dlv:${code}:host`);
    await api(`${code}/foto`, { hostKey: hk, foto });
  }
  const fotoHtml = (st, legenda) => fotoUrl(st) ? `<div class="fotosala" style="background-image:url('${fotoUrl(st)}')"><span>${legenda}</span></div>` : '';
  function screenFinal(st) {
    const f = st.final, me = st.me, R = f.ranking, P = podioItens(st);
    const mine = R.find((x) => x.pid === me.id);
    const pod = (i, cls, med) => P[i] ? `<div class="pod ${cls}"><div class="med">${med}</div><div class="nm">${esc(P[i].name)}</div><div class="pts">${P[i].score} pts</div><div class="blk">${P[i].pos}</div></div>` : '<div></div>';
    const minhaEq = f.teams ? f.teams.find((t) => (t.membros || []).some((m) => m.pid === me.id)) : null;
    const medalha = (i) => ['🥇', '🥈', '🥉'][i] || `${i + 1}.º`;
    return `<div class="stack fade-in">
      <div class="logo" style="font-size:40px">🏆 Resultados</div>
      <div class="${fotoUrl(st) ? 'podiofoto' : ''}" ${fotoUrl(st) ? `style="background-image:url('${fotoUrl(st)}')"` : ''}><div class="podium">${pod(1, 'p2', '🥈')}${pod(0, 'p1', '🥇')}${pod(2, 'p3', '🥉')}</div></div>
      ${minhaEq ? `<div class="mine ${minhaEq.pos === 1 ? 'ok' : 'neu'}">A tua equipa, <b>${esc(minhaEq.name)}</b>, ficou em ${minhaEq.pos}.º lugar ${minhaEq.pos === 1 ? '👑' : '🎉'}<br><span style="font-weight:700;font-size:15px">Fizeste ${mine ? mine.score : 0} ${mine && mine.score === 1 ? 'ponto' : 'pontos'} para a equipa.</span></div>` : ''}
      ${mine && !f.teams ? `<div class="mine ${mine.msg ? 'neu' : 'ok'}">Ficaste em ${mine.pos}.º lugar com ${mine.score} ${mine.score === 1 ? 'ponto' : 'pontos'} ${mine.pos === 1 ? '👑' : mine.msg ? '🎄' : '🎉'}${mine.msg ? `<br><span style="font-weight:700;font-size:16px">${esc(mine.msg)}</span>` : ''}</div>` : ''}
      ${f.teams ? `<div class="card"><h3>👥 Constituição das equipas</h3><div class="equipas">${f.teams.map((t, i) => `<div class="eqbox ${minhaEq === t ? 'minha' : ''}"><div class="eqtop"><span class="nm">${medalha((t.pos || i + 1) - 1)} ${esc(t.name)}</span><span class="ch"><b>${t.total} pts</b>${t.bonus ? ` <small>(+${t.bonus} bónus)</small>` : ''}</span></div><ul>${(t.membros || []).map((m) => `<li class="${m.pid === me.id ? 'me' : ''}"><span>${esc(m.name)}${m.pid === me.id ? ' (tu)' : ''}</span><span>${m.score} pts</span></li>`).join('')}</ul></div>`).join('')}</div></div>` : ''}
      ${barraReacoes()}
      ${f.momentos && f.momentos.length ? `<div class="card"><h3>✨ Os melhores momentos da noite</h3><div class="titles">${f.momentos.map((m) => `<div class="titlecard"><span class="ic">${m.icon}</span><div><b>${esc(m.titulo)}</b>${esc(m.texto)}</div></div>`).join('')}</div></div>` : ''}
      ${f.titles.length ? `<div class="card"><h3>🎖️ Títulos da noite</h3><div class="titles">${f.titles.map((t) => `<div class="titlecard"><span class="ic">${t.icon}</span><div><b>${esc(t.title)}</b>${esc(t.name)} <small>· ${esc(t.why)}</small></div></div>`).join('')}</div></div>` : ''}
      ${f.teams ? `<div class="card"><h3>📋 Classificação individual</h3><ul class="glist rank">${R.map((x) => `<li class="${x.pid === me.id ? 'me' : ''}"><span class="nm">${x.pos}.º ${esc(x.name)}${x.pid === me.id ? ' (tu)' : ''}</span><span class="ch"><b>${x.score} pts</b></span></li>`).join('')}</ul></div>` : ''}
      ${R.length > 3 && !f.teams ? `<div class="card"><h3>💪 Fora do pódio… por agora!</h3><ul class="glist rank fora">${R.slice(3).map((x) => `<li class="${x.pid === me.id ? 'me' : ''}"><div><span class="nm">${x.pos}.º ${esc(x.name)}${x.pid === me.id ? ' (tu)' : ''}</span><small>${esc(x.msg || '')}</small></div><span class="ch"><b>${x.score} pts</b></span></li>`).join('')}</ul></div>` : ''}
      ${guardarSection(st)}
      ${shareSection(st)}
      ${me.host ? '<button class="btn red" data-act="novo-jogo">Jogar outra vez 🔁</button><p class="center small muted" style="margin:-4px 0 0">Escolhes tudo de novo (modo, temas, cores, duração…). Quem está na sala entra sozinho no novo jogo, e as perguntas não se repetem.</p>' : '<p class="center muted">Obrigado por jogarem! 🎄 Boas Festas!<br><small>Se quem criou a sala começar outro jogo, entras automaticamente 🔁</small></p>'}
      <button class="btn ghost" data-act="new-game">Criar um jogo novo</button>
      <p class="credit">«Diz lá a verdade!» · jogo criado por ${AUTORA}</p>
    </div>`;
  }

  // ---------- guardar os resultados no telemóvel (substitui o envio por email)
  function guardarSection(st) {
    return `<div class="card stack center">
      <h3>📥 Guarda os resultados</h3>
      <p class="small" style="color:var(--muted);margin:0">Cada um pode guardar no seu telemóvel o pódio e a classificação completa${st.final.teams ? ' (com as equipas)' : ''}, com os títulos e os melhores momentos da noite.</p>
      <div class="avisoguardar">⏳ <b>Guarda já!</b> Daqui a algumas horas a sala deixa de existir e os resultados desaparecem.</div>
      <div class="sharegrid">
        <button class="btn" data-act="share-dl">🏆 Pódio</button>
        <button class="btn" data-act="class-dl">📋 Classificação completa</button>
      </div>
    </div>`;
  }
  // imagem comprida com todas as posições (e as equipas), desenhada no próprio telemóvel
  async function drawClassificacao(st) {
    try { await Promise.all([document.fonts.load('80px "Lilita One"'), document.fonts.load('900 40px Nunito')]); } catch (e) {}
    const f = st.final, R = f.ranking, E = f.teams, me = st.me.id;
    const LH = 78, W = 1080;
    const linhasEq = E ? E.reduce((s, t) => s + 1 + Math.ceil((t.membros || []).length / 2), 0) : 0;
    const extras = (f.titles || []).length + (f.momentos || []).length;
    const H = 430 + (E ? 140 + linhasEq * 62 + E.length * 70 : 0) + 120 + R.length * LH + 300 + (extras ? 260 + extras * 190 : 0);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), T = '"Lilita One", "Arial Black", sans-serif', F = 'Nunito, Arial, sans-serif';
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, corVar('--pine-2')); bg.addColorStop(1, corVar('--pine-3'));
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const txt = (s, x, y, font, color, al = 'center') => { g.font = font; g.textAlign = al; g.fillStyle = color; g.fillText(s, x, y); };
    const fit = (s, max, size, fam) => { const m = fam.match(/^(\d+) (.*)$/), fo = (z) => (m ? `${m[1]} ${z}px ${m[2]}` : `${z}px ${fam}`); let z = size; g.font = fo(z); while (g.measureText(s).width > max && z > 18) { z -= 2; g.font = fo(z); } return fo(z); };
    g.save(); g.translate(W / 2, 140); g.rotate(-0.03); txt('DIZ LÁ A VERDADE!', 0, 0, `100px ${T}`, corVar('--gold')); g.restore();
    const data = new Date().toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' });
    txt(`Resultados · ${data}`, W / 2, 230, `900 44px ${F}`, '#fff7e8');
    txt(`${R.length} jogadores${E ? ` · ${E.length} equipas` : ''} · sala ${code}`, W / 2, 290, `700 34px ${F}`, 'rgba(255,247,232,.75)');
    const med = (p) => ['🥇', '🥈', '🥉'][p - 1] || `${p}.º`;
    let y = 380;
    if (E) {
      txt('👥 Equipas', 80, y, `56px ${T}`, corVar('--gold'), 'left'); y += 50;
      for (const t of E) {
        g.fillStyle = 'rgba(255,247,232,.1)'; rrect(g, 60, y, W - 120, 100 + Math.ceil((t.membros || []).length / 2) * 62, 24);
        txt(`${med(t.pos)}  ${t.name}`, 90, y + 54, fit(`${med(t.pos)}  ${t.name}`, 700, 46, T), '#fff7e8', 'left');
        txt(`${t.total} pts`, W - 90, y + 54, `900 42px ${F}`, corVar('--gold'), 'right');
        (t.membros || []).forEach((m, i) => {
          const x = i % 2 ? W / 2 + 10 : 100, yy = y + 120 + Math.floor(i / 2) * 62;
          txt(`${m.name}${m.pid === me ? ' (eu)' : ''} · ${m.score}`, x, yy, fit(`${m.name} · ${m.score}`, W / 2 - 140, 36, F), m.pid === me ? corVar('--gold') : 'rgba(255,247,232,.9)', 'left');
        });
        y += 100 + Math.ceil((t.membros || []).length / 2) * 62 + 30;
      }
      y += 30;
    }
    txt(E ? '📋 Classificação individual' : '📋 Classificação', 80, y, `56px ${T}`, corVar('--gold'), 'left'); y += 40;
    for (const x of R) {
      const eu = x.pid === me;
      g.fillStyle = eu ? corVar('--gold') : x.pos <= 3 ? 'rgba(255,247,232,.16)' : 'rgba(255,247,232,.07)'; rrect(g, 60, y, W - 120, LH - 12, 20);
      const cor = eu ? '#2b1a12' : '#fff7e8';
      txt(med(x.pos), 120, y + 49, `900 40px ${F}`, cor);
      const nome = `${x.name}${eu ? ' (eu)' : ''}`;
      txt(nome, 190, y + 49, fit(nome, 640, 42, F.replace('Nunito', '900 Nunito')), cor, 'left');
      txt(`${x.score} pts`, W - 90, y + 49, `900 40px ${F}`, eu ? '#2b1a12' : corVar('--gold'), 'right');
      y += LH;
    }
    // quebra um texto em linhas que cabem na largura
    const linhas = (s, max, font) => { g.font = font; const out = []; let l = ''; for (const w of String(s).split(' ')) { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > max && l) { out.push(l); l = w; } else l = t; } if (l) out.push(l); return out; };
    const blocos = (titulo, itens) => {
      if (!itens.length) return;
      y += 60; txt(titulo, 80, y, `56px ${T}`, corVar('--gold'), 'left'); y += 30;
      for (const it of itens) {
        const corpo = linhas(it.texto, W - 290, `600 32px ${F}`);
        const alt = 74 + corpo.length * 42;
        g.fillStyle = 'rgba(255,247,232,.08)'; rrect(g, 60, y, W - 120, alt, 22);
        txt(it.icon, 120, y + 66, `54px ${F}`, '#fff');
        txt(it.titulo, 180, y + 50, fit(it.titulo, W - 290, 38, F.replace('Nunito', '900 Nunito')), '#fff7e8', 'left');
        corpo.forEach((l, i) => txt(l, 180, y + 94 + i * 42, `600 32px ${F}`, 'rgba(255,247,232,.85)', 'left'));
        y += alt + 16;
      }
    };
    blocos('🎖️ Títulos da noite', (f.titles || []).map((t) => ({ icon: t.icon, titulo: `${t.title}: ${t.name}`, texto: t.why })));
    blocos('✨ Melhores momentos', (f.momentos || []).map((m) => ({ icon: m.icon, titulo: m.titulo, texto: m.texto })));
    txt('Joga também com os teus amigos! 🎄', W / 2, y + 90, `900 42px ${F}`, '#fff7e8');
    txt(location.host, W / 2, y + 145, `900 36px ${F}`, corVar('--gold'));
    txt(`Um jogo criado por ${AUTORA}`, W / 2, y + 195, `600 26px ${F}`, 'rgba(255,247,232,.7)');
    // corta a imagem à medida do que foi desenhado
    const H2 = Math.min(H, y + 240), c2 = document.createElement('canvas'); c2.width = W; c2.height = H2;
    c2.getContext('2d').drawImage(c, 0, 0);
    return new Promise((ok, ko) => c2.toBlob((b) => (b ? ok(b) : ko(new Error('imagem'))), 'image/png'));
  }
  async function guardarClassificacao() {
    track('partilhar', { onde: 'classificacao' });
    toast('A preparar a classificação… 🎨');
    try {
      const blob = await drawClassificacao(S.state);
      const file = new File([blob], `diz-la-a-verdade-classificacao-${code}.png`, { type: 'image/png' });
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast('Classificação guardada! 📋');
    } catch (e) { toast('Não foi possível preparar a imagem 😕'); }
  }

  function shareSection(st) {
    prepareShare(st);
    prepareStory(st, S.share.key);
    return `<div class="card stack">
      <h3>📣 Partilha o teu resultado!</h3>
      ${S.share && S.share.url ? `<img class="shareprev" src="${S.share.url}" alt="Imagem do pódio para partilhar">` : '<p class="center" style="color:var(--muted);margin:0">A preparar a imagem… 🎨</p>'}
      <div class="redes">
        <button class="btn ig" data-act="rede" data-v="instagram"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none"/></svg>Instagram</button>
        <button class="btn tt" data-act="rede" data-v="tiktok"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.4 2.8 2.2 4.6 5 5"/></svg>TikTok</button>
        <button class="btn wa" data-act="rede" data-v="whatsapp"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/><path d="M9 9.5c.3 2.2 2.3 4.2 4.5 4.5l1.2-1.2 1.8.9-.4 1.6c-3.6.4-8-4-7.6-7.6l1.6-.4.9 1.8z"/></svg>WhatsApp</button>
        <button class="btn fb" data-act="rede" data-v="facebook"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V10H6.5v3.5H9V21h3.5v-7.5H15l.5-3.5h-3V7a1 1 0 0 1 1-1H15z"/></svg>Facebook</button>
        <button class="btn li" data-act="rede" data-v="linkedin"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10.5V17M8 7.5v.01M12 17v-6.5M12 13.5c0-1.7 1-3 2.5-3s2 1 2 2.8V17"/></svg>LinkedIn</button>
        <button class="btn xx" data-act="rede" data-v="x"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 4l16 16M20 4L4 20"/></svg>X</button>
      </div>
      <button class="btn line" data-act="share-img">📲 Outras apps</button>
      <p class="small" style="color:var(--muted);margin:0">No telemóvel, a imagem do pódio vai com a publicação e o texto com as hashtags fica copiado: se a rede não o puser sozinha, é só colar.</p>
    </div>`;
  }

  // ---------- imagem de partilha (pódio), desenhada no próprio telemóvel
  function shareText(st) {
    const R = st.final.ranking, mine = R.find((x) => x.pid === st.me.id);
    const site = `${location.origin}/`;
    const me = mine ? (mine.pos === 1 ? `ganhei com ${mine.score} pontos! 👑` : `fiquei em ${mine.pos}.º lugar com ${mine.score} pontos!`) : 'foi uma noite épica!';
    const P = podioItens(st), eu = minhaLinha(st);
    const me2 = st.final.teams ? (eu ? (eu.pos === 1 ? 'a minha equipa ganhou! 👑' : `a minha equipa ficou em ${eu.pos}.º lugar!`) : 'foi uma noite épica!') : me;
    return { site, text: `🎄 Joguei «Diz lá a verdade!» e ${me2} 🏆 ${st.final.teams ? 'Equipa vencedora' : 'Vencedor'}: ${P[0].name}. Será que os teus amigos te conhecem mesmo? 😏 Experimenta: ${site}` };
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
  // a foto da sala por trás das imagens de partilha (com um véu escuro para o texto se ler)
  async function fundoFoto(g, W, H, st) {
    const u = fotoUrl(st); if (!u) return false;
    try {
      const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u; });
      const k = Math.max(W / img.width, H / img.height), w = img.width * k, h = img.height * k;
      g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(6,35,26,.55)'); v.addColorStop(0.5, 'rgba(6,35,26,.72)'); v.addColorStop(1, 'rgba(6,35,26,.9)');
      g.fillStyle = v; g.fillRect(0, 0, W, H); return true;
    } catch (e) { return false; }
  }
  async function drawShare(st) {
    try { await Promise.all([document.fonts.load('80px "Lilita One"'), document.fonts.load('900 40px Nunito')]); } catch (e) {}
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), T = '"Lilita One", "Arial Black", sans-serif', F = 'Nunito, Arial, sans-serif';
    const R = podioItens(st), eu = minhaLinha(st);
    const bg = g.createRadialGradient(W / 2, 0, 50, W / 2, 300, 1300);
    bg.addColorStop(0, corVar('--pine-2')); bg.addColorStop(0.55, corVar('--pine')); bg.addColorStop(1, corVar('--pine-3'));
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    await fundoFoto(g, W, H, st);
    g.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 140; i++) { g.beginPath(); g.arc((i * 211) % W, (i * 137) % H, 2 + (i % 4), 0, 7); g.fill(); }
    const txt = (s, x, y, font, color, shadow) => { g.font = font; g.textAlign = 'center'; if (shadow) { g.fillStyle = shadow; g.fillText(s, x, y + 7); } g.fillStyle = color; g.fillText(s, x, y); };
    const fit = (s, max, size, fam) => { let z = size; g.font = `${z}px ${fam}`; while (g.measureText(s).width > max && z > 20) { z -= 2; g.font = `${z}px ${fam}`; } return `${z}px ${fam}`; };
    g.save(); g.translate(W / 2, 170); g.rotate(-0.04); txt('DIZ LÁ A VERDADE!', 0, 0, `112px ${T}`, corVar('--gold'), corVar('--red-2')); g.restore();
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
      txt(`${r.score} pts`, p.x, top - 25, `900 36px ${F}`, corVar('--gold'));
    }
    g.fillStyle = '#fff7e8'; g.fillRect(60, base, W - 120, 10);
    if (eu) {
      g.fillStyle = eu.pos === 1 ? corVar('--gold') : corVar('--red'); rrect(g, 90, 960, W - 180, 130, 30);
      txt(eu.txt, W / 2, 1045, fit(eu.txt, W - 240, 56, T), eu.pos === 1 ? '#2b1a12' : '#fff');
    }
    txt('Joga também com os teus amigos! 🎄', W / 2, 1180, `900 44px ${F}`, '#fff7e8');
    txt(location.host, W / 2, 1245, `900 38px ${F}`, corVar('--gold'));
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
    bg.addColorStop(0, corVar('--pine-2')); bg.addColorStop(0.55, corVar('--pine')); bg.addColorStop(1, corVar('--pine-3'));
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    if (kind !== 'convite') await fundoFoto(g, W, H, st);
    g.fillStyle = 'rgba(255,255,255,.5)';
    for (let i = 0; i < 200; i++) { g.beginPath(); g.arc((i * 211) % W, (i * 157) % H, 2 + (i % 4), 0, 7); g.fill(); }
    const txt = (s, x, y, font, color, shadow) => { g.font = font; g.textAlign = 'center'; if (shadow) { g.fillStyle = shadow; g.fillText(s, x, y + 8); } g.fillStyle = color; g.fillText(s, x, y); };
    const fit = (s, max, size, fam) => { let z = size; g.font = `${z}px ${fam}`; while (g.measureText(s).width > max && z > 20) { z -= 2; g.font = `${z}px ${fam}`; } return `${z}px ${fam}`; };
    // título
    g.save(); g.translate(W / 2, 330); g.rotate(-0.04);
    txt('DIZ LÁ A', 0, -110, `140px ${T}`, corVar('--gold'), corVar('--red-2')); txt('VERDADE!', 0, 40, `150px ${T}`, corVar('--gold'), corVar('--red-2')); g.restore();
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
      txt(location.host, W / 2, 1680, `900 52px ${F}`, corVar('--gold'));
    } else {
      const R = podioItens(st), eu = minhaLinha(st);
      const base = 1300;
      const cols = [{ i: 1, x: 220, h: 300, col: '#dfe6ee', m: '🥈' }, { i: 0, x: 540, h: 420, col: '#f6c445', m: '🥇' }, { i: 2, x: 860, h: 220, col: '#e9a46a', m: '🥉' }];
      for (const p of cols) {
        const r = R[p.i]; if (!r) continue;
        const top = base - p.h;
        g.fillStyle = p.col; rrect(g, p.x - 140, top, 280, p.h, [24, 24, 0, 0]);
        txt(String(r.pos), p.x, top + 130, `110px ${T}`, '#2b1a12');
        txt(p.m, p.x, top - 170, `90px ${F}`, '#fff');
        txt(r.name, p.x, top - 85, fit(r.name, 290, 56, T), '#fff7e8', 'rgba(0,0,0,.35)');
        txt(`${r.score} pts`, p.x, top - 30, `900 40px ${F}`, corVar('--gold'));
      }
      g.fillStyle = '#fff7e8'; g.fillRect(60, base, W - 120, 12);
      if (eu) {
        g.fillStyle = eu.pos === 1 ? corVar('--gold') : corVar('--red'); rrect(g, 90, 1380, W - 180, 160, 36);
        txt(eu.txt, W / 2, 1485, fit(eu.txt, W - 240, 66, T), eu.pos === 1 ? '#2b1a12' : '#fff');
      }
      txt('Joga também com os teus amigos! 🎄', W / 2, 1650, `900 52px ${F}`, '#fff7e8');
      txt(location.host, W / 2, 1730, `900 46px ${F}`, corVar('--gold'));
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
  // ---------- partilhar o pódio numa rede social
  // As redes não deixam um site enviar-lhes imagens diretamente: no telemóvel usa-se o menu de partilha
  // (com a imagem); no computador abre-se a página de partilha da rede (só com o link) ou guarda-se a imagem.
  function legendaRede(rede, st) {
    const { text, site } = shareText(st);
    const eu = st.final.teams ? minhaLinha(st) : st.final.ranking.find((x) => x.pid === st.me.id);
    if (rede === 'linkedin') return `🎄 No nosso jantar jogámos «Diz lá a verdade!», um jogo português em que cada um joga no seu telemóvel e se descobre quem conhece melhor quem${eu ? (eu.pos === 1 ? ' — e ganhámos! 🏆' : '') : ''}. Ótimo para pôr uma equipa a rir e a conhecer-se melhor. Experimentem: ${site}\n\n#TeamBuilding #JantarDeNatal #DizLaAVerdade`;
    if (rede === 'x') return `${text} #DizLaAVerdade #JantarDeNatal`;
    if (rede === 'instagram' || rede === 'tiktok') return `${text} ${HASHTAGS}`;
    return text;
  }
  const REDES = {
    instagram: { nome: 'Instagram', vertical: true },
    tiktok: { nome: 'TikTok', vertical: true },
    whatsapp: { nome: 'WhatsApp', web: (t, u) => `https://wa.me/?text=${encodeURIComponent(t)}` },
    facebook: { nome: 'Facebook', web: (t, u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}` },
    linkedin: { nome: 'LinkedIn', web: (t, u) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(u)}` },
    x: { nome: 'X', web: (t, u) => `https://twitter.com/intent/tweet?text=${encodeURIComponent(t)}` },
  };
  async function partilharRede(rede) {
    const R = REDES[rede]; if (!R) return;
    track('partilhar', { onde: rede });
    const st = S.state, legenda = legendaRede(rede, st), { site } = shareText(st);
    try { if (navigator.clipboard) navigator.clipboard.writeText(legenda).catch(() => {}); } catch (e) {}
    const blob = R.vertical ? S.story && S.story.blob : S.share && S.share.blob;
    const file = blob && new File([blob], R.vertical ? 'diz-la-a-verdade-historia.png' : 'diz-la-a-verdade-podio.png', { type: 'image/png' });
    const movel = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (file && movel && navigator.canShare && navigator.canShare({ files: [file] })) {
      toast(`Escolhe «${R.nome}» no menu 👇 A legenda já está copiada.`);
      try { await navigator.share(R.vertical ? { files: [file] } : { files: [file], text: legenda }); } catch (e) {}
      return;
    }
    if (!blob && R.vertical) return toast('A imagem ainda está a ser preparada… tenta daqui a um segundo 🎨');
    if (R.web) {   // computador: a página de partilha da rede (com o link e o texto)
      window.open(R.web(legenda, site), '_blank', 'noopener');
      return toast(`A abrir o ${R.nome}… A legenda está copiada. Para publicar a imagem do pódio, guarda-a em «🏆 Pódio».`);
    }
    // Instagram e TikTok no computador: guarda a imagem e explica
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast(`📸 Imagem guardada e legenda copiada! Abre o ${R.nome} no telemóvel e publica a imagem.`);
  }
  function shareInsta(kind) {
    track('instagram', { tipo: kind });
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
    track('partilhar', { onde: kind });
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

  // ---------- temas de cores (escolhidos por quem cria a sala; valem para todos os telemóveis)
  const TEMAS_CORES = {
    natal: { nome: 'Natal clássico', c: { fundo: '#0d3b2c', vez: '#0f5a3c', adiv: '#9b1a27', red: '#b3202e', gold: '#f6c445', cream: '#fff7e8', ink: '#2b1a12', ok: '#1f9d55' } },
    inverno: { nome: 'Inverno azul', c: { fundo: '#0e2a47', vez: '#12665c', adiv: '#8e2c48', red: '#c2185b', gold: '#ffd166', cream: '#f4f8ff', ink: '#14213d', ok: '#1f9d75' } },
    bombom: { nome: 'Bombom', c: { fundo: '#3b1f4a', vez: '#1b6f5f', adiv: '#b23a12', red: '#d6246e', gold: '#fbbf24', cream: '#fff8f0', ink: '#2a1533', ok: '#219e6b' } },
    chocolate: { nome: 'Chocolate e caramelo', c: { fundo: '#3e2417', vez: '#2f6d3a', adiv: '#9a1c1f', red: '#a8321f', gold: '#e9b44c', cream: '#fbf3e4', ink: '#2b1a12', ok: '#2e9a52' } },
    champanhe: { nome: 'Champanhe', ano: true, c: { fundo: '#141218', vez: '#17594b', adiv: '#6d1a3a', red: '#8e1d40', gold: '#e9c46a', cream: '#fbf6ea', ink: '#1d1712', ok: '#2a9d6f' } },
    meianoite: { nome: 'Meia-noite', ano: true, c: { fundo: '#0c1a3d', vez: '#12606a', adiv: '#5b2370', red: '#b4306a', gold: '#f4d06f', cream: '#f5f6fb', ink: '#141a33', ok: '#23a07a' } },
    fogo: { nome: 'Fogo de artifício', ano: true, c: { fundo: '#1c0f30', vez: '#0f6a5c', adiv: '#8c1d4f', red: '#d63c74', gold: '#ffd166', cream: '#fff8f2', ink: '#24112e', ok: '#26a06f' } },
  };
  const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mixCor = (h, alvo, t) => { const a = hex2rgb(h), b = hex2rgb(alvo); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  let temaAtual = null;
  function aplicarCores(id) {
    const t = TEMAS_CORES[id] || TEMAS_CORES.natal; if (temaAtual === id) return; temaAtual = id;
    const c = t.c, v = {
      '--pine': c.fundo, '--pine-2': mixCor(c.fundo, '#ffffff', 0.12), '--pine-3': mixCor(c.fundo, '#000000', 0.45),
      '--vez-1': mixCor(c.vez, '#ffffff', 0.18), '--vez-2': c.vez, '--vez-3': mixCor(c.vez, '#000000', 0.45),
      '--adiv-1': mixCor(c.adiv, '#ffffff', 0.2), '--adiv-2': c.adiv, '--adiv-3': mixCor(c.adiv, '#000000', 0.5),
      '--red': c.red, '--red-2': mixCor(c.red, '#000000', 0.32), '--ko': mixCor(c.red, '#ffffff', 0.12),
      '--gold': c.gold, '--gold-2': mixCor(c.gold, '#000000', 0.12), '--cream': c.cream, '--ink': c.ink, '--muted': mixCor(c.ink, c.cream, 0.42), '--ok': c.ok,
    };
    for (const k in v) document.documentElement.style.setProperty(k, v[k]);
    document.documentElement.classList.toggle('tema-ano', !!t.ano);
    const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = c.fundo;
  }
  const temaDe = () => (S.step === 'setup' ? S.setup.cores : S.state && code ? S.state.cores : code ? S.coresSala : null) || 'natal';
  const ehAno = () => !!(TEMAS_CORES[temaDe()] || {}).ano;
  const corVar = (k) => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
  const coresBotoes = (sel, act) => `<div class="temascores">${Object.entries(TEMAS_CORES).map(([id, t]) => `<button class="tcor ${sel === id ? 'on' : ''}" data-act="${act}" data-v="${id}"><i>${['fundo', 'red', 'gold', 'cream'].map((k) => `<b style="background:${t.c[k]}"></b>`).join('')}</i>${t.ano ? '🥂 ' : ''}${esc(t.nome)}</button>`).join('')}</div>`;

  // botões sempre visíveis: «Aa» (letra maior) e 🔊/🔇 (som)
  function ferramentas() {
    let f = document.getElementById('ferramentas');
    if (!f) { f = document.createElement('div'); f.id = 'ferramentas'; document.body.appendChild(f);
      f.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.f === 'letra') { const on = !document.documentElement.classList.contains('letra-grande'); document.documentElement.classList.toggle('letra-grande', on); LS.set('dlv:letra', on ? '1' : '0'); }
        if (b.dataset.f === 'som') { Snd.muted = !Snd.muted; LS.set('dlv:mute', Snd.muted ? '1' : '0'); if (Snd.muted && 'speechSynthesis' in window) speechSynthesis.cancel(); toast(Snd.muted ? '🔇 Som desligado' : '🔊 Som ligado'); }
        ferramentas(); }); }
    const grande = document.documentElement.classList.contains('letra-grande');
    f.innerHTML = `<button data-f="letra" class="${grande ? 'on' : ''}" aria-label="${grande ? 'Letra normal' : 'Letra maior'}" title="Letra maior">Aa</button><button data-f="som" aria-label="${Snd.muted ? 'Ligar o som' : 'Desligar o som'}" title="Som">${Snd.muted ? '🔇' : '🔊'}</button>`;
  }
  if (LS.get('dlv:letra') === '1') document.documentElement.classList.add('letra-grande');

  function render(force) {
    aplicarCores(temaDe());
    ferramentas();
    const html = build();
    const st = S.state, r = st && st.round;
    document.body.className = (S.step === 'game' && st && st.me && r && ['question', 'reveal'].includes(st.phase)) ? (r.isFocus ? 'role-focus' : 'role-guess') : '';   // (o tema de cores fica no <html>)
    if (!force && html === S.lastHtml) return tick();
    // preservar o que está a ser escrito
    const vals = {}; document.querySelectorAll('input[id]:not([type=file])').forEach((i) => { vals[i.id] = i.value; });
    const act0 = document.activeElement && document.activeElement.id;
    const scroll = window.scrollY;
    const same = S.lastScreen === screenKey();
    app.classList.toggle('still', same);
    app.innerHTML = html; S.lastHtml = html;
    Object.entries(vals).forEach(([id, v]) => { const i = document.getElementById(id); if (i && i.type !== 'file') i.value = v; });
    if (act0) { const i = document.getElementById(act0); if (i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) {} } }
    if (same) window.scrollTo(0, scroll); else window.scrollTo(0, 0);
    S.lastScreen = screenKey();
    tick();
  }
  const screenKey = () => { const st = S.state; return `${S.step}|${st ? st.phase : ''}|${st && st.round ? st.round.n : ''}`; };

  function tick() {
    const t = srvNow();
    if (S.state && S.state.pausa) return;   // em pausa, os relógios ficam parados
    document.querySelectorAll('[data-deadline]').forEach((el) => {
      const left = +el.dataset.deadline - t, total = +el.dataset.total;
      el.style.width = `${Math.max(0, Math.min(100, left / total * 100))}%`;
      el.classList.toggle('hurry', left < 8000);
    });
    document.querySelectorAll('[data-deadline-secs]').forEach((el) => { el.textContent = `${Math.max(0, Math.ceil((+el.dataset.deadlineSecs - t) / 1000))} s`; });
    document.querySelectorAll('[data-winner]').forEach((el) => { el.textContent = Math.max(0, Math.ceil((+el.dataset.winner - t) / 1000)); });
    let abrir = false;
    document.querySelectorAll('[data-desbloqueio]').forEach((el) => { const left = +el.dataset.desbloqueio - t; if (left <= 0) abrir = true; else el.textContent = Math.ceil(left / 1000); });
    if (abrir) render(true);   // fim da pausa: mostra as respostas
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
      track('entrou-no-jogo', { quemCriou: !!S.hostKey });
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
      case 'set-pessoais': S.setup.pessoais = b.dataset.v === '1'; return render();
      case 'set-distancia': S.setup.distancia = b.dataset.v === '1'; return render();
      case 'painel': S.painel = !S.painel; return render(true);
      case 'pausa': S.painel = false; return act('pausa');
      case 'continuar': return act('continuar');
      case 'saltar': if (!confirm('Saltar esta pergunta? Ninguém ganha pontos.')) return; S.painel = false; return act('saltar');
      case 'retirar': if (!confirm(`Retirar ${b.dataset.nome} do jogo?`)) return; return act('retirar', { target: b.dataset.id });
      case 'reagir': if (!S.reagiu) { S.reagiu = true; track('reagiu'); } if (navigator.vibrate) navigator.vibrate(15); return act('reacao', { e: b.dataset.e });
      case 'foto-tirar': S.setup.foto = null; return render(true);
      case 'foto-sala-tirar': enviarFoto(null).catch((err) => toast(err.message)); return;
      case 'pessoal-ok': case 'pessoal-saltar': {
        const inp = $('#pessoal-txt'), texto = inp ? inp.value.trim() : '';
        if (a === 'pessoal-ok' && !texto) return toast('Escreve uma resposta curta (ou carrega em «Saltar») ✍️');
        if (inp) inp.value = '';
        return act('pessoal', { qid: b.dataset.qid, texto, saltar: a === 'pessoal-saltar' });
      }
      case 'pessoal-retirar': return act('pessoal-retirar', { id: b.dataset.id });
      case 'set-teams': S.setup.nTeams = +b.dataset.v; return render();
      case 'set-duracao': S.setup.duracao = b.dataset.v; return render();
      case 'set-cores': S.setup.cores = b.dataset.v; return render(true);
      case 'cores': return act('cores', { v: b.dataset.v });
      case 'duracao': return act('duracao', { v: b.dataset.v });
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
          const { foto, ...dados } = S.setup;
          const de = S.novoDe; if (de) { dados.anterior = de.code; dados.anteriorKey = de.hostKey; }
          const j = await api('criar', dados);
          track('sala-criada', { modo: dados.mode, temas: dados.temas.length, distancia: !!dados.distancia, pessoais: !!dados.pessoais, cores: dados.cores, duracao: dados.duracao, foto: !!foto });
          code = j.code; S.hostKey = j.hostKey; S.pid = null;
          LS.set(`dlv:${code}:host`, j.hostKey);
          if (foto) enviarFoto(foto).catch(() => toast('Não foi possível enviar a foto 📷'));
          if (de) { S.novoDe = null; return mudarSala(j.code, de.nome, j.hostKey); }   // quem criou entra logo, com o mesmo nome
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
        { const ns = natalSound(txt); Snd.play(ns || 'pop'); }   // só as respostas com «Pai Natal» têm som especial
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
      case 'palmas': {
        if (st.me && st.me.palmas <= 0) return toast('Já deste as tuas 20 palmas todas! 🙌');
        clapSound.t = Date.now(); Snd.play('palmasCurta'); if (navigator.vibrate) navigator.vibrate(30);
        if (st.me) { st.me.palmas--; render(); }   // o contador desce logo no ecrã
        return act('palmas');
      }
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
      case 'novo-jogo': {   // volta ao ecrã «Novo jogo» com as escolhas do jogo que acabou
        const lista = (st.tema && st.tema.lista) || S.setup.temas;
        S.novoDe = { code, hostKey: S.hostKey, nome: st.me.name };
        S.setup = { ...S.setup, mode: st.mode, nTeams: st.final && st.final.teams ? st.final.teams.length : S.setup.nTeams, duracao: st.duracao || S.setup.duracao, cores: st.cores || S.setup.cores, pessoais: !!st.pessoais, distancia: !!st.distancia, temas: [...lista] };
        S.step = 'setup'; render(); window.scrollTo(0, 0); return;
      }
      case 'share-img': return doShare('img');
      case 'share-wa': return doShare('wa');
      case 'share-fb': return doShare('fb');
      case 'share-x': return doShare('x');
      case 'share-dl': return doShare('dl');
      case 'class-dl': return guardarClassificacao();
      case 'insta-resultado': return shareInsta('resultado');
      case 'rede': return partilharRede(b.dataset.v);
      case 'insta-convite': return shareInsta('convite');
      default: return;
    }
  });
  // escolher a foto da sala (no «Novo jogo» ou nas inscrições)
  app.addEventListener('change', async (e) => {
    const inp = e.target; if (!inp.dataset || !inp.dataset.foto || !inp.files || !inp.files[0]) return;
    try {
      const foto = await reduzirFoto(inp.files[0]);
      if (inp.dataset.foto === 'setup') { S.setup.foto = foto; render(true); }
      else { toast('A enviar a foto… 📷'); await enviarFoto(foto); }
    } catch (err) { console.error('foto', err); toast('Não foi possível usar esta foto 📷'); }
    inp.value = '';
  });
  app.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    if (e.target.id === 'pname') doJoin();
    if (e.target.id === 'prize') $('[data-act="prize"]').click();
    if (e.target.id === 'joincode') $('[data-act="join-code"]').click();
    if (e.target.id === 'pessoal-txt') $('[data-act="pessoal-ok"]').click();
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
  // quem chega por um link já vê as cores da sala no ecrã inicial
  if (code) api(`${code}/existe`, null, 'GET').then((j) => { if (j && j.cores && !S.state) { S.coresSala = j.cores; render(true); } }).catch(() => {});
})();
