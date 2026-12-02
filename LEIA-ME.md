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
| `public/sons/` | (opcional) sons próprios em MP3 para substituir os sons sintetizados |
| `registo.js` | Guarda o registo de cada jogo e envia o pódio por email |
| `config.exemplo.json` | Modelo para configurar o envio de email |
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

1. **Ecrã inicial** → «Criar novo jogo» → escolher *Individual* ou *Equipas* e os pontos para vencer (60, 100 ou 150).
2. Quem cria a sala escreve o nome e envia o link (botões **Copiar** / **Enviar**, que abre o WhatsApp ou a partilha do telemóvel). Também se pode entrar com o código de 5 letras.
3. **Inscrições sem limite de tempo.** A ordem de inscrição é a ordem de jogo. O jogo só começa quando quem criou a sala carregar em «Começar o jogo!» — assim ninguém fica de fora por escrever mais devagar. (Se quem criou a sala perder a ligação, qualquer jogador pode dar início.) Quem chegar depois de o jogo começar ainda pode entrar: fica no fim da fila.
4. **Contagem decrescente**: os nomes aparecem do último ao primeiro inscrito, e o primeiro jogador é revelado com rufar de tambores.
5. Em cada ronda sai uma pergunta aleatória (nunca se repete no mesmo jogo, e as categorias vão sendo alternadas):
   - **Quem tem a vez** (ecrã **verde**) responde com sinceridade.
   - **Os outros** (ecrã **vermelho**, com o nome de quem tem a vez no canto superior direito) tentam adivinhar — **podem responder logo, mesmo antes de quem tem a vez**. As respostas não se podem alterar.
   - Há **1 minuto e meio** para responder. A pergunta fecha quando todos responderem ou quando o tempo acabar. Quem perder a ligação por instantes (ecrã bloqueado, foi ao WhatsApp) continua a contar durante 45 segundos.
   - Em «Quem é mais provável?» toda a gente vota num jogador.
   - Nos desafios, quem tem a vez representa e os outros dão palmas 👏.
   - Na pergunta 100, quem tem a vez inventa um prémio e todos votam em quem o merece.
6. **Revelação**: mostra apenas a resposta de quem tem a vez. **As tentativas dos outros são anónimas**: cada jogador só vê no seu telemóvel se acertou (e em que lugar), e o servidor nunca envia as respostas dos outros. Se ninguém acertar aparece **«A resposta que ninguém esperava!»**.
7. Nas perguntas com **versão com representação**, a app sorteia um jogador para representar a cena; os outros dão palmas.
8. **Passar a pergunta**: quem tem a vez pode carregar em «🙈 Passar a pergunta» (exceto nas votações). Ninguém ganha pontos nessa pergunta e, **na ronda seguinte, quem passou não ganha pontos** — nem votos, nem palmas. Todos os jogadores veem o aviso.
9. Avança para a próxima pergunta quem tem a vez ou quem criou a sala (ao fim de 25 segundos, qualquer pessoa pode avançar).

### Pontuação (fica secreta até ao fim)
- Adivinhar: o 1.º a acertar ganha tantos pontos quantos os jogadores; o 2.º menos 1, o 3.º menos 2… até 1 ponto. Quem erra ganha 0.
- «Quem é mais provável?»: 1 ponto por cada voto recebido.
- Desafios: 2 pontos por cada pessoa que aplaude. Representações: 1 ponto por cada pessoa que aplaude. Pode-se tocar no 👏 muitas vezes: as palmas ouvem-se em todos os telemóveis e, no fim do desafio, o telemóvel de quem deu mais palmas diz «Bravo! Bravo!».
- Prémio da pergunta 100: +5 pontos para o mais votado.
- **Equipas**: a app sorteia as equipas. A pontuação da equipa é a soma dos seus jogadores; as equipas com menos pessoas recebem bónus proporcional (ex.: uma equipa de 3 contra equipas de 4 recebe ×4/3).

### Fim do jogo
- O botão **«Terminar»** (canto superior esquerdo) é um voto: o jogo acaba quando **2/3 dos jogadores** votarem.
- Senão, o jogo continua até alguém chegar aos pontos definidos (100 por omissão).
- Aparece **«Temos um vencedor!»** durante 15 segundos e depois, em todos os ecrãs, o pódio com 1.º, 2.º e 3.º lugar, a classificação completa, as equipas e os **títulos da noite** (Detetive da Noite, Celebridade da Mesa, Estrela do Palco, Mistério Ambulante).
- Quem criou a sala pode carregar em «Jogar outra vez» com os mesmos jogadores.

## Registo dos jogos e envio por email

