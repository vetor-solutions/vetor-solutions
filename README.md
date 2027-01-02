# Vetor Solutions — site

Site estático em [Astro](https://astro.build), publicado no GitHub Pages em **vetorsolutions.dev.br**.

## Editar conteúdo

Tudo fica em **`src/content/site.ts`**: textos, preços, serviços, FAQ, mensagens de WhatsApp, portfólio e depoimentos.

- **Portfólio:** coloque a imagem em `public/portfolio/` (4:5, ex.: 1200 × 1500 px) e preencha `imagem: '/portfolio/arquivo.jpg'` e `alt` no item.
- **Depoimentos:** a seção aparece sozinha quando a lista `depoimentos` tiver itens.
- **Starlink:** mude `diaria` e `minimoDias`; calculadora, textos e dados de SEO acompanham.

## Rodar no computador

```
npm install
npm run dev      # prévia em http://localhost:4321
npm run build    # gera o site em dist/
```

## Publicar

Cada push na `main` publica o site (`.github/workflows/deploy.yml`).
Em Settings → Pages, a origem deve ser **GitHub Actions**.
O domínio vem de `public/CNAME` — não apague.

## Página do Di Ferreira (`/diferreira/`)

Site oficial da loja **Di.Ferreira · Especial Coffee Uai** (Três Corações, MG), feito pela Vetor Solutions e publicado em
**https://diferreira.vetorsolutions.dev.br/** (endereço antigo https://vetorsolutions.dev.br/diferreira/ continua funcionando) (indexável; páginas listadas em `public/diferreira/sitemap.xml`, referenciado no `robots.txt`).

Não passa pelo Astro: são HTMLs estáticos em `public/diferreira/`, copiados como estão para `dist/`.
São páginas separadas (não é página única): `index.html` (início) e uma pasta por seção —
`catalogo/`, `metodos/`, `receitas/`, `playlist/`, `noticias/` e `sobre/`, cada uma com seu `index.html`.

- **Dados da loja (WhatsApp, endereço, Instagram):** objeto `CONFIG` em `public/diferreira/app.js`.
- **Produtos (v3.0):** vêm de uma planilha Google editada por um painel escondido (`public/cafe-gestao-*/`, sem link no site, noindex) e lidos de um Apps Script ao abrir a página; a lista `PRODUTOS` do `app.js` é só o plano B. Não precisa mexer no código para mudar foto, título, valor, ativo ou cadastrar produto.
- **Código por página:** `app.js` (compartilhado: sacola, menu, som ambiente) + `home.js`, `catalogo.js`, `metodos.js`, `receitas.js`, `playlist.js` e `noticias.js`.
- **Estilo:** `public/diferreira/site.css` (botões retos com sombra dura a 45°, no padrão do site da Vetor) + Tailwind. Depois de editar qualquer HTML/JS, rodar `npm run css:diferreira` (gera `public/diferreira/tailwind.css`). O tema está em `tailwind.diferreira.config.cjs`.
- **Imagens e fontes:** `public/diferreira/img/`, `public/diferreira/fonts/` (woff2) e `public/diferreira/vendor/lucide.min.js`. Nada vem de CDN.
- **Notícias:** `npm run noticias:cafe` lê os feeds e grava `public/diferreira/noticias.json`. A publicação roda isso sozinha todo dia antes do build (`.github/workflows/deploy.yml`).
- **Origem:** o primeiro rascunho veio de um projeto feito no Grok (`G:\Meu Drive\Projetos\Di Ferreira Cafe\`); o catálogo real foi importado da loja no Vinha Lab.

## Marca

A geometria oficial da logo está em `src/lib/logo.ts` (não altere).
Ícones, cursores e a imagem Open Graph são gerados dela com `npm run assets`.

## Cardápio do Hallúm (`hallum.vetorsolutions.dev.br`)

Endereço público: **https://hallum.vetorsolutions.dev.br/** (desde a v2.11, 21/12/2026: o cardápio mora no subdomínio para o Google mostrar o ícone do Hallúm, e não o da Vetor). A fonte continua aqui em `public/hallum/`; o repositório vetor-solutions/hallum-redirect copia esta pasta a cada 30 minutos (Actions > Sincronizar cardapio) e publica. Quem abre vetorsolutions.dev.br/hallum/ é levado ao subdomínio, mantendo parâmetros e âncora. Ícones e manifest usam caminho relativo para funcionar nos dois endereços. Cardápio digital do **Hallúm Empório Bar** em `public/hallum/index.html` (arquivo único, indexável, no sitemap). Desde a v2.9 tem título e descrição voltados à busca "cardápio Hallúm", dados estruturados de restaurante com o cardápio completo e uma lista do cardápio em texto (recolhida no fim da página), refeitos pelo JS a partir do cardápio vivo, para o Google ler os pratos (as rotas `#/...` não são indexadas). Desde a v2.12 pratos, preços, esgotados e horários vêm do Trem (menu da equipe); o array `MENU_EMBUTIDO` é só o plano B e a última lista boa fica no navegador.
O painel antigo (`public/hallum-gestao-*/`, sem link no site, noindex, fora do sitemap; **não listar em lugar público**) continua guardado, mas o cardápio não lê mais dele. Para voltar à planilha, reverter a v2.12.

## Termômetro do quarto (`/termometro/`)

Página pessoal do Maurício (noindex, fora do sitemap e do portfólio) em `public/termometro/`: `index.html` + `app.js`, sem biblioteca e sem CDN. Telas por âncora (`#agora`, `#historico`, `#mapas`, `#descobertas`, `#nicho`).
Os dados vêm do Apps Script preso à planilha "Temperatura e umidade do quarto" (arquivo `Api`, só leitura; `?v=resumo` devolve a versão curta usada pelo widget). `dados.json` é só a primeira pintura e o plano B; a última resposta boa fica no navegador. O clima de fora vem do Open-Meteo.
A versão fica na constante `VERSAO` do `app.js` e no `?v=` do script no HTML.

Desde a v1.1 há a tela `#nicho`, o estudo do nicho do PS5 (com e sem ventoinha). O estado é marcado na aba Nicho da mesma planilha (célula B2); cada troca vira uma linha do registro, que o script devolve em `nicho`. Leituras feitas dentro do nicho, e até meia hora depois, ficam fora das contas do quarto.
Desde a v1.2 há o botão de atualizar: busca os dados na hora e deixa um pedido de leitura no script (`?pedir=1`). O leitor do notebook lê o pedido em `?v=pedido&leitor=1`; enquanto ele não estiver consultando, o botão só busca o que já foi lido.
Desde a v1.3 as telas do quarto mostram só leituras do quarto; as do nicho aparecem apenas em `#nicho`. O trecho em que o sensor caiu na cama fica na constante `CAIDO`.
Desde a v1.4 a tela `#nicho` tem três partes (Agora, Gráficos, Estudo) e usa também as linhas por hora do histórico que caíram inteiras num mesmo estado.
Desde a v1.5 o local e o estado podem ser mudados no próprio site: o script aceita `POST` só com a chave do aparelho, que fica na propriedade do script e no navegador ativado, nunca no código.

## Treino (`/treino/`)

App de academia para o iPhone (noindex, fora do sitemap e do portfólio) em `public/treino/`: cronômetro do treino, contador de repetições e descanso com aviso. Tudo fica no próprio aparelho (`localStorage`) e o `sw.js` faz abrir sem internet. Ao publicar uma versão nova, subir o número no rodapé dos Ajustes, no `?v=` do `app.js` (HTML e `sw.js`) e no nome do cache.

## Espião (`/espiao/`) e Seita (`/seita/`)

Jogos de festa num celular só. O Espião usa a identidade Dossiê e o Seita a Vitral; cada pasta tem fontes, imagens e `sw.js` próprios. Ao publicar versão nova, subir o número no rodapé, nos `?v=` do `index.html` e do `sw.js` e no nome do cache.

- Espião: palavras em `espiao/palavras.js`. Grátis: 5 lugares. A primeira versão, com a cara da Vetor, continua em `/jogos/espiao/`.
- Seita: personagens em `seita/papeis.js`, vitrais em `seita/vitrais/`. Grátis: Vidente e Avó ranzinza. A v1.0 está em `arquivo/seita-v1.0/`; `/jogos/seita/` só redireciona.
- Preço: `src/content/compra.ts` (`jogos`) e `PRECO` em cada `game.js`; mudou, publique também o serviço de pagamentos.
- Códigos no KV `COMPRAS`: `VJ-`/`SJ-` = compra do Espião/Seita, `VR-`/`SR-` = resgate, com valor `livre` até ser usado. Sem login, o código fica preso ao navegador (`A:`); com login, à conta. Link pronto: `/espiao/?codigo=VR-...`.
- Com `MP_ACCESS_TOKEN` e `MP_PUBLIC_KEY` no serviço, os jogos cobram pelo Mercado Pago na própria tela. Sem as duas, ou se ele falhar, voltam para a InfinitePay. Apple Pay e Google Pay aparecem com `STRIPE_SECRET_KEY` e `STRIPE_PUBLIC_KEY`.
- Vários celulares: `public/mesa/mesa.js` nos jogos e o serviço `mesas/` (Worker `vetor-mesas`). O celular que cria a mesa roda a partida; o serviço só repassa as mensagens. O login liga quando `GOOGLE_ID` for preenchido no serviço.

## Varal (`/varal/`) e Lorota (`/lorota/`)

Jogos em grupo, cada pessoa no seu celular, sala por código de 4 letras. Varal é cooperativo (2 a 10), Lorota é blefe (3 a 8). Grátis, sem login.

- Regras no servidor: `salas/` (Workers `vetor-varal` e `vetor-lorota`, um por jogo). Cada celular só recebe as próprias cartas.
- `salas/sala.js` é a sala (entrar, cair, voltar, anfitrião); `varal.js` e `lorota.js` são as regras; temas do Varal em `varal-temas.js`.
- No site: `public/sala/sala.js` faz a conexão; o QR vem de `public/mesa/qr.js`.
- A sala some 8 horas depois da última jogada.
- Ao mudar `public/`, subir a versão no `index.html` (rodapé e `?v=`). Ao mudar `salas/`, publicar o Worker de novo.

## Sun Hub (`/sunhub/`)

App pessoal (noindex, fora do sitemap e do portfólio) em `public/sunhub/` (antes Bússola Solar; `/bussola-solar/` só redireciona), feito para celular: mapa com a linha do nascer e do pôr do sol, bússola por cima do mapa e a aba de tempo, maré e luz do dia. Telas por âncora (`#mapa`, `#feed`, `#tempo`). A aba Tempo mostra só o veredito (céu no nascer e no pôr, vento, mar e maré); os horários de luz ficam recolhidos. `?ll=lat,lng` abre com um ponto já marcado.
`astro.js` faz as contas do sol e da declinação magnética (WMM2025, vale até o fim de 2029; depois trocar os coeficientes). O mapa usa o Leaflet de `vendor/` com imagens do OpenStreetMap. Tempo e maré vêm do Open-Meteo (previsão e marine), sem chave. O resto abre sem internet pelo `sw.js`.
A aba Feed (fotos anônimas do nascer e do pôr do sol, com curtir e denunciar) fala com o serviço de `sunhub/` (Worker `vetor-sunhub`, ver `sunhub/LEIA-ME.md`).
Ao publicar versão nova, subir o número no rodapé da aba Tempo, nos `?v=` do `index.html` e do `sw.js` e no nome do cache. A imagem do link sai de `scripts/sunhub-og.svg`.

## Nova Aliança, preços de combustível (`/propostas/nova-alianca/`)

Prévia de app para a rede de postos (noindex). Telas por âncora: `#abastecer`, `#precos`, `#mapa`, `#cadastrar`, `#posto-CNPJ`.

- `dados.js`: postos do cadastro da ANP (02/01/2027) e preços do levantamento semanal (17 a 24/12/2026). Nono campo = 1 quando é da rede (lista do Instagram dela, 26/05/2026, casada pelo endereço); depois vêm o nome no registro da ANP e, em posto novo, a data da autorização.
- `servidor-postos/`: Worker `vetor-postos-nova-alianca` e banco D1 `nova-alianca-postos`, só deste app. Guarda posto e preço enviados por motorista, sem dado pessoal.
- Tirar do ar um envio errado: `UPDATE postos SET oculto=1 WHERE id=...` ou `UPDATE precos SET oculto=1 WHERE n=...`.
- Ao publicar, subir `VERSAO` no `app.js` e os `?v=` do `index.html`; a anterior vai para `arquivo/propostas/`.
