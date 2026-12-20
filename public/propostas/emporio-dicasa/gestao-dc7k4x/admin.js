/* Painel Admin Simples — Empório DiCasa (Proposta Vetor Solutions) */
(function () {
  'use strict';

  let estado = null;
  let filtroEstoque = 'todos';
  let filtroPedido = 'abertos';

  /* DEMONSTRAÇÃO: usuário "lojista" e senha de teste entregue pela Vetor.
   * Só o resumo (hash SHA-256) fica no código. Isto NÃO é segurança real:
   * na versão oficial o login é conferido no servidor. */
  const HASH_ACESSO_DEMO = '30297bf4cc211fbc48b9129b16524bbf66df7dc1f47c502984263e8a03e88b4a';
  const CHAVE_SESSAO_ADMIN = 'emporio_admin_demo_ativo';

  async function sha256(texto) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let timerToast = null;

  const $ = (id) => document.getElementById(id);

  function normalizar(texto) {
    return String(texto || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function formatarBRL(valor) {
    if (valor === null || valor === undefined || valor === '' || Number.isNaN(Number(valor))) {
      return 'Consultar';
    }
    return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function caminhoImg(foto) {
    if (!foto) return '';
    if (/^https?:\/\//i.test(foto) || foto.startsWith('../') || foto.startsWith('data:')) return foto;
    return '../' + foto;
  }

  function mostrarToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(timerToast);
    timerToast = setTimeout(() => {
      el.hidden = true;
    }, 2800);
  }

  function nomeGrupo(gid) {
    const cat = (estado.categorias || []).find((c) => c.id === gid);
    return cat ? cat.nome : gid;
  }

  function criarImg(foto, alt, cls) {
    if (!foto) {
      const div = document.createElement('div');
      div.className = cls || 'item-prod__img';
      div.style.display = 'flex';
      div.style.alignItems = 'center';
      div.style.justifyContent = 'center';
      div.style.fontSize = '0.72rem';
      div.style.color = '#5C463D';
      div.textContent = 'Sem foto';
      return div;
    }
    const img = document.createElement('img');
    img.src = caminhoImg(foto);
    img.alt = alt || '';
    img.className = cls || 'item-prod__img';
    img.loading = 'lazy';
    img.width = 64;
    img.height = 64;
    return img;
  }

  /* ---- Fallback click-outside para <dialog closedby="any"> ---- */
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const fora = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
      let pressionouFora = false;
      dialog.addEventListener('pointerdown', (e) => { pressionouFora = fora(e, dialog); });
      dialog.addEventListener('pointerup', (e) => { if (pressionouFora && fora(e, dialog)) dialog.close(); });
    });
  }

  /* ---- Abas ---- */
  function ativarAba(nome) {
    const mapa = {
      produtos: { btn: 'tab-produtos', panel: 'painel-produtos' },
      estoque: { btn: 'tab-estoque', panel: 'painel-estoque' },
      destaques: { btn: 'tab-destaques', panel: 'painel-destaques' },
      pedidos: { btn: 'tab-pedidos', panel: 'painel-pedidos' },
    };
    Object.entries(mapa).forEach(([chave, ids]) => {
      const ativo = chave === nome;
      $(ids.btn).setAttribute('aria-selected', String(ativo));
      $(ids.panel).hidden = !ativo;
    });
  }

  /* ---- Tela 1: Produtos ---- */
  function renderProdutos() {
    const termo = normalizar($('busca-produtos').value.trim());
    const lista = $('lista-produtos');
    lista.textContent = '';

    const filtrados = estado.produtos.filter((p) => {
      if (!termo) return true;
      return normalizar(p.nome + ' ' + p.marca + ' ' + nomeGrupo(p.grupo)).includes(termo);
    });

    $('resumo-produtos').textContent = `${filtrados.length} de ${estado.produtos.length} produtos`;

    filtrados.forEach((p) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'item-prod';
      btn.addEventListener('click', () => abrirEditor(p));

      btn.appendChild(criarImg(p.foto, p.nome, 'item-prod__img'));

      const info = document.createElement('div');
      info.className = 'item-prod__info';
      const nome = document.createElement('p');
      nome.className = 'item-prod__nome';
      nome.textContent = p.nome;
      const meta = document.createElement('p');
      meta.className = 'item-prod__meta';
      meta.textContent = `${nomeGrupo(p.grupo)} · ${p.disponivel ? 'Tem' : 'Acabou'}`;
      info.append(nome, meta);

      const preco = document.createElement('div');
      preco.className = 'item-prod__preco';
      preco.textContent = formatarBRL(p.preco);

      btn.append(info, preco);
      li.appendChild(btn);
      lista.appendChild(li);
    });
  }

  function preencherSelectCategorias() {
    const sel = $('prod-grupo');
    sel.textContent = '';
    estado.categorias.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = c.nome;
      sel.appendChild(opt);
    });
  }

  function atualizarPreviaFoto() {
    const url = $('prod-foto').value.trim();
    const img = $('prod-foto-previa');
    if (url) {
      img.src = caminhoImg(url);
      img.hidden = false;
    } else {
      img.hidden = true;
    }
  }

  function abrirEditor(produto) {
    preencherSelectCategorias();
    const novo = !produto;
    $('editor-titulo').textContent = novo ? 'Novo produto' : 'Editar produto';
    $('prod-id').value = novo ? '' : produto.id;
    $('prod-nome').value = novo ? '' : produto.nome;
    $('prod-preco').value = novo || produto.preco === null ? '' : Number(produto.preco).toFixed(2);
    $('prod-grupo').value = novo ? (estado.categorias[0]?.id || 'emporio') : produto.grupo;
    $('prod-foto').value = novo ? '' : (produto.foto || '');
    $('prod-descricao').value = novo ? '' : (produto.descricao || '');
    atualizarPreviaFoto();
    $('modal-editor').showModal();
  }

  async function salvarProdutoForm(e) {
    e.preventDefault();
    const idAtual = $('prod-id').value.trim();
    const nome = $('prod-nome').value.trim();
    if (!nome) return;

    const precoStr = $('prod-preco').value.trim();
    const preco = precoStr === '' ? null : Number(Number(precoStr).toFixed(2));
    const grupo = $('prod-grupo').value;
    const foto = $('prod-foto').value.trim();
    const descricao = $('prod-descricao').value.trim();

    const slug = idAtual || normalizar(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36).slice(-4);
    const existente = estado.produtos.find((p) => p.id === idAtual);

    const payload = {
      id: slug,
      slug,
      nome,
      nomeOriginal: existente ? existente.nomeOriginal : nome,
      preco,
      grupo,
      categoriaOriginal: existente ? existente.categoriaOriginal : nomeGrupo(grupo),
      marca: existente ? existente.marca : '',
      foto,
      fotoW: existente && existente.foto === foto ? existente.fotoW : 600,
      fotoH: existente && existente.foto === foto ? existente.fotoH : 600,
      descricao,
      disponivel: existente ? existente.disponivel : true,
      quantidade: existente ? existente.quantidade : null,
      alcoolica: grupo === 'bebidas' || (existente ? existente.alcoolica : false),
    };

    try {
      const res = await window.ConectorPlanilha.salvar(payload);
      estado = res.estado || (await window.ConectorPlanilha.listar());
      $('modal-editor').close();
      renderTudo();
      mostrarToast(idAtual ? 'Produto salvo neste aparelho.' : 'Novo produto adicionado.');
    } catch (err) {
      mostrarToast(err.message || 'Erro ao salvar produto.');
    }
  }

  /* ---- Tela 2: Estoque ---- */
  function renderEstoque() {
    const termo = normalizar($('busca-estoque').value.trim());
    const lista = $('lista-estoque');
    lista.textContent = '';

    const filtrados = estado.produtos.filter((p) => {
      if (filtroEstoque === 'tem' && !p.disponivel) return false;
      if (filtroEstoque === 'acabou' && p.disponivel) return false;
      if (!termo) return true;
      return normalizar(p.nome + ' ' + nomeGrupo(p.grupo)).includes(termo);
    });

    const totalTem = estado.produtos.filter((p) => p.disponivel).length;
    const totalAcabou = estado.produtos.length - totalTem;
    $('resumo-estoque').textContent = `${filtrados.length} mostrados · ${totalTem} disponíveis · ${totalAcabou} esgotados`;

    filtrados.forEach((p) => {
      const li = document.createElement('li');
      li.className = 'item-estoque';

      li.appendChild(criarImg(p.foto, p.nome, 'item-prod__img'));

      const info = document.createElement('div');
      info.className = 'item-prod__info';
      const nome = document.createElement('p');
      nome.className = 'item-prod__nome';
      nome.textContent = p.nome;
      const meta = document.createElement('p');
      meta.className = 'item-prod__meta';
      meta.textContent = `${nomeGrupo(p.grupo)} · ${formatarBRL(p.preco)}`;
      info.append(nome, meta);

      const controles = document.createElement('div');
      controles.className = 'item-estoque__controles';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = p.disponivel ? 'toggle-estoque' : 'toggle-estoque toggle-estoque--acabou';
      btn.setAttribute('aria-pressed', String(!p.disponivel));
      btn.setAttribute('aria-label', `${p.nome}: ${p.disponivel ? 'Tem' : 'Acabou'}. Toque para alternar`);
      btn.textContent = p.disponivel ? 'Tem' : 'Acabou';

      const qtdWrap = document.createElement('div');
      qtdWrap.className = 'qtd-wrap';
      const lbl = document.createElement('label');
      lbl.htmlFor = `qtd-${p.id}`;
      lbl.textContent = 'Qtd. (opcional)';
      const inp = document.createElement('input');
      inp.id = `qtd-${p.id}`;
      inp.type = 'number';
      inp.min = '0';
      inp.step = '1';
      inp.inputMode = 'numeric';
      inp.className = 'qtd-input';
      inp.placeholder = '—';
      inp.value = p.quantidade === null || p.quantidade === undefined ? '' : String(p.quantidade);

      btn.addEventListener('click', async () => {
        const novoDisp = !p.disponivel;
        const qtdVal = inp.value.trim() === '' ? null : Number(inp.value);
        try {
          const res = await window.ConectorPlanilha.estoque(p.id, novoDisp, qtdVal);
          estado = res.estado;
          renderEstoque();
          renderProdutos();
          mostrarToast(`${p.nome}: marcado como ${novoDisp ? 'Tem' : 'Acabou'}.`);
        } catch (err) {
          mostrarToast(err.message || 'Erro ao atualizar estoque.');
        }
      });

      inp.addEventListener('change', async () => {
        const val = inp.value.trim();
        const qtdVal = val === '' ? null : Math.max(0, Math.floor(Number(val)));
        const disp = qtdVal === 0 ? false : p.disponivel;
        try {
          const res = await window.ConectorPlanilha.estoque(p.id, disp, qtdVal);
          estado = res.estado;
          renderEstoque();
          mostrarToast('Quantidade salva neste aparelho.');
        } catch (err) {
          mostrarToast(err.message || 'Erro ao salvar quantidade.');
        }
      });

      qtdWrap.append(lbl, inp);
      controles.append(btn, qtdWrap);
      li.append(info, controles);
      lista.appendChild(li);
    });
  }

  /* ---- Tela 3: Destaques e Banner ---- */
  function preencherFormBanner() {
    const cfg = estado.config || {};
    $('cfg-titulo').value = cfg.bannerTitulo || '';
    $('cfg-subtitulo').value = cfg.bannerSubtitulo || '';
    $('cfg-pix').value = cfg.descontoPix !== undefined ? cfg.descontoPix : 2;
    $('cfg-nota').value = cfg.notaGoogle || '';
    $('cfg-horario').value = cfg.horario || '';
    $('cfg-whatsapp').value = cfg.whatsapp || '';
    $('cfg-ocultar').checked = cfg.ocultarEsgotados !== false;
  }

  function renderDestaques() {
    const ativos = new Set(estado.destaques || []);
    $('contador-destaques').textContent = `${ativos.size} de 6`;

    const termo = normalizar($('busca-destaques').value.trim());
    const lista = $('lista-destaques');
    lista.textContent = '';

    // Ativos sempre no topo para facilitar revisão
    const ordenados = [...estado.produtos].sort((a, b) => {
      const aa = ativos.has(a.slug) ? 0 : 1;
      const bb = ativos.has(b.slug) ? 0 : 1;
      return aa - bb;
    });

    const filtrados = ordenados.filter((p) => {
      if (!termo) return true;
      return normalizar(p.nome + ' ' + nomeGrupo(p.grupo)).includes(termo);
    });

    filtrados.forEach((p) => {
      const marcado = ativos.has(p.slug);
      const li = document.createElement('li');
      li.className = marcado ? 'item-destaque item-destaque--ativo' : 'item-destaque';

      li.appendChild(criarImg(p.foto, p.nome, ''));

      const info = document.createElement('div');
      info.className = 'item-prod__info';
      const nome = document.createElement('p');
      nome.className = 'item-prod__nome';
      nome.textContent = p.nome;
      const meta = document.createElement('p');
      meta.className = 'item-prod__meta';
      meta.textContent = `${formatarBRL(p.preco)} · ${p.disponivel ? 'Tem' : 'Acabou'}`;
      info.append(nome, meta);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = marcado ? 'btn-destaque btn-destaque--ativo' : 'btn-destaque';
      btn.setAttribute('aria-pressed', String(marcado));
      btn.textContent = marcado ? 'Na vitrine' : 'Destacar';

      btn.addEventListener('click', async () => {
        const listaAtual = [...(estado.destaques || [])];
        const idx = listaAtual.indexOf(p.slug);
        if (idx >= 0) {
          listaAtual.splice(idx, 1);
        } else {
          if (listaAtual.length >= 6) {
            mostrarToast('Limite de 6 destaques. Remova um antes de adicionar outro.');
            return;
          }
          listaAtual.push(p.slug);
        }
        try {
          const res = await window.ConectorPlanilha.salvarConfig(estado.config, listaAtual);
          estado = res.estado;
          renderDestaques();
          mostrarToast(idx >= 0 ? 'Removido da vitrine.' : 'Adicionado à vitrine.');
        } catch (err) {
          mostrarToast(err.message || 'Erro ao atualizar destaques.');
        }
      });

      li.append(info, btn);
      lista.appendChild(li);
    });
  }

  async function salvarBannerForm(e) {
    e.preventDefault();
    const pix = Number($('cfg-pix').value);
    const novoConfig = {
      bannerTitulo: $('cfg-titulo').value.trim(),
      bannerSubtitulo: $('cfg-subtitulo').value.trim(),
      descontoPix: Number.isNaN(pix) ? 2 : Math.max(0, Math.min(50, pix)),
      notaGoogle: $('cfg-nota').value.trim(),
      horario: $('cfg-horario').value.trim(),
      whatsapp: $('cfg-whatsapp').value.replace(/\D/g, ''),
      ocultarEsgotados: $('cfg-ocultar').checked,
    };
    try {
      const res = await window.ConectorPlanilha.salvarConfig(novoConfig, estado.destaques);
      estado = res.estado;
      mostrarToast('Banner e desconto do Pix salvos neste aparelho.');
    } catch (err) {
      mostrarToast(err.message || 'Erro ao salvar configurações.');
    }
  }

  /* ---- Tela 4: Pedidos ---- */
  const ABERTOS = ['aguardando', 'pago', 'separando', 'pronto', 'enviado'];

  function renderPedidos() {
    const D = window.DiCasaDemo;
    const ul = $('lista-pedidos-admin');
    ul.textContent = '';
    const todos = D.pedidos().slice().sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
    const abertos = todos.filter((p) => ABERTOS.includes(p.status));
    const lista = filtroPedido === 'abertos' ? abertos : todos;
    $('badge-pedidos').textContent = String(abertos.length);
    $('badge-pedidos').hidden = abertos.length === 0;
    $('resumo-pedidos').textContent = `${lista.length} ${lista.length === 1 ? 'pedido' : 'pedidos'} · ${abertos.length} em aberto`;

    lista.forEach((p) => {
      const li = document.createElement('li');
      li.className = 'item-pedido';
      const topo = document.createElement('div');
      topo.className = 'item-pedido__topo';
      const n = document.createElement('strong');
      n.textContent = p.numero;
      const total = document.createElement('span');
      total.className = 'item-prod__preco';
      total.textContent = formatarBRL(p.total);
      topo.append(n, total);

      const meta = document.createElement('p');
      meta.className = 'item-prod__meta';
      meta.textContent = `${D.formatarData(p.criadoEm)} · ${p.nome || 'Cliente'} · ${D.PAGAMENTO[p.pagamento] || p.pagamento} · ${p.entrega?.rotulo || ''}`;

      const itens = document.createElement('p');
      itens.className = 'item-pedido__itens';
      itens.textContent = (p.itens || []).map((i) => `${i.qtd}x ${i.nome}`).join(' · ');

      const rot = document.createElement('label');
      rot.className = 'item-pedido__status';
      const span = document.createElement('span');
      span.textContent = 'Situação';
      const sel = document.createElement('select');
      sel.setAttribute('aria-label', `Situação do pedido ${p.numero}`);
      Object.entries(D.STATUS).forEach(([k, v]) => {
        const op = document.createElement('option');
        op.value = k;
        op.textContent = v;
        sel.appendChild(op);
      });
      sel.value = p.status;
      sel.addEventListener('change', () => {
        D.atualizarStatusPedido(p.numero, sel.value);
        mostrarToast(`Pedido ${p.numero}: ${D.STATUS[sel.value]}.`);
        renderPedidos();
      });
      rot.append(span, sel);

      li.append(topo, meta, itens, rot);
      if (p.ficticio) {
        const f = document.createElement('p');
        f.className = 'item-prod__meta';
        f.textContent = 'Pedido fictício da conta de teste.';
        li.appendChild(f);
      }
      ul.appendChild(li);
    });

    if (!lista.length) {
      const li = document.createElement('li');
      li.className = 'resumo-lista';
      li.textContent = 'Nenhum pedido em aberto. Faça uma compra de teste na loja para ver aparecer aqui.';
      ul.appendChild(li);
    }
  }

  function renderTudo() {
    renderPedidos();
    renderProdutos();
    renderEstoque();
    preencherFormBanner();
    renderDestaques();
  }

  async function entrarDemo() {
    try {
      await window.DiCasaDemo.garantirSemente();
      estado = await window.ConectorPlanilha.listar();
      sessionStorage.setItem(CHAVE_SESSAO_ADMIN, HASH_ACESSO_DEMO);
      $('tela-login').hidden = true;
      $('area-painel').hidden = false;
      window.scrollTo(0, 0);
      renderTudo();
    } catch (err) {
      mostrarToast(err.message || 'Não foi possível carregar os dados.');
    }
  }

  function init() {
    $('form-login').addEventListener('submit', async (e) => {
      e.preventDefault();
      const usuario = $('login-usuario').value.trim().toLowerCase();
      const hash = await sha256(`dicasa-admin-demo|${usuario}|${$('login-senha').value}`);
      if (hash !== HASH_ACESSO_DEMO) {
        $('login-erro').hidden = false;
        $('login-senha').value = '';
        $('login-senha').focus();
        return;
      }
      $('login-erro').hidden = true;
      $('login-senha').value = '';
      entrarDemo();
    });

    $('btn-sair-painel').addEventListener('click', () => {
      sessionStorage.removeItem(CHAVE_SESSAO_ADMIN);
      $('area-painel').hidden = true;
      $('tela-login').hidden = false;
      window.scrollTo(0, 0);
    });

    $('tab-pedidos').addEventListener('click', () => { renderPedidos(); ativarAba('pedidos'); });
    document.querySelectorAll('[data-filtro-pedido]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filtroPedido = btn.getAttribute('data-filtro-pedido');
        document.querySelectorAll('[data-filtro-pedido]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        renderPedidos();
      });
    });
    window.addEventListener('storage', (e) => {
      if (e.key === window.DiCasaDemo.CHAVES.CHAVE_PEDIDOS && !$('area-painel').hidden) renderPedidos();
    });

    $('tab-produtos').addEventListener('click', () => ativarAba('produtos'));
    $('tab-estoque').addEventListener('click', () => ativarAba('estoque'));
    $('tab-destaques').addEventListener('click', () => ativarAba('destaques'));

    $('busca-produtos').addEventListener('input', renderProdutos);
    $('busca-estoque').addEventListener('input', renderEstoque);
    $('busca-destaques').addEventListener('input', renderDestaques);

    $('btn-novo-produto').addEventListener('click', () => abrirEditor(null));
    $('btn-fechar-editor').addEventListener('click', () => $('modal-editor').close());
    $('prod-foto').addEventListener('input', atualizarPreviaFoto);
    $('form-produto').addEventListener('submit', salvarProdutoForm);
    $('form-banner').addEventListener('submit', salvarBannerForm);

    document.querySelectorAll('[data-filtro-estoque]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filtroEstoque = btn.getAttribute('data-filtro-estoque');
        document.querySelectorAll('[data-filtro-estoque]').forEach((b) => {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        renderEstoque();
      });
    });

    $('btn-restaurar').addEventListener('click', async () => {
      estado = await window.ConectorPlanilha.restaurarOriginais();
      renderTudo();
      mostrarToast('Dados originais restaurados.');
    });

    if (sessionStorage.getItem(CHAVE_SESSAO_ADMIN) === HASH_ACESSO_DEMO) {
      entrarDemo();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
