// =====================================================================
//  DIZ LÁ A VERDADE! — servidor do jogo
//  Jogo criado por Sandra Domingues
//  Node.js 18+ · sem dependências externas
//  Arranque:  node server.js        (porta por omissão: 3000)
//             PORT=8080 node server.js
// =====================================================================
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { TEMAS, CATEGORIAS, PERGUNTAS } = require('./perguntas');
const { registarJogo, AUTORA } = require('./registo');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, 'public');
const FORCAR = String(process.env.DLV_PERGUNTAS || '').split(',').map(Number).filter(Boolean);

// ---------------------------------------------------------------- regras
const CFG = {
  maxJogadores: 30,
  minJogadores: 2,          // recomendado: 3 a 12
  // inscrições sem limite de tempo: o jogo começa quando quem criou a sala carregar em «Começar o jogo!»
  maxOpcoes: 6,             // respostas visíveis por pergunta
  tempo: { escolha: 90, simnao: 90, votacao: 90, premio: 90, desafio: 90 },   // 1 min e meio para responder
  vencedorSeg: 15,          // ecrã «Temos um vencedor!»
  pontosPalma: 2,           // cada 👏 num desafio
  pontosPalmaRep: 1,        // cada 👏 numa representação
  bonusPremio: 5,
  proximaLivreSeg: 25,      // após este tempo, qualquer jogador pode avançar
  salaExpiraHoras: 12,
  toleranciaSeg: 45,        // quem perde a ligação (ecrã bloqueado, WhatsApp…) continua a contar durante 45 s
};
// frases para quem fica fora do pódio (para ninguém desistir!)
const FORA_DO_PODIO = [
  'Ganhaste o prémio de quem mais se divertiu! 🎉',
  'O pódio estava cheio… para a próxima reservamos-te lugar! 🎟️',
  'Não perdeste: estavas só a deixar os outros ganhar. Que generosidade! 🎁',
  'Campeão/ã moral da noite, sem discussão! 🏅',
  'O Pai Natal viu tudo e diz que mereces uma desforra! 🎅',
  'Estratégia secreta: perder agora para ganhar na próxima. Genial! 🧠',
  'Quase lá! Só faltaram uns pontinhos… e um bocadinho de sorte. 🍀',
  'Hoje foi só o aquecimento. O jogo a sério é o próximo! 💪',
  'Mais vale rir fora do pódio do que chorar lá em cima! 😂',
  'A verdadeira vitória é ainda haver rabanadas na mesa. 🍞',
  'Os pontos não contam tudo… mas a desforra conta! 🔁',
  'Guardaste os pontos para o ano. Muito poupado/a! 🐷',
  'Ninguém te conseguiu decifrar… isso também é talento! 🕵️',
  'Desistir? Nem pensar! Carrega em «Jogar outra vez»! 🚀',
];
const ULTIMO_LUGAR = 'Lanterna vermelha… mas a lanterna mais divertida da mesa! 🏮';

const NOMES_EQUIPAS = ['Equipa Rabanada 🍞', 'Equipa Bacalhau 🐟', 'Equipa Bolo-Rei 👑', 'Equipa Pai Natal 🎅', 'Equipa Rena 🦌', 'Equipa Azevinho 🌿'];

