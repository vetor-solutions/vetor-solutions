/* Empório DiCasa — Conta, pedidos e carrinho (DEMONSTRAÇÃO · Vetor Solutions)
 *
 * IMPORTANTE: este arquivo é de DEMONSTRAÇÃO.
 * - Não existe servidor: contas, sessões e pedidos ficam só no navegador
 *   (localStorage) do aparelho de quem testa.
 * - Nenhuma senha real, chave, token ou credencial está aqui.
 * - Nenhum pagamento real acontece. O "pagamento" é uma simulação de tela.
 * - Na versão oficial, login e pedidos ficam no servidor e o pagamento é feito
 *   no ambiente seguro do intermediador (ex.: Mercado Pago), nunca neste código.
 */
(function (global) {
  'use strict';

  const CHAVE_CONTAS = 'emporio_dicasa_contas_v1';
  const CHAVE_SESSAO = 'emporio_dicasa_sessao_v1';
  const CHAVE_PEDIDOS = 'emporio_dicasa_pedidos_v1';
  const CHAVE_CARRINHO = 'emporio_dicasa_carrinho_v1';
  const CHAVE_CATALOGO = 'emporio_dicasa_demo_v1';

  /* Conta de teste pública da demonstração (não é credencial real). */
  const CONTA_TESTE = {
    email: 'cliente@dicasa.test',
    senha: 'demo1234',
    nome: 'Maria (cliente de teste)',
  };

  /* ---------- utilidades ---------- */
  function ler(chave, padrao) {
    try {
      const bruto = localStorage.getItem(chave);
      return bruto ? JSON.parse(bruto) : padrao;
    } catch (_e) {
      return padrao;
    }
  }

  function gravar(chave, valor) {
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
      return true;
    } catch (_e) {
      return false;
    }
  }

  function formatarBRL(valor) {
    if (valor === null || valor === undefined || valor === '' || Number.isNaN(Number(valor))) return '';
    return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function formatarData(iso) {
    try {
      return new Date(iso).toLocaleString('pt-BR', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
      });
    } catch (_e) {
      return iso;
    }
  }

  function normalizarEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  function idadeEmAnos(nascimentoISO) {
    if (!nascimentoISO) return null;
    const n = new Date(nascimentoISO + 'T12:00:00');
    if (Number.isNaN(n.getTime())) return null;
    const hoje = new Date();
    let idade = hoje.getFullYear() - n.getFullYear();
    const m = hoje.getMonth() - n.getMonth();
    if (m < 0 || (m === 0 && hoje.getDate() < n.getDate())) idade -= 1;
    return idade;
  }

  async function hashSenha(email, senha) {
    const texto = `dicasa-demo|${normalizarEmail(email)}|${senha}`;
    if (global.crypto && global.crypto.subtle) {
      const buf = await global.crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    // Navegador sem crypto.subtle (página sem https): ofuscação simples, só demo.
    let h = 0;
    for (let i = 0; i < texto.length; i += 1) h = (h * 31 + texto.charCodeAt(i)) >>> 0;
    return 'fallback-' + h.toString(16);
  }

  /* ---------- pedidos fictícios da conta de teste ---------- */
  function pedidosSemente() {
    const agora = Date.now();
    const dia = 24 * 60 * 60 * 1000;
    return [
      {
        numero: 'DC-104871',
        email: CONTA_TESTE.email,
        nome: CONTA_TESTE.nome,
        criadoEm: new Date(agora - 9 * dia).toISOString(),
        itens: [
          { id: 'goiabada-em-barra-na-caixa-de-madeira', nome: 'Goiabada São Gonçalo 400 g', qtd: 2, preco: 38 },
          { id: 'carne-na-lata-900g', nome: 'Carne Suína na Lata', qtd: 1, preco: 81 },
        ],
        subtotal: 157,
        desconto: 3.14,
        frete: 0,
        total: 153.86,
        pagamento: 'pix',
        entrega: { tipo: 'retirada', rotulo: 'Retirar na loja' },
        status: 'entregue',
        ficticio: true,
      },
      {
        numero: 'DC-105233',
        email: CONTA_TESTE.email,
        nome: CONTA_TESTE.nome,
        criadoEm: new Date(agora - 2 * dia).toISOString(),
        itens: [
          { id: 'kit-caipirinha-275ml', nome: 'Kit Prosa Mineira Caipirinha', qtd: 1, preco: 120 },
        ],
        subtotal: 120,
        desconto: 0,
        frete: 12,
        total: 132,
        pagamento: 'cartao',
        entrega: { tipo: 'local', rotulo: 'Entrega em Três Corações' },
        status: 'enviado',
        ficticio: true,
      },
    ];
  }

  async function garantirSemente() {
    const contas = ler(CHAVE_CONTAS, null);
    if (Array.isArray(contas) && contas.some((c) => c.email === CONTA_TESTE.email)) return;
    const lista = Array.isArray(contas) ? contas : [];
    lista.push({
      id: 'conta-teste',
      nome: CONTA_TESTE.nome,
      email: CONTA_TESTE.email,
      telefone: '(35) 90000-0000',
      nascimento: '1988-05-14',
      marketing: false,
      senhaHash: await hashSenha(CONTA_TESTE.email, CONTA_TESTE.senha),
      criadoEm: new Date().toISOString(),
      teste: true,
    });
    gravar(CHAVE_CONTAS, lista);
    const pedidos = ler(CHAVE_PEDIDOS, []);
    if (!pedidos.some((p) => p.ficticio)) {
      gravar(CHAVE_PEDIDOS, pedidosSemente().concat(pedidos));
    }
  }

  /* ---------- contas e sessão ---------- */
  function contas() {
    return ler(CHAVE_CONTAS, []);
  }

  function usuarioAtual() {
    const sessao = ler(CHAVE_SESSAO, null);
    if (!sessao || !sessao.email) return null;
    return contas().find((c) => c.email === sessao.email) || null;
  }

  async function entrar(email, senha) {
    await garantirSemente();
    const e = normalizarEmail(email);
    const conta = contas().find((c) => c.email === e);
    const hash = await hashSenha(e, senha);
    // Mensagem única: não revela se o e-mail existe (mesma regra da loja oficial).
    if (!conta || conta.senhaHash !== hash) {
      return { ok: false, erro: 'E-mail ou senha não conferem.' };
    }
    gravar(CHAVE_SESSAO, { email: conta.email, desde: new Date().toISOString() });
    return { ok: true, conta };
  }

  async function cadastrar(dados) {
    await garantirSemente();
    const email = normalizarEmail(dados.email);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, erro: 'Informe um e-mail válido.' };
    if (!dados.nome || dados.nome.trim().length < 2) return { ok: false, erro: 'Informe seu nome.' };
    if (!dados.senha || dados.senha.length < 8) return { ok: false, erro: 'A senha precisa ter pelo menos 8 caracteres.' };
    const idade = idadeEmAnos(dados.nascimento);
    if (idade === null) return { ok: false, erro: 'Informe sua data de nascimento.' };
    if (idade < 0 || idade > 120) return { ok: false, erro: 'Confira a data de nascimento.' };
    const lista = contas();
    if (lista.some((c) => c.email === email)) {
      return { ok: false, erro: 'Não foi possível criar a conta com este e-mail. Se já tem cadastro, use Entrar.' };
    }
    const conta = {
      id: 'c-' + Date.now().toString(36),
      nome: dados.nome.trim(),
      email,
      telefone: String(dados.telefone || '').trim(),
      nascimento: dados.nascimento,
      marketing: Boolean(dados.marketing),
      senhaHash: await hashSenha(email, dados.senha),
      criadoEm: new Date().toISOString(),
    };
    lista.push(conta);
    gravar(CHAVE_CONTAS, lista);
    gravar(CHAVE_SESSAO, { email, desde: new Date().toISOString() });
    return { ok: true, conta };
  }

  function atualizarConta(campos) {
    const u = usuarioAtual();
    if (!u) return { ok: false };
    const lista = contas().map((c) => (c.email === u.email ? { ...c, ...campos } : c));
    gravar(CHAVE_CONTAS, lista);
    return { ok: true };
  }

  function sair() {
    try { localStorage.removeItem(CHAVE_SESSAO); } catch (_e) { /* ignora */ }
  }

  /* Exclui a conta e os pedidos dela deste aparelho (direito do titular, LGPD). */
  function excluirConta() {
    const u = usuarioAtual();
    if (!u) return;
    gravar(CHAVE_CONTAS, contas().filter((c) => c.email !== u.email));
    gravar(CHAVE_PEDIDOS, pedidos().filter((p) => p.email !== u.email));
    sair();
  }

  function podeComprarAlcool(conta) {
    const idade = idadeEmAnos(conta && conta.nascimento);
    return idade !== null && idade >= 18;
  }

  /* ---------- pedidos ---------- */
  function pedidos() {
    return ler(CHAVE_PEDIDOS, []);
  }

  function pedidosDoUsuario() {
    const u = usuarioAtual();
    if (!u) return [];
    return pedidos().filter((p) => p.email === u.email).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }

  function gerarNumeroPedido() {
    const n = 100000 + Math.floor(Math.random() * 899999);
    return 'DC-' + String(n);
  }

  function salvarPedido(pedido) {
    const lista = pedidos();
    lista.push(pedido);
    gravar(CHAVE_PEDIDOS, lista);
    return pedido;
  }

  function atualizarStatusPedido(numero, status) {
    const lista = pedidos().map((p) => (p.numero === numero ? { ...p, status, atualizadoEm: new Date().toISOString() } : p));
    gravar(CHAVE_PEDIDOS, lista);
  }

  const STATUS = {
    aguardando: 'Aguardando pagamento',
    pago: 'Pagamento aprovado',
    separando: 'Em separação',
    pronto: 'Pronto para retirada',
    enviado: 'Saiu para entrega',
    entregue: 'Entregue',
    cancelado: 'Cancelado',
  };

  const PAGAMENTO = {
    pix: 'Pix',
    cartao: 'Cartão de crédito',
    retirada: 'Pagar na retirada',
  };

  /* ---------- carrinho e catálogo ---------- */
  function lerCarrinho() {
    const arr = ler(CHAVE_CARRINHO, []);
    return Array.isArray(arr) ? arr : [];
  }

  function gravarCarrinho(itens) {
    gravar(CHAVE_CARRINHO, itens);
  }

  async function carregarCatalogo(prefixo) {
    const resp = await fetch((prefixo || '') + 'dados/produtos.json', { cache: 'no-store' });
    if (!resp.ok) throw new Error('Falha ao carregar o catálogo.');
    const base = await resp.json();
    const local = ler(CHAVE_CATALOGO, null);
    // Edições do painel valem só para a mesma versão do catálogo publicado.
    if (local && Array.isArray(local.produtos) && local.versao === base.versao) return local;
    return base;
  }

  global.DiCasaDemo = {
    CONTA_TESTE,
    CHAVES: { CHAVE_CONTAS, CHAVE_SESSAO, CHAVE_PEDIDOS, CHAVE_CARRINHO, CHAVE_CATALOGO },
    STATUS,
    PAGAMENTO,
    formatarBRL,
    formatarData,
    idadeEmAnos,
    garantirSemente,
    usuarioAtual,
    entrar,
    cadastrar,
    atualizarConta,
    sair,
    excluirConta,
    podeComprarAlcool,
    pedidos,
    pedidosDoUsuario,
    gerarNumeroPedido,
    salvarPedido,
    atualizarStatusPedido,
    lerCarrinho,
    gravarCarrinho,
    carregarCatalogo,
  };
})(window);
