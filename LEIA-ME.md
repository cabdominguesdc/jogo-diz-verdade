# 🎄 Diz lá a verdade! — Será que me conheces?

*Jogo criado por **Sandra Domingues**.*

Jogo social para telemóvel, para jogar ao vivo (jantar de Natal, festas, team building).
Cada pessoa joga no seu telemóvel; uma pessoa cria a sala e envia o link às outras.

## O que está incluído

| Ficheiro | Para que serve |
|---|---|
| `server.js` | O servidor do jogo (salas, rondas, pontuação, fim de jogo) |
| `perguntas.js` | As 100 perguntas, por categoria. **Pode editar à vontade.** |
| `public/` | A aplicação que aparece nos telemóveis (ecrãs, sons, animações) |
| `public/sons/` | as gravações dos sons (riso, Ho! Ho! Ho!, tambor, vencedor, pódio, óóóhhh, aplauso do desafio e palma de cada jogador); os outros sons são feitos no próprio telemóvel |
| `registo.js` | Guarda o registo de cada jogo (o envio por email já não é usado) |
| `registos/` | Criada automaticamente: um ficheiro por jogo + `jogos.csv` (abre no Excel) |

Não precisa de base de dados nem de instalar bibliotecas: só **Node.js 18 ou mais recente**.

## Experimentar no seu computador

