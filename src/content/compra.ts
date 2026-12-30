/** Rodapé: só o começo e o fim do CPF, vindos do secret VENDEDOR_CPF. Vazio = não aparece. */
const cpf = (globalThis.process?.env?.VENDEDOR_CPF ?? '').match(/^\s*(\d{3})\D?[\d*]{3}\D?[\d*]{3}\D?(\d{2})\s*$/);

/** Pagamento fechado com a InfinitePay; o Mercado Pago entra com a chave. */
export const compra = {
  versao: '1.9',
  /** true = a página não é gerada. */
  teste: false,
  mercadopago: false,
  preco: 70,
  jogos: { espiao: { preco: 4.9, titulo: 'Jogo Espião completo' }, seita: { preco: 4.9, titulo: 'Jogo Seita completo' } },
  /** Endereço do serviço de pagamentos (pasta pagamentos/). Vazio = usa os links abaixo. */
  servico: 'https://vetor-pagamentos.vetorsolutions.workers.dev',
  links: {
    infinitepay: 'https://loja.infinitepay.io/mauricio_veiga/iur7595-vetorizacao-de-logo',
    mercadopago: 'https://mpago.la/339i75j',
  },
  meios: [
    { id: 'pix', por: 'infinitepay', nome: 'Pix', logo: 'pix.svg' },
    { id: 'credito', por: 'infinitepay', nome: 'Crédito até 12x' },
    { id: 'debito', por: 'mercadopago', nome: 'Débito' },
    { id: 'apple', por: 'infinitepay', nome: 'Apple Pay', logo: 'apple-pay.svg', soLogo: true },
    { id: 'boleto', por: 'mercadopago', nome: 'Boleto' },
    { id: 'saldo', por: 'mercadopago', nome: 'Saldo Mercado Pago', logo: 'mercadopago.svg', soLogo: true },
  ] as { id: string; por: 'infinitepay' | 'mercadopago'; nome: string; logo?: string; soLogo?: boolean }[],
  prazo: 'até 5 dias úteis',
  ajustes: 'uma rodada de ajustes',
  /** Aviso opcional acima do botão. Vazio = não aparece. */
  aviso: '',
  vendedor: {
    nome: 'Mauricio Pereira do Amaral Veiga',
    documento: cpf ? `${cpf[1]}.***.***-${cpf[2]}` : '',
    email: 'vetorsolutions@gmail.com',
  },
  recebe: [
    'Sua logo redesenhada em vetor, fiel à original',
    'SVG e PDF para gráfica, fachada e bordado',
    'PNG com fundo transparente para as redes',
    'Versões para fundo claro e para fundo escuro',
  ],
};

export const meios = compra.meios.filter((m) => compra.mercadopago || m.por !== 'mercadopago');
