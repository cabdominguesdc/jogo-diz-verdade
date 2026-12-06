// =====================================================================
//  DIZ LÁ A VERDADE! — Coleção oficial de 100 perguntas
//  Jogo e perguntas criados por Sandra Domingues
//  ---------------------------------------------------------------------
//  Pode editar este ficheiro à vontade (texto, respostas, novas perguntas).
//  Depois de alterar, reinicie o servidor.
//
//  Tipos de pergunta:
//   escolha  – quem tem a vez escolhe uma resposta; os outros tentam adivinhar
//   simnao   – igual, mas só com «Sim» / «Não»
//   votacao  – «Quem é mais provável?»: todos votam num jogador
//   desafio  – quem tem a vez faz o desafio; os outros dão palmas 👏
//   premio   – quem tem a vez inventa um prémio; todos votam em quem o merece
//
//  Campos opcionais:
//   rep      – «Versão com representação»: depois da revelação, a app sorteia
//              um jogador para representar a cena
//   exemplos – ideias de inspiração para os desafios (aparece uma ao acaso)
//   alvo     – true: a app sorteia outro jogador como alvo do desafio
//   falar    – true: ao escolher uma resposta, o Pai Natal diz o título em voz alta
//   tema     – 'escritorio', 'desporto' ou 'hobbies' (sem tema = Natal)
//
//  Nas respostas, o texto antes de « — » aparece em destaque.
//  Em cada jogada aparecem no máximo 6 respostas, sorteadas da lista completa,
//  por isso a mesma pergunta nunca é igual duas vezes.
// =====================================================================

const TEMAS = {
  natal: { nome: 'Natal', emoji: '🎄', grupo: 'Temas principais', descricao: 'as perguntas originais para a mesa de Natal' },
  escritorio: { nome: 'Escritório e colegas', emoji: '💼', grupo: 'Temas principais', descricao: 'reuniões, emails, cafés e colegas' },
  desporto: { nome: 'Desporto', emoji: '⚽', grupo: 'Temas principais', descricao: 'ginásio, corridas, futebol entre amigos e atletas de sofá' },
  hobbies: { nome: 'Hobbies', emoji: '🎨', grupo: 'Temas principais', descricao: 'leitura, cozinha, plantas, fotografias e hobbies abandonados' },
  mistura: { nome: 'Mistura de tudo', emoji: '🎲', grupo: 'Mistura', descricao: 'todas as perguntas de todos os temas' },
};

const CATEGORIAS = {
  1: { nome: 'A minha personalidade', emoji: '🪞' },
  2: { nome: 'Situações do quotidiano', emoji: '☕' },
  3: { nome: 'Confessa lá!', emoji: '🤫' },
  4: { nome: 'Quem é mais provável?', emoji: '👉' },
  5: { nome: 'Surpresa, imaginação e desafios', emoji: '🎁' },
};

