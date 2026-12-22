import { criar, arrumar } from './cerebro.js?v=1.1';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const semAc=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const largo=()=>innerWidth>=820;
const CORES=['#f4ead2','#ff7d55','#4fd6bf','#ad92ff','#ffc04a','#a5dc6c','#7fc0e8','#ff9cc2'];
let N=[],porNome={},porId={},grupos=[],escondidos=new Set(),E=[];
const cor=n=>CORES[n.g%8];

// notas
const soNome=s=>semAc(s.split('/').pop()).trim();
function alvo(l,de){
  l=l.split('#')[0].split('^')[0].replace(/\\/g,'/').replace(/\.md$/i,'').trim();
  if(!l)return de;
  const c=porNome[soNome(l)]; if(!c)return null;
  if(c.length===1)return c[0];
  const cam=semAc(l);
  return c.find(n=>semAc((n.p?n.p+'/':'')+n.t).endsWith(cam)&&cam.includes('/'))||c.find(n=>de&&n.p===de.p)||c[0];
}
const semCodigo=x=>x.replace(/```[\s\S]*?```/g,'').replace(/`[^`\n]*`/g,'');
function preparar(lista){
  N=lista.map(n=>({...n}));porNome={};porId={};E=[];
  const gs={};
  N.forEach(n=>{
    porId[n.id]=n;
    let m=n.x.replace(/^\uFEFF/,'').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    n.f={};n.corpo=n.x.replace(/^\uFEFF/,'').replace(/\r/g,'');
    if(m){
      n.corpo=n.corpo.slice(m[0].replace(/\r/g,'').length);
      let k='';
      m[1].split(/\r?\n/).forEach(l=>{
        const a=l.match(/^([\wÀ-ú-]+):\s*(.*)$/), b=l.match(/^\s*-\s+(.*)$/);
        if(a){k=a[1].toLowerCase();n.f[k]=a[2].replace(/^["']|["']$/g,'')}
        else if(b&&k)n.f[k]=(n.f[k]?n.f[k]+', ':'')+b[1].replace(/^["']|["']$/g,'');
      });
    }
    const raiz=n.p.split('/')[0]||'Início';
    n.raiz=raiz;gs[raiz]=(gs[raiz]||0)+1;
    [n.t,...(n.f.aliases||'').replace(/[\[\]]/g,'').split(',')].forEach(a=>{a=soNome(a);if(a)(porNome[a]=porNome[a]||[]).push(n)});
    n.nt=semAc(n.t);n.busca=semAc(n.corpo);n.de=new Set();n.para=new Set();
  });
  [...N].forEach(n=>{
    const m=(n.f.area||'').match(/\[\[([^\]|#]+)/);if(!m||alvo(m[1]))return;
    const t=m[1].split('/').pop().trim(),v={id:'area:'+soNome(t),t,p:'02 Areas',m:'',x:'',f:{},corpo:'',nt:semAc(t),busca:'',de:new Set(),para:new Set(),raiz:'02 Areas',oca:true};
    N.push(v);porId[v.id]=v;porNome[soNome(t)]=[v];gs[v.raiz]=(gs[v.raiz]||0)+1;
  });
  grupos=Object.keys(gs).sort((a,b)=>a.localeCompare(b,'pt')).map(r=>({r,n:gs[r],nome:r.replace(/^\d+\s*/,'').replace(/^Areas$/,'Áreas')}));
  N.forEach(n=>{
    n.g=grupos.findIndex(g=>g.r===n.raiz);
    const re=/\[\[([^\]|\\]*(?:\\(?!\|)[^\]|\\]*)*)(?:\\?\|[^\]]*)?\]\]/g;let m;const tx=semCodigo(n.x);
    while(m=re.exec(tx)){const a=alvo(m[1],n);if(a&&a!==n){n.para.add(a);a.de.add(n)}}
  });
  const feito=new Set();
  N.forEach(n=>n.para.forEach(a=>{const k=n.id<a.id?n.id+a.id:a.id+n.id;if(!feito.has(k)){feito.add(k);E.push([n,a])}}));
  N.forEach(n=>{n.viz=new Set([...n.de,...n.para]);n.gr=n.viz.size});
  $('#conta').textContent=`${N.filter(n=>!n.oca).length} notas, ${E.length} ligações`;
  legenda();pastas();
}

// cérebro
const cv=$('#mapa'),reduz=matchMedia('(prefers-reduced-motion:reduce)').matches;
let cena=null,sel=null,sobre=null,acesos=null,voo=null,vy=0,vp=0,toque=0,dentroJa=false;
try{cena=criar(cv)}catch(e){console.error(e)}
if(cena){cena.quieto=reduz;cena.medir()}
const area=()=>{
  const W=innerWidth,H=innerHeight;let e=0,d=0,t=0,b=0;
  if(largo()){if($('#nota').classList.contains('on'))d=Math.min(540,W*.44);if($('#busca').classList.contains('on')||$('#lista').classList.contains('on'))e=410;t=dentroJa?66:0;b=dentroJa?0:150}
  else{t=60;b=dentroJa?($('#ficha').classList.contains('on')?170:76):230}
  return{ox:(e-d)/W,oy:(b-t)/H,w:W-e-d,h:H-t-b,W,H};
};
const longe=()=>{const a=area();return Math.max(.92*cena.fx()*a.W/a.w,.92*cena.fy*a.H/a.h)};
const curto=a=>{a=(a+Math.PI)%(2*Math.PI);return a<0?a+Math.PI:a-Math.PI};
function voar(p){
  if(!cena)return;const a=area();vy=vp=0;
  voo={t:0,d:reduz?.01:p.d||.9,de:{alvo:[...cena.alvo],dist:cena.dist,yaw:cena.yaw,pitch:cena.pitch,ox:cena.ox,oy:cena.oy},
    para:{alvo:p.alvo||cena.alvo,dist:p.dist||cena.dist,yaw:p.yaw===undefined?cena.yaw:cena.yaw+curto(p.yaw-cena.yaw),pitch:p.pitch===undefined?cena.pitch:p.pitch,ox:a.ox,oy:a.oy}};
}
const enquadrar=()=>voar({alvo:[0,0,0],dist:longe(),pitch:.18});
const ajeitar=()=>{if(cena&&!voo)voar({d:.45,dist:dentroJa?undefined:longe()});else if(cena)voar({alvo:voo.para.alvo,dist:voo.para.dist,yaw:voo.para.yaw,pitch:voo.para.pitch,d:.6})};
function irPara(n,dist){
  if(!cena||!n.P)return;const p=n.P,l=Math.hypot(...p),o={alvo:p,dist:Math.min(cena.dist,largo()?dist:dist*1.35)};
  if(l>.12){o.yaw=-Math.atan2(p[0],p[2]);o.pitch=Math.max(-.9,Math.min(.9,Math.asin(p[1]/l)*.8))}
  voar(o);
}
function mostrar(){
  if(!cena||!N.length)return;const f=sobre||sel;
  cena.acender(f,acesos&&!f?acesos:f?new Set([f,...f.viz]):null,n=>escondidos.has(n.raiz));
}
function escolher(n){
  const tinha=$('#ficha').classList.contains('on');sel=n;$('#ficha').classList.toggle('on',!!n);mostrar();
  if(n){$('#ficha b').textContent=n.t;$('#ficha span').textContent=n.gr===1?'1 ligação':n.gr+' ligações'}else if(tinha)ajeitar();
}
$('#ficha button').onclick=()=>sel&&abrir(sel);

function pega(x,y,folga){
  let m=null,d0=1e9;
  for(const n of N){if(escondidos.has(n.raiz))continue;const[X,Y,w]=cena.tela(n.P);if(w<.08)continue;
    const d=Math.max(0,Math.hypot(X-x,Y-y)-cena.raio(n,w));if(d>folga)continue;const k=d+(w-cena.dist)*14;if(k<d0){d0=k;m=n}}
  return m;
}
const LIM=[.22,9];
function zoom(x,y,f){
  const a=cena.dist,b=Math.max(LIM[0],Math.min(Math.max(LIM[1],longe()*1.5),a/f)),k=(a-b),W=innerWidth,H=innerHeight;
  const v=cena.volta([((x/W*2-1)-cena.ox)*k/cena.fx(),((1-y/H*2)-cena.oy)*k/cena.fy,0]);cena.dist=b;mover(v);
}
function mover(v){const a=cena.alvo.map((c,i)=>c+v[i]),l=Math.hypot(...a);cena.alvo=l>.8?a.map(c=>c*.8/l):a}
const dedos=new Map();let ini=null,pin=null,ultTap=0;
const parar=()=>{if(voo){cena.ox=voo.para.ox;cena.oy=voo.para.oy}voo=null;vy=vp=0;toque=performance.now()};
if(cena){
cv.addEventListener('pointerdown',e=>{
  if(!dentroJa&&dedos.size>1)return;
  cv.setPointerCapture(e.pointerId);dedos.set(e.pointerId,[e.clientX,e.clientY]);parar();
  if(dedos.size===1)ini={x:e.clientX,y:e.clientY,and:false,m:e.pointerType==='mouse',bt:e.button,t:e.timeStamp};
  else if(dedos.size===2){ini&&(ini.and=true);const[p,q]=[...dedos.values()];pin={d:Math.hypot(p[0]-q[0],p[1]-q[1]),x:(p[0]+q[0])/2,y:(p[1]+q[1])/2}}
});
cv.addEventListener('pointermove',e=>{
  if(!dedos.has(e.pointerId)){if(e.pointerType==='mouse'&&N.length){const n=pega(e.clientX,e.clientY,7);if(n!==sobre){sobre=n;cv.classList.toggle('alvo',!!n);mostrar()}if(n)toque=performance.now()}return}
  const ant=dedos.get(e.pointerId);dedos.set(e.pointerId,[e.clientX,e.clientY]);toque=performance.now();
  const dx=e.clientX-ant[0],dy=e.clientY-ant[1],k=cena.dist;
  if(dedos.size===2&&pin){
    const[p,q]=[...dedos.values()],x=(p[0]+q[0])/2,y=(p[1]+q[1])/2,d=Math.hypot(p[0]-q[0],p[1]-q[1])||1;
    mover(cena.volta([-(x-pin.x)/innerWidth*2*k/cena.fx(),(y-pin.y)/innerHeight*2*k/cena.fy,0]));
    zoom(x,y,d/pin.d);pin={d,x,y};
  }else if(ini&&dedos.size===1){
    if(!ini.and&&Math.hypot(e.clientX-ini.x,e.clientY-ini.y)<8)return;
    if(!ini.and){ini.and=true;cv.classList.add('pega');if(sobre){sobre=null;mostrar()}}
    if(ini.bt===2||e.shiftKey)mover(cena.volta([-dx/innerWidth*2*k/cena.fx(),dy/innerHeight*2*k/cena.fy,0]));
    else{
      const g=(largo()?.0052:.0075)*Math.min(1,.35+cena.dist*.3),dt=Math.max(4,e.timeStamp-ini.t);ini.t=e.timeStamp;
      cena.yaw+=dx*g;cena.pitch=Math.max(-1.45,Math.min(1.45,cena.pitch+dy*g));vy=vy*.6+dx*g/dt*400;vp=vp*.6+dy*g/dt*400;
    }
  }
});
const solta=e=>{
  if(!dedos.delete(e.pointerId))return;if(dedos.size<2)pin=null;if(dedos.size){ini&&(ini.and=true);return}
  cv.classList.remove('pega');if(ini&&ini.and&&e.timeStamp-ini.t>70)vy=vp=0;
  if(ini&&!ini.and&&e.type==='pointerup'&&N.length){
    const n=pega(e.clientX,e.clientY,ini.m?7:24);
    if(n){ultTap=0;abrir(n)}
    else if(e.timeStamp-ultTap<330){ultTap=0;zoom(e.clientX,e.clientY,1.9)}
    else{ultTap=e.timeStamp;if(largo()){if($('#nota').classList.contains('on'))fecharNota();else{sel=null;mostrar()}}else escolher(null)}
  }
  ini=null;
};
cv.addEventListener('pointerup',solta);cv.addEventListener('pointercancel',solta);
cv.addEventListener('pointerleave',()=>{if(sobre&&!dedos.size){sobre=null;mostrar()}});
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();parar();if(dentroJa)zoom(e.clientX,e.clientY,Math.exp(-e.deltaY*(e.ctrlKey?.01:.0014)))},{passive:false});
['gesturestart','gesturechange'].forEach(g=>document.addEventListener(g,e=>e.preventDefault()));
}

const nomes=[...Array(26)].map(()=>{const b=document.createElement('span');$('#nomes').append(b);return{b,n:null}});
let postos=[],vezNome=0;
function sortearNomes(){
  const a=area(),W=a.W,f=sobre||sel,vis=n=>!escondidos.has(n.raiz)&&(f?n===f||f.viz.has(n):!acesos||acesos.has(n)),cx=[];
  const max=f||acesos?26:largo()?18:9,jaTem=new Set(postos.map(p=>p.n)),x0=(1+a.ox)*W/2-a.w/2,x1=x0+a.w;
  const l=[];
  for(const n of N){if(!vis(n))continue;const[X,Y,w]=cena.tela(n.P);if(w<.12||X<x0||X>x1||Y<62||Y>a.H-(largo()?34:104)||largo()&&!document.body.classList.contains('lado')&&X<190&&Y>a.H-265)continue;
    const frente=(cena.dist-w);if(!f&&!acesos&&frente<-.12)continue;
    l.push([(n===f?1e6:0)+cena.raio(n,w)*10+n.gr+frente*40+(jaTem.has(n)?14:0),n,X,Y,w])}
  l.sort((p,q)=>q[0]-p[0]);postos=[];
  for(const[,n,X,Y,w]of l){
    if(postos.length>=max)break;const tx=n.t.length>32&&n!==f?n.t.slice(0,30).trimEnd()+'…':n.t,g=tx.length*3.6+10,r=cena.raio(n,w)*1.3+4,q=[X-g,Y+r,X+g,Y+r+21];
    if(cx.some(o=>o[0]<q[2]&&o[2]>q[0]&&o[1]<q[3]&&o[3]>q[1]))continue;cx.push(q);postos.push({n,tx});
  }
  const fica=new Set(postos.map(p=>p.n));nomes.forEach(s=>{if(s.n&&!fica.has(s.n)){s.n=null;s.b.className=''}});
  const tem=new Set(nomes.map(s=>s.n));postos.forEach(p=>{if(tem.has(p.n))return;const s=nomes.find(s=>!s.n);if(!s)return;s.n=p.n;s.b.textContent=p.tx});
  nomes.forEach(s=>{if(s.n)s.b.className='on'+(s.n===f?' foco':'')});
}
function porNomes(){
  for(const s of nomes){if(!s.n)continue;const[X,Y,w]=cena.tela(s.n.P);s.b.style.transform=`translate(${X.toFixed(1)}px,${(Y+Math.min(60,cena.raio(s.n,w)*1.3)+4).toFixed(1)}px) translateX(-50%)`}
}

let ant=0,par=0,soma=0,quad=0;
function quadro(t){
  requestAnimationFrame(quadro);
  if(!cena||document.hidden)return;
  if(!largo()&&$('.folha.on')&&!voo){ant=t;return}
  if(t-toque>40000&&!voo&&cena.nasce>=1&&(par^=1))return;
  const real=t-ant,dt=Math.min(.05,real/1000);ant=t;
  if(voo){
    voo.t+=dt/voo.d;const u=Math.min(1,voo.t),k=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,m=(a,b)=>a+(b-a)*k,{de,para}=voo;
    cena.alvo=de.alvo.map((v,i)=>m(v,para.alvo[i]));cena.dist=Math.exp(m(Math.log(de.dist),Math.log(para.dist)));for(const c of['yaw','pitch','ox','oy'])cena[c]=m(de[c],para[c]);
    if(u>=1)voo=null;
  }else if(!dedos.size){
    const q=Math.pow(.045,dt);cena.yaw+=vy*dt;cena.pitch=Math.max(-1.45,Math.min(1.45,cena.pitch+vp*dt));vy*=q;vp*=q;
    if(!reduz&&!sel&&!sobre&&!acesos&&t-toque>2600)cena.yaw+=dt*.11*Math.min(1,(t-toque-2600)/1500);
  }
  if(N.length&&cena.nasce<1)cena.nasce=reduz?1:Math.min(1,cena.nasce+dt/2.6);
  cena.pintar(t/1000,dt);
  if(N.length&&cena.nasce>.75){if(!(vezNome++%9))sortearNomes();porNomes()}
  if(real<200&&t-toque<=40000){soma+=real;if(++quad===40){if(location.hash==='#medir')$('#versao').textContent=(40000/soma).toFixed(0)+' qps '+cena.qual();if(soma/40>23&&!location.hash.includes('fixo'))cena.pior();soma=quad=0}}
}

// markdown
function linha(s,n){
  const g=[],guarda=h=>{g.push(h);return'\u0001'+(g.length-1)+'\u0002'};
  s=s.replace(/`([^`]+)`/g,(m,a)=>guarda('<code>'+esc(a)+'</code>'));
  s=s.replace(/!?\[\[([^\]]+?)\]\]/g,(m,a)=>{
    const i=a.search(/\\?\|/),alv=i<0?a:a.slice(0,i),nome=i<0?a.split('/').pop().split('\\').pop().replace(/^#/,''):a.slice(i).replace(/^\\?\|/,''),d=alvo(alv,n);
    return guarda(d?`<a data-id="${d.id}" tabindex="0" role="link">${esc(nome)}</a>`:`<a class="falta" title="Esta nota não está aqui">${esc(nome)}</a>`)});
  const url=(u,t)=>guarda(`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`);
  s=s.replace(/!\[([^\]]*)\]\((https?:[^\s)]+)[^)]*\)/g,(m,t,u)=>url(u,t||'imagem'));
  s=s.replace(/\[([^\]]+)\]\((https?:[^\s)]+)[^)]*\)/g,(m,t,u)=>url(u,t));
  s=s.replace(/<?(https?:\/\/[^\s<>")]+[^\s<>").,;:])>?/g,(m,u)=>{let c=u.replace(/^https?:\/\/(www\.)?/,'');return url(u,c.length>46?c.slice(0,44)+'…':c)});
  s=esc(s).replace(/\\([\\`*_{}\[\]()#+\-.!|~>])/g,(m,a)=>guarda(a));
  s=s.replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/__([^_]+)__/g,'<strong>$1</strong>')
     .replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g,'$1<em>$2</em>').replace(/(^|[^\w])_([^_\s][^_]*)_(?!\w)/g,'$1<em>$2</em>')
     .replace(/~~([^~]+)~~/g,'<s>$1</s>').replace(/==([^=]+)==/g,'<mark>$1</mark>')
     .replace(/(^|\s)#([A-Za-zÀ-ú][\wÀ-ú\/-]*)/g,'$1<span class="tag">#$2</span>');
  for(let k=0;k<3;k++)s=s.replace(/\u0001(\d+)\u0002/g,(m,i)=>g[i]);
  return s;
}
function md(tx,n){
  const L=tx.split('\n');let o='',i=0;
  const lista=/^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
  while(i<L.length){
    const l=L[i];let m;
    if(!l.trim()){i++;continue}
    if(m=l.match(/^\s*(```|~~~)/)){const f=m[1],b=[];i++;while(i<L.length&&!L[i].trim().startsWith(f))b.push(L[i++]);i++;o+='<pre><code>'+esc(b.join('\n'))+'</code></pre>';continue}
    if(m=l.match(/^(#{1,6})\s+(.*)$/)){o+=`<h${m[1].length}>${linha(m[2],n)}</h${m[1].length}>`;i++;continue}
    if(/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)){o+='<hr>';i++;continue}
    if(/^\s*>/.test(l)){const b=[];while(i<L.length&&/^\s*>/.test(L[i]))b.push(L[i++].replace(/^\s*>\s?/,'').replace(/^\[!\w+\][+-]?\s*/,''));o+='<blockquote>'+md(b.join('\n'),n)+'</blockquote>';continue}
    if(l.includes('|')&&/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-*:?\s*)*$/.test(L[i+1]||'')){
      const cel=r=>r.trim().replace(/^\||\|$/g,'').replace(/\[\[[^\]]*\]\]/g,x=>x.replace(/\\?\|/g,'\u0003')).split(/(?<!\\)\|/).map(x=>linha(x.trim().replace(/\u0003/g,'|'),n));
      o+='<div class="tab"><table><tr>'+cel(l).map(x=>`<th>${x}</th>`).join('')+'</tr>';i+=2;
      while(i<L.length&&L[i].includes('|')&&L[i].trim())o+='<tr>'+cel(L[i++]).map(x=>`<td>${x}</td>`).join('')+'</tr>';
      o+='</table></div>';continue;
    }
    if(lista.test(l)){
      const p=[];let ult=null;
      while(i<L.length){
        const q=L[i].match(lista);
        if(q){
          const niv=q[1].replace(/\t/g,'    ').length,tipo=/\d/.test(q[2])?'ol':'ul';
          while(p.length&&p[p.length-1].niv>niv)o+=`</li></${p.pop().tipo}>`;
          if(!p.length||p[p.length-1].niv<niv){p.push({niv,tipo});o+=`<${tipo}>`}else o+='</li>';
          const t=q[3].match(/^\[([ xX-])\]\s+(.*)$/);
          o+=t?`<li class="tk${t[1]===' '?'':' ok'}"><span>${linha(t[2],n)}</span>`:`<li>${linha(q[3],n)}`;i++;
        }else if(L[i].trim()&&/^\s+/.test(L[i])){o+=' '+linha(L[i].trim(),n);i++}
        else if(!L[i].trim()&&lista.test(L[i+1]||''))i++;
        else break;
      }
      while(p.length)o+=`</li></${p.pop().tipo}>`;continue;
    }
    const b=[];while(i<L.length&&L[i].trim()&&!/^(#{1,6}\s|\s*>|\s*```)/.test(L[i])&&!lista.test(L[i])&&!(b.length&&/^\s*\|/.test(L[i])))b.push(linha(L[i++],n));
    if(!b.length)b.push(linha(L[i++],n));
    o+='<p>'+b.join('<br>')+'</p>';
  }
  return o;
}