// ---------------------------------------------------------------- util
const rooms = new Map();
// ---------------------------------------------------------------- salas guardadas em disco
// Se o servidor for reiniciado (atualização, falha, computador a dormir…), as salas continuam a existir.
const FICH_SALAS = path.join(process.env.DLV_DADOS || path.join(__dirname, 'registos'), 'salas-em-curso.json');
let salasAlteradas = false, ultimaGravacao = 0;
function guardarSalas() {
  salasAlteradas = false; ultimaGravacao = Date.now();
  try {
    const dados = JSON.stringify({ guardadoEm: Date.now(), salas: [...rooms.values()] }, function (k, v) {
      // o email de quem criou a sala só fica guardado até o jogo terminar (já foi enviado)
      if (k === 'clients' || (k === 'email' && this.phase === 'final')) return undefined;
      return v instanceof Map ? { __map: [...v] } : v instanceof Set ? { __set: [...v] } : v;
    });
    fs.mkdirSync(path.dirname(FICH_SALAS), { recursive: true });
    fs.writeFileSync(FICH_SALAS + '.tmp', dados); fs.renameSync(FICH_SALAS + '.tmp', FICH_SALAS);
  } catch (e) { console.error('Não foi possível guardar as salas:', e.message); }
}
function carregarSalas() {
  try {
    const d = JSON.parse(fs.readFileSync(FICH_SALAS, 'utf8'), (k, v) =>
      v && typeof v === 'object' && v.__map ? new Map(v.__map) : v && typeof v === 'object' && v.__set ? new Set(v.__set) : v);
    const parado = Date.now() - d.guardadoEm;   // os relógios do jogo «congelam» enquanto o servidor esteve parado
    for (const room of d.salas) {
      for (const k of ['lobbyDeadline', 'introStart', 'introEnd', 'winnerUntil', 'lastActivity']) if (room[k]) room[k] += parado;
      if (room.round) for (const k of ['deadline', 'startedAt', 'revealAt']) if (room.round[k]) room.round[k] += parado;
      for (const p of room.players) p.lastSeen = Date.now();
      room.clients = new Map();
      if (!room.temas) room.temas = limparTemas(null, room.tema);   // salas de versões anteriores
      rooms.set(room.code, room);
    }
    if (rooms.size) console.log(`↻ ${rooms.size} sala(s) recuperada(s).`);
  } catch (e) { if (e.code !== 'ENOENT') console.error('Não foi possível recuperar as salas:', e.message); }
}
for (const sinal of ['SIGINT', 'SIGTERM']) process.on(sinal, () => { guardarSalas(); process.exit(0); });
// um erro inesperado nunca deve deitar abaixo o jogo de toda a gente
process.on('uncaughtException', (e) => console.error('Erro inesperado (o jogo continua):', e));
process.on('unhandledRejection', (e) => console.error('Erro inesperado (o jogo continua):', e));
const now = () => Date.now();
const rnd = (n) => crypto.randomInt(n);
const pick = (a) => a[rnd(a.length)];
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function newId() { return crypto.randomBytes(9).toString('base64url'); }
function newCode() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c; do { c = Array.from({ length: 5 }, () => L[rnd(L.length)]).join(''); } while (rooms.has(c));
  return c;
}
const byId = (room, id) => room.players.find((p) => p.id === id);
const ligadoAgora = (room, p) => [...room.clients.values()].some((c) => c.pid === p.id);
// conta como presente quem está ligado ou perdeu a ligação há pouco (telemóvel bloqueado, foi ao WhatsApp…)
const isConnected = (room, p) => ligadoAgora(room, p) || now() - (p.lastSeen || 0) < CFG.toleranciaSeg * 1000;
const visto = (room, pid) => { const p = pid && byId(room, pid); if (p) p.lastSeen = now(); };
const connectedPlayers = (room) => room.players.filter((p) => isConnected(room, p));

function freshStats() { return { acertos: 0, votos: 0, palmas: 0, vezes: 0, adivinhado: 0 }; }

// ---------------------------------------------------------------- salas
// temas escolhidos para a sala (podem ser vários); «mistura» = todos
const TODOS_TEMAS = () => Object.keys(TEMAS).filter((id) => id !== 'mistura');
function limparTemas(temas, tema) {
  let l = Array.isArray(temas) ? temas : [tema || 'natal'];
  l = [...new Set(l.map(String))];
  if (l.includes('mistura')) return TODOS_TEMAS();
  l = l.filter((id) => TEMAS[id] && id !== 'mistura');
  return l.length ? l : ['natal'];
}
const temNoTema = (room, q) => room.temas.includes(q.tema || 'natal');
function resumoTemas(room) {
  const l = room.temas, todos = l.length === TODOS_TEMAS().length;
  const total = PERGUNTAS.filter((q) => temNoTema(room, q)).length;
  if (todos) return { id: 'mistura', ...TEMAS.mistura, nome: 'Todos os temas', lista: l, total };
  if (l.length === 1) return { id: l[0], ...TEMAS[l[0]], lista: l, total };
  return { id: 'varios', nome: l.map((id) => TEMAS[id].nome).join(' + '), emoji: l.map((id) => TEMAS[id].emoji).join(''), lista: l, total };
}

