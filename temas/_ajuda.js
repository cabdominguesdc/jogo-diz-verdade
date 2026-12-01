// =====================================================================
//  DIZ LÁ A VERDADE! — atalhos para escrever perguntas de temas
//  Jogo criado por Sandra Domingues
//  ---------------------------------------------------------------------
//  E(categoria, texto, respostas, extra)  → escolha múltipla (categoria 1 ou 2)
//  S(texto)                              → Confessa lá! (Sim / Não)
//  V(texto)                              → Quem é mais provável? (votação)
//  D(texto, inspirações, extra)          → desafio
//  extra pode ter: rep (versão com representação), alvo: true, falar: true
// =====================================================================
const E = (cat, texto, opcoes, extra = {}) => ({ cat, tipo: 'escolha', texto, opcoes, ...extra });
const S = (texto) => ({ cat: 3, tipo: 'simnao', texto });
const V = (texto) => ({ cat: 4, tipo: 'votacao', texto });
const D = (texto, exemplos, extra = {}) => ({ cat: 5, tipo: 'desafio', texto, exemplos, ...extra });
module.exports = { E, S, V, D };