// telas
let trilha=[],atual=null;
const data=s=>{const m=(s||'').match(/^(\d{4})-(\d\d)-(\d\d)/);return m?`${+m[3]}/${+m[2]}/${m[1]}`:''};
function abrir(n,volta){
  if(atual&&!volta&&atual!==n)trilha.push([atual,$('#rolaNota').scrollTop]);
  atual=n;sel=n;acesos=null;
  let c=n.corpo.trim(),t=n.t;const h=c.match(/^#\s+(.+)\n?/);
  if(h){c=c.slice(h[0].length);if(!/[\\/]/.test(h[1])&&!/\[\[/.test(h[1]))t=h[1]}
  const f=[n.f.status&&esc(n.f.status),n.f.area&&linha(n.f.area,n),n.m&&'Alterada em '+data(n.m)].filter(Boolean).join(' · ');
  const bt=l=>[...l].sort((a,b)=>b.gr-a.gr).map(a=>`<button data-id="${a.id}"><i style="background:${cor(a)}"></i>${esc(a.t)}</button>`).join('');
  $('#texto').innerHTML=`<h1>${linha(t,n)}</h1><p class="meta">${f}</p>${md(c,n)||(n.oca?'<p class="meta">O texto desta área ficou só no Obsidian.</p>':'<p class="meta">Nota sem texto.</p>')}`+(n.gr?`<div id="ligas"><h2>${n.gr===1?'1 nota ligada':n.gr+' notas ligadas'}</h2>${bt(n.viz)}</div>`:'');
  $('#onde').textContent=n.p.replace(/(^|\/)\d+\s*/g,'$1').replace(/\//g,' / ')||'Início';
  $('#bDrive').style.visibility=n.oca?'hidden':'';
  $('#rolaNota').scrollTop=volta||0;
  $('#ficha').classList.remove('on');$('#nota').classList.add('on');document.body.classList.add('nota');
  mostrar();irPara(n,1.7);
}
function fecharNota(){$('#nota').classList.remove('on');document.body.classList.remove('nota');atual=null;trilha=[];if(largo())sel=null;mostrar();ajeitar()}
function verMapa(n){fecharNota();ver('mapa');escolher(n);irPara(n,1.7)}
$('#bVolta').onclick=()=>{const v=trilha.pop();v?abrir(v[0],v[1]||1):fecharNota()};
$('#bVer').onclick=()=>{const n=atual;if(largo()){sel=n;irPara(n,1)}else verMapa(n)};
$('#bDrive').onclick=()=>window.open('https://drive.google.com/file/d/'+atual.id+'/view','_blank','noopener');
$('#rolaNota').addEventListener('click',e=>{const a=e.target.closest('[data-id]');if(a)abrir(porId[a.dataset.id])});
$('#rolaNota').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('a[data-id]'))abrir(porId[e.target.dataset.id])});
function ver(v){
  $$('#barra button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  $('#busca').classList.toggle('on',v==='busca');$('#lista').classList.toggle('on',v==='lista');
  document.body.classList.toggle('lado',v!=='mapa');
  if(!largo()||v==='mapa'&&!largo())fecharNota();
  if(v!=='busca'){acesos=null}
  if(v==='busca'){$('#q').focus();$('#q').select();procurar()}
  if(v==='mapa'&&!largo())escolher(null);
  mostrar();ajeitar();
}
$$('#barra button').forEach(b=>b.onclick=()=>{const ja=b.classList.contains('on')&&!$('#nota').classList.contains('on');if(b.dataset.v==='mapa'&&ja)enquadrar();ver(b.dataset.v)});
$$('[data-fecha]').forEach(b=>b.onclick=()=>ver('mapa'));
$('#bCentro').onclick=()=>{sel=null;$('#ficha').classList.remove('on');mostrar();enquadrar()};
function legenda(){
  $('#legenda').innerHTML=grupos.map((g,i)=>`<button data-r="${esc(g.r)}" class="${escondidos.has(g.r)?'off':''}"><i style="background:${CORES[i%8]}"></i>${esc(g.nome)}</button>`).join('');
  $$('#legenda button').forEach(b=>b.onclick=()=>{const r=b.dataset.r;escondidos.has(r)?escondidos.delete(r):escondidos.add(r);b.classList.toggle('off');mostrar()});
}
const cartao=(n,s)=>`<button class="item" data-id="${n.id}"><b>${s?s[0]:esc(n.t)}</b><span><i class="pt" style="background:${cor(n)}"></i>${s?s[1]:esc((n.f.status?n.f.status+', ':'')+(n.gr===1?'1 ligação':n.gr+' ligações'))}</span></button>`;
let abertas=new Set();
function pastas(){
  const rec=[...N].filter(n=>n.raiz!=='Sistema'&&!n.oca).sort((a,b)=>b.m<a.m?-1:1).slice(0,8);
  const seta='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg>';
  const gr=(k,nome,l,n)=>`<div class="grupo${abertas.has(k)?' ab':''}" data-k="${esc(k)}"><button>${seta}${esc(nome)}<em>${n}</em></button><div class="dentro">${l.map(x=>cartao(x)).join('')}</div></div>`;
  $('#pastas').innerHTML=gr('*','Mexidas há pouco',rec,rec.length)+grupos.map(g=>gr(g.r,g.nome,N.filter(n=>n.raiz===g.r).sort((a,b)=>a.t.localeCompare(b.t,'pt')),g.n)).join('');
}
$('#pastas').addEventListener('click',e=>{
  const i=e.target.closest('.item');if(i)return abrir(porId[i.dataset.id]);
  const g=e.target.closest('.grupo');if(g){g.classList.toggle('ab');const k=g.dataset.k;abertas.has(k)?abertas.delete(k):abertas.add(k)}
});
function realce(s,ps){
  const b=semAc(s);if(b.length!==s.length)return esc(s);
  const m=new Uint8Array(s.length);ps.forEach(p=>{let i=-1;while((i=b.indexOf(p,i+1))>=0)m.fill(1,i,i+p.length)});
  let o='',on=0;for(let i=0;i<s.length;i++){if(m[i]!==on){o+=m[i]?'<mark>':'</mark>';on=m[i]}o+=esc(s[i])}return o+(on?'</mark>':'');
}
function trecho(n,ps){
  const t=n.corpo.normalize('NFC'),b=semAc(t);let i=-1;for(const p of ps){i=b.indexOf(p);if(i>=0)break}
  if(i<0)return esc(n.p.replace(/(^|\/)\d+\s*/g,'$1')||'Início');
  let a=Math.max(0,i-50);if(a)a=t.indexOf(' ',a)+1;
  return(a?'…':'')+realce(t.slice(a,a+150).replace(/[#*`>|\[\]]/g,' ').replace(/\s+/g,' '),ps);
}
function procurar(){
  const q=semAc($('#q').value.trim()),ps=q.split(/\s+/).filter(Boolean),o=$('#achados');
  if(!ps.length){acesos=null;mostrar();o.innerHTML='<div class="vazio">Digite uma palavra. A busca olha o título e o texto de todas as notas.</div>';return}
  const r=[];
  for(const n of N){
    let p=0;for(const w of ps){const t=n.nt.indexOf(w),c=n.busca.indexOf(w);if(t<0&&c<0){p=-1;break}p+=t===0?60:t>0?(/\W/.test(n.nt[t-1])?40:22):0;p+=c>=0?6:0}
    if(p>0){if(n.nt===q)p+=200;r.push([p+Math.min(8,n.gr*.3),n])}
  }
  r.sort((a,b)=>b[0]-a[0]);acesos=new Set(r.map(x=>x[1]));mostrar();
  o.innerHTML=r.length?r.slice(0,60).map(([,n],i)=>cartao(n,[realce(n.t.normalize('NFC'),ps),trecho(n,ps)])).join(''):`<div class="vazio">Nada com "${esc($('#q').value.trim())}". Tente uma palavra só, ou outra parecida.</div>`;
  o.scrollTop=0;
}
let esp;$('#q').addEventListener('input',()=>{clearTimeout(esp);esp=setTimeout(procurar,90)});
$('#q').addEventListener('keydown',e=>{if(e.key==='Enter'){clearTimeout(esp);procurar();$('#q').blur();const i=$('#achados .item');if(i&&largo())i.click()}});
$('#achados').addEventListener('click',e=>{const i=e.target.closest('.item');if(i)abrir(porId[i.dataset.id])});
addEventListener('keydown',e=>{
  if(e.key==='Escape'){if($('#nota').classList.contains('on'))fecharNota();else ver('mapa')}
  if((e.key==='/'||(e.key==='k'&&(e.ctrlKey||e.metaKey)))&&e.target.tagName!=='INPUT'){e.preventDefault();ver('busca')}
});
addEventListener('resize',()=>{cena&&cena.medir();ajeitar()});

// entrada
const SERVIDOR='https://script.google.com/macros/s/AKfycbyyWo6YcPjYqrhPvVHjGu6alojKIe5z2Y8xZIbXYSiMsdI1VgtbKDjpX1UjTtxqvtvU/exec';
const DE=/^https:\/\/[a-z0-9-]+\.googleusercontent\.com$/;
let janela=null,senha='',vigia=0,ouviu=false;
const recado=t=>{$('#entraP').textContent=t};
function comecar(l,quando){
  const novo=!dentroJa,velhas=porId;preparar(l);
  if(!novo&&N.every(n=>velhas[n.id])&&N.length===Object.keys(velhas).length)N.forEach(n=>n.P=velhas[n.id].P);else arrumar(N,E);
  if(cena){cena.notas(N,E,cor);if(novo)cena.nasce=0}
  dentroJa=true;document.body.classList.add('dentro');
  $('#quando').textContent='Lidas às '+new Date(quando).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
  if(atual&&porId[atual.id])abrir(porId[atual.id],$('#rolaNota').scrollTop||1);else{sel=null;mostrar();enquadrar()}
  if(!cena)ver('lista');
}
function pedir(){
  senha=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');ouviu=false;
  janela=window.open(SERVIDOR+'?ponte='+senha,'cerebro-entrada',largo()?'width=480,height=620':'');
  if(!janela)return recado('O navegador segurou a janela do Google. Libere e toque de novo.');
  recado('Esperando o Google');clearInterval(vigia);
  vigia=setInterval(()=>{if(janela&&janela.closed){clearInterval(vigia);if(senha){senha='';recado('A janela fechou antes de terminar. Toque de novo.')}}},700);
}
addEventListener('message',e=>{
  const d=e.data;if(!senha||!DE.test(e.origin)||!d||d.ponte!==senha)return;
  if(d.tipo==='anda')recado(+d.total?`Lendo as notas, ${+d.feito} de ${+d.total}`:'Procurando as notas no Drive');
  if(d.tipo==='notas'&&Array.isArray(d.notas)){
    senha='';clearInterval(vigia);try{janela.close()}catch(e){}janela=null;recado('');const q=Date.now();
    const l=d.notas.filter(n=>n&&typeof n.x==='string'&&/^[\w-]+$/.test(n.id)).map(n=>({id:n.id,t:String(n.t),p:String(n.p||''),m:String(n.m||''),x:n.x}));
    try{sessionStorage.setItem('cerebro',JSON.stringify([q,l]))}catch(e){sessionStorage.removeItem('cerebro')}
    comecar(l,q);
  }
});
$('#entra').onclick=pedir;$('#bNovas').onclick=pedir;
$('#bSair').onclick=()=>{try{sessionStorage.removeItem('cerebro')}catch(e){}location.replace(location.pathname)};
if(cena){const a=area();cena.ox=a.ox;cena.oy=a.oy;cena.dist=longe()}
else $('#entraP').textContent='Este navegador não abre o cérebro em 3D, mas as notas funcionam.';
requestAnimationFrame(quadro);
try{const g=JSON.parse(sessionStorage.getItem('cerebro')||'null');if(g&&Date.now()-g[0]<432e5)comecar(g[1],g[0]);else sessionStorage.removeItem('cerebro')}catch(e){}