function createRoom({ mode, nTeams, target, email, tema, temas }) {
  email = String(email || '').trim().slice(0, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('O email não parece válido.');
  const room = {
    email, emailStatus: null, emailFor: 0,
    temas: limparTemas(temas, tema),
    code: newCode(),
    hostKey: newId(),
    hostId: null,
    mode: mode === 'equipas' ? 'equipas' : 'individual',
    nTeams: Math.min(6, Math.max(2, Number(nTeams) || 2)),
    target: Math.min(500, Math.max(20, Number(target) || 100)),
    players: [],
    phase: 'lobby',
    introStart: 0, introEnd: 0,
    used: new Set(),
    turn: 0,
    roundNo: 0,
    round: null,
    endVotes: new Set(),
    endReason: null,
    winnerUntil: 0,
    final: null,
    clients: new Map(),
    lastActivity: now(),
  };
  rooms.set(room.code, room);
  return room;
}

function joinRoom(room, name, hostKey) {
  name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 20);
  if (!name) throw new Error('Escreve o teu nome.');
  if (room.players.length >= CFG.maxJogadores) throw new Error('A sala está cheia.');
  if (room.phase === 'final' || room.phase === 'winner') throw new Error('Este jogo já terminou.');
  let base = name, n = 2;
  while (room.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) name = `${base} ${n++}`;
  const p = { id: newId(), name, joinedAt: now(), lastSeen: now(), score: 0, team: null, stats: freshStats() };
  room.players.push(p);
  // quem criou a sala manda sempre nela, mesmo que outra pessoa tenha entrado primeiro
  if (hostKey && hostKey === room.hostKey && !room.hostPorChave) { room.hostId = p.id; room.hostPorChave = true; }
  if (!room.hostId) room.hostId = p.id;   // até lá, quem entrou primeiro pode começar
  if (room.mode === 'equipas' && room.phase !== 'lobby') assignLateTeam(room, p);
  return p;
}

function assignTeams(room) {
  const nt = Math.min(room.nTeams, room.players.length);
  room.teams = NOMES_EQUIPAS.slice(0, nt);
  shuffle(room.players).forEach((p, i) => { p.team = i % nt; });
}
function assignLateTeam(room, p) {
  if (!room.teams) return;
  const sizes = room.teams.map((_, i) => room.players.filter((x) => x.team === i).length);
  p.team = sizes.indexOf(Math.min(...sizes));
}

function startGame(room) {
  if (room.mode === 'equipas') assignTeams(room);
  room.phase = 'intro';
  room.introStart = now();
  room.introEnd = now() + (room.players.length * 1300) + 4500;
}

// ---------------------------------------------------------------- pontos
// quem passou a pergunta anterior não ganha pontos nesta ronda (nem votos, nem palmas)
function addPoints(room, p, n) {
  if (!p || !n) return;
  if (room.round && room.round.penalizedId === p.id) return;
  p.score += n;
}

// ---------------------------------------------------------------- rondas
function nextQuestion(room) {
  const doTema = (q) => temNoTema(room, q);
  const remaining = PERGUNTAS.filter((q) => doTema(q) && !room.used.has(q.id));
  if (!remaining.length) return null;
  const forced = FORCAR.find((id) => !room.used.has(id));        // só para testes
  if (forced) { room.used.add(forced); return PERGUNTAS.find((q) => q.id === forced); }
  const cats = [...new Set(remaining.map((q) => q.cat))];
  const cat = pick(cats);                       // equilibra as categorias
  const q = pick(remaining.filter((x) => x.cat === cat));
  room.used.add(q.id);
  return q;
}

function startRound(room) {
  const live = connectedPlayers(room);
  if (!live.length) return;
  // próximo jogador ligado, pela ordem de inscrição
  let focus = null;
  for (let k = 0; k < room.players.length; k++) {
    const p = room.players[(room.turn + k) % room.players.length];
    if (isConnected(room, p)) { focus = p; room.turn = (room.turn + k) % room.players.length; break; }
  }
  const q = nextQuestion(room);
  if (!q) return goWinner(room, 'perguntas');
  room.roundNo++;
  const r = {
    n: room.roundNo, q, focusId: focus.id, startedAt: now(),
    deadline: now() + CFG.tempo[q.tipo] * 1000,
    options: [], answers: new Map(), focusChoice: null, focusT: 0,
    votes: new Map(), palmas: new Set(), taps: new Map(), tapTotal: 0, repTapTotal: 0, lastTap: new Map(), prize: '',
    alvoId: null, exemplo: null, performerId: null, repPalmas: new Set(),
    revealAt: 0, result: null, passed: false,
    penalizedId: room.penalty && room.penalty.round === room.roundNo ? room.penalty.pid : null,
  };
  if (q.tipo === 'escolha') r.options = shuffle(q.opcoes).slice(0, CFG.maxOpcoes);
  if (q.tipo === 'simnao') r.options = ['Sim', 'Não'];
  if (q.exemplos) r.exemplo = pick(q.exemplos);
  if (q.alvo) { const others = room.players.filter((p) => p.id !== focus.id); r.alvoId = others.length ? pick(others).id : focus.id; }
  room.round = r;
  room.phase = 'question';
}