const P = [
  // -------------------------------------------------------------------
  // CATEGORIA 1 — A MINHA PERSONALIDADE
  // -------------------------------------------------------------------
  { id: 1, cat: 1, tipo: 'escolha', texto: 'Se tivesses de te descrever numa palavra, qual seria?', opcoes: [
    'Perfeito/a! — Mas tento disfarçar para não criar invejas.',
    'Modesto/a! — Sou provavelmente a pessoa mais modesta do planeta!',
    'Irresistível! — Pelo menos para os mosquitos.',
    'Raro/a! — Felizmente para a humanidade.',
    'Telenovela! — Muito drama por coisas sem importância.',
    'Carregador! — Toda a gente se lembra de mim quando está aflita.',
    'Inocente! — Até aparecerem provas em contrário.',
    'Organizado/a! — Tenho a desarrumação toda no sítio certo.',
    'Pontual! — Chego sempre a horas… de pedir desculpa pelo atraso.',
    'Económico/a! — Só gasto dinheiro quando estou acordado/a.',
    'Equilibrado/a! — Faço disparates com as duas mãos.',
    'Misterioso/a! — Nem eu percebo metade das minhas decisões.',
    'Google! — Sei tudo, menos onde deixei as chaves.',
    'Descarado/a! — A vergonha pediu demissão há anos.',
    'Explosivo/a! — Especialmente quando tenho fome.',
    'Perigoso/a! — Principalmente perto de um buffet.',
    'Exclusivo/a! — Edição limitada, sem possibilidade de devolução.',
    'Inesquecível! — Há pessoas que ainda estão a recuperar.',
  ]},
  { id: 2, cat: 1, tipo: 'escolha', texto: 'Qual destas opções combina mais contigo?', opcoes: [
    'Uma estrela — O mundo é o meu palco, mesmo que ninguém tenha comprado bilhete.',
    'Um preguiçoso de luxo — Nasci cansado/a e estou a poupar energia para a reforma.',
    'Um caos ambulante — Onde chego, a tranquilidade pede licença e vai embora.',
    'Um mistério — Nem eu sei bem o que me passa pela cabeça.',
    'Um anjinho — Mas com o diabo em estágio profissional.',
    'Um diabinho — Faço disparates, mas com muito charme.',
    'Um bom vinho — Com a idade fico melhor… ou pelo menos mais caro.',
    'Uma novela mexicana — Drama, emoção e escândalo, mesmo para decidir o jantar.',
    'Uma bomba-relógio — Sou muito calmo/a… até deixar de ser!',
  ]},
  { id: 3, cat: 1, tipo: 'escolha', texto: 'Quando tens um dia livre, preferes sair ou ficar em casa?', opcoes: [
    'Ficar em casa! — O sofá sente a minha falta e não gosto de desiludir ninguém.',
    'Sair! — A vida são dois dias e eu já perdi demasiado tempo a dormir!',
    'Depende do convite! — Se houver comida e bebida grátis, até saio de pijama!',
    'Sair e aproveitar! — O difícil não é sair… é convencer-me a voltar!',
    'Depende! — Quero sair quando estou em casa e quero voltar quando saio.',
    'Sair! — Nem que seja para dar uma volta e acabar no supermercado.',
    'Ficar em casa, mas com visitas! — Gosto de convívio, desde que não tenha de sair do meu território.',
  ]},
  { id: 4, cat: 1, tipo: 'escolha', texto: 'És mais de planear tudo ou de deixar acontecer?', opcoes: [
    'Planear tudo! — Até os imprevistos têm de marcar hora comigo.',
    'Deixar acontecer! — Se correr bem, foi talento. Se correr mal, foi uma experiência.',
    'Superorganizado/a! — Tenho listas até das listas que ainda vou fazer.',
    'Improvisar! — A minha vida é uma aventura… geralmente sem mapa e sem juízo.',
    'Planear, claro! — Gosto de controlar tudo, incluindo aquilo que não me diz respeito.',
    'Deixar nas mãos do destino! — Até agora tem sido uma relação complicada.',
    'Um bocadinho dos dois! — Planeio tudo ao pormenor e depois faço exatamente o contrário.',
    'Atirar-me de cabeça! — Primeiro faço, depois penso… e finalmente arrependo-me.',
    'Ter sempre um plano B! — E um C, um D e um advogado de prevenção.',
    'Deixar acontecer! — Já tentei organizar a minha vida, mas ela não colabora.',
  ]},
  { id: 5, cat: 1, tipo: 'escolha', texto: 'Qual é a tua maior qualidade: paciência, simpatia, criatividade ou sentido de humor?', opcoes: [
    'Paciência! — Sou capaz de contar até dez… antes de começar a distribuir olhares assassinos.',
    'Simpatia! — Sou um amor de pessoa… desde que não me contrariem.',
    'Criatividade! — Invento soluções para problemas que nem sequer existiam.',
    'Sentido de humor! — Faço rir toda a gente, até quando estou a falar a sério.',
    'Paciência! — Tenho tanta que até espero que o micro-ondas chegue ao zero.',
    'Simpatia! — Consigo sorrir enquanto penso coisas que não posso dizer em voz alta.',
    'Criatividade! — As minhas desculpas são tão boas que mereciam um prémio literário.',
    'Sentido de humor! — Se a vida me dá limões, faço uma piada… e peço uma bebida.',
    'As quatro! — A minha maior qualidade é mesmo a modéstia!',
    'Depende do dia! — À segunda-feira, a minha maior qualidade é não morder ninguém.',
  ]},
  { id: 6, cat: 1, tipo: 'escolha', texto: 'Se fosses um animal, qual serias?', opcoes: [
    'Leão! — Nasci para mandar… mesmo que ninguém me obedeça.',
    'Preguiça! — Não sou lento/a, estou em modo de poupança de energia.',
    'Pavão! — Não sou convencido/a, sou apenas uma obra de arte ambulante.',
    'Gato! — Gosto de mimos, mas só quando me apetece. E não aceito ordens!',
    'Macaco! — Faço disparates, mas pelo menos entretenho a família.',
    'Raposa! — Tenho sempre um plano… e normalmente envolve safar-me de alguma coisa.',
    'Panda! — Como, durmo e sou adorável. Que mais se pode pedir?',
    'Papagaio! — Falo pelos cotovelos e às vezes repito coisas que devia guardar para mim.',
    'Cão! — Sou fiel, divertido/a e basta dizerem «vamos passear» para ficar maluco/a.',
    'Tubarão! — Estou sempre tranquilo/a… até sentir cheiro a comida.',
    'Galo! — Gosto de dar nas vistas e acho que o dia só começa quando eu digo.',
    'Elefante! — Nunca me esqueço de nada… especialmente de quem me deve dinheiro.',
    'Pinguim! — Tenho classe, ando de fato e, mesmo assim, faço figuras ridículas.',
    'Cobra! — Sou um doce de pessoa… mas não convém pisarem-me a cauda.',
    'Unicórnio! — Sou raro/a, mágico/a e há quem duvide que exista alguém como eu!',
  ]},
  { id: 7, cat: 1, tipo: 'escolha', texto: 'Numa viagem, és o responsável pelo mapa, pela música, pelas fotografias ou pelas refeições?', opcoes: [
    'Pelo mapa! — Tenho um sentido de orientação fantástico… para descobrir caminhos que não existem.',
    'Pela música! — Sou o DJ oficial! O problema é que ninguém pediu para ouvir os meus êxitos.',
    'Pelas fotografias! — Tiro 500 fotos e, no fim, não apareço em nenhuma.',
    'Pelas refeições! — Não sei onde estamos, mas sei onde se come bem!',
    'Pelo mapa! — Se nos perdermos, a culpa é do GPS. Eu nunca erro!',
    'Pela música! — Além de DJ, sou vocalista. Infelizmente, os passageiros não têm direito a voto.',
    'Pelas fotografias! — A viagem só aconteceu se houver provas nas redes sociais!',
    'Pelas refeições! — Organizo o pequeno-almoço, o almoço, o lanche, o jantar… e as emergências alimentares!',
    'Por nada disso! — Sou responsável por perguntar «Já chegámos?» de cinco em cinco minutos.',
    'Por supervisionar tudo! — Não faço nada, mas tenho sempre uma opinião sobre o trabalho dos outros.',
    'Pelo entretenimento! — Conto piadas e consigo irritar toda a gente antes da primeira paragem.',
  ]},
  { id: 8, cat: 1, tipo: 'escolha', texto: 'O que te faz rir mais facilmente?', opcoes: [
    'Silêncios solenes — Rir em reuniões ou cerimónias é a minha especialidade.',
    'Crianças sem filtro — Sobretudo quando dizem a verdade à frente das visitas.',
    'O tio do «não quero mais» — E já tem o prato cheio outra vez.',
    'Prendas — Abrir uma e fingir que é exatamente o que queria.',
    'Eu próprio/a — Material nunca me falta.',
    'Coros de Natal — Quando alguém começa a cantar e só sabe o refrão.',
    'O «só um bocadinho» — Ver alguém jurar que só come um bocadinho de bacalhau e repetir três vezes.',
  ]},
  { id: 9, cat: 1, tipo: 'escolha', texto: 'És mais de falar ou de ouvir?', opcoes: [
    'Falar! — Se o silêncio é de ouro, eu devo estar na falência!',
    'Ouvir! — Principalmente quando a conversa envolve mexericos fresquinhos.',
    'Falar! — Tenho sempre alguma coisa a dizer, mesmo quando não sei do que estamos a falar.',
    'Ouvir! — Sou todo ouvidos… mas a minha memória é perigosamente boa!',
    'Falar! — Consigo transformar um simples «bom dia» numa conferência de meia hora.',
    'Ouvir! — Fico caladinho/a, mas não me escapa nada. Sou o serviço secreto da família!',
    'Os dois! — Falo quando tenho razão e ouço quando estão a concordar comigo.',
    'Falar! — Não interrompo ninguém… apenas ajudo os outros a acabar as frases.',
    'Ouvir! — Falo pouco, mas quando abro a boca há sempre alguém que se arrepende de ter perguntado.',
    'Depende! — Se for para trabalhar, ouço. Se for para contar disparates, ninguém me cala!',
    'Ouvir! — Adoro uma boa história, especialmente quando começa por «Não contes a ninguém…».',
    'Ouvir! — Tenho um talento especial para parecer atento/a enquanto penso no que vou jantar.',
  ]},
  { id: 10, cat: 1, tipo: 'escolha', texto: 'Qual destas personagens te representa melhor: o aventureiro, o diplomata, o sonhador ou o brincalhão?', opcoes: [
    'O aventureiro! — Atirar-me de cabeça é comigo… pensar nas consequências fica para depois!',
    'O diplomata! — Consigo mandar alguém dar uma volta e ainda receber um agradecimento.',
    'O sonhador! — Vivo com a cabeça nas nuvens… e às vezes esqueço-me de aterrar.',
    'O brincalhão! — Levo tudo a brincar, até quando me dizem para falar a sério.',
    'O aventureiro! — O perigo é o meu nome do meio… especialmente quando tento cozinhar.',
    'O diplomata! — Nunca digo que alguém está errado… apenas explico porque é que eu tenho razão.',
    'O sonhador! — Já fui milionário/a tantas vezes na minha cabeça que até perdi a conta.',
    'O brincalhão! — Sou a prova viva de que a idade não traz necessariamente juízo.',
    'O diplomata! — Evito conflitos, mas adoro assistir a um bom barraco à distância.',
    'O sonhador! — A minha imaginação não tem limites… ao contrário da minha conta bancária.',
    'Os quatro! — Aventureiro nas decisões, diplomata nas desculpas, sonhador nos planos e brincalhão nas consequências.',
    'O sonhador! — Tenho grandes projetos para a vida… assim que acabar esta sesta.',
  ]},
  { id: 11, cat: 1, tipo: 'escolha', texto: 'Se pudesses ganhar imediatamente um talento, qual escolhias?', opcoes: [
    'Cantar maravilhosamente! — Para provar que o problema não é a minha voz, é a acústica do duche!',
    'Dançar como um profissional! — Porque atualmente pareço uma máquina de lavar a centrifugar.',
    'Ler pensamentos! — Embora tenha medo de descobrir que algumas pessoas não têm nada para ler.',
    'Fazer magia! — Especialmente desaparecer quando chega a hora de lavar a loiça.',
    'Multiplicar dinheiro! — Não sei se conta como talento, mas era o único que me fazia levantar cedo!',
    'Ter paciência infinita! — Principalmente com quem diz «é só um minutinho» e demora meia hora.',
    'Ser um ator extraordinário! — Para fingir entusiasmo quando recebo meias no Natal.',
    'Correr à velocidade da luz! — Sobretudo quando alguém pergunta «Quem é que vai pagar a conta?».',
    'Arrumar tudo num segundo! — Gosto da casa limpa, mas tenho alergia ao processo.',
    'Adormecer instantaneamente! — Especialmente depois de dizer «só vou ver mais um episódio».',
    'Teletransportar-me! — Para nunca mais apanhar trânsito nem procurar estacionamento.',
    'Ser invisível! — Especialmente quando começam a distribuir tarefas.',
    'Ter uma memória perfeita! — Para me lembrar onde deixei as chaves… e porque entrei na cozinha.',
    'Fazer rir qualquer pessoa! — Até aquela que parece ter nascido numa segunda-feira de manhã.',
    'Convencer toda a gente! — Para ganhar todas as discussões, mesmo quando não tenho razão.',
  ]},
  { id: 12, cat: 1, tipo: 'escolha', texto: 'Tens mais facilidade em decidir ou em mudar de ideias?', opcoes: [
    'Decidir! — Decido num segundo. Arrepender-me é que demora uma semana.',
    'Mudar de ideias! — Sou firme nas minhas convicções… durante cerca de cinco minutos.',
    'Decidir! — Desde que a pergunta não seja «o que queres jantar?».',
    'Mudar de ideias! — Peço sempre o prato do lado depois de o empregado se ir embora.',
    'As duas coisas! — Decido rapidamente, várias vezes por dia, sobre o mesmo assunto.',
    'Nenhuma! — Fico a pensar até alguém decidir por mim.',
  ]},
  { id: 13, cat: 1, tipo: 'escolha', texto: 'És uma pessoa que chega cedo, a horas ou quando já toda a gente está à mesa?', opcoes: [
    'Chego cedo! — Tão cedo que às vezes ainda estão a decidir se me convidam.',
    'Chego a horas! — Sou pontual até quando ninguém está à minha espera.',
    'Chego quando já estão à mesa! — Gosto de entradas triunfais… especialmente se já houver entradas na mesa!',
    'Chego atrasado/a! — Não sou lento/a, é o tempo que anda depressa demais.',
    'Chego quando me apetece! — As estrelas nunca chegam atrasadas, fazem-se esperar.',
    'Estou sempre «a cinco minutos»! — Mesmo quando ainda estou de pijama.',
    'Chego a horas! — Mas só porque não quero perder o primeiro brinde.',
    'Chego atrasado/a, mas aviso! — Envio um «estou mesmo a chegar» que dá para três episódios de uma série.',
    'Chego a correr! — Os últimos cinco minutos são sempre uma prova olímpica.',
    'Depende! — Se for para comer, sou pontual. Se for para trabalhar, o trânsito é terrível.',
    'Último a chegar, último a sair! — Já que cheguei tarde, tenho de compensar!',
  ]},
  { id: 14, cat: 1, tipo: 'escolha', texto: 'O que mais valorizas numa amizade?', opcoes: [
    'Partilha — Que me deixe sempre provar do prato dela. Sem julgamentos.',
    'Paciência — Que aguente os meus áudios de 7 minutos sem se queixar.',
    'Tradução simultânea — Que perceba que «estou a chegar» significa «ainda estou no sofá».',
    'Sigilo — Que guarde os meus segredos e as minhas piores fotografias.',
    'Disponibilidade — Que atenda às três da manhã, nem que seja para dizer «vai dormir».',
    'Sinceridade — Que me diga quando tenho salsa nos dentes. Antes da fotografia.',
  ]},
  { id: 15, cat: 1, tipo: 'escolha', texto: 'Preferias ter sempre razão ou ser sempre feliz?', opcoes: [
    'Ter sempre razão! — Ser feliz é ótimo, mas ganhar uma discussão dá-me uma alegria especial!',
    'Ser sempre feliz! — De preferência rico/a, de férias e com tudo pago!',
    'Ter sempre razão! — Não é culpa minha que os outros insistam em estar errados.',
    'Ter sempre razão! — A felicidade passa, mas o «eu bem te disse!» é eterno.',
    'Quero tudo! — Ter razão e ser feliz, de preferência a esfregar isso na cara dos outros!',
    'Prefiro dormir! — Desde que me deixem fazer a sesta, os outros que tenham razão e sejam felizes à vontade.',
    'Ser sempre feliz! — Até porque ter razão não serve de nada quando ninguém nos dá ouvidos.',
  ]},
  { id: 16, cat: 1, tipo: 'escolha', texto: 'Se tivesses um lema de vida, qual seria?', opcoes: [
    'Ser como o Pai Natal — Trabalhar um dia por ano e ser adorado/a por todos.',
    'Nunca deixes para amanhã… — …o que podes fazer depois de amanhã.',
    'Barriga nunca vazia — Nunca tomes decisões de barriga vazia, nem de barriga cheia. Come mais um bocadinho.',
    'Se não tem solução, solucionado está — Se tem, também não me chateio.',
    'Há males que vêm por bem — E outros vêm só para chatear.',
    'Respira fundo — E finge que tens tudo controlado.',
    'Se não correr bem… — …pelo menos rende uma boa história.',
    'Viver como na consoada — Com família, comida e sem pressa.',
    'Na dúvida… — …mais uma rabanada.',
  ]},
  { id: 17, cat: 1, tipo: 'escolha', texto: 'És mais competitivo/a ou preferes que todos se divirtam?', opcoes: [
    'Competitivo/a! — Seja um jogo ou uma corrida até à cozinha… eu quero ganhar!',
    'Que todos se divirtam! — Desde que, no final, eu fique em primeiro lugar.',
    'Supercompetitivo/a! — Não sou mau perdedor, os outros é que têm demasiada sorte!',
    'O importante é participar! — É o que costumo dizer quando percebo que vou perder.',
    'Nasci para ganhar! — Até a jogar à moeda ao ar exijo uma desforra.',
    'Que todos se divirtam! — Mas se alguém me ganhar, a amizade fica suspensa até segunda ordem!',
  ]},
  { id: 18, cat: 1, tipo: 'escolha', texto: 'Qual é a tua maior fraqueza perante uma boa comida?', opcoes: [
    'Força de vontade — Tenho uma invejável… até o cheiro chegar à mesa.',
    'Princípios firmes — Só que os princípios não resistem a um bom leitão.',
    'Resisto a tudo — Menos à tentação.',
    'Dieta à distância — Ela fica em casa, eu vou ao jantar.',
    'Promessas — Prometi comer com moderação. Prometi, mas não assinei nada.',
    'Modo Pai Natal — Em dezembro, a barriga já faz parte do uniforme.',
  ]},
  { id: 19, cat: 1, tipo: 'escolha', texto: 'Se pudesses escolher uma idade para repetir durante um ano, qual seria?', opcoes: [
    '5 anos! — Comia, brincava, dormia e ainda me davam os parabéns por tudo!',
    '10 anos! — A minha maior preocupação era saber se podia ficar acordado/a até mais tarde.',
    '18 anos! — Já podia fazer tudo… ou pelo menos achava que podia!',
    '25 anos! — Tinha energia para sair à noite e não precisava de três dias para recuperar.',
    '30 anos! — Já tinha algum juízo, mas ainda conseguia ignorá-lo com facilidade.',
    '40 anos! — Já sabia o que queria da vida… só não sabia onde tinha posto as chaves!',
    '50 anos! — Meio século de sabedoria e um talento especial para fazer barulhos ao levantar do sofá!',
    'A idade que tenho agora! — Estou como o vinho do Porto: cada vez melhor… e cada vez mais caro!',
  ]},
  { id: 20, cat: 1, tipo: 'escolha', texto: 'O que achas que as pessoas descobrem primeiro sobre ti?', opcoes: [
    'Que pareço organizado/a — É um golpe de marketing muito bem montado.',
    'Que tenho sempre resposta pronta — A verdade é que ensaio no duche.',
    'Que sou de poucas queixas — Exceto quando o wi-fi falha.',
    'Que sou simpático/a — Só depois descobrem que era só até ao almoço.',
    'Que sou calmo/a — A calma dura até alguém mexer no meu prato.',
    'Que tenho sempre fome — O resto vai-se descobrindo entre refeições.',
    'Que sou o primeiro a chegar ao jantar — E o último a sair da mesa.',
  ]},

  // -------------------------------------------------------------------
  // CATEGORIA 2 — SITUAÇÕES DO QUOTIDIANO
  // -------------------------------------------------------------------
  { id: 21, cat: 2, tipo: 'escolha', texto: 'Quando o despertador toca, o que fazes?', opcoes: [
    'Levanto-me imediatamente — E ainda faço a cama. Sim, existo.',
    'Mais cinco minutos — Repetido sete vezes.',
    'Desligo e finjo que não ouvi — O despertador e eu temos um acordo de silêncio.',
    'Nem sei onde está o telemóvel — Toca algures, como um mistério matinal.',
    'Negoceio com ele — «Se me deixares dormir mais dez minutos, amanhã levanto-me à primeira.»',
    'Acordo antes dele — E fico a olhar para o teto à espera que toque, só para o desligar.',
  ]},
  { id: 22, cat: 2, tipo: 'escolha', texto: 'Quando vais ao supermercado, compras só o que está na lista?', opcoes: [
    'Claro que sim — O que não está na lista entra no carrinho por vontade própria.',
    'Vou buscar leite — E saio com um bolo, três queijos e uma frigideira em promoção.',
    'Prometo não ir aos doces — Os meus pés é que não ouvem.',
    'Faço a lista com rigor — E depois esqueço-a em cima da mesa da cozinha.',
    'Tenho a lista no telemóvel — Só não tenho o telemóvel com bateria.',
    'Em dezembro nem levo lista — Levo um carrinho grande e muita fé.',
    'Vou comprar bacalhau — E volto com meio bolo-rei, castanhas e um chapéu de Pai Natal.',
  ]},
  { id: 23, cat: 2, tipo: 'escolha', texto: 'Se te oferecem uma sobremesa, recusas ou aceitas mesmo sem fome?', opcoes: [
    'Recusar sobremesa? — Isso nunca fez parte do meu vocabulário.',
    'Tenho dois estômagos — Um para o jantar e outro, bem maior, para a sobremesa.',
    'Recuso sempre. Uma vez. — Depois digo «bom, já que insistem…».',
    'Recuso com a boca — E aceito com os olhos.',
    'Aceito, por educação — Seria uma desfeita recusar o trabalho de quem a fez.',
    'Não é gula — É respeito pela tradição culinária.',
    'No Natal não se recusa nada — Seria um desrespeito pelas rabanadas.',
  ]},
  { id: 24, cat: 2, tipo: 'escolha', texto: 'Quando alguém diz «temos de combinar qualquer coisa», acreditas que vai acontecer?', opcoes: [
    'Nem pensar — Já ouvi essa frase tantas vezes que a minha agenda nem se mexe.',
    'É a promessa mais bonita — Que nunca se cumpre. Um «até breve» com prazo indefinido.',
    'Vai acontecer, sim — Já está na lista das coisas para fazer «qualquer dia».',
    'Em dezembro acredito mais — Há sempre um jantar de Natal à espera de ser combinado.',
    'Depende — Se for para comer bacalhau, acontece. Se for para um café, fica para janeiro.',
    'É o «amigo secreto» das promessas — Toda a gente participa e ninguém cumpre.',
  ]},
  { id: 25, cat: 2, tipo: 'escolha', texto: 'Se te perdes numa cidade desconhecida, perguntas a alguém ou continuas a fingir que sabes o caminho?', opcoes: [
    'Continuo com confiança — Se parar, admito que estou perdido/a.',
    'Finjo que sei — Até o GPS me denunciar em voz alta.',
    'Pergunto… — …mas só depois de dar duas voltas ao quarteirão para ninguém desconfiar.',
    'Pergunto, sim — Mas como quem pede uma opinião, não uma salvação.',
    'Pergunto logo — E depois não fixo nada do que me disseram.',
    'Ligo a alguém — Para me perder acompanhado/a.',
  ]},
  { id: 26, cat: 2, tipo: 'escolha', texto: 'Quantas fotografias tiras antes de escolher uma para publicar?', opcoes: [
    'Umas cinquenta — A escolhida é sempre a primeira, mas só descubro isso no fim.',
    'Uma para publicar — E quarenta e nove para treinar a cara.',
    'Tiro dez, apago nove — E fico com a que menos me envergonha.',
    'As que forem precisas — Até parecer que foi por acaso.',
    'No jantar de Natal — Uma para publicar e vinte com alguém de olhos fechados.',
    'Tantas que a comida arrefece — Mas o feed fica lindo.',
  ]},
  { id: 27, cat: 2, tipo: 'escolha', texto: 'Quando recebes uma mensagem, respondes logo ou deixas para depois?', opcoes: [
    'Respondo logo — Na minha cabeça. Na vida real, ainda estou a escrever.',
    'Leio logo — Respondo daqui a três dias, com um «desculpa, só agora vi».',
    'Fica em maturação — Como um bom queijo.',
    'Respondo mentalmente — Tantas vezes que acho que já enviei.',
    'Em dezembro respondo logo — Desde que seja para um jantar de Natal.',
    'Depende — Se for o grupo da família a perguntar quem leva o bacalhau, deixo para depois.',
  ]},
  { id: 28, cat: 2, tipo: 'escolha', texto: 'Se tens de escolher o restaurante, decides rapidamente ou dizes «para mim é indiferente»?', opcoes: [
    'Escolho rápido — O que tiver sobremesa decente e estacionamento.',
    'Digo que é indiferente — Mas tenho um veredicto secreto e fico ofendido/a se não o adivinharem.',
    'Em dezembro não escolho — Vou onde houver mesa livre e bacalhau.',
    'O que tiver mais luzinhas — Critério técnico e infalível.',
    '«Indiferente» — É a palavra que uso para esconder que tenho uma opinião fortíssima.',
    'Proponho três — E depois vetamos os três.',
  ]},
  { id: 29, cat: 2, tipo: 'escolha', texto: 'Quando estás numa fila, escolhes sempre a que parece mais lenta?', opcoes: [
    'Sempre — Tenho um talento natural para a fila onde alguém vai pagar tudo em moedas.',
    'Mudo de fila — E a antiga começa logo a andar. Isto é perseguição.',
    'A fila trava quando chego — É quase um dom.',
    'Analiso como um perito — Conto os produtos nos carrinhos e escolho mal na mesma.',
    'Fico com paciência — Sei que o bacalhau não se vai embora sem mim.',
    'Faço amizades — Quando chego à caixa já sei a vida toda da senhora da frente.',
  ]},
  { id: 30, cat: 2, tipo: 'escolha', texto: 'Se alguém te diz «não é preciso trazer nada», apareces de mãos vazias?', opcoes: [
    'É código! — «Não é preciso trazer nada» quer dizer «traz sobremesa». Já aprendi a traduzir.',
    'Levo sempre qualquer coisa — Não por educação, mas por medo do olhar do anfitrião.',
    'Levo um bolo — E se ninguém o comer, levo-o de volta para o lanche.',
    'Apareço de mãos vazias — Mas com muita conversa. Também conta!',
    'Levo uma garrafa — É o presente universal para quem não teve tempo de pensar.',
    'Levo flores — Compradas na bomba de gasolina a caminho.',
  ]},
  { id: 31, cat: 2, tipo: 'escolha', texto: 'Quando chega a conta do jantar, és o primeiro a fazer as contas ou esperas que alguém tome a iniciativa?', opcoes: [
    'Pego na calculadora — Não por mesquinhez, mas por amor à matemática.',
    'Espero que alguém comece — Eu entro com o apoio moral.',
    'Faço as contas num segundo — Sobretudo quando percebo que só pedi uma água.',
    'Fico a olhar para a conta — Com ar de quem está a decifrar hieróglifos.',
    'Vou à casa de banho — Mesmo na hora da conta. É um talento de anos.',
    '«Divide-se por igual!» — Com a voz de quem não pediu sobremesa nem vinho.',
    'É o meu presente de Natal — E ofereço-me para pagar… só a minha parte.',
  ]},
  { id: 32, cat: 2, tipo: 'escolha', texto: 'Se começa a chover e não tens guarda-chuva, corres ou aceitas o destino?', opcoes: [
    'Corro — Com a elegância de quem foge de um urso, mas sem o talento.',
    'Corro de beiral em beiral — Como se fosse desporto olímpico.',
    'Caminho devagar — Como protagonista de filme romântico. Só falta a banda sonora.',
    'Aceito o destino — Se a chuva me quer abraçar, não vou recusar.',
    'Escondo-me numa pastelaria — Se demorar a parar, peço mais um pastel.',
    'Uso a mala como guarda-chuva — Não funciona, mas dá um ar de quem tem um plano.',
    'Corro… — …mas só se for para chegar a tempo do bacalhau.',
  ]},
  { id: 33, cat: 2, tipo: 'escolha', texto: 'Quando vês uma série interessante, consegues parar num episódio?', opcoes: [
    '«Só mais um» — O sol nasce e eu ainda estou no «só mais um».',
    'Pus um alarme para ir dormir — Desliguei-o e continuei.',
    'Em dezembro faço maratonas de filmes de Natal — O enredo é sempre o mesmo, mas choro na mesma.',
    'Com cobertor e bolo-rei — E a promessa de que amanhã me deito cedo.',
    'Paro no fim do episódio — Que, por coincidência, é sempre no início do seguinte.',
    'Das nove às três da manhã — Com olheiras e sem arrependimentos.',
    'Sim, consigo! — (Ninguém acredita, mas pronto.)',
  ]},
  { id: 34, cat: 2, tipo: 'escolha', texto: 'És daqueles que guarda sacos, caixas e frascos porque «um dia podem dar jeito»?', opcoes: [
    'Guardo tudo! — Não é acumular, é um arquivo de potenciais utilidades.',
    'Deitei fora uma caixa uma vez — No dia seguinte precisei dela. Nunca mais me recompus.',
    'Guardo o papel de embrulho — Já está tão amarrotado que parece arte moderna.',
    'Faço limpezas — Até chegar à gaveta dos sacos. Aí a coragem acaba.',
    'Deito tudo fora — Menos o que me possa vir a fazer falta. Ou seja, nada.',
    'Deito tudo fora! — Quero lá saber, sou um espírito livre!',
  ]},
  { id: 35, cat: 2, tipo: 'escolha', texto: 'Quando cozinhas, segues a receita ou inventas pelo caminho?', opcoes: [
    'Sigo à risca — Só troco os ingredientes, as quantidades e o tempo de forno.',
    'Sigo ao pormenor — Até ao ponto em que acho que sei melhor.',
    'Invento sempre — Se correr bem, é talento. Se correr mal, é cozinha de autor.',
    'A receita é uma sugestão — O resto é fé e um bocadinho de sal.',
    'Se queimar, é «sabor tostado» — Se ficar cru, é «textura artesanal».',
    'Na consoada sigo a receita da avó — Ou seja, «um bocadinho disto e daquilo, a olho».',
    'As rabanadas saem sempre diferentes — Mas desaparecem na mesma. É o espírito natalício.',
  ]},
  { id: 36, cat: 2, tipo: 'escolha', texto: 'Se alguém te liga sem avisar, ficas contente ou perguntas logo se aconteceu alguma coisa?', opcoes: [
    'Pergunto logo o que aconteceu — Hoje em dia ninguém liga por prazer.',
    'Entro em pânico — O meu coração já foi buscar o plano de evacuação.',
    'Fico contente — Desde que seja alguém a dizer que me vai trazer comida.',
    'Deixo tocar até ao fim — E mando mensagem: «Estavas a ligar? Aconteceu alguma coisa?»',
    'Em dezembro atendo sempre — Pode ser um convite para um jantar de Natal.',
    'Atendo feliz da vida — Adoro uma boa conversa ao telefone! (Sim, ainda existimos.)',
  ]},
  { id: 37, cat: 2, tipo: 'escolha', texto: 'Quando fazes uma mala, levas apenas o necessário ou metade do guarda-roupa?', opcoes: [
    'Só o necessário — Todas as opções para todos os cenários, incluindo o apocalipse.',
    'Roupa elegante e elástica — A pensar no bacalhau.',
    'Mala pequena, mentalidade minimalista — Até ao momento de fechar o fecho.',
    'Sento-me em cima da mala — É o meu treino de fitness de viagem.',
    'Levo tudo — E uso sempre as mesmas duas peças. O resto vai só passear.',
    'Pijama de Natal — E espaço vazio para as sobras de rabanadas.',
  ]},
  { id: 38, cat: 2, tipo: 'escolha', texto: 'Se tiveres de escolher entre dormir mais uma hora ou tomar um pequeno-almoço especial, o que escolhes?', opcoes: [
    'Dormir, sem dúvida — Até os croissants percebem que a minha prioridade é a almofada.',
    'No dia de Natal acordo cedo — Só pelas rabanadas ao pequeno-almoço. Dormir fica para dia 26.',
    'Pequeno-almoço especial — Sem pão quente não há despertar que se aguente.',
    'Durmo e peço o pequeno-almoço ao almoço — Chama-se «brunch» e é um direito.',
    'Bolo-rei e café — Zero arrependimentos. O sono que espere.',
    'Pequeno-almoço na cama — E depois durmo mais uma hora. Quem disse que tinha de escolher?',
  ]},
  { id: 39, cat: 2, tipo: 'escolha', texto: 'Quando alguém diz «é já ali», confias ou perguntas quantos minutos são?', opcoes: [
    'Pergunto os minutos — «É já ali» é a unidade de medida mais enganadora do país.',
    'Pergunto, sim — «Já ali» tanto pode ser 200 metros como outro concelho.',
    'Confio sempre — Depois de 40 minutos a subir uma serra, deixo de confiar até à próxima.',
    'Confio, mas levo água — E lanche, por precaução.',
    'Já domino a tradução — «É já ali» quer dizer «prepara-te para uma caminhada».',
    'Sou eu que digo «é já ali» — E nunca é.',
  ]},
  { id: 40, cat: 2, tipo: 'escolha', texto: 'Qual é a frase que mais usas quando não sabes o que responder?', opcoes: [
    '«Pois, pois…» — Com ar de quem está a refletir profundamente.',
    '«Depois falamos sobre isso.» — Entretanto, já mudei de assunto.',
    '«Boa pergunta!» — Funciona sempre e dá-me cinco segundos para inventar.',
    '«Deixa-me pensar nisso…» — E penso, sobretudo, em como sair daqui.',
    '«Ora, depende.» — Serve para tudo e não compromete ninguém.',
    'Sorrio e aceno — Já safou reuniões, jantares e uma ou outra reunião de condomínio.',
    '«Isso é assunto para outro dia.» — Normalmente, um dia que nunca chega.',
    '«Boas Festas!» — E saio de fininho em direção à mesa dos doces.',
  ]},

  // -------------------------------------------------------------------
  // CATEGORIA 3 — CONFESSA LÁ!
  // -------------------------------------------------------------------
  { id: 41, cat: 3, tipo: 'simnao', texto: 'Já fingiste que estavas ocupado/a para não aceitar um convite?' },
  { id: 42, cat: 3, tipo: 'simnao', texto: 'Já procuraste o telemóvel quando o tinhas na mão?' },
  { id: 43, cat: 3, tipo: 'simnao', texto: 'Já começaste a rir numa situação em que devias estar sério/a?' },
  { id: 44, cat: 3, tipo: 'simnao', texto: 'Já disseste «estou quase a chegar» quando ainda nem tinhas saído de casa?' },
  { id: 45, cat: 3, tipo: 'simnao', texto: 'Já cantaste sozinho/a como se estivesses num grande concerto?' },
  { id: 46, cat: 3, tipo: 'simnao', texto: 'Já cumprimentaste alguém e depois percebeste que não era quem pensavas?' },
  { id: 47, cat: 3, tipo: 'simnao', texto: 'Já comeste alguma coisa às escondidas para não teres de partilhar?' },
  { id: 48, cat: 3, tipo: 'simnao', texto: 'Já fingiste conhecer uma música para acompanhar toda a gente?' },
  { id: 49, cat: 3, tipo: 'simnao', texto: 'Já procuraste os óculos quando os tinhas na cabeça?' },
  { id: 50, cat: 3, tipo: 'simnao', texto: 'Já disseste que não querias sobremesa e depois pediste uma colher para provar?' },
  { id: 51, cat: 3, tipo: 'simnao', texto: 'Já enviaste uma mensagem e ficaste imediatamente arrependido/a?' },
  { id: 52, cat: 3, tipo: 'simnao', texto: 'Já acenaste a alguém que afinal estava a cumprimentar outra pessoa?' },
  { id: 53, cat: 3, tipo: 'simnao', texto: 'Já inventaste uma desculpa para sair mais cedo de um encontro?' },
  { id: 54, cat: 3, tipo: 'simnao', texto: 'Já tiveste vontade de dançar numa situação completamente desadequada?' },
  { id: 55, cat: 3, tipo: 'simnao', texto: 'Já te esqueceste do nome de alguém poucos segundos depois de te apresentarem?' },
  { id: 56, cat: 3, tipo: 'simnao', texto: 'Já abriste o frigorífico várias vezes à espera que aparecesse alguma coisa nova?' },
  { id: 57, cat: 3, tipo: 'simnao', texto: 'Já disseste «não tenho sono» e adormeceste cinco minutos depois?' },
  { id: 58, cat: 3, tipo: 'simnao', texto: 'Já fingiste perceber uma explicação quando estavas completamente perdido/a?' },
  { id: 59, cat: 3, tipo: 'simnao', texto: 'Já compraste alguma coisa só porque estava em promoção?' },
  { id: 60, cat: 3, tipo: 'escolha', texto: 'Qual foi a desculpa mais engraçada que já deste para chegares atrasado/a?', opcoes: [
    '«O despertador não tocou!» — Tocou, sim… mas achei que era uma sugestão, não uma ordem!',
    '«Apanhei um trânsito horrível!» — Entre a cama e a casa de banho. Nem imaginam!',
    '«O cão comeu-me as chaves!» — Não tenho cão, mas pareceu-me convincente.',
    '«Não tinha nada para vestir!» — O armário estava cheio, mas a minha autoestima não aprovou nenhuma opção.',
    '«Fui raptado/a por extraterrestres!» — Devolveram-me quando perceberam que eu falava mais do que eles.',
    '«Estava mesmo a chegar!» — E estava! Só não disse que ainda estava a chegar à porta de casa.',
  ]},

  // -------------------------------------------------------------------
  // CATEGORIA 4 — QUEM É MAIS PROVÁVEL?
  // -------------------------------------------------------------------
  { id: 61, cat: 4, tipo: 'votacao', texto: 'Quem é mais provável chegar atrasado/a ao próprio casamento?' },
  { id: 62, cat: 4, tipo: 'votacao', texto: 'Quem seria capaz de começar a dançar sem música?' },
  { id: 63, cat: 4, tipo: 'votacao', texto: 'Quem se perderia mesmo com GPS?' },
  { id: 64, cat: 4, tipo: 'votacao', texto: 'Quem faz amizade com desconhecidos com mais facilidade?' },
  { id: 65, cat: 4, tipo: 'votacao', texto: 'Quem seria capaz de gastar o prémio da lotaria numa semana?' },
  { id: 66, cat: 4, tipo: 'votacao', texto: 'Quem organizaria uma viagem de última hora?' },
  { id: 67, cat: 4, tipo: 'votacao', texto: 'Quem seria o primeiro a adormecer numa festa?' },
  { id: 68, cat: 4, tipo: 'votacao', texto: 'Quem contaria a mesma história dez vezes sem perceber?' },
  { id: 69, cat: 4, tipo: 'votacao', texto: 'Quem seria capaz de conversar uma hora com alguém que acabou de conhecer?' },
  { id: 70, cat: 4, tipo: 'votacao', texto: 'Quem teria mais hipóteses de se tornar famoso/a?' },
  { id: 71, cat: 4, tipo: 'votacao', texto: 'Quem sobreviveria melhor numa ilha deserta?' },
  { id: 72, cat: 4, tipo: 'votacao', texto: 'Quem seria o melhor apresentador de televisão?' },
  { id: 73, cat: 4, tipo: 'votacao', texto: 'Quem conseguiria convencer o grupo a fazer uma loucura divertida?' },
  { id: 74, cat: 4, tipo: 'votacao', texto: 'Quem demoraria mais tempo a escolher a roupa?' },
  { id: 75, cat: 4, tipo: 'votacao', texto: 'Quem seria capaz de se rir no momento mais solene?' },
  { id: 76, cat: 4, tipo: 'votacao', texto: 'Quem seria o melhor detetive para descobrir um segredo?' },
  { id: 77, cat: 4, tipo: 'votacao', texto: 'Quem tem mais probabilidades de se esquecer do que ia fazer quando entra numa divisão?' },
  { id: 78, cat: 4, tipo: 'votacao', texto: 'Quem seria o primeiro a provar uma comida estranha?' },
  { id: 79, cat: 4, tipo: 'votacao', texto: 'Quem teria mais sucesso como comediante?' },
  { id: 80, cat: 4, tipo: 'votacao', texto: 'Quem organizaria uma festa surpresa… e revelaria a surpresa antes do tempo?' },

  // -------------------------------------------------------------------
  // CATEGORIA 5 — SURPRESA, IMAGINAÇÃO E DESAFIOS
  // -------------------------------------------------------------------
  { id: 81, cat: 5, tipo: 'escolha', texto: 'Se amanhã acordasses milionário/a, qual seria a primeira coisa que fazias?', opcoes: [
    'Confirmava três vezes — E depois ligava ao chefe a pedir férias até 2040, com a voz mais calma do mundo.',
    'Contratava um despertador humano — Para me acordar às 10h com pequeno-almoço na cama. E outro para as 12h, caso volte a adormecer.',
    'Fazia a mala e partia — Com metade do guarda-roupa, claro. E em primeira classe.',
    'Jantar de Natal por minha conta! — E depois ia ver quanto custa bacalhau para 22 pessoas.',
    'Fingia que estava tudo bem — Ia trabalhar na mesma enquanto preparava a fuga.',
    'Comprava um sofá novo — E nunca mais me levantava dele.',
  ], rep: 'Finge que acabaste de receber a notícia: leva as mãos à cara, dá três gritinhos, desmaia em câmara lenta e acorda a dizer: «Já sou rico/a! Alguém me traz um café… e um iate?»' },
  { id: 82, cat: 5, tipo: 'escolha', texto: 'Se pudesses jantar com qualquer pessoa do mundo, quem escolhias?', opcoes: [
    'A minha avó — Para lhe perguntar se a receita das rabanadas era mesmo «a olho», porque nunca me fica igual!',
    'O Pai Natal — Para perceber como entra em todas as casas sem engordar com tanta rabanada e bolachas.',
    'Um grande futebolista — Só para lhe perguntar como é que se mantém em forma durante o Natal.',
    'Um chef famoso — E pedia-lhe que fosse ele a lavar a loiça no fim.',
    'O meu eu de há dez anos — Para lhe dar uns conselhos… e pedir-lhe desculpa por algumas fotografias.',
    'Alguém desta mesa — Mas só se for essa pessoa a pagar.',
  ], rep: 'Finge que estás à mesa com a pessoa escolhida: faz um brinde dramático, levanta o copo, diz um discurso com voz de gala e, no fim, deixa cair o guardanapo e vai buscá-lo debaixo da mesa com ar de quem ensaiou a cena.' },
  { id: 83, cat: 5, tipo: 'escolha', texto: 'Se tivesses de viver uma semana sem telemóvel, o que te faria mais falta?', opcoes: [
    'O GPS — Ia passar a semana a dizer «é já ali» e a acabar noutro concelho.',
    'A câmara — Como é que provo que o bolo-rei estava perfeito sem quarenta fotografias?',
    'Os grupos de mensagens — Ia perder as 87 notificações sobre quem leva o bacalhau à consoada.',
    'O alarme — Acordava à hora que o sol quisesse e chegava ao trabalho com ar de quem acabou de aterrar.',
    'A calculadora — Para dividir a conta do jantar. De cabeça, iam todos pagar a mais!',
    'Nada! — Finalmente paz… durante umas duas horas.',
  ], rep: 'Finge que estás em abstinência de telemóvel: apalpa os bolsos em pânico, olha para a palma da mão como se fosse um ecrã, faz scroll no ar com o dedo e, no fim, suspira: «Alguém me empresta um pombo-correio?»' },
  { id: 84, cat: 5, tipo: 'escolha', texto: 'Se fosses presidente durante um dia, qual seria a primeira regra que criavas?', opcoes: [
    'Proibido ficar triste! — Quem aparecer com cara de segunda-feira recebe logo um abraço e um pastel de nata.',
    'Adultos a pensar como crianças — Quem disser «ai, as minhas costas» perde direito a sobremesa.',
    'Proibido dizer «é já ali» — Todos os caminhos passam a ter placas com o tempo real.',
    'Segunda-feira passa a «domingo, parte dois» — Quem protestar fica em casa a descansar.',
    'Dia Nacional do Sofá — Quem for apanhado a trabalhar paga multa: uma rabanada e um cobertor.',
    'Sesta obrigatória — Das 14h às 16h, para todos. Até para os ministros.',
    'Fim de semana de três dias — E o terceiro é obrigatório passar de pijama.',
    'Sobremesa antes da sopa — A vida é curta e o decreto é para cumprir.',
    'Telemóveis proibidos à mesa — Exceto para fotografar a sobremesa, claro.',
    'Feriado no dia de anos de cada um — Cada pessoa tem o seu feriado nacional privado.',
  ], rep: 'Finge que tomas posse como presidente: sobe a uma cadeira (com cuidado!), põe uma coroa imaginária, levanta o braço e declara com voz solene: «Em nome do povo, das sestas e das sobremesas, decreto que hoje é dia de festa!» Depois assina o decreto no ar e faz uma vénia.' },
  { id: 85, cat: 5, tipo: 'escolha', texto: 'Se pudesses mudar de profissão durante uma semana, o que gostavas de experimentar?', opcoes: [
    'Elfo maroto — Escondia-me atrás dos monumentos e fazia cara de inocente quando alguém dissesse «foi o elfo!».',
    'Testador/a de sofás — Oito horas por dia deitado/a e ainda me pagavam para dar a minha opinião.',
    'Jardineiro/a — Passava o dia ao ar livre a dizer às plantas que estão lindas. Nunca respondem, mas também nunca discordam.',
    'Meteorologista — Se a previsão falhasse, a culpa era das nuvens, nunca minha.',
    'Encantador/a de pombos — Treinava-os para levarem as mensagens do grupo da família.',
    'DJ de casamentos — Só passava músicas dos anos 80 e ninguém se podia queixar.',
    'Provador/a de rabanadas — Alguém tem de fazer o trabalho difícil.',
    'Pai Natal — Trabalhava uma noite e descansava o resto do ano.',
  ], rep: 'Finge que é o primeiro dia na tua nova profissão: cumprimenta o «chefe» com um aperto de mão exagerado, explica com toda a seriedade o que vais fazer, faz uma demonstração desastrada e termina com uma vénia: «Contratado/a? Começo amanhã… depois do almoço!»' },
  { id: 86, cat: 5, tipo: 'escolha', texto: 'Se tivesses de escolher a banda sonora da tua vida, qual seria?', opcoes: [
    '«Vai ficar tudo bem» — Até ao despertador de segunda-feira. Depois passa a música de suspense.',
    'Uma música de Natal em loop — O ano inteiro. Os vizinhos que se aguentem.',
    'Genérico de filme de aventura — Até ir ao supermercado parece uma missão épica.',
    'Música alegre de verão — Para disfarçar que estou sempre atrasado/a. Quem chega a dançar, chega bem.',
    'Música de elevador — Calma, repetitiva e ninguém repara em mim.',
    'Fado — Com muito sentimento, sobretudo quando acaba o bolo-rei.',
  ]},
  { id: 87, cat: 5, tipo: 'escolha', texto: 'Se pudesses viajar no tempo, preferias visitar o passado ou o futuro?', opcoes: [
    'Passado! — Ia ao dia em que inventaram a semana de cinco dias de trabalho e sugeria quatro, com um bolo na mão.',
    'Futuro! — Para ver se já inventaram a segunda-feira livre e a rabanada que não engorda.',
    'Anos 80! — Dançava de calças de cintura subida e dizia a todos: «Isto ainda vai voltar!»',
    'Futuro! — Só para saber se o grupo da família ainda discute quem leva o bacalhau.',
    'Passado! — Para voltar a provar o almoço de domingo em casa dos avós.',
    'Nenhum! — Já me custa chegar a horas ao presente.',
  ]},
  { id: 88, cat: 5, tipo: 'escolha', texto: 'Se tivesses um restaurante, que nome lhe davas?', opcoes: [
    'Já Ali — O restaurante mais fácil de encontrar do país. Fica sempre a «dois minutinhos».',
    'A Dieta Começa Segunda — Lotação esgotada todos os dias, menos às segundas-feiras.',
    'Só Mais Um Bocadinho — O prato vem sempre com dose dupla.',
    'Tudo ao Molho — Aqui ninguém se queixa, porque o molho resolve tudo.',
    'Come e Cala — O menu é tão bom que a conversa acaba ao primeiro prato.',
    'Barriga Cheia, Coração Contente — Lema oficial da casa, em letras gordas na porta.',
  ]},
  { id: 89, cat: 5, tipo: 'escolha', texto: 'Se pudesses ter um superpoder, qual escolhias?', opcoes: [
    'Parar o tempo — Chegava atrasado/a, parava o relógio e ainda tomava um café com rabanada.',
    'Teletransporte — Acordava às 8h59 e chegava às 9h00. Fama de pontual garantida.',
    'Ler mentes — Para descobrir o que querem dizer com «temos de combinar qualquer coisa».',
    'Superforça — Para fechar a mala sem me sentar em cima dela.',
    'Multiplicar-me — Uma de mim trabalhava, outra dormia e a terceira ia ao jantar de Natal.',
    'Invisibilidade — Só na hora de lavar a loiça.',
  ]},
  { id: 90, cat: 5, tipo: 'escolha', texto: 'Se participasses num concurso de televisão, qual seria o teu talento?', opcoes: [
    'Adormecer em qualquer lado — Em menos de dois minutos. O prémio era uma almofada e uma rabanada.',
    'Fazer a mala em dois minutos — Com metade do guarda-roupa. O fecho é que não colaborava.',
    'Meter a família toda no carro — Sete pessoas, três tabuleiros de rabanadas, um bacalhau… e o tio que «não ocupa nada».',
    'Adivinhar preços no supermercado — Anos de treino a comprar coisas fora da lista.',
    'Imitar toda a gente da mesa — Incluindo quem está a ler isto agora.',
    'Comer sobremesa sem fome — Talento natural, nunca precisei de treinar.',
  ]},
  { id: 91, cat: 5, tipo: 'escolha', texto: 'Se pudesses trocar de vida com alguém desta mesa durante 24 horas, o que farias primeiro?', opcoes: [
    'Ia ver o saldo bancário! — Para perceber se tinha trocado para melhor ou se pedia a devolução.',
    'Ia espreitar o telemóvel! — Há segredos que merecem uma investigação aprofundada!',
    'Não fazia nada! — Finalmente alguém levava com as minhas responsabilidades!',
    'Fazia uma grande asneira! — No dia seguinte, quem dava explicações não era eu!',
    'Faltava ao trabalho! — Afinal, a falta ia parar à ficha da outra pessoa… e eu ficava no sofá!',
    'Imitava essa pessoa à frente de todos! — Só para ver quanto tempo demoravam a perceber.',
    'Comia tudo o que me apetecesse! — As calorias iam para a conta da outra pessoa.',
    'Ia ao cabeleireiro! — E experimentava aquele corte que nunca tive coragem de fazer.',
    'Dormia o dia inteiro! — Quem acordava cansado/a no dia seguinte não era eu.',
    'Mandava mensagens a toda a gente! — A dizer «adoro-te». Só para ver as reações.',
    'Arrumava-lhe a casa toda! — Mudava tudo de sítio e ficava a ver a confusão no dia seguinte.',
  ]},
  { id: 92, cat: 5, tipo: 'desafio', texto: 'Faz uma declaração de amor a um objeto que esteja na sala!', exemplos: [
    'Ó meu sofá, meu porto de abrigo! És o único que me recebe de braços abertos às seis da tarde e guardas as migalhas das minhas rabanadas como segredos de Estado.',
    'Comando da televisão, és a única coisa neste mundo que me obedece. Quando desapareces, o meu coração para!',
    'Mesa, tu aguentas tudo: pratos, cotovelos, telemóveis e prendas por embrulhar. És o verdadeiro pilar desta família!',
  ], rep: 'Ajoelha-te diante do objeto, mão no peito, voz de telenovela: «Eu sempre soube que éramos feitos um para o outro!» Abraça-o, suspira e, se alguém se rir, diz ofendido/a: «Respeitem, isto é amor verdadeiro!»' },
  { id: 93, cat: 5, tipo: 'escolha', texto: 'Se a tua vida fosse um filme, qual seria o título?', opcoes: [
    'Missão Impossível — Levantar-me da cama à segunda-feira já merece uma sequela!',
    'Sozinho em Casa — Finalmente paz, sossego e ninguém a perguntar o que há para jantar!',
    'Velocidade Furiosa — Principalmente quando percebo que estou atrasado/a e ainda de pijama!',
    'A Bela e o Monstro — Bela de manhã… depois de falarem comigo, aparece o monstro!',
    'À Procura do Tempo Perdido — Passo metade da vida à procura das chaves, do telemóvel e dos óculos!',
    'O Rei Leão — Nasci para mandar, mas em casa ninguém respeita a minha autoridade!',
  ]},
  { id: 94, cat: 5, tipo: 'desafio', texto: 'Apresenta-te como se fosses uma estrela mundial!', exemplos: [
    '«Senhoras e senhores, elfos e Pais Natais! Diretamente do Universo, a única, a inimitável pessoa que diz «é já ali» com total convicção… EU! Vencedor/a do prémio Melhor Mala com Metade do Guarda-Roupa e Campeão/ã Olímpico/a de Adormecer no Sofá!»',
  ]},
  { id: 95, cat: 5, tipo: 'desafio', texto: 'Inventa três desculpas engraçadas para não ires trabalhar amanhã!', exemplos: [
    '«Fiquei preso/a no sofá. Os bombeiros dizem que é um caso grave de amor e que só me libertam na segunda-feira.»',
    '«Acordei com tanta energia que decidi não a desperdiçar no escritório. Vou guardá-la para o fim de semana.»',
    '«O meu gato sentou-se no teclado e marcou-me férias no sistema. Quem sou eu para o contrariar?»',
    '«Fui atacado/a pelo edredão. Até agora, está a ganhar.»',
    '«O GPS disse «é já ali» e ainda estou a caminho… desde ontem.»',
    '«Comi rabanadas a mais e receitaram-me repouso absoluto até ao Ano Novo.»',
    '«Acordei com a voz do Pai Natal e não quero assustar os colegas.»',
    '«O horóscopo diz que hoje não devo tomar decisões importantes… como sair da cama.»',
    '«Fiquei preso/a no elevador do sonho que estava a ter. Só saio quando acabar.»',
  ], rep: 'Liga a um «chefe imaginário» com voz fraquinha: tosse duas vezes, suspira e diz «Chefe, não me sinto bem… acho que apanhei uma doença rara: segunda-feirite aguda.» Depois afasta o telemóvel, dá um salto de alegria e sussurra: «Resultou! Alguém me passa o cobertor?»' },
  { id: 96, cat: 5, tipo: 'desafio', alvo: true, texto: 'Descreve {alvo} usando apenas três palavras simpáticas!', exemplos: [
    'Levanta-te e apresenta a pessoa como uma celebridade: «Senhoras e senhores, com vocês… [nome]: simpática, brilhante e engraçada!» Faz uma vénia e diz: «Podem aplaudir, mas sem derrubar a mesa!»',
  ]},
  { id: 97, cat: 5, tipo: 'desafio', texto: 'Convence o grupo de que és a pessoa mais indicada para ganhar um milhão de euros!', exemplos: [
    'Começa assim: «Meus caros amigos, ninguém neste grupo merece mais um milhão do que eu, e vou provar com três argumentos irrefutáveis!» Por exemplo: sou a única pessoa que sabe poupar; vou pagar o jantar de Natal a toda a gente; e vou investir tudo numa causa nobre: a segunda-feira livre.',
    '«Sou a única pessoa aqui que ainda não perdeu o comando da televisão este ano. Isto é que é responsabilidade!»',
    '«Prometo comprar rabanadas para toda a gente, todos os dias, até ao Natal de 2050!»',
    '«Com um milhão, nunca mais chegava atrasado/a: comprava um helicóptero… e um piloto que me acordasse.»',
    '«Já tenho muita experiência com dinheiro: todos os meses vejo-o a desaparecer da minha conta. Sei exatamente o que não fazer!»',
    '«Se eu ganhar, vocês ganham: o próximo jantar de Natal é num cruzeiro, com sobremesas ilimitadas!»',
    'Faz voz de político em campanha: aperta mãos imaginárias, beija um bebé imaginário e termina com «Votem em mim, votem no milhão!»',
  ]},
  { id: 98, cat: 5, tipo: 'desafio', alvo: true, texto: 'Faz uma pergunta a {alvo} que o/a faça rir!', exemplos: [
    'Se o teu frigorífico pudesse falar, o que diria quando o abres pela quinta vez em dez minutos?',
    'Quando dizes «estou a chegar», já saíste de casa ou ainda estás a escolher as meias?',
    'Se o teu GPS fosse sincero, quantos cruzamentos aguentava antes de dizer «olha, conduz tu, que sabes tudo»?',
    'Se o teu sofá pudesse falar, quanta informação comprometedora teria sobre as tuas sestas?',
    'Qual foi a compra mais inútil que já fizeste e que ainda hoje defendes como se estivesses em tribunal?',
    'Se recebesses um euro por cada vez que entras numa divisão e te esqueces do que ias fazer, já tinhas dinheiro para outra casa?',
    'Se a tua vida tivesse um narrador, em que momento de hoje teria dito «e foi aqui que tudo começou a correr mal»?',
    'Quando falas sozinho/a, estás a ensaiar uma discussão ou já vais na parte em que ganhas?',
  ]},
  { id: 99, cat: 5, tipo: 'desafio', texto: 'Conta uma história de 20 segundos que comece com «Nunca pensei que isto me fosse acontecer…»', exemplos: [
    'Pode ser verdade ou inventada — o grupo nunca vai saber! 😏',
  ]},
  { id: 100, cat: 5, tipo: 'premio', texto: 'Se tivesses de dar um prémio a alguém desta sala, que prémio seria? Escreve o nome do prémio e todos votam em quem o merece!' },
  // ===================================================================
  // TEMA: ESCRITÓRIO E COLEGAS  (tema: 'escritorio')
  // ===================================================================
  { id: 101, cat: 2, tema: 'escritorio', tipo: 'escolha', texto: 'O que fazes quando a reunião podia ter sido um email?', opcoes: [
    'Faço cara de interessado/a — Enquanto planeio mentalmente o jantar.',
    'Tomo notas muito sérias — São desenhos de bonecos, mas com ar profissional.',
    'Desligo a câmara — E tenho uma reunião muito produtiva com o sofá.',
    'Faço uma pergunta — Só para mostrar que estou acordado/a. A reunião dura mais meia hora.',
    'Digo «concordo com o que foi dito» — Sem fazer ideia do que foi dito.',
    'Proponho outra reunião — Para discutir porque é que esta não foi um email.',
  ]},
  { id: 102, cat: 2, tema: 'escritorio', tipo: 'escolha', texto: 'Quantos separadores tens abertos no computador neste momento?', opcoes: [
    'Dois ou três — Sou uma pessoa organizada. (Acabei de fechar quarenta.)',
    'Uns 47 — Cada um é uma tarefa que vou fazer «já a seguir».',
    'Não sei — O computador faz um barulho estranho quando os tento contar.',
    'Só um — E é o da ementa do almoço.',
    'Tantos que os ícones desapareceram — Navego por instinto.',
    'Os mesmos desde 2022 — Têm valor sentimental.',
  ]},
  { id: 103, cat: 1, tema: 'escritorio', tipo: 'escolha', texto: 'Que tipo de colega és na hora do café?', opcoes: [
    'O/a pontual — Às 10h30 em ponto, aconteça o que acontecer.',
    'O/a que traz bolos — E por isso toda a gente me adora às sextas-feiras.',
    'O/a das notícias — Sei tudo o que se passa no edifício antes de acontecer.',
    'O/a que «só vai buscar um café» — E volta quarenta minutos depois.',
    'O/a que fala com a máquina — Ela só funciona quando lhe peço com carinho.',
    'O/a que nem bebe café — Vou só pela conversa. E pelos bolos.',
  ]},
  { id: 104, cat: 2, tema: 'escritorio', tipo: 'escolha', texto: 'Qual é a frase de email que mais usas?', opcoes: [
    '«Conforme falado…» — Mesmo quando nunca falámos.',
    '«Segue em anexo» — E o anexo não segue. Nunca segue.',
    '«Peço desculpa pela demora» — Três semanas depois.',
    '«Fico a aguardar» — Tradução: a bola agora está do teu lado.',
    '«Obrigado/a pela partilha» — Não li, mas agradeço.',
    '«Com os melhores cumprimentos» — Que, conforme o dia, podem não ser os melhores.',
  ]},
  { id: 105, cat: 1, tema: 'escritorio', tipo: 'escolha', texto: 'Como é a tua secretária?', opcoes: [
    'Impecável — Até o agrafador está alinhado com o teclado.',
    'Caos organizado — Ninguém percebe, mas eu sei onde está tudo.',
    'Uma segunda casa — Plantas, fotografias, manta e uma caneca para cada estado de espírito.',
    'Um armazém de canecas — Algumas já ganharam vida própria.',
    'Uma papelaria — Post-its de sete cores e canetas que não empresto a ninguém.',
    'Um sítio arqueológico — Há papéis de 2019 que «ainda vão ser precisos».',
  ]},
  { id: 106, cat: 2, tema: 'escritorio', tipo: 'escolha', texto: 'O que fazes quando o chefe pergunta «tens um minutinho?»', opcoes: [
    'Entro em pânico — Revejo mentalmente todos os emails do último ano.',
    'Digo que sim — E cancelo a tarde toda, porque nunca é um minutinho.',
    'Finjo que estou ao telefone — Com o telemóvel desligado.',
    'Levo um bloco de notas — Para parecer preparado/a para o que der e vier.',
    'Respondo «para si tenho dois» — E ganho logo pontos de simpatia.',
    'Pergunto «é bom ou é mau?» — Prefiro saber antes de me sentar.',
  ], rep: 'Representa a cena: um chefe imaginário pergunta «tens um minutinho?». Levanta-te devagar, ajeita a roupa, respira fundo três vezes e caminha até ao gabinete como quem vai para uma grande aventura… e no fim diz, aliviado/a: «Ah, era só para saber se havia café!»' },
  { id: 107, cat: 1, tema: 'escritorio', tipo: 'escolha', texto: 'Que superpoder gostavas de ter no trabalho?', opcoes: [
    'Pôr a impressora a funcionar à primeira — O mais raro de todos os poderes.',
    'Teletransporte — Chegava a horas, mesmo saindo de casa às 9h00.',
    'Responder a emails com o pensamento — Caixa de entrada vazia, todos os dias.',
    'Ficar invisível — Sobretudo quando se distribuem tarefas novas.',
    'Parar o tempo — Para uma sesta de vinte minutos às três da tarde.',
    'Lembrar-me de todos os nomes — Até o do colega que me cumprimenta todos os dias há cinco anos.',
  ]},
  { id: 108, cat: 2, tema: 'escritorio', tipo: 'escolha', texto: 'Qual é o teu momento preferido do dia de trabalho?', opcoes: [
    'A hora de almoço — O resto do dia é só o caminho até lá.',
    'Sexta-feira às 17h00 — Não é um momento, é um estado de espírito.',
    'O primeiro café — Antes dele, não existo.',
    'Quando alguém traz bolos — Momento oficial de confraternização.',
    'Quando cancelam uma reunião — Sinto uma alegria que nem no Natal.',
    'Quando desligo o computador — E ele não pede para instalar atualizações.',
  ]},
  { id: 109, cat: 1, tema: 'escritorio', tipo: 'escolha', texto: 'Se o teu trabalho fosse um filme, qual seria o título?', opcoes: [
    'Missão Impossível — Cumprir o prazo que era para ontem.',
    'À Procura da Felicidade — Também conhecida por sexta-feira.',
    'Velocidade Furiosa — Os últimos cinco minutos antes de uma entrega.',
    'O Senhor dos Anéis — Uma longa jornada à procura do agrafador.',
    'Sozinho em Casa — Dia de teletrabalho, com o frigorífico ali ao lado.',
    'Regresso ao Futuro — Volto de férias e tenho 300 emails à minha espera.',
  ]},
  { id: 110, cat: 2, tema: 'escritorio', tipo: 'escolha', texto: 'Como reages quando a internet do escritório vai abaixo?', opcoes: [
    'Desligo e volto a ligar o router — Sou o/a informático/a não oficial.',
    'Aproveito para arrumar a secretária — Mentira, vou à máquina do café.',
    'Converso com os colegas — Afinal, o da secretária ao lado até tem graça.',
    'Entro em modo sobrevivência — Os dados do telemóvel são o último recurso da humanidade.',
    'Fico a olhar para o ecrã — À espera que volte por magia.',
    'Declaro o fim do dia — Sem internet não há trabalho. São as regras.',
  ]},
  { id: 111, cat: 3, tema: 'escritorio', tipo: 'simnao', texto: 'Já fingiste estar numa chamada para fugir a uma conversa no corredor?' },
  { id: 112, cat: 3, tema: 'escritorio', tipo: 'simnao', texto: 'Já respondeste «obrigado/a» a um email sem o ler até ao fim?' },
  { id: 113, cat: 3, tema: 'escritorio', tipo: 'simnao', texto: 'Já levaste para casa uma caneta do trabalho… e nunca mais a devolveste?' },
  { id: 114, cat: 3, tema: 'escritorio', tipo: 'simnao', texto: 'Já disseste «estou com problemas de ligação» numa videochamada só para sair mais cedo?' },
  { id: 115, cat: 4, tema: 'escritorio', tipo: 'votacao', texto: 'Quem é mais provável chegar à reunião com o café… mas sem o computador?' },
  { id: 116, cat: 4, tema: 'escritorio', tipo: 'votacao', texto: 'Quem é mais provável responder a um email às onze da noite?' },
  { id: 117, cat: 4, tema: 'escritorio', tipo: 'votacao', texto: 'Quem é mais provável saber o que há para o almoço logo às nove da manhã?' },
  { id: 118, cat: 4, tema: 'escritorio', tipo: 'votacao', texto: 'Quem é mais provável sobreviver uma semana sem a máquina do café?' },
  { id: 119, cat: 5, tema: 'escritorio', tipo: 'desafio', texto: 'Apresenta o teu trabalho como se fosse um anúncio de televisão!', exemplos: [
    '«Cansado/a de emails sem resposta? Experimente EU! Respondo em 24 horas… úteis. Ligue já!»',
    'Usa voz de vendedor/a de televenda, aponta para um produto imaginário e termina com: «E se ligar nos próximos cinco minutos, ainda leva um agrafador de oferta!»',
  ]},
  { id: 120, cat: 5, tema: 'escritorio', tipo: 'desafio', texto: 'Faz o discurso de agradecimento do prémio «Colega do Ano»!', exemplos: [
    'Agradece à máquina do café, ao teu teclado e à cadeira que te aguenta há anos. Emociona-te um bocadinho e termina com: «Este prémio é para todos os que já ficaram presos no elevador!»',
    'Começa com «Eu não estava nada à espera…» e tira do bolso um discurso de três páginas.',
  ]},
  // ===================================================================
  // TEMA: DESPORTO  (tema: 'desporto')
  // ===================================================================
  { id: 121, cat: 1, tema: 'desporto', tipo: 'escolha', texto: 'Que tipo de desportista és?', opcoes: [
    'Atleta de sofá — Treino todos os dias o polegar no comando.',
    'Ginásio em janeiro — Inscrevo-me com entusiasmo e desapareço em fevereiro.',
    'Corredor/a de domingo — Corro ao domingo e queixo-me até quinta.',
    'Profissional do aquecimento — Faço alongamentos durante quarenta minutos e o treino dura dez.',
    'Desportista de equipamento — Tenho a roupa toda a condizer. O treino é outra história.',
    'Competitivo/a até no dominó — Para mim, desporto é tudo o que tenha um vencedor.',
  ]},
  { id: 122, cat: 2, tema: 'desporto', tipo: 'escolha', texto: 'O que fazes quando a tua equipa perde?', opcoes: [
    'Culpo o árbitro — Mesmo quando não houve árbitro.',
    'Desligo a televisão — E finjo que o jogo nunca existiu.',
    'Não falo com ninguém até segunda — O luto é sagrado.',
    'Digo «para o ano é que é» — Há trinta anos seguidos.',
    'Viro treinador/a de bancada — Eu teria feito tudo diferente. E melhor.',
    'Nem reparo — Só vejo pelo convívio e pelos petiscos.',
  ]},
  { id: 123, cat: 2, tema: 'desporto', tipo: 'escolha', texto: 'Qual é a tua desculpa preferida para não ires ao ginásio?', opcoes: [
    'Está a chover — Mesmo sendo o ginásio coberto.',
    'Comi há pouco — Tenho de esperar pela digestão. Uns três dias.',
    'A roupa não está lavada — A minha roupa de desporto anda muito ocupada.',
    'Amanhã vou com mais força — O «amanhã» já dura há meses.',
    'Doem-me as pernas — Do treino de há duas semanas.',
    'Hoje é dia de descanso — Ontem também foi. É uma estratégia.',
  ]},
  { id: 124, cat: 1, tema: 'desporto', tipo: 'escolha', texto: 'Se fosses um desporto, qual serias?', opcoes: [
    'Xadrez — Penso muito antes de cada jogada. Às vezes demais.',
    'Maratona — Lento/a, mas chego sempre. Um bocadinho depois dos outros.',
    'Surf — Passo muito tempo à espera da onda certa.',
    'Curling — Ninguém percebe bem o que faço, mas faço-o com muita dedicação.',
    'Paraquedismo — Atiro-me de cabeça e logo se vê.',
    'Sueca — É um desporto, sim senhor. E eu sou campeão/ã.',
  ]},
  { id: 125, cat: 2, tema: 'desporto', tipo: 'escolha', texto: 'Como vês um jogo importante?', opcoes: [
    'Aos gritos — Os vizinhos sabem o resultado antes de mim.',
    'De pé — Se me sento, a minha equipa sofre golo.',
    'Com amuletos — Camisola da sorte, meias da sorte e sempre o mesmo lugar no sofá.',
    'A espreitar por entre os dedos — Não aguento os penáltis.',
    'A comentar tudo — Sei mais do que o treinador e o comentador juntos.',
    'A dormir — Acordo no intervalo e pergunto «quem está a ganhar?».',
  ], rep: 'Representa os últimos minutos de um jogo decisivo: sentado/a no sofá, aflito/a, a roer as unhas e a falar com a televisão… e, de repente, celebra um golo com uma corrida à volta da mesa!' },
  { id: 126, cat: 2, tema: 'desporto', tipo: 'escolha', texto: 'Qual é a tua relação com a corrida?', opcoes: [
    'Só corro atrás do autocarro — E mesmo assim perco-o.',
    'Corro todas as manhãs — Na minha cabeça, antes de desligar o despertador.',
    'Tenho uma aplicação que conta tudo — Passos, quilómetros e desculpas.',
    'Faço meias-maratonas — Corro a primeira metade e caminho a segunda.',
    'Corro com música épica — Sinto-me num filme, mesmo a seis quilómetros por hora.',
    'Só corro se houver bolo no fim — A motivação é tudo.',
  ]},
  { id: 127, cat: 1, tema: 'desporto', tipo: 'escolha', texto: 'Qual é o teu estilo no ginásio?', opcoes: [
    'O/a das selfies — Treino dez minutos e fotografo trinta.',
    'O/a dos gemidos — Toda a gente sabe quando estou a levantar pesos.',
    'O/a da conversa — Vou ao ginásio pela vida social.',
    'O/a da passadeira — Caminho devagarinho enquanto vejo uma série no telemóvel.',
    'O/a perdido/a — Ainda não percebi para que serve metade das máquinas.',
    'O/a da garrafa gigante — Dois litros de água e muitas idas à casa de banho.',
  ]},
  { id: 128, cat: 2, tema: 'desporto', tipo: 'escolha', texto: 'Num jogo de futebol entre amigos, qual é o teu papel?', opcoes: [
    'Guarda-redes — Ninguém quer ir à baliza e eu fico lá por pena.',
    'Ponta de lança — Não corro, mas estou sempre no sítio certo. Às vezes.',
    'Árbitro/a — Não jogo, mas mando em toda a gente.',
    'Fotógrafo/a — Alguém tem de registar o momento para as redes sociais.',
    'Lesionado/a de serviço — Torço o pé aos cinco minutos e passo o resto a comentar.',
    'O/a que leva o lanche — O verdadeiro herói do intervalo.',
  ]},
  { id: 129, cat: 1, tema: 'desporto', tipo: 'escolha', texto: 'Que medalha ganhavas nos Jogos Olímpicos do dia a dia?', opcoes: [
    'Ouro em sestas — Adormeço em qualquer lado em menos de dois minutos.',
    'Prata em procurar as chaves — Às vezes estão no meu bolso.',
    'Ouro em subir as compras — Tudo numa só viagem, nem que me custe a vida.',
    'Bronze em chegar a horas — Pelo menos subi ao pódio.',
    'Ouro em comer pipocas no cinema — Acabam antes dos anúncios.',
    'Recorde mundial em «só mais cinco minutos» — Imbatível há anos.',
  ]},
  { id: 130, cat: 2, tema: 'desporto', tipo: 'escolha', texto: 'Como é a tua roupa de desporto?', opcoes: [
    'Equipamento profissional — Pareço um/a atleta olímpico/a. Não sou.',
    'A t-shirt de uma corrida de 2010 — Tem buracos, mas tem história.',
    'Fato de treino de domingo — Uso-o para tudo, menos para fazer desporto.',
    'Tudo a condizer — Se a roupa não combina, não treino.',
    'O pijama — Para fazer exercício em casa, serve perfeitamente.',
    'Ainda não tenho — Ando a pesquisar há três anos.',
  ]},
  { id: 131, cat: 3, tema: 'desporto', tipo: 'simnao', texto: 'Já compraste roupa de desporto e nunca a usaste para fazer desporto?' },
  { id: 132, cat: 3, tema: 'desporto', tipo: 'simnao', texto: 'Já fingiste uma lesão para sair de um jogo que estavas a perder?' },
  { id: 133, cat: 3, tema: 'desporto', tipo: 'simnao', texto: 'Já te inscreveste num ginásio e foste menos de cinco vezes?' },
  { id: 134, cat: 3, tema: 'desporto', tipo: 'simnao', texto: 'Já gritaste com a televisão durante um jogo como se te pudessem ouvir?' },
  { id: 135, cat: 4, tema: 'desporto', tipo: 'votacao', texto: 'Quem é mais provável correr uma maratona… se no fim houver um buffet?' },
  { id: 136, cat: 4, tema: 'desporto', tipo: 'votacao', texto: 'Quem é mais provável aquecer durante meia hora e desistir ao fim de cinco minutos?' },
  { id: 137, cat: 4, tema: 'desporto', tipo: 'votacao', texto: 'Quem é mais provável ganhar uma discussão sobre futebol sem ter visto o jogo?' },
  { id: 138, cat: 4, tema: 'desporto', tipo: 'votacao', texto: 'Quem é mais provável fazer exercício só para publicar a fotografia?' },
  { id: 139, cat: 5, tema: 'desporto', tipo: 'desafio', texto: 'Relata os teus últimos cinco minutos como se fosse um relato de futebol!', exemplos: [
    '«E pega no garfo… avança pela mesa… finta o arroz… e REMATA para o bacalhau! GOOOOLO!»',
    'Usa voz de relator, acelera nos momentos emocionantes e termina com um «Goloooo!» bem comprido.',
  ]},
  { id: 140, cat: 5, tema: 'desporto', tipo: 'desafio', texto: 'Faz uma demonstração de um desporto inventado por ti!', exemplos: [
    'Mergulho no sofá: salto de costas com pontuação artística.',
    'Lançamento do comando da televisão: ganha quem o atira mais perto do sofá sem partir nada.',
    'Corrida de cadeiras de escritório, com comentários em direto.',
  ]},

  // ===================================================================
  // TEMA: HOBBIES  (tema: 'hobbies')
  // ===================================================================
  { id: 141, cat: 1, tema: 'hobbies', tipo: 'escolha', texto: 'Qual é o teu hobby secreto?', opcoes: [
    'Ver vídeos de pessoas a limpar coisas — Relaxa-me mais do que umas férias.',
    'Cantar no carro — Com coreografia e tudo, nos semáforos.',
    'Comprar plantas — E falar com elas. Algumas até sobrevivem.',
    'Fazer listas — Tenho uma lista das minhas listas.',
    'Espreitar casas à venda — Sem intenção nenhuma de comprar.',
    'Começar hobbies novos — E abandoná-los ao fim de duas semanas.',
  ]},
  { id: 142, cat: 2, tema: 'hobbies', tipo: 'escolha', texto: 'Quantos hobbies já começaste e abandonaste?', opcoes: [
    'Nenhum — Sou fiel ao sofá desde sempre.',
    'Uns três — Tricô, guitarra e aquela fase do pão caseiro.',
    'Perdi a conta — Tenho um armário cheio de material para o provar.',
    'Um por mês — E cada um é a minha nova paixão.',
    'Não abandonei, estão em pausa — Uma pausa de cinco anos.',
    'Só um — O ginásio. Várias vezes.',
  ]},
  { id: 143, cat: 2, tema: 'hobbies', tipo: 'escolha', texto: 'Se tivesses uma tarde inteira livre, o que fazias?', opcoes: [
    'Uma maratona de séries — Com mantinha e lanche planeado.',
    'Arrumava a casa — Mentira. Pensava em arrumar a casa.',
    'Ia passear sem destino — E acabava numa pastelaria.',
    'Lia um livro — Três páginas e uma sesta.',
    'Experimentava uma receita nova — E encomendava pizza quando corresse mal.',
    'Tudo e nada — Andar no telemóvel conta como hobby?',
  ]},
  { id: 144, cat: 1, tema: 'hobbies', tipo: 'escolha', texto: 'Que tipo de leitor/a és?', opcoes: [
    'Devorador/a — Leio um livro por semana e sonho com as personagens.',
    'Colecionador/a — Compro livros mais depressa do que os leio.',
    'Leitor/a de férias — Um livro por ano, na praia. Sempre o mesmo.',
    'Leitor/a de contracapas — Já sei como acabam todos.',
    'Leitor/a de cabeceira — Duas páginas e adormeço com o livro na cara.',
    'Prefiro esperar pelo filme — É mais rápido e tem pipocas.',
  ]},
  { id: 145, cat: 2, tema: 'hobbies', tipo: 'escolha', texto: 'Como és na cozinha?', opcoes: [
    'Chef de televisão — Faço pratos lindos e loiça para a semana inteira.',
    'Especialista em massa — Com tudo o que houver no frigorífico.',
    'Cozinheiro/a de vídeos — Paro o vídeo quarenta vezes por receita.',
    'Mestre do micro-ondas — Aqueço como ninguém.',
    'Inventor/a — Nunca sigo a receita e, às vezes, até resulta.',
    'Provador/a oficial — A minha especialidade é comer o que os outros fazem.',
  ], rep: 'Representa um programa de culinária: apresenta o prato com voz de chef famoso/a, explica os ingredientes com muito drama, prova, faz uma careta e anuncia sorridente: «Bom… hoje encomendamos pizza!»' },
  { id: 146, cat: 2, tema: 'hobbies', tipo: 'escolha', texto: 'Qual é a tua relação com as plantas?', opcoes: [
    'Tenho mãos verdes — As minhas plantas são mais felizes do que eu.',
    'Assassino/a involuntário/a — Até os catos desistem comigo.',
    'Falo com elas todos os dias — E conto-lhes os meus problemas.',
    'Só tenho plantas de plástico — Nunca morreu nenhuma. Sucesso total.',
    'Rego quando me lembro — Ou seja, quando já estão amarelas.',
    'Dou-lhes nomes — A Rosinha, o Manel e a Dona Fernanda.',
  ]},
  { id: 147, cat: 1, tema: 'hobbies', tipo: 'escolha', texto: 'Se pudesses aprender um hobby novo num só dia, qual escolhias?', opcoes: [
    'Tocar piano — Para impressionar toda a gente nos jantares.',
    'Dançar tango — Com rosa na boca e tudo.',
    'Fazer magia — Para fazer desaparecer a loiça.',
    'Pintar — E vender os quadros por uma fortuna.',
    'Falar cinco línguas — Para pedir um café em qualquer parte do mundo.',
    'Fazer malabarismo — Treino já tenho: faço-o com o horário todos os dias.',
  ]},
  { id: 148, cat: 2, tema: 'hobbies', tipo: 'escolha', texto: 'Que tipo de fotógrafo/a és?', opcoes: [
    'O/a do pôr do sol — Tenho três mil fotografias de pores do sol iguais.',
    'O/a da comida — Ninguém come antes da fotografia.',
    'O/a das selfies — Cinquenta fotos para escolher uma.',
    'O/a do animal de estimação — O meu cão tem mais fotografias do que a família toda.',
    'O/a que nunca apaga nada — O telemóvel está sempre cheio.',
    'O/a que nunca tira fotos — E depois pede a toda a gente que lhas envie.',
  ]},
  { id: 149, cat: 1, tema: 'hobbies', tipo: 'escolha', texto: 'Se o teu hobby desse um programa de televisão, como se chamava?', opcoes: [
    '«Sofá Extremo» — Provas de resistência a ver séries.',
    '«Masterchef dos Restos» — Receitas feitas com o que sobrou do jantar.',
    '«Arrumar com Esperança» — A pessoa promete arrumar. Nunca acontece.',
    '«Jardim das Saudades» — Homenagem às plantas que não sobreviveram.',
    '«Viagens de Sonho» — Sobre as viagens que planeio e nunca faço.',
    '«O Colecionador» — Tudo o que guardo porque «um dia pode dar jeito».',
  ]},
  { id: 150, cat: 2, tema: 'hobbies', tipo: 'escolha', texto: 'O que fazes num dia de chuva em casa?', opcoes: [
    'Um puzzle de mil peças — Faltam sempre três.',
    'Jogos de tabuleiro — Com as discussões de família incluídas.',
    'Organizo as fotografias — Fico a ver as de há dez anos e não organizo nada.',
    'Faço bolos — A casa cheira bem e a dieta fica para amanhã.',
    'Durmo — O som da chuva é o melhor sonífero.',
    'Planeio a semana — No papel fica perfeita.',
  ]},
  { id: 151, cat: 3, tema: 'hobbies', tipo: 'simnao', texto: 'Já compraste material para um hobby e nunca o chegaste a usar?' },
  { id: 152, cat: 3, tema: 'hobbies', tipo: 'simnao', texto: 'Já ficaste acordado/a até de madrugada por causa de um hobby?' },
  { id: 153, cat: 3, tema: 'hobbies', tipo: 'simnao', texto: 'Já fingiste perceber de vinhos numa conversa?' },
  { id: 154, cat: 3, tema: 'hobbies', tipo: 'simnao', texto: 'Já cantaste num karaoke sem saber a letra?' },
  { id: 155, cat: 4, tema: 'hobbies', tipo: 'votacao', texto: 'Quem é mais provável ter uma coleção muito estranha em casa?' },
  { id: 156, cat: 4, tema: 'hobbies', tipo: 'votacao', texto: 'Quem é mais provável ganhar um concurso de culinária… com uma receita da avó?' },
  { id: 157, cat: 4, tema: 'hobbies', tipo: 'votacao', texto: 'Quem é mais provável começar um hobby novo na segunda-feira e desistir na sexta?' },
  { id: 158, cat: 4, tema: 'hobbies', tipo: 'votacao', texto: 'Quem é mais provável passar horas num puzzle sem dar pelo tempo passar?' },
  { id: 159, cat: 5, tema: 'hobbies', tipo: 'desafio', texto: 'Ensina ao grupo o teu hobby em 30 segundos, como se fosse um tutorial na internet!', exemplos: [
    'Começa com «Olá a todos e bem-vindos ao meu canal!», explica três passos muito depressa e termina com «não se esqueçam de subscrever!».',
  ]},
  { id: 160, cat: 5, tema: 'hobbies', tipo: 'desafio', texto: 'Faz a mímica do teu hobby preferido e o grupo tem de adivinhar qual é!', exemplos: [
    'Sem palavras nem sons! Se ninguém adivinhar em 30 segundos, podes dar uma pista.',
  ]},
];

