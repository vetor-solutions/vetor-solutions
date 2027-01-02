(() => {
const ua = navigator.userAgent, $ = s => document.querySelector(s);
const ios = /iPhone|iPod/.test(ua) || /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const android = /Android/.test(ua);
const aberto = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const dentro = /Instagram|FBAN|FBAV|FB_IAB|WhatsApp|Line\/|TikTok|musical_ly/.test(ua) || (android && /; wv\)/.test(ua)) || (ios && !/Safari\//.test(ua));
const versao = +(ua.match(/Version\/(\d+)/) || [])[1] || 0;
const onde = dentro ? 'dentro' : ios ? (/CriOS/.test(ua) ? 'chromeIos' : /FxiOS|EdgiOS|OPT\//.test(ua) ? 'outroIos' : versao >= 27 ? 'safari27' : versao === 26 ? 'safari26' : 'safari') : android ? (/SamsungBrowser|Firefox|EdgA|OPR\//.test(ua) || !/Chrome\//.test(ua) ? 'outroAndroid' : 'chromeAndroid') : '';
let pedido = null;

const S = {
  comp: '<svg viewBox="0 0 24 24"><path d="M12 15V3.5M8 7l4-4 4 4M7 10.5H5.5v10h13v-10H17"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
  mais: '<svg viewBox="0 0 24 24" class="pt"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>',
  tres: '<svg viewBox="0 0 24 24" class="pt"><circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/></svg>',
  volta: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  abas: '<svg viewBox="0 0 24 24"><path d="M8 8h12v12H8zM16 8V4H4v12h4"/></svg>',
  livro: '<svg viewBox="0 0 24 24"><path d="M12 6c-2-1.6-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6-.1-8 1.5ZM12 6v14"/></svg>',
  soma: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>'
};
const aqui = i => `<i class="aqui">${i}</i>`, url = '<span>vetorsolutions.dev.br</span>';
const barra = (...x) => `<div class="barra" aria-hidden="true">${x.join('')}</div>`;
const item = (t, i = S.soma) => `<div class="item" aria-hidden="true"><b>${t}</b>${i}</div>`;
const fim = `<div class="fim" aria-hidden="true"><span>Abrir como App da Web<i></i></span><b>Adicionar</b></div>`;
const ADD = 'Adicionar à Tela de Início';
const p2 = ['Role a lista e toque em <b>' + ADD + '</b>.', item(ADD)], p3 = ['Deixe <b>Abrir como App da Web</b> ligado e toque em <b>Adicionar</b>.', fim];
const jaTem = `<p class="dica">Se o botão <i class="ic">${S.comp}</i> já aparece na barra, toque direto nele.</p>`;
const PASSOS = {
  safari27: { p: [['Na barra do Safari, toque no botão de linhas e depois em <b>Compartilhar</b>.', barra(S.volta, `<em>${aqui(S.menu)}${url}</em>`, S.abas)], p2, p3], d: jaTem },
  safari26: { p: [['Na barra do Safari, toque nos três pontos e depois em <b>Compartilhar</b>.', barra(S.volta, `<em>${url}</em>`, aqui(S.mais))], p2, p3], d: jaTem },
  safari: { p: [['Na barra do Safari, toque em <b>Compartilhar</b>.', barra(S.volta, aqui(S.comp), S.livro, S.abas)], p2, ['Toque em <b>Adicionar</b>, no alto da tela.', '<div class="fim" aria-hidden="true"><b>Adicionar</b></div>']] },
  chromeIos: { p: [['No Chrome, toque em <b>Compartilhar</b>, ao lado do endereço.', barra(aqui(S.comp), `<em>${url}</em>`, S.mais)], p2, ['Confira o nome e toque em <b>Adicionar</b>.', '<div class="fim" aria-hidden="true"><b>Adicionar</b></div>']] },
  outroIos: { p: [['No menu do navegador, toque em <b>Compartilhar</b>.', barra(`<em>${url}</em>`, aqui(S.comp))], p2, ['Toque em <b>Adicionar</b>.', '<div class="fim" aria-hidden="true"><b>Adicionar</b></div>']] },
  chromeAndroid: { p: [['No Chrome, toque nos três pontos, ao lado do endereço.', barra(`<em>${url}</em>`, aqui(S.tres))], ['Toque em <b>Instalar e criar atalho</b>.', item('Instalar e criar atalho')], ['Toque em <b>Instalar</b> e confirme.', '<div class="fim" aria-hidden="true"><b>Instalar</b></div>']], d: '<p class="dica">Em alguns celulares, a opção se chama Adicionar à tela inicial.</p>' },
  outroAndroid: { p: [['Abra o menu do navegador.', barra(`<em>${url}</em>`, aqui(S.tres))], ['Toque em <b>Instalar</b> ou em <b>Adicionar à tela inicial</b>.', item('Adicionar à tela inicial')], ['Confirme, e o ícone aparece junto dos seus apps.', '<div class="fim" aria-hidden="true"><b>Adicionar</b></div>']] },
  dentro: { t: 'Abra no navegador do celular', s: 'Daqui de dentro não dá para pôr o ícone na tela inicial.', p: [['Toque nos três pontos, no alto da tela.', barra(`<em>${url}</em>`, aqui(S.mais))], ['Escolha <b>abrir no navegador</b>.', item('Abrir no navegador', S.abas)]], d: '<p class="dica">Não achou? Copie o link e cole no ' + (ios ? 'Safari' : 'Chrome') + '.</p>' }
};

const d = document.createElement('dialog'); d.id = 'instalar'; d.setAttribute('aria-labelledby', 'inst-t'); document.body.append(d);
function monta() {
  const g = PASSOS[onde] || PASSOS.chromeAndroid;
  d.innerHTML = `<button type="button" class="fecha" data-inst="fecha" aria-label="Fechar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
  <div class="capa"><figure><img src="icone-192.png" alt="" width="64" height="64"><figcaption>Nova Aliança</figcaption></figure><div><h2 id="inst-t" tabindex="-1" autofocus>${g.t || 'Use como app, com ícone na tela inicial'}</h2><p>${g.s || 'Sem loja de apps, em menos de um minuto.'}</p></div></div>
  ${pedido ? '<p class="um">Seu navegador instala com um toque.</p>' : `<ol>${g.p.map(([t, i]) => `<li><p>${t}</p>${i}</li>`).join('')}</ol>${g.d || ''}`}
  <div class="bts">${pedido ? '<button type="button" class="bt cheio" data-inst="instala">Instalar agora</button>' : onde === 'dentro' ? '<button type="button" class="bt cheio" data-inst="copia">Copiar link</button>' : ''}<button type="button" class="bt ${pedido || onde === 'dentro' ? '' : 'cheio'}" data-inst="fecha">${pedido || onde === 'dentro' ? 'Agora não' : 'Entendi'}</button></div>`;
}
const abre = () => { monta(); if (!d.open) d.showModal(); };
d.addEventListener('click', async e => {
  const a = e.target === d ? 'fecha' : e.target.closest('[data-inst]')?.dataset.inst;
  if (a === 'fecha') d.close();
  if (a === 'copia') { const b = e.target.closest('button'), l = location.origin + location.pathname; try { await navigator.clipboard.writeText(l); b.textContent = 'Link copiado'; } catch { b.outerHTML = `<input readonly value="${l}" aria-label="Link do app">`; d.querySelector('input').select(); } }
  if (a === 'instala' && pedido) { const p = pedido; pedido = null; p.prompt(); await p.userChoice; d.close(); }
});
addEventListener('beforeinstallprompt', e => { if (!android) return; e.preventDefault(); pedido = e; if (d.open) monta(); });
addEventListener('appinstalled', () => d.open && d.close());

const serve = !!onde && !aberto;
document.documentElement.classList.toggle('pode-instalar', serve);
document.addEventListener('click', e => { if (e.target.closest('[data-acao=instalar]')) { $('#sobre').close(); abre(); } });
if (serve) {
  let visto = false; try { visto = localStorage.getItem('na-instalar'); } catch {}
  if (!visto) setTimeout(function tenta() {
    const o = document.querySelector('dialog[open]');
    if (o) return o.addEventListener('close', () => setTimeout(tenta, 500), { once: true });
    if (document.body.dataset.modo === 'rede') return;
    abre(); try { localStorage.setItem('na-instalar', '1'); } catch {}
  }, 1400);
}
})();