function expected(room) {
  const r = room.round, live = connectedPlayers(room);
  switch (r.q.tipo) {
    case 'escolha': case 'simnao': return live.length;           // quem tem a vez + adivinhadores
    case 'votacao': case 'premio': return live.length;
    default: return Infinity;                                      // desafio termina com «Terminei» ou tempo
  }
}
function responded(room) {
  const r = room.round;
  switch (r.q.tipo) {
    case 'escolha': case 'simnao': return r.answers.size + (r.focusChoice !== null ? 1 : 0);
    case 'votacao': case 'premio': return r.votes.size;
    default: return r.palmas.size;
  }
}
function maybeReveal(room) {
  if (room.phase !== 'question') return;
  const r = room.round;
  const live = connectedPlayers(room).map((p) => p.id);
  let done = false;
  if (r.q.tipo === 'escolha' || r.q.tipo === 'simnao') {
    done = (r.focusChoice !== null || !live.includes(r.focusId)) && live.filter((id) => id !== r.focusId).every((id) => r.answers.has(id));
  } else if (r.q.tipo === 'votacao') {
    done = live.every((id) => r.votes.has(id));
  } else if (r.q.tipo === 'premio') {
    done = r.prize && live.every((id) => r.votes.has(id));
  }
  if (done) reveal(room);
}

function reveal(room) {
  const r = room.round, q = r.q, N = room.players.length;
  const focus = byId(room, r.focusId);
  const res = { tipo: q.tipo };
  if (r.passed) {                                  // a pessoa passou: ninguém ganha pontos nesta pergunta
    res.passou = true;
    r.result = res; r.revealAt = now(); room.phase = 'reveal';
    return;
  }
  if (q.tipo === 'escolha' || q.tipo === 'simnao') {
    const guesses = [...r.answers.entries()].map(([pid, a]) => ({ pid, ...a }));
    if (r.focusChoice === null) {
      res.semResposta = true;
      res.guesses = guesses.map((g) => ({ pid: g.pid, choice: g.choice, correct: false }));
    } else {
      const correct = guesses.filter((g) => g.choice === r.focusChoice).sort((a, b) => a.t - b.t);
      const rank = new Map(correct.map((g, i) => [g.pid, i + 1]));
      correct.forEach((g, i) => {
        const p = byId(room, g.pid); if (!p) return;
        addPoints(room, p, Math.max(1, N - i)); p.stats.acertos++;
      });
      if (focus) { focus.stats.vezes++; focus.stats.adivinhado += guesses.length ? correct.length / guesses.length : 0; }
      res.correct = r.focusChoice;
      res.guesses = guesses.map((g) => ({ pid: g.pid, choice: g.choice, correct: g.choice === r.focusChoice, rank: rank.get(g.pid) || null }));
      res.nAcertos = correct.length;
      res.ninguem = guesses.length > 0 && correct.length === 0;
      res.todosIguais = guesses.length >= 2 && guesses.every((g) => g.choice === guesses[0].choice);
      res.natal = r.options[r.focusChoice];
    }
    if (q.rep) {
      const live = connectedPlayers(room);
      if (live.length) r.performerId = pick(live).id;
    }
  } else if (q.tipo === 'votacao' || q.tipo === 'premio') {
    const tally = new Map();
    for (const t of r.votes.values()) tally.set(t, (tally.get(t) || 0) + 1);
    res.tally = [...tally.entries()].map(([pid, v]) => ({ pid, v })).sort((a, b) => b.v - a.v);
    res.todosIguais = r.votes.size >= 2 && tally.size === 1;
    if (q.tipo === 'votacao') {
      for (const { pid, v } of res.tally) { const p = byId(room, pid); if (p) { addPoints(room, p, v); p.stats.votos += v; } }
    } else {
      const max = res.tally.length ? res.tally[0].v : 0;
      res.premiados = res.tally.filter((x) => x.v === max && max > 0).map((x) => x.pid);
      res.premiados.forEach((pid) => addPoints(room, byId(room, pid), CFG.bonusPremio));
      res.prize = r.prize || 'Prémio Surpresa';
    }
  } else if (q.tipo === 'desafio') {
    res.palmas = r.palmas.size;
    res.taps = r.tapTotal;
    const fan = [...r.taps.entries()].sort((a, b) => b[1] - a[1])[0];   // quem mais palmas deu → «Bravo! Bravo!»
    if (fan) res.fa = { pid: fan[0], n: fan[1] };
    if (focus) { addPoints(room, focus, r.palmas.size * CFG.pontosPalma); focus.stats.palmas += r.palmas.size; }
  }
  r.result = res;
  r.revealAt = now();
  room.phase = 'reveal';
}