1. Instale o Node.js (https://nodejs.org — versão LTS).
2. Abra uma janela de terminal na pasta do jogo e escreva:
   ```
   node server.js
   ```
3. Abra `http://localhost:3000` no navegador.
4. Para testar com telemóveis na mesma rede Wi-Fi, use o endereço IP do computador, por exemplo `http://192.168.1.20:3000`.

## Instalar no servidor

1. Copie a pasta completa para o servidor (ex.: `/opt/diz-la-a-verdade`).
2. Arranque o jogo (escolha a porta com `PORT`):
   ```
   PORT=3000 node server.js
   ```
3. Para ficar sempre ligado e voltar a arrancar sozinho, use o **pm2**:
   ```
   npm install -g pm2
   pm2 start server.js --name diz-la-a-verdade
   pm2 save && pm2 startup
   ```
4. **Recomendado: HTTPS** (ex.: `jogo.portugaldospequenitos.pt`). Os botões «Copiar» e «Enviar» funcionam melhor com HTTPS.
   Se usar **nginx** à frente, é importante desligar o buffering (o jogo usa ligação em tempo real):
   ```nginx
   location / {
       proxy_pass http://127.0.0.1:3000;
       proxy_http_version 1.1;
       proxy_set_header Host $host;
       proxy_set_header Connection '';
       proxy_buffering off;
       proxy_cache off;
       proxy_read_timeout 1h;
   }
   ```
   (Com Apache: `ProxyPass / http://127.0.0.1:3000/ flushpackets=on`.)

> ⚠️ **O jogo tem de correr num único processo Node.js sempre ligado** (um servidor próprio, VPS, ou alojamento tipo Render/Railway com **1 instância** e sem «adormecer»). **Não funciona** em alojamentos «serverless» (Vercel, Netlify Functions, AWS Lambda…) nem com várias instâncias em paralelo: cada pedido pode cair numa cópia diferente do servidor, que não conhece a sala — e aparece «Sala não encontrada».
>
> As salas em curso são gravadas em `registos/salas-em-curso.json`. Se o servidor reiniciar a meio de um jogo (atualização, falha, computador a dormir), o jogo continua onde estava e os telemóveis voltam a ligar-se sozinhos.

## Temas

Ao criar a sala, quem cria **toca nos temas que quer — pode escolher vários ao mesmo tempo** (ficam com um ✓), ou carregar em «🎲 Todos». As perguntas saem misturadas de todos os temas escolhidos, sem repetir. Se o total for até 40 perguntas, a app sugere 60 pontos para vencer. São 21 temas e 500 perguntas:

- **Temas principais:** 🎄 Natal (100 perguntas), 💼 Escritório e colegas, ⚽ Desporto, 🎨 Hobbies.
- **Épocas do ano:** ☀️ Férias e verão, 🎉 Santos Populares, 🎭 Carnaval, 🥂 Ano Novo e resoluções, 🐣 Páscoa.
- **Para qualquer altura:** 📱 Telemóveis e redes sociais, 📼 Nostalgia (anos 80, 90 e 2000), 🍽️ Comida e manias à mesa, 🏠 Casa e tarefas domésticas, 🚗 Condução e trânsito, 🎬 Cinema e séries, 🎤 Música e karaoke, 🐶 Animais de estimação, ✈️ Viagens.
- **Para grupos:** 🏫 Escola e professores, 👨‍👩‍👧 Família, 🤝 Amizade.
- **🎲 Mistura:** todas as 500 perguntas.

Cada tema (exceto Natal) tem 20 perguntas: 10 de escolha múltipla, 4 «Confessa lá!», 4 «Quem é mais provável?» e 2 desafios. Nos temas com 20 perguntas, a app sugere 60 pontos para vencer.

**Onde estão as perguntas:**
- `perguntas.js`: Natal, Escritório, Desporto e Hobbies;
- `temas/epocas.js`, `temas/dia-a-dia.js`, `temas/lazer.js` e `temas/grupos.js`: os restantes 17 temas, num formato mais curto (ver `temas/_ajuda.js`).

Para criar um tema novo, copia um dos blocos de `temas/*.js`, muda o `id`, o `nome`, o `emoji`, o `grupo` e as perguntas, e reinicia o servidor. O tema aparece logo na lista.

## Como se joga

1. **Ecrã inicial** → «Criar novo jogo» → escolher *Individual* ou *Equipas*, os temas, as cores, a duração (Curto/Médio/Longo), «Juntos» ou «À distância» e, se quiser, uma foto da sala.
2. Quem cria a sala escreve o nome e envia o link (botões **Copiar** / **Enviar**, que abre o WhatsApp ou a partilha do telemóvel). Também se pode entrar com o código de 5 letras.
3. **Inscrições sem limite de tempo.** A ordem de inscrição é a ordem de jogo. O jogo só começa quando quem criou a sala carregar em «Começar o jogo!» — assim ninguém fica de fora por escrever mais devagar. (Se quem criou a sala perder a ligação, qualquer jogador pode dar início.) Quem chegar depois de o jogo começar ainda pode entrar: fica no fim da fila.
4. **Contagem decrescente**: os nomes aparecem do último ao primeiro inscrito, e o primeiro jogador é revelado com rufar de tambores.
5. Em cada ronda sai uma pergunta aleatória (nunca se repete no mesmo jogo, e as categorias vão sendo alternadas):
   - **Quem tem a vez** (ecrã **verde**) responde com sinceridade.
   - **Os outros** (ecrã **vermelho**, com o nome de quem tem a vez no canto superior direito) tentam adivinhar — **podem responder logo, mesmo antes de quem tem a vez**. As respostas não se podem alterar.
   - Há **45 segundos** para responder. A pergunta fecha quando todos responderem ou quando o tempo acabar. Quem perder a ligação por instantes (ecrã bloqueado, foi ao WhatsApp) continua a contar durante 45 segundos.
   - Em «Quem é mais provável?» toda a gente vota num jogador — e pode votar em si própria.
   - Escolha múltipla: **4 respostas (A, B, C, D)**, sempre com títulos diferentes; a ordem muda a cada jogo.
   - **Cada jogador tem 20 palmas para o jogo todo** (desafios e representações) e vê quantas ainda tem.
   - **Cores**: 7 temas à escolha (Natal clássico, Inverno azul, Bombom, Chocolate e caramelo e, para a passagem de ano, Champanhe, Meia-noite, Fogo de artifício — com brilhos dourados). Valem para todos os telemóveis e para as imagens de partilha.
   - **Duração e meta de pontos**: Curto/Médio/Longo, medidos em rondas (~1 min cada) que se ajustam ao número de jogadores N — Curto = 3×N rondas (8 a 12), Médio = 4×N (12 a 20; com mais de 20 jogadores, uma ronda por jogador), Longo = 5×N (16 a 30; com mais de 25 jogadores, N + 5). Pontos para vencer = rondas × 0,4 × N (mínimo 1,5 por ronda), arredondado aos 5. Acaba quando alguém chega aos pontos ou na última ronda (ganha quem tiver mais pontos). O topo do ecrã mostra «5 de 12».
   - **Meta no jogo por equipas**: conta a soma dos pontos da equipa (com o bónus das equipas mais pequenas). A meta da equipa = meta individual × tamanho da maior equipa ÷ 2 (por exemplo, 20 jogadores em 4 equipas de 5, Curto: 135 × 5 ÷ 2 ≈ 340 pontos). Ganha a primeira equipa a lá chegar.
   - **Temas de passagem de ano** (Champanhe, Meia-noite, Fogo de artifício): sem o elfo e as prendas no ecrã inicial, brilhos e flocos dourados, 🥂🎆 no título. Quem entra por um link vê logo as cores da sala.
   - **Juntos ou à distância** (ao criar a sala): à distância não entram desafios nem versões com representação; as inscrições aconselham uma videochamada.
   - **Reações** 😂 😮 👏 ❤️ na revelação e no pódio: flutuam no ecrã de todos (enviadas em grupo, de meio em meio segundo, para não sobrecarregar o servidor).
   - **Controlos de quem criou a sala**: ✖ ao lado de cada nome nas inscrições; botão ⚙️ no jogo com «Saltar esta pergunta» e «Retirar» jogador.
   - **Pausa** (botão ⚙️ de quem criou a sala → «⏸️ Pausa»): o tempo para em todos os telemóveis e ninguém consegue responder; «▶️ Continuar o jogo» retoma exatamente onde estava (o tempo da pausa não conta).
   - **Ronda de treino**: a 1.ª pergunta é sempre de escolha múltipla e não conta pontos. Quem tinha a vez volta a jogar a seguir, já a sério.
   - **Botões fixos no canto inferior esquerdo**: «Aa» aumenta a letra (para quem vê mal ao perto) e 🔊/🔇 liga ou desliga o som. Cada telemóvel guarda a sua escolha.
   - **Segunda via de ligação**: se a rede do local (empresa, restaurante, hotel) bloquear a ligação em tempo real, ao fim de 25 segundos sem sinal o telemóvel passa a perguntar ao servidor o estado do jogo de 2,5 em 2,5 segundos, e volta à ligação normal logo que possa. O jogador não precisa de fazer nada.
   - **Os melhores momentos da noite**: resumo no fim com até 5 momentos.
   - **Foto da sala** (opcional): quem cria a sala pode tirar uma foto na hora («📸 Tirar foto agora», abre a câmara) ou escolher uma da galeria (mesa, sala, escritório…). Aparece nas inscrições e por trás do pódio (e nas imagens de partilha). O telemóvel reduz a foto antes de a enviar; a foto fica só na memória do servidor (nunca em disco, registos ou email) e é apagada 1 hora depois do fim do jogo.
   - **Perguntas personalizadas** (opção ao criar a sala, ligada por omissão): nas inscrições, cada jogador responde a 3 perguntas curtas (lista em `pessoais.js`; cada sala usa 4 delas). Uma ronda a cada 3 usa essas respostas: «Qual é a resposta de…?» (as opções erradas são respostas dos colegas) ou «Quem disse isto?» (todos adivinham quem escreveu; quem escreveu ganha 1 ponto por cada pessoa enganada, até 5). Quem criou a sala pode retirar respostas, sem ver os nomes.
   - Nas representações, ninguém é sorteado duas vezes no mesmo jogo (só repete quando toda a gente já representou).
   - No jogo por equipas, o pódio mostra as equipas e, a seguir, a constituição de cada uma.
   - Depois de um desafio de palmas, a pergunta seguinte só aceita respostas ao fim de **5 segundos**, para ninguém responder sem querer enquanto ainda bate palmas.
   - Nos desafios, quem tem a vez representa e os outros dão palmas 👏.
   - Na pergunta 100, quem tem a vez inventa um prémio e todos votam em quem o merece.
6. **Revelação**: mostra apenas a resposta de quem tem a vez. **As tentativas dos outros são anónimas**: cada jogador só vê no seu telemóvel se acertou (e em que lugar), e o servidor nunca envia as respostas dos outros. Se ninguém acertar aparece **«A resposta que ninguém esperava!»**.
7. Nas perguntas com **versão com representação**, a app sorteia um jogador para representar a cena; os outros dão palmas.
8. **Passar a pergunta**: quem tem a vez pode carregar em «🙈 Passar a pergunta» (exceto nas votações). Ninguém ganha pontos nessa pergunta e, **na ronda seguinte, quem passou não ganha pontos** — nem votos, nem palmas. Todos os jogadores veem o aviso.
9. Avança para a próxima pergunta quem está a jogar (quem tem a vez, ou quem representa) ou quem criou a sala. Depois de se ver a resposta, se ninguém avançar, a próxima pergunta começa sozinha ao fim de **12 segundos** (45 s quando há alguém a representar); todos veem a contagem.
10. **Desafios de representação de 3 em 3 rondas** (3.ª, 6.ª, 9.ª…): cada desafio vai para um jogador que ainda não representou, até todos terem representado uma vez. As perguntas personalizadas ficam na 2.ª, 5.ª, 8.ª… À distância não há desafios.

### Pontuação (fica secreta até ao fim)
- Adivinhar: o 1.º a acertar ganha tantos pontos quantos os jogadores; o 2.º menos 1, o 3.º menos 2… até 1 ponto. Quem erra ganha 0.
- «Quem é mais provável?»: 1 ponto por cada voto recebido.
- Desafios: 2 pontos por cada pessoa que aplaude. Representações: 1 ponto por cada pessoa que aplaude. Pode-se tocar no 👏 muitas vezes: as palmas ouvem-se em todos os telemóveis e, no fim do desafio, quem deu mais palmas recebe um «Bravo!» no ecrã.
- Prémio da pergunta 100: +5 pontos para o mais votado.
- **Equipas**: a app sorteia as equipas. A pontuação da equipa é a soma dos seus jogadores; as equipas com menos pessoas recebem bónus proporcional (ex.: uma equipa de 3 contra equipas de 4 recebe ×4/3).

### Fim do jogo
- O botão **«Terminar»** (canto superior esquerdo) é um voto: o jogo acaba quando **2/3 dos jogadores** votarem.
- Senão, o jogo continua até alguém chegar aos pontos definidos (100 por omissão).
- Aparece **«Temos um vencedor!»** durante 10 segundos (fanfarra e depois o rufar dos tambores, que acaba quando aparece o pódio) e depois, em todos os ecrãs, o pódio com 1.º, 2.º e 3.º lugar, a classificação completa, as equipas e os **títulos da noite** (Detetive da Noite, Celebridade da Mesa, Estrela do Palco, Mistério Ambulante).
- **Jogar outra vez**: quem criou a sala volta ao ecrã «Novo jogo», com as escolhas do jogo anterior já marcadas, e pode mudar tudo (individual ou equipas, temas, cores, juntos ou à distância, duração, perguntas personalizadas). Ao criar, todos os telemóveis que estavam na sala entram sozinhos no novo jogo, com o mesmo nome; a foto mantém-se.
- **Perguntas sem repetições**: num jogo nunca se repete uma pergunta, e no «Jogar outra vez» o novo jogo evita as perguntas (e as perguntas personalizadas) dos jogos anteriores. Só se se esgotarem as perguntas dos temas escolhidos é que a lista recomeça.
- No ecrã «Temos um vencedor!», os tambores rufam com som e a batida final coincide com o aparecimento do pódio.

## Guardar os resultados e registo dos jogos

- **Já não há envio por email.** No ecrã final, cada jogador tem o cartão «📥 Guarda os resultados» com dois botões:
  - **🏆 Pódio**: a imagem do pódio;
  - **📋 Classificação completa**: uma imagem comprida com a data, todas as posições e pontos, as equipas com os seus membros (no jogo por equipas), os títulos da noite e os melhores momentos. A linha de quem a descarrega aparece destacada a dourado.
- Por baixo aparece o aviso «⏳ Guarda já!», porque a sala apaga-se 12 horas depois da última atividade.
- As imagens são desenhadas no próprio telemóvel: funcionam mesmo no plano gratuito do Render, sem configurar nada.
- **Todos os jogos ficam guardados** no servidor, na pasta `registos/`:
  - `registos/AAAA-MM-DD_HHMM_SALA.json`: o registo completo de cada jogo;
  - `registos/jogos.csv`: uma linha por jogador (data, sala, posição, nome, pontos, equipa). Abre diretamente no Excel e pode ser importado no NocoDB.
  - No plano gratuito do Render, o disco apaga-se quando o servidor reinicia; por isso, as imagens no telemóvel são a cópia que fica.

## Ecrã inicial

Uma casa de Natal coberta de neve (com o elfo sentado à frente) de onde saem gargalhadas animadas pelas janelas, pela porta e pela chaminé. Ao tocar em «Começar» — ou na casa — ouve-se a gravação da gargalhada. (Os telemóveis não deixam tocar som antes do primeiro toque no ecrã.)

## Instruções no início (curtas)

Depois da abertura (a casa com neve e o elfo), cada jogador vê **um só ecrã, «🎄 Como se joga»**, com 5 linhas (a vez, adivinhar, votações e desafios com 20 palmas, 45 segundos e treino, pódio), a frase «O objetivo não é ganhar: é rir até doer a barriga!» e «Liga o som!». Depois escreve o nome. As regras completas ficam escondidas no botão **«📜 Ver regras e pontos»** (no ecrã do nome e nas inscrições), para quem as quiser ler.

## Fora do pódio

No ecrã final (e na imagem da classificação completa), quem não ficou nos 3 primeiros lugares aparece na lista «Fora do pódio… por agora!», com os pontos e uma frase divertida para não desistir. Quem fica em último recebe a frase da «lanterna vermelha». As frases estão no início de `server.js` (`FORA_DO_PODIO`) e podem ser alteradas.

## Partilhar nas redes sociais

- No ecrã final, **cada jogador** tem a sua imagem do pódio (com a sua posição) e os botões **Partilhar imagem** (abre a partilha do telemóvel, que inclui WhatsApp, Instagram, Facebook e outras), **WhatsApp**, **Facebook**, **X** e **Guardar**.
- A mensagem convida quem a recebe a criar o seu próprio jogo, com o link do site.
- **Instagram**: o botão «Partilhar no Instagram» cria uma imagem vertical no formato de história (1080×1920) e abre a partilha do telemóvel, onde se escolhe o Instagram (História ou Publicação). Como o Instagram não aceita texto vindo de outras apps, a legenda com as hashtags (#DizLaAVerdade…) fica copiada para ser colada. No computador, a imagem é descarregada.
- Na sala de espera há também o botão «Convite para o Instagram», com o código da sala, para chamar mais jogadores.
- Quando o link do jogo é colado no WhatsApp ou no Facebook, aparece uma pré-visualização com a imagem `public/og.png`.

## Sons

> 🔊 **O som tem de estar ligado.** Cada jogador deve subir o volume e desligar o modo silencioso (no iPhone, o botão de lado, que também silencia os sons das páginas web). Esta instrução aparece no ecrã inicial, no ecrã informativo e nas regras do jogo.


Os sons são gerados no próprio telemóvel, exceto sete gravações escolhidas pela autora, que estão em `public/sons/`: gargalhada (`riso.mp3`), Ho Ho Ho (`hohoho.mp3`), rufar de tambores (`tambor.mp3`), vencedor (`vencedor.mp3`) aplauso do pódio (`podio.mp3`), «Óóóhhh… tenta de novo!» (`ohhh.mp3`) e flash da máquina fotográfica (`flash.mp3`).

| Momento | Som |
|---|---|
| Toda a gente responde o mesmo | gargalhada (gravação) |
| Resposta errada / ninguém acerta / alguém passa a pergunta | «Óóóhhh… tenta de novo!» (gravação) |
| Resposta com «Pai Natal» | «Ho! Ho! Ho!» (gravação) |
| Outras respostas | «pop» |
| Alguém bate palmas num desafio ou representação | palmas em todos os telemóveis |
| Fim do desafio | aplauso; quem deu mais palmas recebe «Bravo!» no ecrã |
| Contagem antes do 1.º jogador | rufar de tambores (gravação) |
| Vencedor | som do vencedor (gravação) + «Temos um vencedor!» |
| Pódio final | aplauso (gravação) |

**À distância**, o som fica mais baixo (para não fazer eco na videochamada) e cada jogador pode desligá-lo no botão 🔇.

As vozes usam a voz em português do próprio telemóvel, por isso podem soar diferentes de aparelho para aparelho.
**Para usar gravações próprias** (ex.: alguém da equipa a fazer a voz do Pai Natal), coloque ficheiros MP3 em `public/sons/` com estes nomes:
`riso.mp3`, `ohhh.mp3`, `hohoho.mp3`, `mham.mp3`, `bacalhau.mp3`, `rabanadas.mp3`, `flash.mp3`, `certo.mp3`, `vencedor.mp3`, `palmas.mp3`, `palmasCurta.mp3`, `bravo.mp3`, `tambor.mp3`, `podio.mp3`.

**Para ouvir todos os sons**, abra `/sons.html` no endereço do jogo (ex.: `https://jogo.exemplo.pt/sons.html`).
A app passa a usá-los automaticamente.

## Editar perguntas

Abra `perguntas.js` num editor de texto. Cada pergunta tem um número, uma categoria (1 a 5), um tipo e as respostas.
Nas respostas, o texto antes de « — » aparece em destaque. Cada pergunta de escolha múltipla mostra **4 respostas**: o ficheiro `perguntas.js` escolhe automaticamente as 4 melhores das que estão escritas (títulos diferentes, sem repetir respostas de outras perguntas, evitando «Depende!»/«Nenhuma!»); as restantes ficam como reserva. Para fixar à mão as 4 respostas de uma pergunta, use `ESCOLHA_MANUAL` em `perguntas.js`. A pergunta 245 (caça aos ovos) foi retirada sem mudar a numeração das outras.

## Ajustes rápidos (no início de `server.js`)

`tempo` de resposta por tipo de pergunta (45 s), `proximaAutoSeg` (12 s de revelação; 45 s com representação), `toleranciaSeg` (45), `vencedorSeg` (10), `pontosPalma`, `bonusPremio`, `maxJogadores` (30).

## 📊 Estatísticas com o Umami (opcional)

1. No Umami (cloud.umami.is ou o seu servidor), **Settings → Websites → Add website**: nome «Diz lá a verdade!», domínio `jogo-diz-verdade.onrender.com`. Copie o **Website ID** (formato `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`).
2. No Render, **Environment → Add Environment Variable**: `UMAMI_ID` = o Website ID. Se usar um servidor Umami próprio, acrescente também `UMAMI_SRC` = endereço do `script.js` (ex.: `https://estatisticas.exemplo.pt/script.js`).
3. Guarde (o Render volta a publicar sozinho). Sem `UMAMI_ID`, o jogo não carrega nada do Umami.

O que fica registado: visitas e, em **Events**, `sala-criada` (modo, nº de temas, à distância, perguntas personalizadas, cores, duração, se tem foto), `entrou-no-jogo`, `jogo-comecou` (nº de jogadores, modo, meta), `jogo-terminou` (nº de jogadores, motivo), `partilhar` (WhatsApp, Facebook, X, imagem, guardar), `instagram` e `reagiu`. **Nunca** se enviam nomes, respostas, fotos, emails nem o código da sala (o endereço é enviado sem `?sala=`).
