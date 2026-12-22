import{db as S}from"../core/db.js";import{CONFIG as C}from"../config.js";import{esc as r,loadCss as I,loadScript as A,LIBS as R,dayKey as x,toList as E,fmtTime as N}from"../core/util.js";import{pageHead as O,toast as d,confirmDialog as w,badge as D}from"../core/ui.js";import{getSettings as L}from"../core/orders.js";import{getTotemConfig as Q,saveTotemConfig as P,TOTEM_DEFAULTS as $,LIMITS as p}from"./totem-core.js";const M=()=>`${location.href.split("#")[0]}#/totem`,F=()=>/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);export async function renderTotemAdmin(s,y){I("css/mod-totem.css");let[a,q]=await Promise.all([Q(),L()]),m=!0;const g=[],f=M();s.innerHTML=`${O("Autoatendimento","Totem ou tablet em que o cliente monta o pedido sozinho e recebe uma senha.",'<button class="btn btn-primary btn-lg" id="tkOpen"><i class="ti ti-maximize"></i> Abrir totem em tela cheia</button>')}
    <div class="tka-grid">
      <div class="stack">
        <div class="card card-pad" id="tkaStats"></div>
        <form class="card card-pad stack" id="tkaForm" novalidate>
          <h3>Configurações do totem</h3>
          <div class="form-grid">
            <label class="field"><span>Voltar ao início após (segundos sem toque)</span><input class="input" type="number" name="idleSeconds" min="${p.idleSeconds[0]}" max="${p.idleSeconds[1]}" step="1" value="${a.idleSeconds}"></label>
            <label class="field"><span>Tela da senha fica visível por (segundos)</span><input class="input" type="number" name="successSeconds" min="${p.successSeconds[0]}" max="${p.successSeconds[1]}" step="1" value="${a.successSeconds}"></label>
          </div>
          <label class="field"><span>Título de boas-vindas</span><input class="input" name="welcomeTitle" maxlength="60" value="${r(a.welcomeTitle)}" placeholder="${r($.welcomeTitle)}"></label>
          <label class="field"><span>Texto de apoio</span><input class="input" name="welcomeSub" maxlength="140" value="${r(a.welcomeSub)}"></label>
          <div class="tka-switches">
            <label class="tka-sw"><span class="switch"><input type="checkbox" name="acceptPix" ${a.acceptPix?"checked":""}><i></i></span><span><b>Aceitar PIX</b><small>Mostra o QR Code e o copia-e-cola. O pedido fica <b>não pago</b> até a equipe confirmar. ${q.pixKey?"":'<b class="tka-warn">Nenhuma chave PIX cadastrada em Configurações: o PIX não aparece para o cliente.</b>'}</small></span></label>
            <label class="tka-sw"><span class="switch"><input type="checkbox" name="acceptCounter" ${a.acceptCounter?"checked":""}><i></i></span><span><b>Aceitar "pagar no caixa"</b><small>O cliente paga em dinheiro ou cartão no caixa, informando a senha. O pedido fica <b>não pago</b> até o caixa registrar.</small></span></label>
            <label class="tka-sw"><span class="switch"><input type="checkbox" name="printReceipt" ${a.printReceipt?"checked":""}><i></i></span><span><b>Imprimir comprovante com a senha</b><small>Abre a janela de impressão do navegador. Para sair sem diálogo, veja "Impressão silenciosa" na tela Impressão por setor.</small></span></label>
          </div>
          <label class="field"><span>Cidade para o QR Code PIX (até 15 letras)</span><input class="input" name="pixCity" maxlength="15" value="${r(a.pixCity)}" placeholder="Ex.: Pouso Alegre"></label>
          <p class="sm-text muted" id="tkaFormErr" style="color:var(--err);min-height:18px"></p>
          <div class="row" style="flex-wrap:wrap"><button class="btn btn-primary" type="submit"><i class="ti ti-device-floppy"></i> Salvar configurações</button><button class="btn btn-ghost" type="button" id="tkaDefaults">Restaurar padrões</button></div>
        </form>
      </div>
      <div class="stack">
        <div class="card card-pad stack">
          <h3>Abrir num tablet</h3>
          <p class="sm-text muted">Abra este endereço no navegador do tablet (ou escaneie o QR Code):</p>
          <code class="tka-url" id="tkaUrl">${r(f)}</code>
          <div class="row"><button class="btn btn-soft btn-sm" id="tkaCopy"><i class="ti ti-copy"></i> Copiar endereço</button></div>
          <div class="tka-qr" id="tkaQr" aria-label="QR Code do endereço do totem"></div>
          ${F()?'<p class="tka-alert"><i class="ti ti-alert-triangle"></i> Este endereço é <b>localhost</b>: só funciona neste computador. Para o tablet precisa de um endereço acessível na rede.</p>':""}
          ${C.MODE==="local"?'<p class="tka-alert"><i class="ti ti-flask"></i> <b>Modo demonstração:</b> os dados (cardápio e pedidos) ficam só no navegador deste aparelho. Um tablet diferente não enxerga o cardápio deste computador nem envia pedidos para ele. A ligação entre aparelhos exige o modo online, que ainda não está ativo.</p>':""}
        </div>
        <div class="card card-pad stack">
          <h3>Como usar</h3>
          <ol class="tka-steps">
            <li>Deixe o tablet na tomada, com a tela sempre ligada e sem bloqueio automático.</li>
            <li>Abra o endereço acima e toque em <b>Abrir totem em tela cheia</b> (ou, no tablet, instale o app e abra pelo ícone).</li>
            <li>Para <b>sair</b> do totem: segure o dedo no logotipo por 1,5 segundo e digite o PIN da equipe${C.MODE==="local"?" (na demonstração qualquer PIN vale)":""}.</li>
            <li>Os pedidos chegam em <a href="#/pedidos">Pedidos</a> e na <a href="#/kds">Cozinha</a> como <b>Balcão</b>, com a senha no nome do cliente e nas observações.</li>
            <li>Confirme o pagamento em <a href="#/pedidos">Pedidos</a> (PIX) ou no <a href="#/pdv">PDV/Caixa</a>: o totem <b>nunca</b> marca um pedido como pago.</li>
          </ol>
          <p class="sm-text muted">Ao abrir o totem neste aparelho, a sessão da equipe é encerrada por segurança. No iPad/iPhone, para instalar: Compartilhar &rarr; Adicionar à Tela de Início.</p>
        </div>
        <div class="card card-pad stack">
          <h3>O que o totem não faz</h3>
          <ul class="tka-list">
            <li>Não processa cartão nem confirma PIX sozinho: pagamento é sempre conferido pela equipe.</li>
            <li>O QR Code PIX usa a chave cadastrada em Configurações (na demonstração a chave é fictícia) e deve ser testado com o app do seu banco antes de ir para o cliente.</li>
            <li>Sem internet, o aplicativo já carregado continua abrindo, mas o QR Code PIX precisa de internet para ser gerado.</li>
          </ul>
        </div>
      </div>
    </div>`;const T=s.querySelector("#tkaStats"),k=(e,n)=>{const i=x(),c=E(e).filter(o=>o.source==="totem"&&x(o.at)===i&&!o.cancelled).sort((o,h)=>String(h.at).localeCompare(String(o.at))),t=c[0];T.innerHTML=`<div class="row between" style="align-items:flex-start"><div><h3>Hoje no totem</h3><p class="sm-text muted">Pedidos feitos pelo autoatendimento (sem cancelados).</p></div>${D(a.acceptPix||a.acceptCounter?"Pronto para abrir":"Sem pagamento ativo",a.acceptPix||a.acceptCounter?"ok":"err","ti-device-tablet")}</div>
      <div class="grid cols-3" style="margin-top:12px"><div class="stat card"><div class="stat-label">Pedidos</div><div class="stat-value">${c.length}</div></div>
      <div class="stat card"><div class="stat-label">Última senha</div><div class="stat-value">${r(t?.senha||(n?`A-${String(n).padStart(3,"0")}`:"—"))}</div><div class="stat-sub">${t?r(N(t.at)):"nenhuma hoje"}</div></div>
      <div class="stat card"><div class="stat-label">Senhas emitidas</div><div class="stat-value">${Number(n)||0}</div></div></div>`};let u=null,b=0;g.push(S.onValue("orders",e=>{u=e,m&&k(u,b)})),g.push(S.onValue(`counters/senha/${x()}`,e=>{b=Number(e)||0,m&&k(u,b)})),(async()=>{const e=s.querySelector("#tkaQr");try{await A(R.qrcode),m&&e&&new window.QRCode(e,{text:f,width:168,height:168,correctLevel:window.QRCode.CorrectLevel.M})}catch{e&&(e.innerHTML='<p class="sm-text muted">Sem internet para gerar o QR Code. Digite o endereço acima no tablet.</p>')}})(),s.querySelector("#tkOpen").onclick=async()=>{if(await w("Abrir o autoatendimento neste aparelho? A sessão da equipe será encerrada; para voltar, segure o logotipo e digite o PIN.",{title:"Abrir totem",yes:"Abrir em tela cheia"})){try{document.documentElement.requestFullscreen()?.catch(()=>{})}catch{}y.navigate("/totem")}},s.querySelector("#tkaCopy").onclick=async()=>{try{await navigator.clipboard.writeText(f),d("Endereço copiado!")}catch{d("Não foi possível copiar. Selecione e copie manualmente.","err")}};const l=s.querySelector("#tkaForm"),v=s.querySelector("#tkaFormErr");return l.addEventListener("submit",async e=>{e.preventDefault(),v.textContent="";const n=new FormData(l),i=t=>String(n.get(t)??"").trim(),c={idleSeconds:Number(i("idleSeconds")),successSeconds:Number(i("successSeconds")),welcomeTitle:i("welcomeTitle"),welcomeSub:i("welcomeSub"),acceptPix:l.acceptPix.checked,acceptCounter:l.acceptCounter.checked,printReceipt:l.printReceipt.checked,pixCity:i("pixCity")};for(const t of["idleSeconds","successSeconds"]){const[o,h]=p[t];if(!(c[t]>=o&&c[t]<=h)){v.textContent=`Informe um valor entre ${o} e ${h} segundos.`;return}}if(!c.welcomeTitle){v.textContent="Informe o título de boas-vindas.";return}try{a=await P(c),d("Configurações salvas."),k(u,b)}catch(t){v.textContent=t.message||"Não foi possível salvar."}}),s.querySelector("#tkaDefaults").onclick=async()=>{if(await w("Voltar todas as configurações do totem aos valores padrão?",{title:"Restaurar padrões",yes:"Restaurar"}))try{a=await P({...$}),d("Padrões restaurados."),y.navigate("/totem-iniciar",{replace:!0})}catch(e){d(e.message,"err")}},()=>{m=!1,g.forEach(e=>{try{e()}catch{}})}}
