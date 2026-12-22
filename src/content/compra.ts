const cpf = (globalThis.process?.env?.VENDEDOR_CPF ?? '').replace(/\D/g, '');
const digito = (n: number) => ([...cpf.slice(0, n)].reduce((s, d, i) => s + +d * (n + 1 - i), 0) * 10) % 11 % 10;
const cpfOk = cpf.length === 11 && !/^(\d)\1+$/.test(cpf) && digito(9) === +cpf[9] && digito(10) === +cpf[10];
if (cpf && !cpfOk) console.warn('::warning::VENDEDOR_CPF não confere; a página de compra fica fora do ar');

/** Pagamento fechado com a InfinitePay; o Mercado Pago entra com a chave. */
export const compra = {
  versao: '1.7',
  /** Sem o CPF do vendedor (secret VENDEDOR_CPF) a página não é gerada. */
  teste: !cpfOk,
  mercadopago: false,
  preco: 70,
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
    documento: cpfOk ? cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : '',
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