// ---------------------------------------------------------------------
//  Temas extra, na pasta temas/ (um ficheiro por grupo de temas).
//  Os números das perguntas continuam a partir do 161, pela ordem abaixo.
// ---------------------------------------------------------------------
const FICHEIROS_TEMAS = ['epocas', 'dia-a-dia', 'lazer', 'grupos'];
let proximoId = 161;
for (const f of FICHEIROS_TEMAS) {
  for (const t of require(`./temas/${f}`)) {
    const { perguntas, id, ...info } = t;
    const mistura = TEMAS.mistura; delete TEMAS.mistura;   // «Mistura» fica sempre em último
    TEMAS[id] = info; TEMAS.mistura = mistura;
    for (const q of perguntas) { if (!q) { proximoId++; continue; } P.push({ id: proximoId++, tema: id, ...q }); }
  }
}


// ------------------------------------------------------------------ 4 respostas por pergunta
// Cada pergunta de escolha múltipla mostra exatamente 4 respostas (A, B, C, D), com títulos diferentes.
// Escolhem-se as 4 melhores das que estão escritas acima: evita títulos repetidos dentro da pergunta,
// títulos já usados noutras perguntas, respostas genéricas («Depende!», «Nenhuma!»…) e respostas
// que repetem o título no texto espirituoso. As restantes ficam guardadas como reserva (em «reserva»).
// Para fixar à mão as 4 respostas de uma pergunta, ponha os índices em ESCOLHA_MANUAL (ex.: 9: [0, 1, 6, 9]).
const ESCOLHA_MANUAL = {   // n.º da pergunta → títulos das 4 respostas (pela ordem em que estão escritas)
  93: ['Sozinho em Casa', 'Velocidade Furiosa', 'A Bela e o Monstro', 'À Procura do Tempo Perdido'],
  248: ['Uma', 'Três', 'O folar inteiro', 'Depende do folar'],
  265: ['Cinquenta', 'Muitas', 'Desisto', 'Depende da luz'],
  349: ['O/a que dorme', 'O/a DJ', 'O/a que trava com o pé', 'O/a navegador/a'],
  469: ['O/a condutor/a', 'O/a dos lanches', 'O/a que pergunta «falta muito?»', 'O/a que enjoa'],
  483: ['Segundos', 'Sete dias depois', 'Respondo na minha cabeça', 'Prefiro telefonar'],
};
const tituloDe = (o) => { const i = o.indexOf(' — '); return (i < 0 ? o : o.slice(0, i)).trim(); };
const chave = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
const GENERICOS = /^(depende|nenhuma|nenhum|nada|os dois|as duas|as duas coisas|ambos|todas|todos|as quatro|os quatro|os tres|as tres|um bocadinho dos dois|depende do dia|nenhum destes|nenhuma destas)/;
const usados = new Map();   // título → n.º da pergunta onde já aparece
for (const q of P) {
  if (q.tipo !== 'escolha') continue;
  const unicos = [];
  q.opcoes.forEach((o, i) => { const k = chave(tituloDe(o)); if (k && !unicos.some((u) => u.k === k)) unicos.push({ o, i, k }); });
  let escolhidas;
  if (ESCOLHA_MANUAL[q.id]) escolhidas = ESCOLHA_MANUAL[q.id].map((t) => unicos.find((u) => u.k === chave(t)) || (() => { throw new Error(`Pergunta ${q.id}: resposta «${t}» não encontrada`); })()).sort((a, b) => a.i - b.i);
  else {
    const custo = (u) => {
      const tit = tituloDe(u.o), resto = u.o.slice(tit.length).toLowerCase(), kt = chave(tit);
      return (GENERICOS.test(u.k) ? 10 : 0) + (usados.has(u.k) ? 6 : 0) + (kt.length > 3 && chave(resto).includes(kt) ? 4 : 0) + u.i * 0.01;
    };
    escolhidas = unicos.slice().sort((a, b) => custo(a) - custo(b)).slice(0, 4).sort((a, b) => a.i - b.i);
  }
  for (const e of escolhidas) if (!usados.has(e.k)) usados.set(e.k, q.id);
  q.reserva = q.opcoes.filter((o, i) => !escolhidas.some((e) => e.i === i));
  q.opcoes = escolhidas.map((e) => e.o);
}

module.exports = { TEMAS, CATEGORIAS, PERGUNTAS: P };
