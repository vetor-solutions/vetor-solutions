/* Empório DiCasa — Vitrine (Proposta Vetor Solutions)
 * HTML/CSS/JS puro, sem cookies de terceiros, sem rastreadores.
 */
(function () {
  'use strict';

  const CHAVE_DEMO = 'emporio_dicasa_demo_v1';
  const CHAVE_CARRINHO = 'emporio_dicasa_carrinho_v1';
  const CHAVE_IDADE = 'emporio_dicasa_idade_demo_ok';
  const POR_PAGINA = 12;

  let dados = null;
  let categoriaAtiva = null;
  let termoBusca = '';
  let mostrarTodos = false;
  let limiteVisivel = POR_PAGINA;
  let acaoAposIdade = null;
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
      return '';
    }
    return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function descontoPixPct() {
    const v = Number(dados?.config?.descontoPix);
    return Number.isNaN(v) ? 2 : Math.max(0, Math.min(50, v));
  }

  function precoPix(valor) {
    if (valor === null || valor === undefined || Number.isNaN(Number(valor))) return null;
    const pct = descontoPixPct();
    return Number(valor) * (1 - pct / 100);
  }

  function telefoneWA() {
    const tel = String(dados?.config?.whatsapp || '5535992494334').replace(/\D/g, '');
    return tel || '5535992494334';
  }

  function linkWA(mensagem) {
    return `https://wa.me/${telefoneWA()}?text=${encodeURIComponent(mensagem)}`;
  }

  function formatarPctTexto(pct) {
    return `${String(pct).replace('.', ',')}%`;
  }

  function mostrarToast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(timerToast);
    timerToast = setTimeout(() => { el.hidden = true; }, 2600);
  }

  /* ---- Carrinho (localStorage, só nesta demonstração) ---- */
  function lerCarrinho() {
    try {
      const bruto = localStorage.getItem(CHAVE_CARRINHO);
      const arr = bruto ? JSON.parse(bruto) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_err) {
      return [];
    }
  }

  function gravarCarrinho(itens) {
    try {
      localStorage.setItem(CHAVE_CARRINHO, JSON.stringify(itens));
    } catch (_err) {
      // ignora
    }
    atualizarContadoresCarrinho(itens);
  }

  function atualizarContadoresCarrinho(itens) {
    const lista = itens || lerCarrinho();
    const total = lista.reduce((soma, it) => soma + (Number(it.qtd) || 0), 0);
    ['contador-topo', 'contador-mobile'].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.textContent = String(total);
      el.hidden = total <= 0;
    });
  }

  function adicionarAoCarrinho(produto, qtd = 1) {
    const itens = lerCarrinho();
    const existente = itens.find((it) => it.id === produto.id);
    if (existente) {
      existente.qtd += qtd;
    } else {
      itens.push({ id: produto.id, qtd });
    }
    gravarCarrinho(itens);
    mostrarToast(`Adicionado ao carrinho: ${produto.nome}`);
  }

  /* ---- Idade (+18 demonstração) ---- */
  function idadeConfirmada() {
    try {
      return sessionStorage.getItem(CHAVE_IDADE) === '1';
    } catch (_err) {
      return false;
    }
  }

  function exigirIdade(callback) {
    if (idadeConfirmada()) {
      callback();
      return;
    }
    acaoAposIdade = callback;
    $('modal-idade').showModal();
  }

  /* ---- Dados (respeita edições feitas no admin em localStorage) ---- */
  async function carregarDados() {
    const resp = await fetch('dados/produtos.json', { cache: 'no-store' });
    if (!resp.ok) throw new Error('Falha ao carregar produtos.');
    const base = await resp.json();
    try {
      const local = localStorage.getItem(CHAVE_DEMO);
      if (local) {
        const parsed = JSON.parse(local);
        // Edições do painel valem só para a mesma versão do catálogo publicado.
        if (parsed && Array.isArray(parsed.produtos) && parsed.versao === base.versao) {
          return parsed;
        }
      }
    } catch (_err) {
      // ignora e usa o JSON publicado
    }
    return base;
  }

  function nomeGrupo(gid) {
    const cat = (dados.categorias || []).find((c) => c.id === gid);
    return cat ? cat.nome : gid;
  }

  /* Painel: "Esconder esgotados da vitrine" (padrão ligado). A busca continua achando, com "Avise-me". */
  function ocultarEsgotados() {
    return dados?.config?.ocultarEsgotados !== false;
  }

  function visivelNaVitrine(p) {
    return !ocultarEsgotados() || p.disponivel !== false;
  }

  function categoriasComProdutos() {
    return (dados.categorias || [])
      .map((cat) => {
        const itens = dados.produtos.filter((p) => p.grupo === cat.id);
        return { ...cat, total: itens.length, disponiveis: itens.filter((p) => p.disponivel !== false).length };
      })
      .filter((cat) => (ocultarEsgotados() ? cat.disponiveis > 0 : cat.total > 0))
      .slice(0, 6);
  }

  /* ---- Conta (demonstração): nome no topo quando logado ---- */
  function atualizarContaTopo() {
    const D = window.DiCasaDemo;
    const u = D && D.usuarioAtual ? D.usuarioAtual() : null;
    const el = $('txt-conta-topo');
    if (!el) return;
    el.textContent = u ? `Olá, ${u.nome.split(' ')[0]}` : 'Entrar';
  }

  /* Disponíveis primeiro; esgotados vão para o fim da lista. */
  function disponiveisPrimeiro(lista) {
    return lista
      .map((p, i) => ({ p, i }))
      .sort((a, b) => (Number(b.p.disponivel !== false) - Number(a.p.disponivel !== false)) || (a.i - b.i))
      .map((x) => x.p);
  }

  /* ---- Preencher configurações da loja e banner ---- */
  function aplicarConfig() {
    const cfg = dados.config || {};
    const pctStr = formatarPctTexto(descontoPixPct());

    $('hero-kicker').textContent = cfg.bannerKicker || 'Loja nova · Três Corações/MG';
    $('hero-titulo').textContent = cfg.bannerTitulo || 'Sabores artesanais de Minas';
    $('hero-sub').textContent = cfg.bannerSubtitulo || 'Queijos selecionados, cachaças de alambique, doces e kits para presentear.';
    $('hero-pix-texto').textContent = `${pctStr} de desconto no Pix (a confirmar)`;
    $('nota-pix-pct').textContent = pctStr;

    $('loja-endereco').textContent = cfg.endereco || 'Av. Desembargador José Alberto Weiss de Andrade, 664 · Jardim das Hortênsias · Três Corações/MG';
    $('loja-cep').textContent = cfg.cep ? `CEP ${cfg.cep}` : '';
    $('loja-horario').textContent = cfg.horario && cfg.horario.trim()
      ? cfg.horario.trim()
      : 'Horário a confirmar';
    $('loja-nota-google').textContent = cfg.notaGoogle && String(cfg.notaGoogle).trim()
      ? `Nota ${cfg.notaGoogle} no Google${cfg.avaliacoesGoogle ? ` · ${cfg.avaliacoesGoogle} avaliações` : ''}`
      : 'Avaliações no Google';

    const msgGeral = 'Olá! Vi a proposta de site do Empório DiCasa e gostaria de saber mais.';
    const waUrl = linkWA(msgGeral);
    $('btn-wa-loja').href = waUrl;
    $('nav-wa').href = waUrl;
    if (cfg.instagram) {
      $('btn-ig-loja').href = cfg.instagram;
    }
  }

  /* ---- Renderizar Categorias ---- */
  function renderCategorias() {
    const ul = $('grade-categorias');
    ul.textContent = '';
    const cats = categoriasComProdutos();

    cats.forEach((cat) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cat-card';
      btn.setAttribute('aria-pressed', String(categoriaAtiva === cat.id));

      btn.addEventListener('click', () => {
        const selecionar = () => {
          categoriaAtiva = categoriaAtiva === cat.id ? null : cat.id;
          limiteVisivel = POR_PAGINA;
          mostrarTodos = Boolean(categoriaAtiva);
          if (categoriaAtiva) {
            history.replaceState(null, '', `#categoria=${encodeURIComponent(cat.id)}`);
          } else {
            history.replaceState(null, '', '#categorias');
          }
          renderCategorias();
          renderCatalogo();
          if (categoriaAtiva) {
            $('catalogo').scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        };

        if (cat.alcoolica && categoriaAtiva !== cat.id) {
          exigirIdade(selecionar);
        } else {
          selecionar();
        }
      });

      const imgWrap = document.createElement('div');
      imgWrap.className = 'cat-card__img-wrap';
      if (cat.foto) {
        const img = document.createElement('img');
        img.src = cat.foto;
        img.alt = cat.nome;
        img.loading = 'lazy';
        img.width = cat.fotoW || 400;
        img.height = cat.fotoH || 300;
        imgWrap.appendChild(img);
      }
      if (cat.alcoolica) {
        const tag = document.createElement('span');
        tag.className = 'cat-card__18';
        tag.textContent = '+18';
        imgWrap.appendChild(tag);
      }

      const corpo = document.createElement('div');
      corpo.className = 'cat-card__corpo';
      const nome = document.createElement('span');
      nome.className = 'cat-card__nome';
      nome.textContent = cat.nome;
      const qtd = document.createElement('span');
      qtd.className = 'cat-card__qtd';
      qtd.textContent = cat.disponiveis > 0
        ? `${cat.disponiveis} ${cat.disponiveis === 1 ? 'disponível' : 'disponíveis'}`
        : 'Reposição em breve · avise-me';
      corpo.append(nome, qtd);

      btn.append(imgWrap, corpo);
      li.appendChild(btn);
      ul.appendChild(li);
    });
  }

  /* ---- Criar Cartão de Produto ---- */
  function criarCardProduto(p) {
    const li = document.createElement('li');
    li.className = 'card-prod';

    const media = document.createElement('div');
    media.className = 'card-prod__media';

    const fotoBtn = document.createElement('button');
    fotoBtn.type = 'button';
    fotoBtn.className = 'card-prod__foto-btn';
    fotoBtn.setAttribute('aria-label', `Ver detalhes de ${p.nome}`);
    fotoBtn.addEventListener('click', () => abrirProduto(p));

    if (p.foto) {
      const img = document.createElement('img');
      img.src = p.foto;
      img.alt = p.nome;
      img.loading = 'lazy';
      img.width = p.fotoW || 600;
      img.height = p.fotoH || 600;
      fotoBtn.appendChild(img);
    } else {
      const ph = document.createElement('div');
      ph.className = 'card-prod__sem-foto';
      ph.textContent = 'Foto em breve';
      fotoBtn.appendChild(ph);
    }

    const badges = document.createElement('div');
    badges.className = 'card-prod__badges';
    if (!p.disponivel) {
      const bEsg = document.createElement('span');
      bEsg.className = 'badge badge--esgotado';
      bEsg.textContent = 'Esgotado';
      badges.appendChild(bEsg);
    } else {
      badges.appendChild(document.createElement('span'));
    }
    if (p.alcoolica) {
      const b18 = document.createElement('span');
      b18.className = 'badge badge--18';
      b18.textContent = '+18';
      badges.appendChild(b18);
    }
    media.append(fotoBtn, badges);

    const corpo = document.createElement('div');
    corpo.className = 'card-prod__corpo';

    const meta = document.createElement('p');
    meta.className = 'card-prod__meta';
    meta.textContent = p.marca ? `${nomeGrupo(p.grupo)} · ${p.marca}` : nomeGrupo(p.grupo);

    const nomeBtn = document.createElement('button');
    nomeBtn.type = 'button';
    nomeBtn.className = 'card-prod__nome-btn';
    nomeBtn.textContent = p.nome;
    nomeBtn.addEventListener('click', () => abrirProduto(p));

    const precos = document.createElement('div');
    precos.className = 'card-prod__precos';
    if (p.preco !== null && p.preco !== undefined) {
      const cheio = document.createElement('p');
      cheio.className = 'preco-cheio';
      cheio.textContent = formatarBRL(p.preco);

      const pix = document.createElement('p');
      pix.className = 'preco-pix';
      const pixIcon = document.createElement('img');
      pixIcon.src = 'img/icones/pix-simbolo-verde.svg';
      pixIcon.alt = '';
      pixIcon.width = 15;
      pixIcon.height = 15;
      const pct = descontoPixPct();
      const pixTxt = document.createElement('span');
      pixTxt.textContent = pct > 0
        ? `${formatarBRL(precoPix(p.preco))} no Pix (${formatarPctTexto(pct)} off)`
        : `${formatarBRL(p.preco)} no Pix`;
      pix.append(pixIcon, pixTxt);

      precos.append(cheio, pix);
    } else {
      const cons = document.createElement('p');
      cons.className = 'preco-consultar';
      cons.textContent = 'Consultar preço';
      precos.appendChild(cons);
    }

    const acoes = document.createElement('div');
    if (p.disponivel) {
      acoes.className = 'card-prod__acoes';

      const btnComprar = document.createElement('button');
      btnComprar.type = 'button';
      btnComprar.className = 'btn btn--vinho';
      btnComprar.textContent = 'Comprar';
      btnComprar.setAttribute('aria-label', `Comprar ${p.nome}`);
      btnComprar.addEventListener('click', () => {
        if (p.alcoolica) {
          exigirIdade(() => adicionarAoCarrinho(p, 1));
        } else {
          adicionarAoCarrinho(p, 1);
        }
      });

      const btnWa = document.createElement('a');
      btnWa.className = 'btn btn--wa';
      btnWa.href = linkWA(`Olá! Gostaria de informações sobre o produto: ${p.nome} (demonstração Vetor).`);
      btnWa.target = '_blank';
      btnWa.rel = 'noopener noreferrer';
      btnWa.setAttribute('aria-label', `WhatsApp sobre ${p.nome}`);
      const waIcon = document.createElement('img');
      waIcon.src = 'img/icones/whatsapp-glyph-branco.svg';
      waIcon.alt = '';
      waIcon.width = 18;
      waIcon.height = 18;
      waIcon.className = 'icone-btn';
      btnWa.append(waIcon, document.createTextNode('WhatsApp'));

      acoes.append(btnComprar, btnWa);
    } else {
      acoes.className = 'card-prod__acoes card-prod__acoes--unica';

      const btnAvise = document.createElement('a');
      btnAvise.className = 'btn btn--wa';
      btnAvise.href = linkWA(`Olá! Avise-me quando chegar: ${p.nome}.`);
      btnAvise.target = '_blank';
      btnAvise.rel = 'noopener noreferrer';
      const waIcon = document.createElement('img');
      waIcon.src = 'img/icones/whatsapp-glyph-branco.svg';
      waIcon.alt = '';
      waIcon.width = 18;
      waIcon.height = 18;
      waIcon.className = 'icone-btn';
      btnAvise.append(waIcon, document.createTextNode('Avise-me quando chegar'));
      acoes.appendChild(btnAvise);
    }

    corpo.append(meta, nomeBtn, precos, acoes);
    li.append(media, corpo);
    return li;
  }

  /* ---- Renderizar Vitrine / Catálogo ---- */
  function renderCatalogo() {
    const grade = $('grade-produtos');
    const filtros = $('filtros-ativos');
    const vazio = $('estado-vazio');
    const btnVerMais = $('btn-ver-mais');
    const buscaNorm = normalizar(termoBusca.trim());

    let lista = [];
    if (buscaNorm || categoriaAtiva) {
      $('kicker-catalogo').textContent = 'Resultado';
      if (buscaNorm && categoriaAtiva) {
        $('titulo-catalogo').textContent = `${nomeGrupo(categoriaAtiva)} · “${termoBusca.trim()}”`;
      } else if (categoriaAtiva) {
        $('titulo-catalogo').textContent = nomeGrupo(categoriaAtiva);
      } else {
        $('titulo-catalogo').textContent = `Busca por “${termoBusca.trim()}”`;
      }

      lista = disponiveisPrimeiro(dados.produtos.filter((p) => {
        if (categoriaAtiva && p.grupo !== categoriaAtiva) return false;
        if (!buscaNorm) return visivelNaVitrine(p);
        const alvo = normalizar(`${p.nome} ${p.nomeOriginal || ''} ${p.categoriaOriginal || ''} ${nomeGrupo(p.grupo)} ${p.marca || ''} ${p.descricao || ''}`);
        return alvo.includes(buscaNorm);
      }));
    } else if (mostrarTodos) {
      $('kicker-catalogo').textContent = 'Catálogo completo';
      $('titulo-catalogo').textContent = 'Todos os produtos';
      lista = disponiveisPrimeiro(dados.produtos.filter(visivelNaVitrine));
    } else {
      $('kicker-catalogo').textContent = 'Seleção da casa';
      $('titulo-catalogo').textContent = 'Destaques';
      const slugsDestaque = Array.isArray(dados.destaques) ? dados.destaques : [];
      // Destaque só com produto disponível: nada de vitrine com "esgotado".
      lista = slugsDestaque
        .map((s) => dados.produtos.find((p) => p.slug === s))
        .filter((p) => p && p.disponivel !== false);
      if (lista.length < 6) {
        dados.produtos
          .filter((p) => p.disponivel !== false && !lista.includes(p))
          .slice(0, 6 - lista.length)
          .forEach((p) => lista.push(p));
      }
    }

    // Chips de filtro ativo
    filtros.textContent = '';
    if (categoriaAtiva || buscaNorm || mostrarTodos) {
      filtros.hidden = false;
      const chipTodos = document.createElement('button');
      chipTodos.type = 'button';
      chipTodos.className = 'chip chip--ativo';
      chipTodos.textContent = 'Limpar filtro · ver destaques';
      chipTodos.addEventListener('click', limparFiltros);
      filtros.appendChild(chipTodos);

      if (categoriaAtiva) {
        const c = document.createElement('span');
        c.className = 'chip';
        c.style.cursor = 'default';
        c.textContent = nomeGrupo(categoriaAtiva);
        filtros.appendChild(c);
      }
    } else {
      filtros.hidden = true;
    }

    grade.textContent = '';

    if (!lista.length) {
      vazio.hidden = false;
      btnVerMais.hidden = true;
      $('status-catalogo').textContent = '0 produtos encontrados';
      return;
    }

    vazio.hidden = true;
    const exibidos = (!buscaNorm && !categoriaAtiva && !mostrarTodos)
      ? lista
      : lista.slice(0, limiteVisivel);

    exibidos.forEach((p) => grade.appendChild(criarCardProduto(p)));

    if (!buscaNorm && !categoriaAtiva && !mostrarTodos) {
      const totalVitrine = dados.produtos.filter(visivelNaVitrine).length;
      $('status-catalogo').textContent = `Mostrando ${exibidos.length} de ${totalVitrine} produtos`;
      btnVerMais.textContent = `Ver todos os ${totalVitrine} produtos`;
      btnVerMais.hidden = totalVitrine <= exibidos.length;
    } else {
      $('status-catalogo').textContent = `${lista.length} ${lista.length === 1 ? 'produto encontrado' : 'produtos encontrados'}`;
      if (lista.length > limiteVisivel) {
        const faltam = lista.length - limiteVisivel;
        btnVerMais.textContent = `Carregar mais (${faltam} restantes)`;
        btnVerMais.hidden = false;
      } else {
        btnVerMais.hidden = true;
      }
    }
  }

  function limparFiltros() {
    categoriaAtiva = null;
    termoBusca = '';
    mostrarTodos = false;
    limiteVisivel = POR_PAGINA;
    $('campo-busca').value = '';
    $('btn-limpar-busca').hidden = true;
    history.replaceState(null, '', '#topo');
    renderCategorias();
    renderCatalogo();
  }

  /* ---- Modal de Produto ---- */
  function abrirProduto(p) {
    const abrir = () => {
      const corpo = $('mp-corpo');
      corpo.textContent = '';
      $('mp-titulo').textContent = nomeGrupo(p.grupo);

      if (p.foto) {
        const img = document.createElement('img');
        img.src = p.foto;
        img.alt = p.nome;
        img.width = p.fotoW || 600;
        img.height = p.fotoH || 600;
        img.className = 'prod-modal__foto';
        corpo.appendChild(img);
      }

      if (!p.disponivel) {
        const badge = document.createElement('span');
        badge.className = 'badge badge--esgotado';
        badge.style.alignSelf = 'flex-start';
        badge.textContent = 'Esgotado no momento';
        corpo.appendChild(badge);
      }

      const h2 = document.createElement('h2');
      h2.className = 'prod-modal__nome';
      h2.textContent = p.nome;
      corpo.appendChild(h2);

      if (p.marca) {
        const mk = document.createElement('p');
        mk.className = 'card-prod__meta';
        mk.textContent = `Produtor / marca: ${p.marca}`;
        corpo.appendChild(mk);
      }

      const desc = document.createElement('p');
      desc.className = 'prod-modal__desc';
      desc.textContent = p.descricao || 'Descrição detalhada pendente de cadastro pelos donos.';
      corpo.appendChild(desc);

      if (p.preco !== null && p.preco !== undefined) {
        const box = document.createElement('div');
        const cheio = document.createElement('p');
        cheio.className = 'preco-cheio';
        cheio.style.fontSize = '1.45rem';
        cheio.textContent = formatarBRL(p.preco);

        const pix = document.createElement('p');
        pix.className = 'preco-pix';
        pix.style.fontSize = '0.96rem';
        const icon = document.createElement('img');
        icon.src = 'img/icones/pix-simbolo-verde.svg';
        icon.alt = '';
        icon.width = 16;
        icon.height = 16;
        const pct = descontoPixPct();
        pix.append(icon, document.createTextNode(
          pct > 0
            ? `${formatarBRL(precoPix(p.preco))} no Pix (${formatarPctTexto(pct)} off)`
            : `${formatarBRL(p.preco)} no Pix`
        ));
        box.append(cheio, pix);
        corpo.appendChild(box);
      }

      if (p.disponivel) {
        let qtd = 1;
        const qtdWrap = document.createElement('div');
        qtdWrap.className = 'prod-modal__qtd';
        const lbl = document.createElement('span');
        lbl.style.fontWeight = '700';
        lbl.textContent = 'Quantidade:';
        const btnMenos = document.createElement('button');
        btnMenos.type = 'button';
        btnMenos.className = 'qtd-btn';
        btnMenos.setAttribute('aria-label', 'Diminuir quantidade');
        btnMenos.textContent = '−';
        const valSpan = document.createElement('span');
        valSpan.className = 'qtd-valor';
        valSpan.textContent = '1';
        const btnMais = document.createElement('button');
        btnMais.type = 'button';
        btnMais.className = 'qtd-btn';
        btnMais.setAttribute('aria-label', 'Aumentar quantidade');
        btnMais.textContent = '+';

        btnMenos.addEventListener('click', () => {
          qtd = Math.max(1, qtd - 1);
          valSpan.textContent = String(qtd);
        });
        btnMais.addEventListener('click', () => {
          qtd += 1;
          valSpan.textContent = String(qtd);
        });
        qtdWrap.append(lbl, btnMenos, valSpan, btnMais);
        corpo.appendChild(qtdWrap);

        const acoes = document.createElement('div');
        acoes.className = 'card-prod__acoes';
        const btnComprar = document.createElement('button');
        btnComprar.type = 'button';
        btnComprar.className = 'btn btn--vinho';
        btnComprar.textContent = 'Comprar';
        btnComprar.addEventListener('click', () => {
          adicionarAoCarrinho(p, qtd);
          $('modal-produto').close();
        });

        const btnWa = document.createElement('a');
        btnWa.className = 'btn btn--wa';
        btnWa.href = linkWA(`Olá! Gostaria de saber mais sobre: ${p.nome}.`);
        btnWa.target = '_blank';
        btnWa.rel = 'noopener noreferrer';
        const waIcon = document.createElement('img');
        waIcon.src = 'img/icones/whatsapp-glyph-branco.svg';
        waIcon.alt = '';
        waIcon.width = 18;
        waIcon.height = 18;
        waIcon.className = 'icone-btn';
        btnWa.append(waIcon, document.createTextNode('WhatsApp'));

        acoes.append(btnComprar, btnWa);
        corpo.appendChild(acoes);
      } else {
        const btnAvise = document.createElement('a');
        btnAvise.className = 'btn btn--wa btn--cheio';
        btnAvise.href = linkWA(`Olá! Avise-me quando chegar: ${p.nome}.`);
        btnAvise.target = '_blank';
        btnAvise.rel = 'noopener noreferrer';
        const waIcon = document.createElement('img');
        waIcon.src = 'img/icones/whatsapp-glyph-branco.svg';
        waIcon.alt = '';
        waIcon.width = 18;
        waIcon.height = 18;
        waIcon.className = 'icone-btn';
        btnAvise.append(waIcon, document.createTextNode('Avise-me quando chegar'));
        corpo.appendChild(btnAvise);
      }

      if (p.alcoolica) {
        const aviso = document.createElement('p');
        aviso.className = 'aviso-demo';
        aviso.textContent = 'Venda proibida para menores de 18 anos. Nesta demonstração o aviso é ilustrativo; a loja oficial precisa seguir orientação jurídica (Lei nº 15.211/2025).';
        corpo.appendChild(aviso);
      }

      history.replaceState(null, '', `#produto=${encodeURIComponent(p.slug)}`);
      $('modal-produto').showModal();
    };

    if (p.alcoolica) {
      exigirIdade(abrir);
    } else {
      abrir();
    }
  }

  /* ---- Modal de Carrinho ---- */
  function abrirCarrinho() {
    renderCarrinho();
    history.replaceState(null, '', '#carrinho');
    $('modal-carrinho').showModal();
  }

  function renderCarrinho() {
    const corpo = $('mc-corpo');
    corpo.textContent = '';

    // Item que ficou esgotado sai do carrinho (carrinho e checkout sempre com o mesmo total).
    const todos = lerCarrinho();
    const esgotados = todos.filter((it) => {
      const prod = dados.produtos.find((p) => p.id === it.id);
      return !prod || prod.disponivel === false;
    });
    if (esgotados.length) {
      gravarCarrinho(todos.filter((it) => !esgotados.includes(it)));
      mostrarToast(esgotados.length === 1 ? 'Um item esgotou e saiu do carrinho.' : `${esgotados.length} itens esgotaram e saíram do carrinho.`);
    }
    const itens = lerCarrinho();
    const validos = itens
      .map((it) => {
        const prod = dados.produtos.find((p) => p.id === it.id);
        return prod ? { prod, qtd: Number(it.qtd) || 1 } : null;
      })
      .filter(Boolean);

    if (!validos.length) {
      const p = document.createElement('p');
      p.style.margin = '0';
      p.style.color = 'var(--cacau-suave)';
      p.textContent = 'Seu carrinho de demonstração está vazio. Toque em Comprar em qualquer produto para testar.';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn--vinho btn--cheio';
      btn.textContent = 'Ver produtos';
      btn.addEventListener('click', () => {
        $('modal-carrinho').close();
        $('catalogo').scrollIntoView({ behavior: 'smooth' });
      });
      corpo.append(p, btn);
      return;
    }

    const ul = document.createElement('ul');
    ul.className = 'carrinho-lista';
    let subtotal = 0;

    validos.forEach(({ prod, qtd }) => {
      const linhaValor = prod.preco !== null ? Number(prod.preco) * qtd : 0;
      subtotal += linhaValor;

      const li = document.createElement('li');
      li.className = 'carrinho-item';

      if (prod.foto) {
        const img = document.createElement('img');
        img.src = prod.foto;
        img.alt = prod.nome;
        img.width = 64;
        img.height = 64;
        li.appendChild(img);
      } else {
        const div = document.createElement('div');
        div.style.cssText = 'width:64px;height:64px;border-radius:10px;background:#EFE4D6;';
        li.appendChild(div);
      }

      const info = document.createElement('div');
      info.className = 'carrinho-item__info';
      const nome = document.createElement('p');
      nome.className = 'carrinho-item__nome';
      nome.textContent = prod.nome;
      const preco = document.createElement('p');
      preco.className = 'carrinho-item__preco';
      preco.textContent = prod.preco !== null
        ? `${formatarBRL(prod.preco)} cada · ${formatarBRL(linhaValor)}`
        : 'Consultar preço';

      const ctr = document.createElement('div');
      ctr.className = 'carrinho-item__controles';

      const bMenos = document.createElement('button');
      bMenos.type = 'button';
      bMenos.className = 'qtd-btn';
      bMenos.setAttribute('aria-label', `Diminuir quantidade de ${prod.nome}`);
      bMenos.textContent = '−';
      bMenos.addEventListener('click', () => {
        const cur = lerCarrinho();
        const item = cur.find((x) => x.id === prod.id);
        if (!item) return;
        item.qtd -= 1;
        const novo = item.qtd <= 0 ? cur.filter((x) => x.id !== prod.id) : cur;
        gravarCarrinho(novo);
        renderCarrinho();
      });

      const qVal = document.createElement('span');
      qVal.className = 'qtd-valor';
      qVal.textContent = String(qtd);

      const bMais = document.createElement('button');
      bMais.type = 'button';
      bMais.className = 'qtd-btn';
      bMais.setAttribute('aria-label', `Aumentar quantidade de ${prod.nome}`);
      bMais.textContent = '+';
      bMais.addEventListener('click', () => {
        const cur = lerCarrinho();
        const item = cur.find((x) => x.id === prod.id);
        if (item) item.qtd += 1;
        gravarCarrinho(cur);
        renderCarrinho();
      });

      const bRem = document.createElement('button');
      bRem.type = 'button';
      bRem.className = 'btn btn--secundario';
      bRem.style.marginLeft = 'auto';
      bRem.textContent = 'Remover';
      bRem.addEventListener('click', () => {
        const novo = lerCarrinho().filter((x) => x.id !== prod.id);
        gravarCarrinho(novo);
        renderCarrinho();
      });

      ctr.append(bMenos, qVal, bMais, bRem);
      info.append(nome, preco, ctr);
      li.appendChild(info);
      ul.appendChild(li);
    });

    const pct = descontoPixPct();
    const descVal = Math.round(subtotal * pct) / 100; // mesmo arredondamento do checkout
    const totalPix = subtotal - descVal;

    const resumo = document.createElement('div');
    resumo.className = 'carrinho-resumo';
    const l1 = document.createElement('div');
    l1.className = 'carrinho-linha';
    l1.innerHTML = `<span>Subtotal</span><strong>${formatarBRL(subtotal)}</strong>`;
    const l2 = document.createElement('div');
    l2.className = 'carrinho-linha';
    l2.innerHTML = `<span>Desconto no Pix (${formatarPctTexto(pct)})</span><strong>− ${formatarBRL(descVal)}</strong>`;
    const l3 = document.createElement('div');
    l3.className = 'carrinho-linha carrinho-linha--pix';
    l3.innerHTML = `<span>Total no Pix</span><span>${formatarBRL(totalPix)}</span>`;
    resumo.append(l1, l2, l3);

    const aviso = document.createElement('p');
    aviso.className = 'aviso-demo';
    aviso.textContent = 'Demonstração: o pagamento é simulado e nenhum valor é cobrado. O desconto do Pix acima é o mesmo aplicado no pagamento.';

    const btnFinalizar = document.createElement('a');
    btnFinalizar.className = 'btn btn--vinho btn--cheio';
    btnFinalizar.href = 'checkout.html';
    btnFinalizar.textContent = 'Finalizar compra';

    const linhasMsg = validos.map(({ prod, qtd }) => {
      const pTxt = prod.preco !== null ? formatarBRL(Number(prod.preco) * qtd) : 'a consultar';
      return `• ${qtd}x ${prod.nome} (${pTxt})`;
    });
    const msg = [
      'Olá! Montei um pedido de demonstração na proposta do Empório DiCasa:',
      '',
      ...linhasMsg,
      '',
      `Subtotal: ${formatarBRL(subtotal)}`,
      `Total no Pix (${formatarPctTexto(pct)} off, a confirmar): ${formatarBRL(totalPix)}`,
    ].join('\n');

    const btnWa = document.createElement('a');
    btnWa.className = 'btn btn--wa btn--cheio';
    btnWa.href = linkWA(msg);
    btnWa.target = '_blank';
    btnWa.rel = 'noopener noreferrer';
    const waIcon = document.createElement('img');
    waIcon.src = 'img/icones/whatsapp-glyph-branco.svg';
    waIcon.alt = '';
    waIcon.width = 18;
    waIcon.height = 18;
    waIcon.className = 'icone-btn';
    btnWa.className = 'btn btn--secundario btn--cheio';
    waIcon.src = 'img/icones/whatsapp-glyph-verde.svg';
    btnWa.append(waIcon, document.createTextNode('Prefiro pedir pelo WhatsApp'));


    corpo.append(ul, resumo, btnFinalizar, btnWa, aviso);
  }

  /* ---- Fallback click-outside para <dialog closedby="any"> ---- */
  function configurarDialogs() {
    document.querySelectorAll('[data-fechar]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = $(btn.getAttribute('data-fechar'));
        if (d) d.close();
      });
    });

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

    $('btn-idade-sim').addEventListener('click', () => {
      try {
        sessionStorage.setItem(CHAVE_IDADE, '1');
      } catch (_err) {
        // ignora
      }
      $('modal-idade').close();
      const cb = acaoAposIdade;
      acaoAposIdade = null;
      if (cb) cb();
    });

    $('btn-idade-nao').addEventListener('click', () => {
      acaoAposIdade = null;
      $('modal-idade').close();
    });
  }

  /* ---- Deep link por hash ---- */
  function aplicarHashInicial() {
    const hash = window.location.hash || '';
    if (hash.startsWith('#categoria=')) {
      const cid = decodeURIComponent(hash.slice('#categoria='.length));
      const cat = categoriasComProdutos().find((c) => c.id === cid);
      if (cat) {
        const ir = () => {
          categoriaAtiva = cat.id;
          mostrarTodos = true;
          renderCategorias();
          renderCatalogo();
          $('catalogo').scrollIntoView({ behavior: 'auto', block: 'start' });
        };
        if (cat.alcoolica) exigirIdade(ir);
        else ir();
      }
    } else if (hash.startsWith('#produto=')) {
      const slug = decodeURIComponent(hash.slice('#produto='.length));
      const prod = dados.produtos.find((p) => p.slug === slug);
      if (prod) abrirProduto(prod);
    } else if (hash === '#carrinho') {
      abrirCarrinho();
    }
  }

  async function init() {
    configurarDialogs();
    try {
      dados = await carregarDados();
    } catch (_err) {
      $('status-catalogo').textContent = 'Não foi possível carregar o catálogo.';
      return;
    }

    aplicarConfig();
    atualizarContadoresCarrinho();
    renderCategorias();
    renderCatalogo();

    // Busca instantânea
    const campoBusca = $('campo-busca');
    const btnLimpar = $('btn-limpar-busca');

    $('form-busca').addEventListener('submit', (e) => {
      e.preventDefault();
      $('catalogo').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    campoBusca.addEventListener('input', () => {
      termoBusca = campoBusca.value;
      btnLimpar.hidden = !termoBusca;
      limiteVisivel = POR_PAGINA;
      renderCatalogo();
    });

    btnLimpar.addEventListener('click', () => {
      termoBusca = '';
      campoBusca.value = '';
      btnLimpar.hidden = true;
      campoBusca.focus();
      renderCatalogo();
    });

    $('btn-limpar-tudo').addEventListener('click', limparFiltros);
    $('link-logo').addEventListener('click', (e) => {
      e.preventDefault();
      limparFiltros();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    $('btn-ver-mais').addEventListener('click', () => {
      if (!mostrarTodos && !categoriaAtiva && !termoBusca.trim()) {
        mostrarTodos = true;
        limiteVisivel = POR_PAGINA;
      } else {
        limiteVisivel += POR_PAGINA;
      }
      renderCatalogo();
    });

    $('btn-carrinho-topo').addEventListener('click', abrirCarrinho);
    $('nav-carrinho').addEventListener('click', abrirCarrinho);
    $('nav-inicio').addEventListener('click', () => {
      limparFiltros();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    $('nav-busca').addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => campoBusca.focus(), 180);
    });
    atualizarContaTopo();

    // Sincroniza se outra aba editar o admin
    window.addEventListener('storage', async (e) => {
      if (e.key === CHAVE_DEMO) {
        dados = await carregarDados();
        aplicarConfig();
        renderCategorias();
        renderCatalogo();
      } else if (e.key === CHAVE_CARRINHO) {
        atualizarContadoresCarrinho();
      } else if (e.key === 'emporio_dicasa_sessao_v1') {
        atualizarContaTopo();
      }
    });

    aplicarHashInicial();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
