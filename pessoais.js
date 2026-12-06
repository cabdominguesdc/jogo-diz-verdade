'use strict';
// Perguntas personalizadas: cada jogador responde a algumas destas nas inscrições (resposta curta).
// As respostas aparecem depois no jogo, em dois tipos de ronda:
//   «Quem disse isto?»            → mostra uma resposta e todos adivinham quem a escreveu
//   «Qual é a resposta de…?»      → na vez de um jogador, as outras opções são respostas dos colegas
// pergunta: o que aparece nas inscrições · sobre: a pergunta no jogo ({nome} = jogador) · curta: rótulo
module.exports = [
  { id: 'comida', pergunta: 'A tua comida preferida?', sobre: 'Qual é a comida preferida de {nome}?', curta: 'Comida preferida' },
  { id: 'mania', pergunta: 'Uma mania tua?', sobre: 'Qual é a mania de {nome}?', curta: 'Uma mania' },
  { id: 'superpoder', pergunta: 'Que superpoder escolhias?', sobre: 'Que superpoder escolhia {nome}?', curta: 'Superpoder' },
  { id: 'medo', pergunta: 'Um medo teu um bocadinho ridículo?', sobre: 'De que é que {nome} tem medo?', curta: 'Um medo ridículo' },
  { id: 'duche', pergunta: 'Uma música que cantas no duche?', sobre: 'Que música canta {nome} no duche?', curta: 'Música do duche' },
  { id: 'destino', pergunta: 'O teu destino de sonho?', sobre: 'Para onde gostava {nome} de viajar?', curta: 'Destino de sonho' },
  { id: 'ilha', pergunta: 'O que levavas para uma ilha deserta?', sobre: 'O que levava {nome} para uma ilha deserta?', curta: 'Para a ilha deserta' },
  { id: 'profissao', pergunta: 'Que profissão querias ter em criança?', sobre: 'Que profissão queria {nome} ter em criança?', curta: 'Profissão de criança' },
  { id: 'vicio', pergunta: 'O teu vício inconfessável (comida, série…)?', sobre: 'Qual é o vício inconfessável de {nome}?', curta: 'Vício inconfessável' },
  { id: 'filme', pergunta: 'Um filme ou série que vês vezes sem conta?', sobre: 'Que filme ou série {nome} vê vezes sem conta?', curta: 'Filme ou série' },
  { id: 'animal', pergunta: 'Se fosses um animal, qual serias?', sobre: 'Que animal seria {nome}?', curta: 'Se fosse um animal' },
  { id: 'cozinha', pergunta: 'A tua especialidade na cozinha?', sobre: 'Qual é a especialidade de {nome} na cozinha?', curta: 'Especialidade na cozinha' },
  { id: 'emoji', pergunta: 'O emoji que mais usas?', sobre: 'Qual é o emoji preferido de {nome}?', curta: 'Emoji preferido' },
  { id: 'domingo', pergunta: 'O teu domingo perfeito, numa frase?', sobre: 'Como é o domingo perfeito de {nome}?', curta: 'Domingo perfeito' },
  { id: 'palavra', pergunta: 'Uma palavra que dizes vezes demais?', sobre: 'Que palavra diz {nome} vezes demais?', curta: 'Palavra que diz demais' },
];