function nextRound(room) {
  const r = room.round;
  if (r && r.performerId && r.repPalmas.size) {
    const p = byId(room, r.performerId);
    if (p) { addPoints(room, p, r.repPalmas.size * CFG.pontosPalmaRep); p.stats.palmas += r.repPalmas.size; }
  }
  if (room.players.some((p) => p.score >= room.target)) return goWinner(room, 'pontos');
  room.turn = (room.turn + 1) % room.players.length;
  startRound(room);
}

function goWinner(room, reason) {
  room.endReason = reason;
  room.phase = 'winner';
  room.winnerUntil = now() + CFG.vencedorSeg * 1000;
  room.final = buildFinal(room);
}

function buildFinal(room) {
  const ranking = room.players.slice().sort((a, b) => b.score - a.score || a.joinedAt - b.joinedAt)
    .map((p, i) => ({ pid: p.id, name: p.name, score: p.score, pos: i + 1, team: p.team }));
  // empates partilham posição
  ranking.forEach((x, i) => { if (i && x.score === ranking[i - 1].score) x.pos = ranking[i - 1].pos; });
  const frases = shuffle(FORA_DO_PODIO);
  ranking.forEach((x, i) => {
    if (i < 3) return;
    x.msg = (x.pos === ranking[ranking.length - 1].pos && ranking.length > 4) ? ULTIMO_LUGAR : frases[(i - 3) % frases.length];
  });

  const titles = [];
  const best = (fn, min = 1) => { const s = room.players.filter((p) => fn(p) >= min).sort((a, b) => fn(b) - fn(a)); return s.length ? s[0] : null; };
  const det = best((p) => p.stats.acertos); if (det) titles.push({ icon: '🕵️', title: 'Detetive da Noite', name: det.name, why: `${det.stats.acertos} respostas adivinhadas` });
  const cel = best((p) => p.stats.votos); if (cel) titles.push({ icon: '👑', title: 'Celebridade da Mesa', name: cel.name, why: `${cel.stats.votos} votos em «Quem é mais provável?»` });
  const pal = best((p) => p.stats.palmas); if (pal) titles.push({ icon: '🎭', title: 'Estrela do Palco', name: pal.name, why: `${pal.stats.palmas} palmas` });
  const mist = room.players.filter((p) => p.stats.vezes > 0).sort((a, b) => a.stats.adivinhado / a.stats.vezes - b.stats.adivinhado / b.stats.vezes)[0];
  if (mist && room.players.length > 2) titles.push({ icon: '🌀', title: 'Mistério Ambulante', name: mist.name, why: 'a pessoa mais difícil de adivinhar' });

  let teams = null;
  if (room.mode === 'equipas' && room.teams) {
    const sizes = room.teams.map((_, i) => room.players.filter((p) => p.team === i).length);
    const maxSize = Math.max(...sizes);
    teams = room.teams.map((name, i) => {
      const base = room.players.filter((p) => p.team === i).reduce((s, p) => s + p.score, 0);
      const factor = sizes[i] ? maxSize / sizes[i] : 1;           // bónus para equipas mais pequenas
      return { name, size: sizes[i], base, bonus: Math.round(base * factor) - base, total: Math.round(base * factor) };
    }).sort((a, b) => b.total - a.total);
  }
  return { ranking, titles, teams, reason: room.endReason };
}

// guarda o registo do jogo e envia o pódio para o email de quem criou a sala
function finishGame(room) {
  const f = room.final; if (!f || f.saved) return;
  f.saved = true;
  const teamName = (t) => (t != null && room.teams ? room.teams[t] : null);
  const rec = {
    jogo: 'Diz lá a verdade!', criadoPor: AUTORA,
    sala: room.code, terminado: new Date().toISOString(), motivo: f.reason,
    jogadores: room.players.length, rondas: room.roundNo, modo: room.mode, tema: resumoTemas(room).nome,
    classificacao: f.ranking.map((x) => ({ posicao: x.pos, nome: x.name, pontos: x.score, equipa: teamName(x.team), mensagem: x.msg || null })),
    equipas: f.teams, titulos: f.titles,
  };
  room.emailStatus = room.email ? 'a-enviar' : null;
  registarJogo(rec, room.email).then((st) => { room.emailStatus = room.email ? st : null; broadcast(room); });
}

