(() => {
const $ = (s, e = document) => e.querySelector(s);
const le = k => { try { return localStorage.getItem('na-guia-' + k); } catch { return null; } };
const poe = k => { try { localStorage.setItem('na-guia-' + k, '1'); } catch {} };
const TELAS = {
  abastecer: ['Abastecer', 'Arraste a estrela ou toque no combustível: o menor preço da cidade aparece no meio do anel.', 'A lista mostra os mais baratos e um posto da Nova Aliança, quando há um na cidade.'],
  precos: ['Preços', 'Os postos da cidade, do menor preço para o maior. Cada preço diz de onde veio e a data.', 'A chave <b>Só Nova Aliança</b> deixa apenas os postos da rede.'],
  posto: ['Posto', 'A placa reúne os preços do posto, cada um com a data.', '<b>Traçar rota</b> abre o caminho no Google Maps ou no Waze, mesmo em posto ainda sem preço.'],
  mapa: ['Mapa', 'Em azul, os postos da Nova Aliança. Em vermelho, o menor preço da cidade. As bolinhas são postos ainda sem preço.', 'Um toque no posto mostra o nome e já oferece a rota pelo Google Maps ou pelo Waze.'],
  cadastrar: ['Cadastrar', 'No modelo aberto, quem usa o app cadastra postos e informa o preço que viu na placa.', 'Hoje o envio aparece na hora, com aviso de que ninguém conferiu. Dá para incluir uma <b>verificação</b> antes de publicar, contra vandalismo.'],
  rede: ['A rede', 'Reúne o que o site atual tem: história, benefícios para empresas, contatos, ouvidoria e vagas.', 'Os formulários ainda abrem no site atual. No app final, dá para receber tudo por aqui.']
};
const REDE = { precos: ['Preços', 'Só os postos da Nova Aliança, do menor preço para o maior, com a data de cada preço.'], mapa: ['Mapa', 'Só os postos da Nova Aliança. Um toque no posto mostra o nome e já oferece a rota.'], abastecer: ['Abastecer', 'Arraste a estrela ou toque no combustível: o menor preço da rede na cidade aparece no meio do anel.'] };
const anel = (x, y) => `<g transform="translate(${x} ${y})"><circle r="10" fill="#fff"/><path d="M4-6.500A7.7 7.7 0 1 0 4 6.5 6.6 6.6 0 1 1 4-6.500Z" fill="#ED3237"/><path d="M-3-5.600A6.3 6.3 0 1 1-3 5.6 5.5 5.5 0 1 0-3-5.600Z" fill="#3E4095"/></g>`;
const outro = (x, y) => `<g transform="translate(${x} ${y})"><circle r="8" fill="#fff"/><circle r="5" fill="#8485A8"/></g>`;
const mapinha = todos => `<svg viewBox="0 0 200 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="200" height="84" rx="10" fill="#DFE1F0"/><path d="M-4 60C50 30 70 74 120 46S180 20 206 30M60-4C66 30 96 40 92 90M150-4C140 30 168 50 160 90" fill="none" stroke="#fff" stroke-width="7"/>${anel(42, 46)}${anel(104, 50)}${anel(152, 26)}${todos ? outro(72, 22) + outro(78, 64) + outro(128, 18) + outro(176, 58) + outro(20, 18) : ''}</svg>`;

const d = document.createElement('dialog'); d.id = 'modelos'; d.setAttribute('aria-labelledby', 'mod-t');
d.innerHTML = `<button type="button" class="fecha" data-guia="fecha" aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
<h2 id="mod-t" tabindex="-1" autofocus>Dois jeitos de usar o app</h2>
<p class="abre">A Vetor Solutions preparou esta prévia para a Rede Nova Aliança. A ideia inicial é o modelo aberto, e a escolha é sua.</p>
<div class="par2">
  <section><h3>Aberto</h3>${mapinha(true)}<dl><dt>Postos</dt><dd>Todos, da Nova Aliança e de outras redes.</dd><dt>Quem atualiza</dt><dd>As próprias pessoas que usam o app.</dd><dt>Verificação</dt><dd>Hoje o envio entra na hora. Podemos incluir uma aprovação antes de publicar, contra vandalismo.</dd></dl><button type="button" class="bt cheio" data-guia="aberto">Ver aberto</button></section>
  <section><h3>Só a rede</h3>${mapinha(false)}<dl><dt>Postos</dt><dd>Apenas os da Nova Aliança.</dd><dt>Quem atualiza</dt><dd>Um funcionário da rede.</dd><dt>Verificação</dt><dd>Não precisa: o público só consulta. Falta criar o acesso do funcionário.</dd></dl><button type="button" class="bt" data-guia="rede">Ver só a rede</button></section>
</div>
<p class="pe2"><button type="button" class="link" data-guia="espera">Ver a tela de carregamento</button></p>`;
document.body.append(d);

const f = document.createElement('div'); f.id = 'guia';
f.innerHTML = '<button type="button" data-guia="tela" aria-expanded="false"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.500a2.5 2.5 0 1 1 3.6 2.200c-.8.4-1.1.9-1.1 1.800M12 16.800v.1"/></svg>Como funciona</button><span id="modo" hidden>Só a rede</span><button type="button" data-guia="modelos">Aberto ou só a rede?</button><div id="guia-txt" hidden></div>';
$('#topo').after(f); document.body.classList.add('com-guia');

const atual = () => document.body.dataset.tela || 'abastecer', bt = $('[data-guia=tela]', f), cx = $('#guia-txt');
const marca = () => bt.classList.toggle('novo', !le(atual()));
const fecha = () => { cx.hidden = true; bt.setAttribute('aria-expanded', 'false'); };
function mostra() {
  if (!cx.hidden) return fecha();
  const t = (APP.modo === 'rede' && REDE[atual()]) || TELAS[atual()];
  cx.innerHTML = `<h2>${t[0]}</h2>${t.slice(1).map(x => `<p>${x}</p>`).join('')}<button type="button" class="bt" data-guia="ok">Entendi</button>`;
  cx.hidden = false; bt.setAttribute('aria-expanded', 'true'); poe(atual()); marca();
}
function modo(m) { d.close(); APP.troca(m); $('#modo').hidden = m !== 'rede'; $('[data-guia=modelos]', f).textContent = m === 'rede' ? 'Voltar ao aberto' : 'Aberto ou só a rede?'; fecha(); scrollTo(0, 0); }
document.addEventListener('click', e => {
  const a = e.target === d ? 'fecha' : e.target.closest('[data-guia]')?.dataset.guia;
  if (!a) { if (!cx.hidden && !e.target.closest('#guia')) fecha(); return; }
  ({ fecha: () => d.close(), ok: fecha, espera: () => { d.close(); Espera.ver(); }, tela: mostra, aberto: () => modo('aberto'), rede: () => modo('rede'), modelos: () => { fecha(); APP.modo === 'rede' ? modo('aberto') : d.showModal(); } })[a]();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !cx.hidden) { fecha(); bt.focus(); } });
new MutationObserver(() => { fecha(); marca(); }).observe(document.body, { attributes: true, attributeFilter: ['data-tela'] });
marca();
if (!le('modelos')) setTimeout(() => { if (document.querySelector('dialog[open]')) return; d.showModal(); poe('modelos'); }, 700);
})();
