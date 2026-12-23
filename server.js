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
const PESSOAIS = require('./pessoais');
const REACOES = ['😂', '😮', '👏', '❤️'];
const CORES_IDS = ['natal', 'inverno', 'bombom', 'chocolate', 'champanhe', 'meianoite', 'fogo'];
const { registarJogo, AUTORA } = require('./registo');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, 'public');
const FORCAR = String(process.env.DLV_PERGUNTAS || '').split(',').map(Number).filter(Boolean);

// ---------------------------------------------------------------- regras
const CFG = {
  maxJogadores: 30,
  minJogadores: 2,          // recomendado: 3 a 12
  // inscrições sem limite de tempo: o jogo começa quando quem criou a sala carregar em «Começar o jogo!»
  maxOpcoes: 4,             // respostas por pergunta (A, B, C, D)
  pessoaisPorJogador: 3,    // perguntas personalizadas: quantas cada jogador responde nas inscrições
  pessoaisLetras: 30,       // tamanho máximo de cada resposta
  pessoaisCada: 3,          // uma ronda personalizada a cada 3 rondas (2.ª, 5.ª, 8.ª…), se houver respostas
  repCada: 3,               // um desafio de representação a cada 3 rondas (3.ª, 6.ª, 9.ª…), um jogador diferente de cada vez
  proximaAutoSeg: 12,       // na revelação, se ninguém avançar, passa sozinho à pergunta seguinte…
  proximaAutoRepSeg: 45,    // …ou ao fim de 45 s quando há alguém a representar (precisa de tempo)
  pontosEnganarMax: 5,      // «Quem disse isto?»: quem escreveu ganha 1 ponto por cada pessoa que não o descobriu (máx. 5)
  palmasPorJogador: 20,     // cada jogador tem 20 palmas para o jogo todo (desafios e representações)
  pausaDepoisPalmasSeg: 5,  // depois de um desafio de palmas, a pergunta seguinte só aceita respostas ao fim de 5 s
  tempo: { escolha: 45, simnao: 45, votacao: 45, premio: 45, desafio: 45 },   // 45 s para responder
  vencedorSeg: 10,          // ecrã «Temos um vencedor!» (5 s de fanfarra + 4,6 s de tambores)
  pontosPalma: 2,           // cada 👏 num desafio
  pontosPalmaRep: 1,        // cada 👏 numa representação
  bonusPremio: 5,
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
      if (k === 'clients' || k === 'foto' || k === 'reacoes' || (k === 'email' && this.phase === 'final')) return undefined;   // a foto nunca vai para o disco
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
      if (room.round) for (const k of ['deadline', 'startedAt', 'revealAt', 'bloqueioAte']) if (room.round[k]) room.round[k] += parado;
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
const autoSeg = (r) => (r.performerId ? CFG.proximaAutoRepSeg : CFG.proximaAutoSeg);
const connectedPlayers = (room) => room.players.filter((p) => isConnected(room, p));
const presente = (room, p) => !!p && (ligadoAgora(room, p) || now() - (p.lastSeen || 0) < 15000);
// avançar para a próxima pergunta: só quem está a jogar (quem tem a vez ou quem representa).
// Se essa pessoa ficar sem rede, quem criou a sala (ou, sem ele, qualquer jogador) pode avançar.
function podeAvancar(room, pid) {
  const r = room.round; if (!r) return false;
  if (pid === r.focusId || (r.performerId && pid === r.performerId) || canLead(room, pid)) return true;
  const jogadores = [r.focusId, r.performerId].filter(Boolean).map((id) => byId(room, id));
  if (jogadores.some((p) => presente(room, p))) return false;
  return canLead(room, pid) || !presente(room, byId(room, room.hostId));
}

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

// Pontos para vencer, conforme o número de jogadores (N):
//   Longo = N × pontos máximos por pergunta (= N) · Médio = metade · Curto = um terço
//   Para haver pelo menos 5 rondas, o Curto nunca fica abaixo de 5 × N (e os outros mantêm a proporção).
const r5 = (x) => Math.ceil(x / 5) * 5;
// Duração do jogo, conforme o número de jogadores (N). Cada ronda demora ~1 minuto.
//   rondas: Curto = 3×N (entre 8 e 12) · Médio = 4×N (entre 12 e 20; com mais de 20, uma ronda por jogador) · Longo = 5×N (entre 16 e 30; com mais de 25, uma ronda por jogador + 5)
//   pontos: rondas × 0,4 × N (no mínimo 1,5 por ronda: o que o 1.º lugar costuma fazer nessas rondas), arredondado aos 5, mínimo 15
// O jogo acaba quando alguém chega aos pontos OU quando se jogam todas as rondas (ganha quem tiver mais pontos).
const limitar = (x, a, b) => Math.min(b, Math.max(a, x));
function rondasPlano(n) {
  n = Math.max(2, n);
  return { curto: limitar(3 * n, 8, 12), medio: Math.max(limitar(4 * n, 12, 20), n), longo: Math.max(limitar(5 * n, 16, 30), n + 5) };
}
function metas(n) {
  n = Math.max(2, n); const R = rondasPlano(n), pts = (k) => Math.max(15, r5(R[k] * Math.max(1.5, 0.4 * n)));
  return { curto: pts('curto'), medio: pts('medio'), longo: pts('longo') };
}
const DURACOES = ['curto', 'medio', 'longo'];
// jogo por equipas: a meta é da equipa = meta individual × tamanho da maior equipa ÷ 2
function metasSala(room) {
  const n = room.players.length, m = metas(n);
  if (room.mode !== 'equipas') return m;
  const tam = Math.max(1, Math.ceil(n / Math.min(room.nTeams, Math.max(1, n))));
  return { curto: r5(Math.max(m.curto * tam / 2, m.curto)), medio: r5(Math.max(m.medio * tam / 2, m.medio)), longo: r5(Math.max(m.longo * tam / 2, m.longo)) };
}
// pontos de cada equipa (com o bónus para as equipas mais pequenas), usados na meta e no pódio
function totaisEquipas(room) {
  if (room.mode !== 'equipas' || !room.teams) return [];
  const sizes = room.teams.map((_, i) => room.players.filter((p) => p.team === i).length), maxSize = Math.max(...sizes);
  return room.teams.map((name, i) => {
    const base = room.players.filter((p) => p.team === i).reduce((s, p) => s + p.score, 0), factor = sizes[i] ? maxSize / sizes[i] : 1;
    return { i, name, size: sizes[i], base, total: Math.round(base * factor) };
  });
}

function createRoom({ mode, nTeams, target, email, tema, temas, pessoais, distancia, duracao, cores, anterior, anteriorKey }) {
  email = String(email || '').trim().slice(0, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('O email não parece válido.');
  const room = {
    email, emailStatus: null, emailFor: 0,
    temas: limparTemas(temas, tema),
    pessoais: pessoais !== false,   // perguntas personalizadas (ligadas por omissão)
    distancia: !!distancia,         // jogo à distância: sem desafios nem representações
    respostasPessoais: [],          // { id, pid, qid, texto, usada, retirada }
    pessoaisSala: shuffle(PESSOAIS.map((x) => x.id)).slice(0, 4),   // cada sala usa 4 perguntas da lista; cada jogador responde a 3 delas
    pessoalAlt: 0,
    code: newCode(),
    hostKey: newId(),
    hostId: null,
    mode: mode === 'equipas' ? 'equipas' : 'individual',
    nTeams: Math.min(6, Math.max(2, Number(nTeams) || 2)),
    duracao: DURACOES.includes(duracao) ? duracao : 'medio',
    target: 100,   // calculado quando o jogo começa (conforme o número de jogadores)
    cores: CORES_IDS.includes(cores) ? cores : 'natal',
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
  // «Jogar outra vez»: o novo jogo lembra-se das perguntas já feitas e as pessoas da sala anterior passam para esta
  const velha = anterior && rooms.get(String(anterior).toUpperCase());
  if (velha && anteriorKey && velha.hostKey === anteriorKey) {
    room.usadasAntes = new Set([...(velha.usadasAntes || []), ...velha.used]);
    const pessoaisAntes = new Set([...(velha.pessoaisAntes || []), ...(velha.pessoaisSala || [])]);
    const livres = PESSOAIS.map((x) => x.id).filter((id) => !pessoaisAntes.has(id));
    if (livres.length >= 4) { room.pessoaisSala = shuffle(livres).slice(0, 4); room.pessoaisAntes = pessoaisAntes; }
    if (velha.foto) room.foto = { ...velha.foto, v: now() };   // a mesma foto da sala, até alguém a trocar
    velha.novaSala = room.code; velha.lastActivity = now();
    setTimeout(() => broadcast(velha), 50);
  }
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
  const p = { id: newId(), name, joinedAt: now(), lastSeen: now(), score: 0, palmasRestantes: CFG.palmasPorJogador, team: null, stats: freshStats(),
    pessoaisPedidas: room.pessoais ? shuffle(room.pessoaisSala || PESSOAIS.map((x) => x.id)).slice(0, CFG.pessoaisPorJogador) : [], pessoaisFeitas: [] };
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
  room.target = metasSala(room)[room.duracao || 'medio'];
  room.maxRondas = rondasPlano(room.players.length)[room.duracao || 'medio']; room.teveTreino = false;   // fixo a partir daqui (quem chega atrasado não muda a meta)
  if (process.env.DLV_META) room.target = Number(process.env.DLV_META);   // só para testes
  room.phase = 'intro';
  room.introStart = now();
  // ordem de jogo: 1,3 s por nome até 8 jogadores; nos grupos maiores mais depressa, para durar no máximo ~10 s
  room.introPasso = room.players.length <= 8 ? 1300 : Math.max(250, Math.floor(5500 / room.players.length));
  room.introEnd = now() + room.players.length * room.introPasso + 4500;
}

// ---------------------------------------------------------------- pontos
// quem passou a pergunta anterior não ganha pontos nesta ronda (nem votos, nem palmas)
function addPoints(room, p, n) {
  if (!p || !n) return;
  if (room.round && room.round.treino) return;   // ronda de treino: não conta pontos
  if (room.round && room.round.penalizedId === p.id) return;
  p.score += n;
}

// ---------------------------------------------------------------- rondas
function perguntaTreino(room) {   // uma pergunta de escolha múltipla dos temas escolhidos, para aprender a jogar
  const l = PERGUNTAS.filter((q) => q.tipo === 'escolha' && temNoTema(room, q) && !room.used.has(q.id) && !(room.usadasAntes && room.usadasAntes.has(q.id)) && !q.rep && !q.alvo);
  if (!l.length || FORCAR.length) return nextQuestion(room);
  const q = pick(l); room.used.add(q.id); return q;
}
function nextQuestion(room, desafio) {
  // os desafios de representação só aparecem nas rondas marcadas para eles (a cada 3 rondas); à distância não há
  const base = (q) => temNoTema(room, q) && !(room.distancia && q.tipo === 'desafio');
  const quer = (q) => (desafio ? q.tipo === 'desafio' : q.tipo !== 'desafio');
  const livre = (q) => !room.used.has(q.id) && !(room.usadasAntes && room.usadasAntes.has(q.id));
  const doTema = PERGUNTAS.some((q) => base(q) && quer(q) && livre(q)) ? (q) => base(q) && quer(q) : base;
  let remaining = PERGUNTAS.filter((q) => doTema(q) && !room.used.has(q.id) && !(room.usadasAntes && room.usadasAntes.has(q.id)));
  if (!remaining.length && room.usadasAntes && room.usadasAntes.size) { room.usadasAntes = new Set(); remaining = PERGUNTAS.filter((q) => doTema(q) && !room.used.has(q.id)); }   // já se jogaram todas: recomeça a lista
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
  const treino = room.roundNo === 0 && room.treino !== false && !FORCAR.length;
  const nNova = room.roundNo + 1 - (room.teveTreino ? 1 : 0);   // número da ronda que vai começar (sem contar o treino)
  const ronRep = !treino && !room.distancia && !FORCAR.length && nNova % CFG.repCada === 0;
  if (ronRep) {   // desafio de representação: vai para quem ainda não representou (todos passam por lá antes de alguém repetir)
    if (!room.desafiados) room.desafiados = new Set();
    let cand = live.filter((p) => !room.desafiados.has(p.id));
    if (!cand.length) { room.desafiados.clear(); cand = live; }
    // começa no jogador a seguir a quem tem a vez, para a mesma pessoa não jogar duas rondas seguidas
    const ordem = [...room.players.slice(room.turn + 1), ...room.players.slice(0, room.turn + 1)];
    focus = ordem.find((p) => cand.includes(p)) || focus;
    room.desafiados.add(focus.id);
  }   // (nos testes com ordem forçada não há treino)   // 1.ª pergunta = ronda de treino (não conta pontos)
  const pessoal = !treino && !ronRep && room.pessoais && nNova % CFG.pessoaisCada === 2 % CFG.pessoaisCada ? rondaPessoal(room, focus) : null;
  const q = pessoal ? pessoal.q : treino ? perguntaTreino(room) : nextQuestion(room, ronRep);
  if (!q) return goWinner(room, 'perguntas');
  if (treino) room.teveTreino = true;
  room.roundNo++;
  // depois de um desafio de palmas (ou de uma representação), 5 s de pausa: quem ainda estiver a bater palmas
  // não responde sem querer à pergunta nova
  const ant = room.round, pausa = ant && (ant.q.tipo === 'desafio' || ant.performerId) ? CFG.pausaDepoisPalmasSeg * 1000 : 0;
  const r = {
    n: room.roundNo, q, focusId: focus.id, startedAt: now(), bloqueioAte: now() + pausa,
    deadline: now() + pausa + CFG.tempo[q.tipo] * 1000,
    options: [], answers: new Map(), focusChoice: null, focusT: 0,
    votes: new Map(), palmas: new Set(), taps: new Map(), tapTotal: 0, repTapTotal: 0, lastTap: new Map(), prize: '',
    alvoId: null, exemplo: null, performerId: null, repPalmas: new Set(),
    revealAt: 0, result: null, passed: false,
    penalizedId: room.penalty && room.penalty.round === room.roundNo ? room.penalty.pid : null,
  };
  if (treino) { r.treino = true; r.semVez = true; }   // quem tem a vez volta a jogar a sério a seguir
  if (ronRep && q.tipo === 'desafio') { r.semVez = true; r.desafioVez = true; }   // o desafio não gasta a vez normal de ninguém
  if (pessoal) Object.assign(r, pessoal.r);
  else if (q.tipo === 'escolha') r.options = shuffle(q.opcoes).slice(0, CFG.maxOpcoes);
  if (q.tipo === 'simnao') r.options = ['Sim', 'Não'];
  if (q.exemplos) r.exemplo = pick(q.exemplos);
  if (q.alvo) { const others = room.players.filter((p) => p.id !== focus.id); r.alvoId = others.length ? pick(others).id : focus.id; }
  room.round = r;
  room.phase = 'question';
}

// ---------------------------------------------------------------- perguntas personalizadas
const chaveTxt = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\u{1F300}-\u{1FAFF}\u2600-\u27BF ]/gu, '').replace(/\s+/g, ' ').trim();
const respostasValidas = (room) => (room.respostasPessoais || []).filter((x) => !x.retirada && x.texto && byId(room, x.pid));
// Prepara uma ronda «Qual é a resposta de…?» (B) ou «Quem disse isto?» (A), alternando; null se não houver respostas suficientes
function rondaPessoal(room, focus) {
  const todas = respostasValidas(room), livres = todas.filter((x) => !x.usada);
  const tentar = room.pessoalAlt % 2 === 0 ? ['sobre', 'quem'] : ['quem', 'sobre'];
  for (const tipo of tentar) {
    if (tipo === 'sobre') {
      // uma resposta de quem tem a vez + 3 respostas diferentes de outros jogadores à mesma pergunta
      for (const minha of shuffle(livres.filter((x) => x.pid === focus.id))) {
        const outras = []; const vistas = new Set([chaveTxt(minha.texto)]);
        for (const o of shuffle(todas.filter((x) => x.qid === minha.qid && x.pid !== focus.id))) { const k = chaveTxt(o.texto); if (!vistas.has(k)) { vistas.add(k); outras.push(o); } }
        if (outras.length < 3) continue;
        const opts = shuffle([minha, ...outras.slice(0, 3)]);
        const P = PESSOAIS.find((x) => x.id === minha.qid);
        minha.usada = true; outras.slice(0, 3).forEach((o) => { o.vista = true; }); room.pessoalAlt++;
        return { q: { id: 0, cat: 0, tipo: 'escolha', pessoal: 'sobre', texto: P.sobre.replace('{nome}', focus.name), curta: P.curta },
          r: { options: opts.map((x) => x.texto), focusChoice: opts.indexOf(minha), focusT: now(), autorId: focus.id } };
      }
    } else {
      // uma resposta qualquer (de um jogador ligado) e todos adivinham quem a escreveu
      const ligados = new Set(connectedPlayers(room).map((p) => p.id));
      if (ligados.size < 3) continue;
      const cand = livres.filter((x) => ligados.has(x.pid));
      if (!cand.length) continue;
      const novas = cand.filter((x) => !x.vista);   // de preferência, uma resposta que ainda não apareceu como opção
      const esc = pick(novas.length ? novas : cand); const P = PESSOAIS.find((x) => x.id === esc.qid);
      const nomes = room.players.filter((p) => ligados.has(p.id) || p.id === esc.pid);
      esc.usada = true; room.pessoalAlt++;
      return { q: { id: 0, cat: 0, tipo: 'escolha', pessoal: 'quem', texto: 'Quem respondeu isto?', curta: P.curta, pergunta: P.pergunta, resposta: esc.texto },
        r: { options: nomes.map((p) => p.name), opcoesPid: nomes.map((p) => p.id), focusChoice: nomes.findIndex((p) => p.id === esc.pid), focusT: now(), autorId: esc.pid, semVez: true } };
    }
  }
  return null;
}

function expected(room) {
  const r = room.round, live = connectedPlayers(room);
  switch (r.q.tipo) {
    case 'escolha': case 'simnao': return r.q.pessoal ? live.filter((p) => p.id !== r.autorId).length : live.length;   // quem tem a vez + adivinhadores
    case 'votacao': case 'premio': return live.length;
    default: return Infinity;                                      // desafio termina com «Terminei» ou tempo
  }
}
function responded(room) {
  const r = room.round;
  switch (r.q.tipo) {
    case 'escolha': case 'simnao': return r.answers.size + (r.focusChoice !== null && !r.q.pessoal ? 1 : 0);
    case 'votacao': case 'premio': return r.votes.size;
    default: return r.palmas.size;
  }
}
function maybeReveal(room) {
  if (room.phase !== 'question') return;
  const r = room.round;
  const live = connectedPlayers(room).map((p) => p.id);
  let done = false;
  if (r.q.pessoal) {
    done = live.filter((id) => id !== r.autorId).every((id) => r.answers.has(id));
  } else if (r.q.tipo === 'escolha' || r.q.tipo === 'simnao') {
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
      if (q.pessoal === 'quem') {   // quem escreveu ganha 1 ponto por cada pessoa que não o descobriu
        const autor = byId(room, r.autorId), enganados = guesses.length - correct.length;
        res.autor = autor ? { id: autor.id, name: autor.name } : null; res.enganados = enganados;
        if (autor && enganados) addPoints(room, autor, Math.min(CFG.pontosEnganarMax, enganados));
      }
    }
    if (q.rep && !room.distancia) {   // à distância não há «versão com representação»
      // no mesmo jogo, ninguém representa duas vezes (só repete quando toda a gente já tiver representado)
      const live = connectedPlayers(room);
      if (!room.representaram) room.representaram = new Set();
      let livres = live.filter((p) => !room.representaram.has(p.id));
      if (!livres.length && live.length) { room.representaram.clear(); livres = live; }
      if (livres.length) { r.performerId = pick(livres).id; room.representaram.add(r.performerId); }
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
  guardarMomento(room, r, res);
}

// ---------------------------------------------------------------- melhores momentos da noite
const tituloOpt = (o) => { const i = String(o).indexOf(' — '); return (i < 0 ? String(o) : String(o).slice(0, i)).trim(); };
function guardarMomento(room, r, res) {
  if (res.passou || r.treino) return;
  const q = r.q, foco = byId(room, r.focusId), nome = (id) => (byId(room, id) || {}).name;
  const h = room.historico || (room.historico = []);
  if (q.pessoal === 'quem') { if (!res.semResposta) h.push({ tipo: 'quem', autor: res.autor && res.autor.name, resposta: q.resposta, enganados: res.enganados || 0, total: (res.guesses || []).length }); }
  else if ((q.tipo === 'escolha' || q.tipo === 'simnao') && !res.semResposta && foco) {
    h.push({ tipo: 'escolha', texto: q.texto, foco: foco.name, resposta: q.tipo === 'simnao' ? (res.correct === 0 ? 'Sim' : 'Não') : tituloOpt(r.options[res.correct]), acertos: res.nAcertos || 0, total: (res.guesses || []).length });
  } else if (q.tipo === 'votacao' && res.tally && res.tally.length) {
    const max = res.tally[0].v; h.push({ tipo: 'votacao', texto: q.texto, top: res.tally.filter((x) => x.v === max).map((x) => nome(x.pid)).filter(Boolean), max, total: res.tally.reduce((a, x) => a + x.v, 0) });
  } else if (q.tipo === 'premio' && res.premiados && res.premiados.length) h.push({ tipo: 'premio', premio: res.prize, nomes: res.premiados.map(nome).filter(Boolean) });
  else if (q.tipo === 'desafio' && foco && res.taps) h.push({ tipo: 'desafio', foco: foco.name, palmas: res.palmas, taps: res.taps });
}
function melhoresMomentos(room) {
  const h = room.historico || [], m = [], maior = (l, f) => l.slice().sort((a, b) => f(b) - f(a))[0];
  const esc = h.filter((x) => x.tipo === 'escolha' && x.total >= 2);
  const surpresa = maior(esc.filter((x) => x.acertos === 0), (x) => x.total);
  if (surpresa) m.push({ icon: '😱', titulo: 'Ninguém adivinhou!', texto: `${surpresa.foco} respondeu «${surpresa.resposta}» a «${surpresa.texto}»` });
  const enganou = maior(h.filter((x) => x.tipo === 'quem' && x.enganados > 0), (x) => x.enganados);
  if (enganou) m.push({ icon: '🙊', titulo: 'Mestre do disfarce', texto: `${enganou.autor} enganou ${enganou.enganados} ${enganou.enganados === 1 ? 'pessoa' : 'pessoas'} com «${enganou.resposta}»` });
  const conhecido = maior(esc.filter((x) => x.acertos === x.total), (x) => x.total);
  if (conhecido) m.push({ icon: '🤝', titulo: `Toda a gente conhece ${conhecido.foco}`, texto: `«${conhecido.resposta}» em «${conhecido.texto}»` });
  const voto = maior(h.filter((x) => x.tipo === 'votacao' && x.total >= 2), (x) => x.max / x.total);
  if (voto) m.push({ icon: voto.top.length > 1 ? '⚖️' : '👉', titulo: voto.top.length > 1 ? 'Empate renhido' : 'A votação mais clara', texto: `«${voto.texto}» — ${voto.top.join(' e ')}, com ${voto.max} ${voto.max === 1 ? 'voto' : 'votos'}` });
  const palco = maior(h.filter((x) => x.tipo === 'desafio'), (x) => x.taps);
  if (palco) m.push({ icon: '👏', titulo: 'A atuação mais aplaudida', texto: `${palco.foco}, com ${palco.taps} ${palco.taps === 1 ? 'palma' : 'palmas'}` });
  const premio = h.filter((x) => x.tipo === 'premio').pop();
  if (premio && m.length < 5) m.push({ icon: '🏅', titulo: `«${premio.premio}»`, texto: `foi para ${premio.nomes.join(' e ')}` });
  return m.slice(0, 5);
}

function nextRound(room) {
  const r = room.round;
  if (r && r.performerId && r.repPalmas.size) {
    const p = byId(room, r.performerId);
    if (p) { addPoints(room, p, r.repPalmas.size * CFG.pontosPalmaRep); p.stats.palmas += r.repPalmas.size; }
  }
  if (room.mode === 'equipas' ? totaisEquipas(room).some((t) => t.total >= room.target) : room.players.some((p) => p.score >= room.target)) return goWinner(room, 'pontos');
  if (room.maxRondas && !process.env.DLV_META && room.roundNo - (room.teveTreino ? 1 : 0) >= room.maxRondas) return goWinner(room, 'rondas');   // todas as rondas jogadas
  if (!(r && r.semVez)) room.turn = (room.turn + 1) % room.players.length;   // «Quem disse isto?» não gasta a vez de ninguém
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
  const det = best((p) => p.stats.acertos); if (det) titles.push({ icon: '🕵️', title: 'Detetive da Noite', name: det.name, why: `${det.stats.acertos} ${det.stats.acertos === 1 ? 'resposta adivinhada' : 'respostas adivinhadas'}` });
  const cel = best((p) => p.stats.votos); if (cel) titles.push({ icon: '👑', title: 'Celebridade da Mesa', name: cel.name, why: `${cel.stats.votos} ${cel.stats.votos === 1 ? 'voto' : 'votos'} em «Quem é mais provável?»` });
  const pal = best((p) => p.stats.palmas); if (pal) titles.push({ icon: '🎭', title: 'Estrela do Palco', name: pal.name, why: `${pal.stats.palmas} ${pal.stats.palmas === 1 ? 'palma' : 'palmas'}` });
  const mist = room.players.filter((p) => p.stats.vezes > 0).sort((a, b) => a.stats.adivinhado / a.stats.vezes - b.stats.adivinhado / b.stats.vezes)[0];
  if (mist && room.players.length > 2) titles.push({ icon: '🌀', title: 'Mistério Ambulante', name: mist.name, why: 'a pessoa mais difícil de adivinhar' });

  let teams = null;
  if (room.mode === 'equipas' && room.teams) {
    teams = totaisEquipas(room).map(({ i, name, size, base, total }) => {   // bónus para equipas mais pequenas
      const membros = room.players.filter((p) => p.team === i).sort((a, b) => b.score - a.score).map((p) => ({ pid: p.id, name: p.name, score: p.score }));
      return { name, size, base, bonus: total - base, total, membros };
    }).sort((a, b) => b.total - a.total);
    teams.forEach((t, i) => { t.pos = i > 0 && t.total === teams[i - 1].total ? teams[i - 1].pos : i + 1; });   // empates: mesmo lugar
  }
  return { ranking, titles, teams, momentos: melhoresMomentos(room), reason: room.endReason };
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
    equipas: f.teams, titulos: f.titles, momentos: f.momentos,
  };
  room.emailStatus = room.email ? 'a-enviar' : null;
  registarJogo(rec, room.email).then((st) => { room.emailStatus = room.email ? st : null; broadcast(room); });
}

function restart(room) {
  room.players.forEach((p) => { p.score = 0; p.stats = freshStats(); p.team = null; p.palmasRestantes = CFG.palmasPorJogador; });
  room.used = new Set(); room.turn = 0; room.roundNo = 0; room.round = null; room.fotoApagarEm = 0; room.historico = [];
  room.penalty = null; room.representaram = new Set(); room.desafiados = new Set(); (room.respostasPessoais || []).forEach((x) => { x.usada = false; });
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
  if (room.pausa && !['continuar', 'reacao', 'end', 'pessoal', 'retirar'].includes(a.type)) return;   // em pausa ninguém joga
  switch (a.type) {
    case 'start':
      if (room.phase !== 'lobby' || !canLead(room, pid)) return;
      if (room.players.length < CFG.minJogadores) throw new Error(`São precisos pelo menos ${CFG.minJogadores} jogadores.`);
      startGame(room); break;
    case 'pessoal': {   // resposta (ou «saltar») a uma pergunta personalizada
      const p = byId(room, pid);
      if (!room.pessoais || !p || !(p.pessoaisPedidas || []).includes(a.qid) || (p.pessoaisFeitas || []).includes(a.qid)) return;
      const texto = String(a.texto || '').replace(/\s+/g, ' ').trim().slice(0, CFG.pessoaisLetras);
      p.pessoaisFeitas = [...(p.pessoaisFeitas || []), a.qid];
      if (texto && !a.saltar) room.respostasPessoais.push({ id: newId(), pid, qid: a.qid, texto, usada: false, retirada: false });
      break;
    }
    case 'pessoal-retirar': {   // quem criou a sala retira uma resposta (sem saber de quem é)
      if (!canLead(room, pid)) return;
      const x = (room.respostasPessoais || []).find((y) => y.id === a.id);
      if (x) x.retirada = true;
      break;
    }
    case 'duracao': {   // quem criou a sala muda a duração nas inscrições
      if (!canLead(room, pid) || room.phase !== 'lobby' || !DURACOES.includes(a.v)) return;
      room.duracao = a.v; break;
    }
    case 'cores': {   // quem criou a sala muda as cores nas inscrições
      if (!canLead(room, pid) || room.phase !== 'lobby' || !CORES_IDS.includes(a.v)) return;
      room.cores = a.v; break;
    }
    case 'pausa': {   // quem criou a sala para o jogo (chegou a comida, um brinde…)
      if (!canLead(room, pid) || room.pausa || !['question', 'reveal'].includes(room.phase)) return;
      room.pausa = { desde: now() }; break;
    }
    case 'continuar': {
      if (!canLead(room, pid) || !room.pausa) return;
      const d = now() - room.pausa.desde; room.pausa = null;
      if (room.phase === 'intro') { room.introStart += d; room.introEnd += d; }
      if (r) for (const k of ['deadline', 'bloqueioAte', 'revealAt']) if (r[k]) r[k] += d;   // o tempo continua onde parou
      break;
    }
    case 'saltar': {   // quem criou a sala salta a pergunta (ninguém ganha pontos)
      if (!canLead(room, pid) || room.phase !== 'question') return;
      room.avisoSalto = r.n; nextRound(room); break;
    }
    case 'retirar': {   // quem criou a sala retira um jogador (ex.: saiu do jantar)
      if (!canLead(room, pid) || a.target === room.hostId) return;
      const i = room.players.findIndex((p) => p.id === a.target); if (i < 0) return;
      room.players.splice(i, 1);
      if (i < room.turn) room.turn--;
      if (room.turn >= room.players.length) room.turn = 0;
      room.endVotes.delete(a.target);
      (room.respostasPessoais || []).forEach((x) => { if (x.pid === a.target) x.retirada = true; });
      if (r && room.phase === 'question' && (r.focusId === a.target && r.q.pessoal !== 'quem' || r.autorId === a.target)) { room.avisoSalto = r.n; nextRound(room); }
      else if (r && room.phase === 'question') maybeReveal(room);
      break;
    }
    case 'reacao': {   // reações com emojis: aparecem a flutuar no ecrã de todos
      const p = byId(room, pid); if (!p || !REACOES.includes(a.e)) return;
      const t = now(); if (t - (p.ultimaReacao || 0) < 350) return; p.ultimaReacao = t;
      room.reacoes = (room.reacoes || []).filter((x) => t - x.t < 4000).slice(-40);
      room.reacoes.push({ id: room.reacaoSeq = (room.reacaoSeq || 0) + 1, e: a.e, t });
      room.reacoesPorEnviar = true;
      return;   // não envia logo: as reações seguem juntas, de meio em meio segundo
    }
    case 'answer': {
      if (room.phase !== 'question' || !r.options.length || now() < (r.bloqueioAte || 0)) return;
      const c = Number(a.choice);
      if (!(c >= 0 && c < r.options.length)) return;
      if (r.q.pessoal) { if (pid === r.autorId || r.answers.has(pid)) return; r.answers.set(pid, { choice: c, t: now() }); }   // quem escreveu não adivinha
      else if (pid === r.focusId) { if (r.focusChoice === null) { r.focusChoice = c; r.focusT = now(); } }
      else if (!r.answers.has(pid)) r.answers.set(pid, { choice: c, t: now() });   // sem alterar respostas
      maybeReveal(room); break;
    }
    case 'vote': {
      if (room.phase !== 'question' || !['votacao', 'premio'].includes(r.q.tipo) || now() < (r.bloqueioAte || 0)) return;
      if (r.votes.has(pid) || !byId(room, a.target)) return;   // pode-se votar em si próprio
      r.votes.set(pid, a.target); maybeReveal(room); break;
    }
    case 'prize':
      if (room.phase !== 'question' || r.q.tipo !== 'premio' || pid !== r.focusId || now() < (r.bloqueioAte || 0)) return;
      r.prize = String(a.text || '').trim().slice(0, 60); maybeReveal(room); break;
    case 'palmas': {                               // pode-se bater palmas várias vezes (conta quem mais palmas deu)
      const t = now();
      if (t - (r.lastTap.get(pid) || 0) < 120) return;   // evita toques repetidos demasiado rápidos
      r.lastTap.set(pid, t);
      const quem = byId(room, pid);
      if (!quem || (quem.palmasRestantes ?? CFG.palmasPorJogador) <= 0) return;   // já gastou as 20 palmas
      if (room.phase === 'question' && r.q.tipo === 'desafio' && pid !== r.focusId) {
        r.palmas.add(pid); r.taps.set(pid, Math.min(99, (r.taps.get(pid) || 0) + 1)); r.tapTotal++;
      } else if (room.phase === 'reveal' && r.performerId && pid !== r.performerId) {
        r.repPalmas.add(pid); r.repTapTotal++;
      } else return;
      quem.palmasRestantes = (quem.palmasRestantes ?? CFG.palmasPorJogador) - 1;
      break;
    }
    case 'pass':                                   // passar a pergunta (castigo na ronda seguinte)
      if (room.phase !== 'question' || pid !== r.focusId || r.q.tipo === 'votacao' || now() < (r.bloqueioAte || 0)) return;
      if (r.focusChoice !== null || r.prize) return;   // depois de responder já não dá
      r.passed = true;
      room.penalty = { pid, round: room.roundNo + 1 };
      reveal(room); break;
    case 'done':
      if (room.phase === 'question' && r.q.tipo === 'desafio' && (pid === r.focusId || canLead(room, pid))) reveal(room);
      break;
    case 'next': {
      if (room.phase === 'question' && podeAvancar(room, pid)) { reveal(room); break; }   // fecha já as respostas e mostra o resultado
      if (room.phase !== 'reveal') return;
      if (podeAvancar(room, pid)) nextRound(room);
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
    if (room.pausa) { /* jogo em pausa: o tempo não conta */ }
    else if (room.phase === 'intro' && t >= room.introEnd) { startRound(room); changed = true; }
    else if (room.phase === 'question' && t >= room.round.deadline) { reveal(room); changed = true; }
    else if (room.phase === 'question') { maybeReveal(room); if (room.phase !== 'question') changed = true; }
    else if (room.phase === 'winner' && t >= room.winnerUntil) { room.phase = 'final'; finishGame(room); changed = true; }
    else if (room.phase === 'reveal' && room.round && room.round.revealAt && t >= room.round.revealAt + autoSeg(room.round) * 1000) { nextRound(room); changed = true; }   // ninguém avançou: avança sozinho
    if (changed) broadcast(room);
    if (t - room.lastActivity > CFG.salaExpiraHoras * 3600e3 && room.clients.size === 0) { rooms.delete(room.code); salasAlteradas = true; }
  }
  for (const room of rooms.values()) if (room.reacoesPorEnviar) { room.reacoesPorEnviar = false; broadcast(room); }
  for (const room of rooms.values()) {   // a foto da sala é apagada 1 hora depois do fim do jogo
    if (room.foto && room.phase === 'final') { room.fotoApagarEm = room.fotoApagarEm || t + 3600e3; if (t >= room.fotoApagarEm) { room.foto = null; room.fotoApagarEm = 0; broadcast(room); } }
  }
  if (salasAlteradas && t - ultimaGravacao > 2000) guardarSalas();
}, 500);

// ---------------------------------------------------------------- vistas
function view(room, pid) {
  const me = pid ? byId(room, pid) : null;
  const pub = (p) => p && ({ id: p.id, name: p.name, team: p.team, on: isConnected(room, p) });
  const v = {
    now: now(), code: room.code, phase: room.phase, mode: room.mode, target: room.phase === 'lobby' ? metasSala(room)[room.duracao || 'medio'] : room.target, metaEquipa: room.mode === 'equipas',
    tema: resumoTemas(room),
    teams: room.teams || null,
    me: me ? { id: me.id, name: me.name, team: me.team, host: me.id === room.hostId || canLead(room, me.id), palmas: me.palmasRestantes ?? CFG.palmasPorJogador } : null,
    players: room.players.map(pub),
    hostName: (byId(room, room.hostId) || {}).name || null, novaSala: room.novaSala || null,
    introStart: room.introStart, introEnd: room.introEnd, introPasso: room.introPasso || 1300,
    endVotes: room.endVotes.size, endNeeded: endNeeded(room), iVotedEnd: me ? room.endVotes.has(me.id) : false,
    winnerUntil: room.winnerUntil,
    email: me && me.id === room.hostId && room.email ? { status: room.emailStatus, para: room.email.replace(/^(.).*?(.?)@/, (m, a, b) => `${a}***${b}@`) } : null,
    autora: AUTORA,
    foto: room.foto ? room.foto.v : null,
    distancia: !!room.distancia,
    pausa: !!room.pausa,
    duracao: room.duracao || 'medio', metas: metasSala(room), rondasPlano: rondasPlano(room.players.length), maxRondas: room.maxRondas || null, cores: room.cores || 'natal',
    reacoes: (room.reacoes || []).filter((x) => now() - x.t < 4000).map((x) => ({ id: x.id, e: x.e })),
    avisoSalto: room.round && room.avisoSalto === room.round.n - 1 ? true : false,
    pessoais: room.pessoais ? {
      minhas: me ? (me.pessoaisPedidas || []).map((id) => ({ id, pergunta: (PESSOAIS.find((x) => x.id === id) || {}).pergunta, feita: (me.pessoaisFeitas || []).includes(id) })) : [],
      total: respostasValidas(room).length,
      // quem criou a sala vê as respostas SEM nomes, para poder retirar alguma que não seja adequada
      lista: me && me.id === room.hostId && room.phase === 'lobby' ? respostasValidas(room).map((x) => ({ id: x.id, texto: x.texto, curta: (PESSOAIS.find((y) => y.id === x.qid) || {}).curta })).sort((a, b) => a.curta.localeCompare(b.curta)) : null,
    } : null,
    cfg: { tempo: CFG.tempo, palmasPorJogador: CFG.palmasPorJogador, pontosPalma: CFG.pontosPalma, bonusPremio: CFG.bonusPremio },
  };
  const r = room.round;
  if (r && (room.phase === 'question' || room.phase === 'reveal')) {
    const q = r.q, alvo = byId(room, r.alvoId);
    const isFocus = me && me.id === r.focusId && q.pessoal !== 'quem';
    v.round = {
      nConta: room.roundNo - (room.teveTreino ? 1 : 0), canNext: !!me && podeAvancar(room, me.id),
      n: r.n, deadline: r.deadline, revealAt: r.revealAt, autoAt: r.revealAt ? r.revealAt + autoSeg(r) * 1000 : 0, bloqueioAte: r.bloqueioAte || 0, treino: !!r.treino,
      q: {
        id: q.id, cat: q.cat, catNome: q.pessoal ? (q.pessoal === 'quem' ? 'Quem disse isto?' : 'Pergunta personalizada') : CATEGORIAS[q.cat].nome, catEmoji: q.pessoal ? '🙋' : CATEGORIAS[q.cat].emoji, tipo: q.tipo,
        pessoal: q.pessoal || null, curta: q.curta || null, pergunta: q.pergunta || null, resposta: q.resposta || null,
        texto: alvo ? q.texto.replace('{alvo}', alvo.name) : q.texto, falar: !!q.falar, temRep: !!q.rep && !room.distancia,
      },
      options: r.options, exemplo: r.exemplo, alvo: pub(alvo),
      focus: q.pessoal === 'quem' ? null : pub(byId(room, r.focusId)), isFocus,
      souAutor: !!(me && q.pessoal && me.id === r.autorId),   // só o próprio sabe que a resposta é sua
      responded: responded(room), expected: Math.min(expected(room), 999),
      myChoice: !me ? null : q.pessoal ? (me.id === r.autorId ? r.focusChoice : (r.answers.get(me.id) || {}).choice ?? null) : isFocus ? r.focusChoice : (r.answers.get(me.id) || {}).choice ?? null,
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
      v.round.canNext = !!me && podeAvancar(room, me.id);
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
function body(req, max = 1e5) {
  return new Promise((ok, ko) => {
    let d = ''; req.on('data', (c) => { d += c; if (d.length > max) { req.destroy(); ko(new Error('demasiado grande')); } });
    req.on('end', () => { try { ok(d ? JSON.parse(d) : {}); } catch (e) { ko(e); } });
  });
}
// Estatísticas Umami (opcional): defina UMAMI_ID (e, se tiver servidor próprio, UMAMI_SRC) no alojamento.
// O código da sala (?sala=…) não é enviado: data-exclude-search. Nunca se enviam nomes, respostas nem emails.
function umamiTag() {
  const id = String(process.env.UMAMI_ID || '').trim();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return '';
  const src = String(process.env.UMAMI_SRC || 'https://cloud.umami.is/script.js').trim().replace(/"/g, '');
  return `<script defer src="${src}" data-website-id="${id}" data-exclude-search="true" data-exclude-hash="true"></script>`;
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
      return res.end(fs.readFileSync(file, 'utf8').replace(/\{\{ORIGEM\}\}/g, origem).replace('{{UMAMI}}', umamiTag()));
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

    // POST /api/SALA/foto  {hostKey, foto: "data:image/jpeg;base64,..." | null} — foto da sala (só quem a criou)
    if (parts[2] === 'foto' && req.method === 'POST') {
      const b = await body(req, 1.6e6);
      if (b.hostKey !== room.hostKey) return json(res, 403, { error: 'Só quem criou a sala pode pôr a foto.' });
      if (!b.foto) { room.foto = null; broadcast(room); return json(res, 200, { ok: true }); }
      const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(b.foto));
      if (!m || m[2].length > 1.5e6) return json(res, 400, { error: 'Foto inválida ou demasiado grande.' });
      room.foto = { tipo: m[1], b64: m[2], v: now() };
      broadcast(room);
      return json(res, 200, { ok: true });
    }
    // GET /api/SALA/foto — a foto só existe enquanto a sala estiver aberta (é apagada 1 hora depois do fim do jogo)
    if (parts[2] === 'foto' && req.method === 'GET') {
      if (!room.foto) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': `image/${room.foto.tipo}`, 'Cache-Control': 'private, max-age=3600' });
      return res.end(Buffer.from(room.foto.b64, 'base64'));
    }
    // GET /api/SALA/estado?pid=… — segunda via: quando a ligação em tempo real falha (redes com filtros), o telemóvel pede o estado
    if (parts[2] === 'estado' && req.method === 'GET') {
      const pid = url.searchParams.get('pid');
      const valid = pid && byId(room, pid) ? pid : null;
      if (valid) visto(room, valid);
      return json(res, 200, view(room, valid));
    }
    // GET /api/SALA/existe
    if (parts[2] === 'existe') return json(res, 200, { ok: true, phase: room.phase, cores: room.cores || 'natal' });

    // GET /api/SALA/eventos?pid=...  (Server-Sent Events)
    if (parts[2] === 'eventos' && req.method === 'GET') {
      const pid = url.searchParams.get('pid');
      const valid = pid && byId(room, pid) ? pid : null;
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write('retry: 2000\n\n');
      room.clients.set(res, { pid: valid });
      visto(room, valid);
      broadcast(room);
      const ping = setInterval(() => { try { res.write('event: ping\ndata: 1\n\n'); } catch (_) {} }, 10000);   // sinal a cada 10 s: o telemóvel sabe que a ligação está viva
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