function restart(room) {
  room.players.forEach((p) => { p.score = 0; p.stats = freshStats(); p.team = null; });
  room.used = new Set(); room.turn = 0; room.roundNo = 0; room.round = null;
  room.penalty = null;
  room.endVotes = new Set(); room.final = null; room.endReason = null; room.teams = null;
  startGame(room);
}

// ---------------------------------------------------------------- ações
function canLead(room, pid) {
  const host = byId(room, room.hostId);
  return pid === room.hostId || !host || !isConnected(room, host);
}

function act(room, pid, a) {
  const me = byId(room, pid);
  if (!me) throw new Error('Jogador desconhecido.');
  const r = room.round;
  switch (a.type) {
    case 'start':
      if (room.phase !== 'lobby' || !canLead(room, pid)) return;
      if (room.players.length < CFG.minJogadores) throw new Error(`São precisos pelo menos ${CFG.minJogadores} jogadores.`);
      startGame(room); break;
    case 'answer': {
      if (room.phase !== 'question' || !r.options.length) return;
      const c = Number(a.choice);
      if (!(c >= 0 && c < r.options.length)) return;
      if (pid === r.focusId) { if (r.focusChoice === null) { r.focusChoice = c; r.focusT = now(); } }
      else if (!r.answers.has(pid)) r.answers.set(pid, { choice: c, t: now() });   // sem alterar respostas
      maybeReveal(room); break;
    }
    case 'vote': {
      if (room.phase !== 'question' || !['votacao', 'premio'].includes(r.q.tipo)) return;
      if (r.votes.has(pid) || a.target === pid || !byId(room, a.target)) return;
      r.votes.set(pid, a.target); maybeReveal(room); break;
    }
    case 'prize':
      if (room.phase !== 'question' || r.q.tipo !== 'premio' || pid !== r.focusId) return;
      r.prize = String(a.text || '').trim().slice(0, 60); maybeReveal(room); break;
    case 'palmas': {                               // pode-se bater palmas várias vezes (conta quem mais palmas deu)
      const t = now();
      if (t - (r.lastTap.get(pid) || 0) < 120) return;   // evita toques repetidos demasiado rápidos
      r.lastTap.set(pid, t);
      if (room.phase === 'question' && r.q.tipo === 'desafio' && pid !== r.focusId) {
        r.palmas.add(pid); r.taps.set(pid, Math.min(99, (r.taps.get(pid) || 0) + 1)); r.tapTotal++;
      } else if (room.phase === 'reveal' && r.performerId && pid !== r.performerId) {
        r.repPalmas.add(pid); r.repTapTotal++;
      }
      break;
    }
    case 'pass':                                   // passar a pergunta (castigo na ronda seguinte)
      if (room.phase !== 'question' || pid !== r.focusId || r.q.tipo === 'votacao') return;
      if (r.focusChoice !== null || r.prize) return;   // depois de responder já não dá
      r.passed = true;
      room.penalty = { pid, round: room.roundNo + 1 };
      reveal(room); break;
    case 'done':
      if (room.phase === 'question' && r.q.tipo === 'desafio' && (pid === r.focusId || canLead(room, pid))) reveal(room);
      break;
    case 'next': {
      if (room.phase !== 'reveal') return;
      const free = now() - r.revealAt > CFG.proximaLivreSeg * 1000;
      if (canLead(room, pid) || pid === r.focusId || pid === r.performerId || free) nextRound(room);
      break;
    }
    case 'end':
      if (!['question', 'reveal', 'intro'].includes(room.phase)) return;
      if (room.endVotes.has(pid)) room.endVotes.delete(pid); else room.endVotes.add(pid);
      if (room.endVotes.size >= endNeeded(room)) goWinner(room, 'terminado');
      break;
    case 'restart':
      if (room.phase === 'final' && canLead(room, pid)) restart(room); break;
    default: return;
  }
}
function endNeeded(room) { return Math.max(1, Math.ceil(connectedPlayers(room).length * 2 / 3)); }

