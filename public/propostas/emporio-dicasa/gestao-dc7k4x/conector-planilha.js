/**
 * Conector de Planilha Google ("Coringa" Vetor Solutions)
 * -----------------------------------------------------------------------------
 * Status nesta proposta: MODO DEMONSTRAÇÃO (localStorage).
 *
 * Quando os donos aprovarem o site oficial:
 *   1. Crie uma Planilha Google com 4 abas:
 *        - produtos   (id, slug, nome, preco, grupo, categoriaOriginal, marca,
 *                      foto, fotoW, fotoH, descricao, disponivel, quantidade,
 *                      alcoolica)
 *        - categorias (id, nome, foto, fotoW, fotoH, alcoolica)
 *        - destaques  (ordem, slug)
 *        - config     (chave, valor)
 *   2. Publique o Google Apps Script como Web App ("Executar como: eu").
 *   3. Na versão oficial, ative login individual com troca de senha no
 *      primeiro acesso (sem senha padrão fixa no código do navegador).
 *   4. Cole a URL publicada em APPS_SCRIPT_URL abaixo.
 *
 * Segurança: nunca coloque chave, token, senha ou URL de planilha real neste
 * arquivo público.
 */

(function (global) {
  'use strict';

  /** URL do Apps Script publicado como app da web. Vazio = modo demonstração. */
  const APPS_SCRIPT_URL = '';

  /** Chave compartilhada entre o painel admin e a vitrine no modo demonstração. */
  const CHAVE_LOCAL = 'emporio_dicasa_demo_v1';

  /** Caminho relativo para o catálogo base gerado na proposta. */
  const CAMINHO_JSON_BASE = '../dados/produtos.json';

  function estaConectado() {
    return Boolean(APPS_SCRIPT_URL && APPS_SCRIPT_URL.trim().startsWith('https://'));
  }

  function lerLocal() {
    try {
      const bruto = localStorage.getItem(CHAVE_LOCAL);
      return bruto ? JSON.parse(bruto) : null;
    } catch (_err) {
      return null;
    }
  }

  function gravarLocal(estado) {
    try {
      localStorage.setItem(CHAVE_LOCAL, JSON.stringify(estado));
    } catch (_err) {
      throw new Error('Não foi possível salvar neste aparelho (armazenamento cheio ou bloqueado).');
    }
  }

  /**
   * Lista produtos, categorias, destaques e config.
   * Quando APPS_SCRIPT_URL está vazio, lê o estado salvo no navegador
   * ou carrega o arquivo dados/produtos.json original.
   */
  async function listar() {
    if (estaConectado()) {
      const url = APPS_SCRIPT_URL + '?acao=listar';
      const resp = await fetch(url, { method: 'GET', cache: 'no-store' });
      if (!resp.ok) throw new Error('Falha ao ler a planilha.');
      return await resp.json();
    }

    const resp = await fetch(CAMINHO_JSON_BASE, { cache: 'no-store' });
    if (!resp.ok) throw new Error('Falha ao carregar o catálogo base.');
    const base = await resp.json();

    // Usa as edições deste aparelho só se forem da mesma versão do catálogo publicado.
    const local = lerLocal();
    if (local && Array.isArray(local.produtos) && local.versao === base.versao) {
      return local;
    }
    gravarLocal(base);
    return base;
  }

  /**
   * Salva (cria ou atualiza) um produto.
   * @param {object} produto - Dados do produto (id, nome, preco, grupo, foto, descricao, ...)
   */
  async function salvar(produto) {
    if (estaConectado()) {
      const resp = await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ acao: 'salvar', produto }),
      });
      if (!resp.ok) throw new Error('Falha ao salvar o produto na planilha.');
      return await resp.json();
    }

    const estado = await listar();
    const idx = estado.produtos.findIndex((p) => p.id === produto.id);
    if (idx >= 0) {
      estado.produtos[idx] = { ...estado.produtos[idx], ...produto };
    } else {
      estado.produtos.unshift(produto);
    }
    gravarLocal(estado);
    return { ok: true, produto, estado };
  }

  /**
   * Atualiza disponibilidade (Tem / Acabou) e quantidade opcional de um produto.
   * @param {string} id - Identificador do produto
   * @param {boolean} disponivel - true = Tem, false = Acabou
   * @param {number|null} quantidade - Estoque opcional (null para não exibir/controlar número)
   */
  async function estoque(id, disponivel, quantidade) {
    const qtdNormalizada =
      quantidade === '' || quantidade === null || quantidade === undefined || Number.isNaN(Number(quantidade))
        ? null
        : Math.max(0, Math.floor(Number(quantidade)));

    if (estaConectado()) {
      const resp = await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          acao: 'estoque',
          id,
          disponivel: Boolean(disponivel),
          quantidade: qtdNormalizada,
        }),
      });
      if (!resp.ok) throw new Error('Falha ao atualizar o estoque na planilha.');
      return await resp.json();
    }

    const estado = await listar();
    const prod = estado.produtos.find((p) => p.id === id);
    if (!prod) throw new Error('Produto não encontrado.');
    prod.disponivel = Boolean(disponivel);
    prod.quantidade = qtdNormalizada;
    gravarLocal(estado);
    return { ok: true, produto: prod, estado };
  }

  /**
   * Salva configurações do banner (incluindo descontoPix) e lista de até 6 destaques.
   */
  async function salvarConfig(config, destaques) {
    const destaquesLimitados = Array.isArray(destaques) ? destaques.slice(0, 6) : [];

    if (estaConectado()) {
      const resp = await fetch(APPS_SCRIPT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ acao: 'config', config, destaques: destaquesLimitados }),
      });
      if (!resp.ok) throw new Error('Falha ao salvar os destaques na planilha.');
      return await resp.json();
    }

    const estado = await listar();
    estado.config = { ...estado.config, ...config };
    estado.destaques = destaquesLimitados;
    gravarLocal(estado);
    return { ok: true, estado };
  }

  /**
   * Apaga as alterações locais da demonstração e recarrega os dados originais.
   */
  async function restaurarOriginais() {
    try {
      localStorage.removeItem(CHAVE_LOCAL);
    } catch (_err) {
      // ignora
    }
    return await listar();
  }

  global.ConectorPlanilha = {
    APPS_SCRIPT_URL,
    CHAVE_LOCAL,
    estaConectado,
    listar,
    salvar,
    estoque,
    salvarConfig,
    restaurarOriginais,
  };
})(window);
