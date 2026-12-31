# Feed de fotos do Sun Hub

Guarda as fotos, as curtidas e as denúncias do feed de `/sunhub/`. Roda na Cloudflare da Vetor, no plano gratuito.
Endereço: https://vetor-sunhub.vetorsolutions.workers.dev
Banco: D1 `vetor-sunhub` (tabelas em `banco.sql`). As fotos ficam no próprio banco, já reduzidas pelo navegador (até 1280 px e 430 KB).

## Regras

- Sem cadastro. O apelido (bicho + jeito) sai do identificador do aparelho, que só é guardado misturado com o segredo `SAL`.
- Até 5 fotos por aparelho e 12 por rede a cada 24 h; 300 no total por dia.
- 3 denúncias de aparelhos diferentes tiram a foto do feed.
- Quem postou pode apagar a própria foto.
- Cidade só entra se a pessoa marcar: o navegador manda a coordenada arredondada, o serviço pergunta o nome ao Nominatim e guarda só o nome.

## Moderação

Com o segredo `ADMIN` criado no painel (Workers > vetor-sunhub > Settings > Variables and Secrets), `POST /apagar` com `chave` igual a ele apaga qualquer foto. Sem o segredo, só o dono apaga.
Para ver ou tirar uma foto na mão: painel > D1 > vetor-sunhub > tabela `posts` (`oculto = 1` esconde).

## Publicar de novo

Ao enviar o `worker.js` pela API, manter os segredos (`keep_bindings: ["secret_text"]`), senão o `SAL` muda e os apelidos e curtidas antigos deixam de bater.