// ---------------------------------------------------------------- relógio
setInterval(() => {
  const t = now();
  for (const room of rooms.values()) {
    let changed = false;
    if (room.phase === 'intro' && t >= room.introEnd) { startRound(room); changed = true; }
    else if (room.phase === 'question' && t >= room.round.deadline) { reveal(room); changed = true; }
    else if (room.phase === 'question') { maybeReveal(room); if (room.phase !== 'question') changed = true; }
    else if (room.phase === 'winner' && t >= room.winnerUntil) { room.phase = 'final'; finishGame(room); changed = true; }
    if (changed) broadcast(room);
    if (t - room.lastActivity > CFG.salaExpiraHoras * 3600e3 && room.clients.size === 0) { rooms.delete(room.code); salasAlteradas = true; }
  }
  if (salasAlteradas && t - ultimaGravacao > 2000) guardarSalas();
}, 500);

// ---------------------------------------------------------------- vistas
function view(room, pid) {
  const me = pid ? byId(room, pid) : null;
  const pub = (p) => p && ({ id: p.id, name: p.name, team: p.team, on: isConnected(room, p) });
  const v = {
    now: now(), code: room.code, phase: room.phase, mode: room.mode, target: room.target,
    tema: resumoTemas(room),
    teams: room.teams || null,
    me: me ? { id: me.id, name: me.name, team: me.team, host: me.id === room.hostId || canLead(room, me.id) } : null,
    players: room.players.map(pub),
    hostName: (byId(room, room.hostId) || {}).name || null,
    introStart: room.introStart, introEnd: room.introEnd,
    endVotes: room.endVotes.size, endNeeded: endNeeded(room), iVotedEnd: me ? room.endVotes.has(me.id) : false,
    winnerUntil: room.winnerUntil,
    email: me && me.id === room.hostId && room.email ? { status: room.emailStatus, para: room.email.replace(/^(.).*?(.?)@/, (m, a, b) => `${a}***${b}@`) } : null,
    autora: AUTORA,
    cfg: { tempo: CFG.tempo, pontosPalma: CFG.pontosPalma, bonusPremio: CFG.bonusPremio, proximaLivreSeg: CFG.proximaLivreSeg },
  };
  const r = room.round;
  if (r && (room.phase === 'question' || room.phase === 'reveal')) {
    const q = r.q, alvo = byId(room, r.alvoId);
    const isFocus = me && me.id === r.focusId;
    v.round = {
      n: r.n, deadline: r.deadline, revealAt: r.revealAt,
      q: {
        id: q.id, cat: q.cat, catNome: CATEGORIAS[q.cat].nome, catEmoji: CATEGORIAS[q.cat].emoji, tipo: q.tipo,
        texto: alvo ? q.texto.replace('{alvo}', alvo.name) : q.texto, falar: !!q.falar, temRep: !!q.rep,
      },
      options: r.options, exemplo: r.exemplo, alvo: pub(alvo),
      focus: pub(byId(room, r.focusId)), isFocus,
      responded: responded(room), expected: Math.min(expected(room), 999),
      myChoice: !me ? null : isFocus ? r.focusChoice : (r.answers.get(me.id) || {}).choice ?? null,
      myVote: me ? r.votes.get(me.id) || null : null,
      iClapped: me ? r.palmas.has(me.id) : false,
      myTaps: me ? r.taps.get(me.id) || 0 : 0, taps: r.tapTotal, repTaps: r.repTapTotal,
      focusAnswered: r.focusChoice !== null,
      penalized: pub(byId(room, r.penalizedId)),
      prize: (isFocus || room.phase === 'reveal' || q.tipo === 'premio') ? r.prize : '',
    };
    if (room.phase === 'reveal') {
      const res = r.result;
      // anonimato: cada telemóvel só recebe a sua própria tentativa, nunca as dos outros
      const { guesses, ...pubRes } = res;
      v.round.result = pubRes;
      if (guesses && me) { const g = guesses.find((x) => x.pid === me.id); v.round.result.myGuess = g ? { correct: g.correct, rank: g.rank } : null; }
      v.round.performer = pub(byId(room, r.performerId));
      v.round.rep = r.performerId ? q.rep : null;
      v.round.repPalmas = r.repPalmas.size;
      v.round.iRepClapped = me ? r.repPalmas.has(me.id) : false;
      v.round.canNext = !!me && (canLead(room, me.id) || me.id === r.focusId || me.id === r.performerId);
    }
  }
  if ((room.phase === 'winner' || room.phase === 'final') && room.final) {
    v.final = room.phase === 'final' ? room.final : { reason: room.final.reason };   // o nome só aparece depois dos 15 s
  }
  return v;
}

