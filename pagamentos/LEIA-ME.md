# Serviço de pagamentos da Vetor

Cria o pagamento na InfinitePay ou no Mercado Pago e confere se ele caiu. Roda na Cloudflare da Vetor, no plano gratuito.
Endereço: https://vetor-pagamentos.vetorsolutions.workers.dev
O preço vem de `src/content/compra.ts`, nunca do navegador do cliente. Mudou o preço, publique o serviço de novo.

## Chaves que faltam

Colar em Cloudflare > Workers > vetor-pagamentos > Settings > Variables and Secrets > Add, tipo **Secret**:

| Nome | De onde vem | Para quê |
|---|---|---|
| `INFINITEPAY_KEY` | opcional, InfinitePay > Checkout > Configurações > API Keys | link que aceita um pagamento só |
| `MP_ACCESS_TOKEN` | Mercado Pago Developers > Suas integrações > aplicação > credenciais de produção | débito, boleto e saldo |

As chaves não vão para o código, o GitHub nem o chat.
A InfinitePay já funciona sem chave: a etapa de endereço foi desligada na conta.
Sem a do Mercado Pago, débito, boleto e saldo ficam fora da página. Se o serviço cair, tudo abre os links antigos.

O CPF do rodapé vem do secret `VENDEDOR_CPF` do GitHub (Settings > Secrets and variables > Actions) e aparece mascarado. Sem ele, a linha sai sem CPF.
Com a chave do Mercado Pago testada, mude `mercadopago` para `true` em `compra.ts`.

## Quem cuida de cada forma

| Forma | Onde |
|---|---|
| Pix, crédito, Apple Pay | InfinitePay |
| Débito, boleto, saldo Mercado Pago | Mercado Pago |