- Quem cria a sala pode escrever o **seu email** (opcional). No fim do jogo recebe um email com o **pódio, a classificação completa, as equipas e os títulos da noite**.
- **Todos os jogos ficam guardados** no servidor, na pasta `registos/`, mesmo sem email:
  - `registos/AAAA-MM-DD_HHMM_SALA.json`: o registo completo de cada jogo;
  - `registos/jogos.csv`: uma linha por jogador (data, sala, posição, nome, pontos, equipa). Abre diretamente no Excel e pode ser importado no NocoDB.
- O email de quem cria a sala só é guardado enquanto o jogo decorre (para poder ser enviado no fim, mesmo que o servidor reinicie) e **não** fica nos registos.

**Para ativar o envio de email**, copie `config.exemplo.json` para `config.json` e preencha com os dados SMTP da conta de email que vai enviar (por exemplo, uma conta do Portugal dos Pequenitos ou do Microsoft 365):

```json
{ "smtp": { "servidor": "smtp.office365.com", "porta": 587, "utilizador": "jogo@...", "palavraPasse": "...", "remetente": "Diz lá a verdade! <jogo@...>" } }
```
A porta 465 usa ligação segura direta; a porta 587 usa STARTTLS. Em alternativa, pode usar as variáveis `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` e `SMTP_FROM`.
Se o email não estiver configurado, o jogo funciona na mesma e quem criou a sala vê o aviso «os resultados ficaram guardados no registo».

## Ecrã inicial

Uma casa de Natal coberta de neve (com o elfo sentado à frente) de onde saem gargalhadas animadas pelas janelas, pela porta e pela chaminé. Ao tocar em «Começar» — ou na casa — ouve-se a gravação da gargalhada. (Os telemóveis não deixam tocar som antes do primeiro toque no ecrã.)

## Ecrã de entusiasmo

Logo depois de carregarem em «Começar», todos os jogadores veem o ecrã «🎉 Atenção, atenção: aqui ninguém está a fazer um exame!». Explica que o objetivo é rir e conviver, com as regras de ouro (rir é obrigatório, figuras tristes recomendadas, os olhos ficam na mesa…). 

## Ecrã informativo

A seguir ao ecrã de entusiasmo, todos os jogadores veem um ecrã que explica o jogo: o que é, quantas pessoas podem jogar, quanto tempo demora, como se joga em 7 passos (incluindo a garantia de que as tentativas são anónimas) e quais são as 5 categorias.

## Fora do pódio

No ecrã final (e no email), quem não ficou nos 3 primeiros lugares aparece na lista «Fora do pódio… por agora!», com os pontos e uma frase divertida para não desistir. Quem fica em último recebe a frase da «lanterna vermelha». As frases estão no início de `server.js` (`FORA_DO_PODIO`) e podem ser alteradas.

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
| Resposta com sobremesa / bolo / doces | «Mham, mham… que delícia!» |
| Resposta com bacalhau | «Teu bacalhau é mesmo uma beleza…» |
| Resposta com rabanadas | «Queremos rabanadas quentinhas e douradas!» |
| Resposta com fotografias | flash da máquina fotográfica (gravação) |
| Pergunta 88 (nome do restaurante) | o Pai Natal diz o nome escolhido, com voz grossa |
| Alguém bate palmas num desafio ou representação | palmas em todos os telemóveis |
| Fim do desafio | aplauso; no telemóvel de quem deu mais palmas: «Bravo! Bravo!» |
| Contagem antes do 1.º jogador | rufar de tambores (gravação) |
| Vencedor | som do vencedor (gravação) + «Temos um vencedor!» |
| Pódio final | aplauso (gravação) |

As vozes usam a voz em português do próprio telemóvel, por isso podem soar diferentes de aparelho para aparelho.
**Para usar gravações próprias** (ex.: alguém da equipa a fazer a voz do Pai Natal), coloque ficheiros MP3 em `public/sons/` com estes nomes:
`riso.mp3`, `ohhh.mp3`, `hohoho.mp3`, `mham.mp3`, `bacalhau.mp3`, `rabanadas.mp3`, `flash.mp3`, `certo.mp3`, `vencedor.mp3`, `palmas.mp3`, `palmasCurta.mp3`, `bravo.mp3`, `tambor.mp3`, `podio.mp3`.

**Para ouvir todos os sons**, abra `/sons.html` no endereço do jogo (ex.: `https://jogo.exemplo.pt/sons.html`).
A app passa a usá-los automaticamente.

## Editar perguntas

Abra `perguntas.js` num editor de texto. Cada pergunta tem um número, uma categoria (1 a 5), um tipo e as respostas.
Nas respostas, o texto antes de « — » aparece em destaque. Em cada jogada aparecem no máximo 6 respostas, sorteadas da lista completa. Depois de guardar, reinicie o servidor (`pm2 restart diz-la-a-verdade`).

## Ajustes rápidos (no início de `server.js`)

`tempo` de resposta por tipo de pergunta (90 s), `toleranciaSeg` (45), `vencedorSeg` (15), `pontosPalma`, `bonusPremio`, `maxJogadores` (30).