function send(res, room, pid) {
  try { res.write(`data: ${JSON.stringify(view(room, pid))}\n\n`); } catch (_) { /* ligação fechada */ }
}
function broadcast(room) { salasAlteradas = true; for (const [res, c] of room.clients) send(res, room, c.pid); }

// ---------------------------------------------------------------- HTTP
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.ico': 'image/x-icon', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

function json(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }
function body(req) {
  return new Promise((ok, ko) => {
    let d = ''; req.on('data', (c) => { d += c; if (d.length > 1e5) { req.destroy(); ko(new Error('demasiado grande')); } });
    req.on('end', () => { try { ok(d ? JSON.parse(d) : {}); } catch (e) { ko(e); } });
  });
}
function serveStatic(req, res, urlPath) {
  let p = decodeURIComponent(urlPath);
  if (p === '/' || p.startsWith('/s/')) p = '/index.html';
  const file = path.normalize(path.join(PUBLIC, p));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Não encontrado'); }
    const ext = path.extname(file).toLowerCase();
    if (ext === '.html') {                                  // endereço público para as pré-visualizações de partilha
      const proto = String(req.headers['x-forwarded-proto'] || (req.socket.encrypted ? 'https' : 'http')).split(',')[0];
      const origem = `${proto}://${req.headers['x-forwarded-host'] || req.headers.host}`;
      res.writeHead(200, { 'Content-Type': MIME[ext], 'Cache-Control': 'no-cache' });
      return res.end(fs.readFileSync(file, 'utf8').replace(/\{\{ORIGEM\}\}/g, origem));
    }
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300' });
    fs.createReadStream(file).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const parts = url.pathname.split('/').filter(Boolean);
  try {
    if (parts[0] !== 'api') return serveStatic(req, res, url.pathname);

    // GET /api/sons — lista de ficheiros de som personalizados em public/sons
    if (parts[1] === 'sons' && req.method === 'GET') {
      fs.readdir(path.join(PUBLIC, 'sons'), (e, f) => json(res, 200, (f || []).filter((x) => /\.(mp3|ogg|wav)$/i.test(x))));
      return;
    }
    // GET /api/temas — lista de temas para o ecrã «Novo jogo»
    if (parts[1] === 'temas' && req.method === 'GET') {
      return json(res, 200, Object.entries(TEMAS).map(([id, t]) => ({
        id, ...t, total: PERGUNTAS.filter((q) => id === 'mistura' || (q.tema || 'natal') === id).length,
      })));
    }
    // POST /api/criar
    if (parts[1] === 'criar' && req.method === 'POST') {
      const b = await body(req);
      const room = createRoom(b);
      return json(res, 200, { code: room.code, hostKey: room.hostKey });
    }
    const room = rooms.get(String(parts[1] || '').toUpperCase());
    if (!room) return json(res, 404, { error: 'Sala não encontrada. Confirma o código ou o link.' });
    room.lastActivity = now();

    // GET /api/SALA/existe
    if (parts[2] === 'existe') return json(res, 200, { ok: true, phase: room.phase });

    // GET /api/SALA/eventos?pid=...  (Server-Sent Events)
    if (parts[2] === 'eventos' && req.method === 'GET') {
      const pid = url.searchParams.get('pid');
      const valid = pid && byId(room, pid) ? pid : null;
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write('retry: 2000\n\n');
      room.clients.set(res, { pid: valid });
      visto(room, valid);
      broadcast(room);
      const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch (_) {} }, 20000);
      req.on('close', () => {
        clearInterval(ping); room.clients.delete(res); visto(room, valid);
        if (room.phase === 'question') maybeReveal(room);
        broadcast(room);
      });
      return;
    }
    // POST /api/SALA/entrar  {name, hostKey}
    if (parts[2] === 'entrar' && req.method === 'POST') {
      const b = await body(req);
      const p = joinRoom(room, b.name, b.hostKey);
      broadcast(room);
      return json(res, 200, { pid: p.id, name: p.name });
    }
    // POST /api/SALA/acao  {pid, type, ...}
    if (parts[2] === 'acao' && req.method === 'POST') {
      const b = await body(req);
      visto(room, b.pid);
      act(room, b.pid, b);
      broadcast(room);
      return json(res, 200, { ok: true });
    }
    json(res, 404, { error: 'Pedido desconhecido.' });
  } catch (e) {
    json(res, 400, { error: e.message || 'Erro' });
  }
});

carregarSalas();
server.listen(PORT, () => console.log(`🎄 Diz lá a verdade! — a funcionar em http://localhost:${PORT}`));
