/* Empório DiCasa — Checkout SIMULADO (DEMONSTRAÇÃO · Vetor Solutions)
 *
 * Nenhum pagamento real: não existe gateway, chave, token ou conta de
 * pagamento neste código. Os botões "Simular" apenas mudam a tela.
 * O passo a passo para ligar o pagamento real (Mercado Pago / Pix) está no
 * relatório da proposta.
 */
(function () {
  'use strict';

  const D = window.DiCasaDemo;
  const $ = (id) => document.getElementById(id);
  const brl = (v) => D.formatarBRL(v);

  const FRETE_LOCAL = 12;
  const PARCELAS_MAX = 3;

  let catalogo = null;
  let itens = [];
  let pedidoAtual = null;
  let timerToast = null;

  const estado = {
    passo: 1,
    cliente: null,
    entrega: 'retirada',
    frete: 0,
    freteCorreios: null,
    endereco: null,
    pagamento: 'pix',
    parcelas: 1,
  };

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(timerToast);
    timerToast = setTimeout(() => { el.hidden = true; }, 2600);
  }

  function pctPix() {
    const v = Number(catalogo?.config?.descontoPix);
    return Number.isNaN(v) ? 2 : Math.max(0, Math.min(50, v));
  }

  function pctTexto(p) { return `${String(p).replace('.', ',')}%`; }

  function temAlcool() {
    return itens.some((i) => i.prod.alcoolica);
  }

  function subtotal() {
    return itens.reduce((s, i) => s + (Number(i.prod.preco) || 0) * i.qtd, 0);
  }

  function valores() {
    const sub = subtotal();
    const frete = estado.frete || 0;
    const desconto = estado.pagamento === 'pix' ? Math.round(sub * pctPix()) / 100 : 0;
    return { sub, frete, desconto, total: Math.max(0, sub - desconto + frete) };
  }

  /* ---------- resumo lateral ---------- */
  function renderResumo() {
    const ul = $('resumo-itens');
    ul.textContent = '';
    itens.forEach(({ prod, qtd }) => {
      const li = document.createElement('li');
      li.className = 'resumo-item';
      if (prod.foto) {
        const img = document.createElement('img');
        img.src = prod.foto;
        img.alt = '';
        img.width = 48;
        img.height = 48;
        img.loading = 'lazy';
        li.appendChild(img);
      }
      const txt = document.createElement('span');
      txt.className = 'resumo-item__nome';
      txt.textContent = `${qtd}x ${prod.nome}`;
      const val = document.createElement('strong');
      val.textContent = brl((Number(prod.preco) || 0) * qtd);
      li.append(txt, val);
      ul.appendChild(li);
    });

    const v = valores();
    $('r-subtotal').textContent = brl(v.sub);
    $('r-frete').textContent = estado.entrega === 'correios' && estado.freteCorreios === null
      ? 'informe o CEP'
      : (v.frete ? brl(v.frete) : 'Grátis');
    $('r-desc-linha').hidden = v.desconto <= 0;
    $('r-desc-rotulo').textContent = `Desconto no Pix (${pctTexto(pctPix())})`;
    $('r-desconto').textContent = `− ${brl(v.desconto)}`;
    $('r-total').textContent = brl(v.total);

    // Preços na etapa de pagamento: o mesmo desconto da vitrine
    const sub = v.sub;
    const descPix = Math.round(sub * pctPix()) / 100;
    $('preco-pix').textContent = brl(sub - descPix + v.frete);
    $('txt-pix-desconto').textContent = pctPix() > 0
      ? `${pctTexto(pctPix())} de desconto, o mesmo anunciado na vitrine`
      : 'Aprovação na hora';
    $('preco-cartao').textContent = brl(sub + v.frete);
    $('preco-retirada').textContent = brl(sub + v.frete);
  }

  /* ---------- navegação entre passos ---------- */
  function irPara(passo) {
    estado.passo = passo;
    ['passo-1', 'passo-2', 'passo-3', 'passo-pagar', 'passo-4'].forEach((id) => { $(id).hidden = true; });
    const alvo = passo === 'pagar' ? 'passo-pagar' : `passo-${passo}`;
    $(alvo).hidden = false;
    const numero = passo === 'pagar' ? 3 : passo;
    document.querySelectorAll('.stepper li').forEach((li) => {
      const n = Number(li.dataset.passo);
      li.removeAttribute('aria-current');
      li.classList.toggle('feito', n < numero);
      if (n === numero) li.setAttribute('aria-current', 'step');
    });
    $('r-editar').hidden = passo === 4 || passo === 'pagar';
    const h = $(alvo).querySelector('h2');
    if (h) {
      h.setAttribute('tabindex', '-1');
      h.focus({ preventScroll: true });
    }
    $(alvo).scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function erro(id, msg) {
    $(id).textContent = msg || '';
    $(id).hidden = !msg;
  }

  /* ---------- passo 1: identificação ---------- */
  function prepararPasso1() {
    const u = D.usuarioAtual();
    $('cv-nasc-bloco').hidden = !temAlcool();
    if (u) {
      $('p1-logado').hidden = false;
      $('p1-visitante').hidden = true;
      $('p1-nome').textContent = u.nome;
      $('p1-email').textContent = u.email;
    } else {
      $('p1-logado').hidden = true;
      $('p1-visitante').hidden = false;
    }
  }

  function validarPasso1() {
    const u = D.usuarioAtual();
    if (u) {
      if (temAlcool() && !D.podeComprarAlcool(u)) {
        return 'Seu cadastro indica menos de 18 anos. Bebidas alcoólicas não podem ser vendidas para você: remova esses itens do carrinho para continuar.';
      }
      estado.cliente = { nome: u.nome, email: u.email, telefone: u.telefone || '', conta: true };
      return null;
    }
    const nome = $('cv-nome').value.trim();
    const email = $('cv-email').value.trim().toLowerCase();
    const tel = $('cv-telefone').value.replace(/\D/g, '');
    if (nome.length < 2) return 'Informe seu nome.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Informe um e-mail válido.';
    if (tel.length < 10) return 'Informe um celular com DDD.';
    if (temAlcool()) {
      const idade = D.idadeEmAnos($('cv-nascimento').value);
      if (idade === null) return 'Informe sua data de nascimento (o carrinho tem bebida alcoólica).';
      if (idade < 0 || idade > 120) return 'Confira a data de nascimento.';
      if (idade < 18) return 'Bebidas alcoólicas são vendidas só para maiores de 18 anos. Remova esses itens do carrinho para continuar.';
    }
    estado.cliente = { nome, email, telefone: $('cv-telefone').value.trim(), conta: false };
    return null;
  }

  /* ---------- passo 2: entrega ---------- */
  function cepLimpo() { return $('end-cep').value.replace(/\D/g, ''); }

  function cepTresCoracoes(cep) {
    const n = Number(cep);
    return cep.length === 8 && n >= 37410000 && n <= 37419999;
  }

  /* Tabela fictícia de frete para a demonstração (na oficial: cálculo do Melhor Envio/Correios). */
  function freteCorreiosDemo(cep) {
    const r = Number(cep[0]);
    if (r === 3) return 24.9; // MG
    if (r === 0 || r === 1 || r === 2) return 32.9; // SP, RJ, ES
    return 44.9;
  }

  function atualizarEntrega() {
    const tipo = document.querySelector('input[name="entrega"]:checked').value;
    estado.entrega = tipo;
    $('bloco-endereco').hidden = tipo === 'retirada';
    $('opcao-retirada').hidden = tipo !== 'retirada';
    if (tipo !== 'retirada' && estado.pagamento === 'retirada') {
      estado.pagamento = 'pix';
      document.querySelector('input[name="pagamento"][value="pix"]').checked = true;
    }
    const cep = cepLimpo();
    if (tipo === 'retirada') {
      estado.frete = 0;
      $('info-frete').textContent = '';
    } else if (tipo === 'local') {
      estado.frete = FRETE_LOCAL;
      $('info-frete').textContent = cep.length === 8 && !cepTresCoracoes(cep)
        ? 'Esse CEP não é de Três Corações. Escolha “Envio para outras cidades”.'
        : 'Entrega local para CEPs de Três Corações (37410-000 a 37419-999).';
    } else {
      if (cep.length === 8) {
        estado.freteCorreios = freteCorreiosDemo(cep);
        estado.frete = estado.freteCorreios;
        $('preco-correios').textContent = brl(estado.frete);
        $('info-frete').textContent = cepTresCoracoes(cep)
          ? `Esse CEP é de Três Corações: a “Entrega em Três Corações” sai por ${brl(FRETE_LOCAL)}.`
          : `Frete calculado para o CEP ${cep.slice(0, 5)}-${cep.slice(5)}: ${brl(estado.frete)} (valor de exemplo).`;
      } else {
        estado.freteCorreios = null;
        estado.frete = 0;
        $('preco-correios').textContent = 'Pelo CEP';
        $('info-frete').textContent = 'Digite o CEP para calcular o frete.';
      }
    }
    renderResumo();
  }

  function validarPasso2() {
    if (estado.entrega === 'retirada') {
      estado.endereco = null;
      return null;
    }
    const cep = cepLimpo();
    if (cep.length !== 8) return 'Informe um CEP com 8 números.';
    if (estado.entrega === 'local' && !cepTresCoracoes(cep)) return 'A entrega local é só para Três Corações. Escolha “Envio para outras cidades”.';
    const rua = $('end-rua').value.trim();
    const numero = $('end-numero').value.trim();
    const cidade = $('end-cidade').value.trim();
    if (!rua) return 'Informe a rua e o bairro.';
    if (!numero) return 'Informe o número.';
    if (!cidade) return 'Informe a cidade.';
    estado.endereco = { cep, rua, numero, cidade, complemento: $('end-complemento').value.trim() };
    return null;
  }

  /* ---------- passo 3: pagamento ---------- */
  function atualizarPagamento() {
    estado.pagamento = document.querySelector('input[name="pagamento"]:checked').value;
    $('bloco-parcelas').hidden = estado.pagamento !== 'cartao';
    const total = valores().total;
    const sel = $('parcelas');
    const atual = Number(sel.value) || 1;
    sel.textContent = '';
    for (let n = 1; n <= PARCELAS_MAX; n += 1) {
      const op = document.createElement('option');
      op.value = String(n);
      op.textContent = `${n}x de ${brl(total / n)} sem juros`;
      sel.appendChild(op);
    }
    sel.value = String(Math.min(atual, PARCELAS_MAX));
    estado.parcelas = Number(sel.value);
    renderResumo();
  }

  /* Desenho com aparência de QR, gerado ao acaso. NÃO é um código Pix válido. */
  function desenharQrDemo(semente) {
    const n = 25;
    let x = 0;
    for (let i = 0; i < semente.length; i += 1) x = (x * 33 + semente.charCodeAt(i)) >>> 0;
    const rand = () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
    const finder = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
    let rects = '';
    for (let r = 0; r < n; r += 1) {
      for (let c = 0; c < n; c += 1) {
        if (finder(r, c)) continue;
        if (rand() > 0.52) rects += `<rect x="${c}" y="${r}" width="1" height="1"/>`;
      }
    }
    const quadro = (ox, oy) => `<rect x="${ox}" y="${oy}" width="7" height="7"/><rect x="${ox + 1}" y="${oy + 1}" width="5" height="5" fill="#fff"/><rect x="${ox + 2}" y="${oy + 2}" width="3" height="3"/>`;
    $('pix-qr').innerHTML = `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" width="200" height="200" shape-rendering="crispEdges" aria-hidden="true"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="#fff"/><g fill="#2B1D18">${rects}${quadro(0, 0)}${quadro(n - 7, 0)}${quadro(0, n - 7)}</g></svg>`;
  }

  function montarPedido(status) {
    const v = valores();
    const rotulos = { retirada: 'Retirar na loja', local: 'Entrega em Três Corações', correios: 'Envio para outras cidades' };
    return {
      numero: D.gerarNumeroPedido(),
      email: estado.cliente.email,
      nome: estado.cliente.nome,
      telefone: estado.cliente.telefone,
      contaCliente: estado.cliente.conta,
      criadoEm: new Date().toISOString(),
      itens: itens.map(({ prod, qtd }) => ({ id: prod.id, nome: prod.nome, qtd, preco: Number(prod.preco) || 0 })),
      subtotal: v.sub,
      desconto: v.desconto,
      frete: v.frete,
      total: v.total,
      pagamento: estado.pagamento,
      parcelas: estado.pagamento === 'cartao' ? estado.parcelas : null,
      entrega: { tipo: estado.entrega, rotulo: rotulos[estado.entrega], endereco: estado.endereco },
      status,
      demo: true,
    };
  }

  function concluir(statusFinal) {
    if (!pedidoAtual || pedidoAtual.salvo) return; // evita gravar o mesmo pedido duas vezes
    pedidoAtual.status = statusFinal;
    pedidoAtual.salvo = true;
    D.salvarPedido(pedidoAtual);
    D.gravarCarrinho([]);
    $('ok-numero').textContent = pedidoAtual.numero;
    const textos = {
      retirada: 'Avisamos pelo WhatsApp quando o pedido estiver separado. É só retirar na loja da Av. Des. José Alberto Weiss de Andrade, 664.',
      local: 'O pedido sai para entrega em Três Corações e você recebe o aviso pelo WhatsApp.',
      correios: 'Assim que postarmos, você recebe o código de rastreio por e-mail.',
    };
    const pag = pedidoAtual.pagamento === 'retirada'
      ? ' O pagamento é feito no balcão, na retirada.'
      : ` Pagamento: ${D.PAGAMENTO[pedidoAtual.pagamento]}${pedidoAtual.parcelas ? ` em ${pedidoAtual.parcelas}x` : ''}, total ${brl(pedidoAtual.total)}.`;
    $('ok-texto').textContent = textos[pedidoAtual.entrega.tipo] + pag;
    $('ok-conta').hidden = !pedidoAtual.contaCliente;
    irPara(4);
  }

  function confirmarPedido() {
    const status = estado.pagamento === 'retirada' ? 'separando' : 'aguardando';
    pedidoAtual = montarPedido(status);
    if (estado.pagamento === 'retirada') {
      concluir('separando');
      return;
    }
    $('pagar-pix').hidden = estado.pagamento !== 'pix';
    $('pagar-cartao').hidden = estado.pagamento !== 'cartao';
    $('msg-recusa').hidden = true;
    if (estado.pagamento === 'pix') {
      $('pix-total').textContent = brl(pedidoAtual.total);
      desenharQrDemo(pedidoAtual.numero);
      $('pix-copia').value = `DEMONSTRACAO-SEM-VALOR-EMPORIO-DICASA-${pedidoAtual.numero}`;
    } else {
      $('cartao-total').textContent = `${brl(pedidoAtual.total)} em ${estado.parcelas}x de ${brl(pedidoAtual.total / estado.parcelas)}`;
    }
    irPara('pagar');
  }

  /* ---------- início ---------- */
  async function init() {
    await D.garantirSemente();
    try {
      catalogo = await D.carregarCatalogo('');
    } catch (_e) {
      $('carrinho-vazio').hidden = false;
      return;
    }
    itens = D.lerCarrinho()
      .map((it) => {
        const prod = catalogo.produtos.find((p) => p.id === it.id);
        return prod && prod.disponivel !== false ? { prod, qtd: Math.max(1, Number(it.qtd) || 1) } : null;
      })
      .filter(Boolean);

    if (!itens.length) {
      $('carrinho-vazio').hidden = false;
      document.querySelector('.stepper').hidden = true;
      return;
    }
    $('checkout-grade').hidden = false;

    prepararPasso1();
    renderResumo();
    atualizarPagamento();

    $('p1-continuar').addEventListener('click', () => {
      const e = validarPasso1();
      erro('p1-erro', e);
      if (!e) irPara(2);
    });

    document.querySelectorAll('input[name="entrega"]').forEach((r) => r.addEventListener('change', atualizarEntrega));
    $('end-cep').addEventListener('input', () => {
      const c = cepLimpo().slice(0, 8);
      $('end-cep').value = c.length > 5 ? `${c.slice(0, 5)}-${c.slice(5)}` : c;
      const cidade = $('end-cidade');
      if (c.length === 8 && cepTresCoracoes(c) && !cidade.value) {
        cidade.value = 'Três Corações/MG';
        cidade.dataset.auto = '1';
      } else if (c.length === 8 && !cepTresCoracoes(c) && cidade.dataset.auto === '1') {
        cidade.value = '';
        cidade.dataset.auto = '';
      }
      atualizarEntrega();
    });
    $('p2-continuar').addEventListener('click', () => {
      const e = validarPasso2();
      erro('p2-erro', e);
      if (!e) {
        atualizarPagamento();
        irPara(3);
      }
    });

    document.querySelectorAll('input[name="pagamento"]').forEach((r) => r.addEventListener('change', atualizarPagamento));
    $('parcelas').addEventListener('change', () => { estado.parcelas = Number($('parcelas').value) || 1; });
    $('p3-confirmar').addEventListener('click', confirmarPedido);

    document.querySelectorAll('[data-voltar]').forEach((b) => {
      b.addEventListener('click', () => irPara(Number(b.dataset.voltar)));
    });

    $('btn-copiar-pix').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('pix-copia').value);
        toast('Código copiado (de demonstração, sem valor).');
      } catch (_e) {
        $('pix-copia').select();
        toast('Selecione e copie o código.');
      }
    });
    $('btn-simular-pix').addEventListener('click', () => concluir('pago'));
    $('btn-simular-cartao').addEventListener('click', () => concluir('pago'));
    $('btn-simular-recusa').addEventListener('click', () => { $('msg-recusa').hidden = false; });
    $('btn-trocar-pagamento').addEventListener('click', () => {
      pedidoAtual = null; // o pedido só é gravado quando o pagamento é aprovado
      irPara(3);
    });
    $('end-cidade').addEventListener('input', () => { $('end-cidade').dataset.auto = ''; });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
