/* Empório DiCasa — Minha conta (DEMONSTRAÇÃO · Vetor Solutions)
 * Login e cadastro de teste, sem servidor. Ver js/conta-demo.js.
 */
(function () {
  'use strict';

  const D = window.DiCasaDemo;
  const $ = (id) => document.getElementById(id);
  let timerToast = null;

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(timerToast);
    timerToast = setTimeout(() => { el.hidden = true; }, 2600);
  }

  function destinoDepoisDoLogin() {
    const p = new URLSearchParams(location.search).get('volta');
    return p === 'checkout' ? 'checkout.html' : null;
  }

  function trocarAba(grupo, ativa) {
    grupo.forEach(([abaId, painelId]) => {
      const sel = abaId === ativa;
      $(abaId).setAttribute('aria-selected', String(sel));
      $(painelId).hidden = !sel;
    });
  }

  function mostrarErro(id, msg) {
    const el = $(id);
    el.textContent = msg;
    el.hidden = !msg;
  }

  function renderPedidos() {
    const ul = $('lista-pedidos');
    ul.textContent = '';
    const lista = D.pedidosDoUsuario();
    $('sem-pedidos').hidden = lista.length > 0;

    lista.forEach((p) => {
      const li = document.createElement('li');
      li.className = 'pedido-card';

      const topo = document.createElement('div');
      topo.className = 'pedido-card__topo';
      const num = document.createElement('strong');
      num.textContent = `Pedido ${p.numero}`;
      const st = document.createElement('span');
      st.className = `status-pill status-pill--${p.status}`;
      st.textContent = D.STATUS[p.status] || p.status;
      topo.append(num, st);

      const meta = document.createElement('p');
      meta.className = 'pedido-card__meta';
      meta.textContent = `${D.formatarData(p.criadoEm)} · ${D.PAGAMENTO[p.pagamento] || p.pagamento} · ${p.entrega?.rotulo || ''}`;

      const itens = document.createElement('ul');
      itens.className = 'pedido-card__itens';
      (p.itens || []).forEach((it) => {
        const l = document.createElement('li');
        l.textContent = `${it.qtd}x ${it.nome}`;
        itens.appendChild(l);
      });

      const total = document.createElement('p');
      total.className = 'pedido-card__total';
      total.textContent = `Total ${D.formatarBRL(p.total)}`;

      li.append(topo, meta, itens, total);
      if (p.ficticio) {
        const f = document.createElement('p');
        f.className = 'nota-pequena';
        f.textContent = 'Pedido fictício da conta de teste.';
        li.appendChild(f);
      }
      ul.appendChild(li);
    });
  }

  function renderLogado(u) {
    $('bloco-visitante').hidden = true;
    $('bloco-cliente').hidden = false;
    $('titulo-ola').textContent = `Olá, ${u.nome.split(' ')[0]}!`;
    $('dados-nome').value = u.nome;
    $('dados-email').value = u.email;
    $('dados-telefone').value = u.telefone || '';
    $('dados-marketing').checked = Boolean(u.marketing);
    renderPedidos();
    if (location.hash === '#dados') trocarAba([['aba-pedidos', 'painel-pedidos'], ['aba-dados', 'painel-dados']], 'aba-dados');
  }

  function renderVisitante() {
    $('bloco-cliente').hidden = true;
    $('bloco-visitante').hidden = false;
    if (location.hash === '#criar') trocarAba([['aba-entrar', 'painel-entrar'], ['aba-criar', 'painel-criar']], 'aba-criar');
  }

  function render() {
    const u = D.usuarioAtual();
    if (u) renderLogado(u);
    else renderVisitante();
  }

  async function init() {
    await D.garantirSemente();
    $('teste-email').textContent = D.CONTA_TESTE.email;
    $('teste-senha').textContent = D.CONTA_TESTE.senha;

    const abasVisitante = [['aba-entrar', 'painel-entrar'], ['aba-criar', 'painel-criar']];
    $('aba-entrar').addEventListener('click', () => trocarAba(abasVisitante, 'aba-entrar'));
    $('aba-criar').addEventListener('click', () => trocarAba(abasVisitante, 'aba-criar'));
    const abasCliente = [['aba-pedidos', 'painel-pedidos'], ['aba-dados', 'painel-dados']];
    $('aba-pedidos').addEventListener('click', () => trocarAba(abasCliente, 'aba-pedidos'));
    $('aba-dados').addEventListener('click', () => trocarAba(abasCliente, 'aba-dados'));

    $('btn-usar-teste').addEventListener('click', () => {
      trocarAba(abasVisitante, 'aba-entrar');
      $('entrar-email').value = D.CONTA_TESTE.email;
      $('entrar-senha').value = D.CONTA_TESTE.senha;
      $('entrar-senha').focus();
    });

    $('painel-entrar').addEventListener('submit', async (e) => {
      e.preventDefault();
      mostrarErro('erro-entrar', '');
      const r = await D.entrar($('entrar-email').value, $('entrar-senha').value);
      if (!r.ok) {
        mostrarErro('erro-entrar', r.erro);
        return;
      }
      const destino = destinoDepoisDoLogin();
      if (destino) {
        location.href = destino;
        return;
      }
      toast('Você entrou na sua conta.');
      render();
      window.scrollTo(0, 0);
    });

    $('btn-esqueci').addEventListener('click', () => { $('msg-esqueci').hidden = false; });

    $('painel-criar').addEventListener('submit', async (e) => {
      e.preventDefault();
      mostrarErro('erro-criar', '');
      const r = await D.cadastrar({
        nome: $('criar-nome').value,
        email: $('criar-email').value,
        telefone: $('criar-telefone').value,
        nascimento: $('criar-nascimento').value,
        senha: $('criar-senha').value,
        marketing: $('criar-marketing').checked,
      });
      if (!r.ok) {
        mostrarErro('erro-criar', r.erro);
        return;
      }
      const destino = destinoDepoisDoLogin();
      if (destino) {
        location.href = destino;
        return;
      }
      toast('Conta criada. Bem-vindo(a) ao Empório!');
      render();
      window.scrollTo(0, 0);
    });

    $('painel-dados').addEventListener('submit', (e) => {
      e.preventDefault();
      D.atualizarConta({
        nome: $('dados-nome').value.trim() || D.usuarioAtual().nome,
        telefone: $('dados-telefone').value.trim(),
        marketing: $('dados-marketing').checked,
      });
      toast('Dados salvos.');
      render();
    });

    $('btn-sair').addEventListener('click', () => {
      D.sair();
      toast('Você saiu da conta.');
      render();
    });

    $('btn-excluir').addEventListener('click', () => {
      // Confirmação em duas etapas, sem janela do navegador.
      const btn = $('btn-excluir');
      if (btn.dataset.confirmar !== '1') {
        btn.dataset.confirmar = '1';
        btn.textContent = 'Tocar de novo para confirmar a exclusão';
        return;
      }
      D.excluirConta();
      toast('Conta e histórico excluídos deste aparelho.');
      btn.dataset.confirmar = '';
      btn.textContent = 'Excluir minha conta';
      render();
    });

    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
