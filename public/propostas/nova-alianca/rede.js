window.REDE = (() => {
const SITE = 'https://www.redenovaalianca.com.br', INSTA = 'https://www.instagram.com/redenovaaliancaoficial/';
const fora = (url, t, c = '') => `<a class="bt ${c}" href="${url}" target="_blank" rel="noopener">${t}</a>`;
const ABAS = {
  historia: ['História', () => `<h1>Desde 2016, no Sul de Minas</h1>
  <ol class="anos">
    <li><b>2016</b><span>O primeiro posto abre em Três Corações, sem bandeira, com a ideia de juntar qualidade e preço justo.</span></li>
    <li><b>2023</b><span>Parceria com a Vibra. Chegam os postos com a bandeira Petrobras.</span></li>
    <li><b>2024</b><span>Parceria com a Ale. A rede soma 34 postos em mais de 20 cidades.</span></li>
    <li><b>2026</b><span>São 40 postos abertos e 5 a caminho, em 25 cidades.</span></li>
  </ol>
  <div class="trio">
    <section><h2>Bandeiras</h2><div class="marcas"><img src="marcas/shell.webp" alt="Shell" width="44" height="44"><img src="marcas/petrobras.svg" alt="Petrobras" width="44" height="44"><img src="marcas/ale.webp" alt="Ale" width="44" height="44"></div><p>A maioria é Shell, da Raízen, a primeira parceira da rede.</p></section>
    <section><h2>Transporte próprio</h2><img class="dn" src="marcas/dnunes.webp" alt="Grupo D'Nunes Transportes" width="420" height="143"><p>O combustível vem da refinaria na transportadora da casa, com cuidado contra desvio e adulteração. <a href="mailto:comercial@dnunestransportes.com">Falar com a D'Nunes</a></p></section>
    <section><h2>Gente</h2><p>Quem trabalha na rede é o maior patrimônio dela. Por isso ela investe em treinamento, para atender cada vez melhor.</p><a class="link" href="#rede-contato">Trabalhar na rede</a></section>
  </div>`],
  empresas: ['Empresas', () => `<h1>Sua frota em todos os postos da rede</h1>
  <dl class="quatro">
    <div><dt>webFrota</dt><dd>Controle da frota sem custo para clientes: placas, motoristas, saldo pré-pago, notas, boletos e o cupom de cada abastecimento.</dd></div>
    <div><dt>Prazo</dt><dd>Com o crédito aprovado, abasteça e pague depois. O boleto vem com a nota fiscal e a fatura detalhada.</dd></div>
    <div><dt>Desconto</dt><dd>Empresa cliente pode conseguir desconto no combustível.</dd></div>
    <div><dt>Toda a rede</dt><dd>Abasteça na cidade ou na Fernão Dias, de Extrema a Santo Antônio do Amparo.</dd></div>
  </dl>
  <div class="acao"><div class="bts">${fora(SITE + '/cadCliente', 'Cadastrar minha empresa', 'cheio')}${fora('https://qualityautomacao.com.br/webfrota/#/login', '<img src="marcas/webfrota.webp" alt="" width="50" height="28">Entrar no webFrota')}</div>
  <p class="dica">O cadastro abre no site atual da rede. Tenha à mão o CNPJ, os litros por mês, o número de veículos, as cidades e os combustíveis, Arla 32 incluído.</p></div>
  <ul class="fala"><li><small>Faturamento</small><a href="tel:+553532123674">(35) 3212-3674</a></li><li><small>E-mail</small><a href="mailto:faturamento@redenovaalianca.com.br">faturamento@redenovaalianca.com.br</a></li></ul>`],
  contato: ['Contato', () => `<h1>Fale com a rede</h1>
  <ul class="fala"><li><small>Escritório</small><a href="tel:+553532143522">(35) 3214-3522</a></li><li><small>E-mail</small><a href="mailto:contato@redenovaalianca.com.br">contato@redenovaalianca.com.br</a></li></ul>
  <div class="trio">
    <section><h2>Mensagem</h2><p>Dúvida, elogio ou pedido. O formulário abre no site atual da rede.</p>${fora(SITE + '/contato', 'Escrever mensagem')}</section>
    <section><h2>Ouvidoria</h2><p>Sugestão, reclamação ou denúncia. Não precisa se identificar, só diga de qual posto está falando.</p>${fora(SITE + '/ouvidoria', 'Abrir a ouvidoria')}</section>
    <section><h2>Trabalhe na rede</h2><p>A equipe está crescendo. As vagas e o cadastro ficam na Sólides.</p>${fora('https://redenovaalianca.vagas.solides.com.br/', '<img src="marcas/solides.webp" alt="" width="68" height="20">Ver as vagas')}</section>
  </div>`]
};
const insta = (t, c = '') => `<a class="insta ${c}" href="${INSTA}" target="_blank" rel="noopener" aria-label="Instagram da Rede Nova Aliança"><img src="marcas/instagram.webp" alt="" width="30" height="30">${t}</a>`;
const tela = a => {
  const k = ABAS[a] ? a : 'historia';
  return `<section class="rede"><div class="lado"><img src="simbolo-claro.svg" alt="" width="150" height="150"><img class="nm" src="nome-branco.svg" alt="Rede de Postos Nova Aliança" width="260" height="49"><p>A maior rede do Sul de Minas</p>
  <nav aria-label="Sobre a rede">${Object.entries(ABAS).map(([n, [t]]) => `<a href="#rede-${n}" ${n === k ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav>${insta('<span>@redenovaaliancaoficial</span>')}</div><div class="conta ${k}">${ABAS[k][1]()}</div></section>`;
};
return { tela, insta };
})();
