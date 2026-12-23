(function(){
var N=8,TAU=Math.PI*2,SEG=TAU/N;

window.Pizza=function(cv,aoServir){
  var ctx=cv.getContext('2d'),W=0,H=0,R=0,cx=0,cy=0,dpr=1;
  var img=null,fatia=-1,pos={x:0,y:0},vel={x:0,y:0},alvo={x:0,y:0},pega=null;
  var servida=false,fios=[],giro=0,rodando=false,demo=null,calmo=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cache={};

  function medir(){
    var b=cv.getBoundingClientRect();
    if(!b.width)return;
    dpr=Math.min(window.devicePixelRatio||1,2.5);
    W=b.width;H=b.height;
    cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    cx=W/2;cy=H/2;R=Math.min(W*.375,H*.39);
    pos={x:0,y:0};alvo={x:0,y:0};vel={x:0,y:0};fatia=-1;servida=false;
    acordar();
  }
  function meio(i){return i*SEG-Math.PI/2+SEG/2}
  function setor(i){
    ctx.moveTo(cx,cy);
    ctx.arc(cx,cy,R*1.08,i*SEG-Math.PI/2,(i+1)*SEG-Math.PI/2);
    ctx.closePath();
  }
  function novosFios(){
    fios=[];
    function fio(lado,r,r2,max,w){
      var a=(fatia+lado)*SEG-Math.PI/2;
      fios.push({ax:Math.cos(a)*r*R,ay:Math.sin(a)*r*R,bx:Math.cos(a)*r2*R,by:Math.sin(a)*r2*R,
        max:max*R,w:w*R,caimento:.05+Math.random()*.2,solto:0});
    }
    for(var k=0;k<9;k++)fio(k%2,.02+Math.random()*.34,.01+Math.random()*.15,.5+Math.random()*.85,.018+Math.random()*.045);
    for(var j=0;j<8;j++){var r=.34+(j>>1)*.14+Math.random()*.07;fio(j%2,r,r-.08-Math.random()*.14,.22+Math.random()*.45,.018+Math.random()*.03)}
  }
  function desloc(p){
    var k=Math.hypot(pos.x,pos.y)/R;
    var a=meio(fatia),gx=cx+Math.cos(a)*R*.55,gy=cy+Math.sin(a)*R*.55;
    var t=(pos.x*-Math.sin(a)+pos.y*Math.cos(a))/R*.22;
    var s=1+Math.min(k,.6)*.07;
    var x=(cx+p.x-gx)*s,y=(cy+p.y-gy)*s;
    return {x:gx+x*Math.cos(t)-y*Math.sin(t)+pos.x,y:gy+x*Math.sin(t)+y*Math.cos(t)+pos.y,t:t,s:s,gx:gx,gy:gy};
  }
  function tabua(){
    ctx.save();
    ctx.shadowColor='rgba(90,55,0,.28)';ctx.shadowBlur=26;ctx.shadowOffsetY=12;
    ctx.fillStyle='#f6e7bd';
    ctx.beginPath();ctx.arc(cx,cy,R*1.09,0,TAU);ctx.fill();
    ctx.restore();
    ctx.strokeStyle='rgba(120,80,10,.16)';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(cx,cy,R*1.045,0,TAU);ctx.stroke();
  }
  function foto(){ctx.drawImage(img,cx-R,cy-R,R*2,R*2)}
  function corda(a,b,f,ten){
    var d=Math.hypot(b.x-a.x,b.y-a.y);
    var mx=(a.x+b.x)/2,my=(a.y+b.y)/2+d*f.caimento+2;
    var dx=b.x-a.x,dy=b.y-a.y,nx=-dy/(d||1),ny=dx/(d||1);
    var w=f.w,wm=Math.max(1.4,f.w*(1-ten)*1.15);
    ctx.beginPath();
    ctx.moveTo(a.x+nx*w,a.y+ny*w);
    ctx.quadraticCurveTo(mx+nx*wm/2,my+ny*wm/2,b.x+nx*w,b.y+ny*w);
    ctx.lineTo(b.x-nx*w,b.y-ny*w);
    ctx.quadraticCurveTo(mx-nx*wm/2,my-ny*wm/2,a.x-nx*w,a.y-ny*w);
    ctx.closePath();
    ctx.fillStyle='#fbe39a';
    ctx.strokeStyle='rgba(190,122,14,.6)';ctx.lineWidth=1;ctx.stroke();ctx.fill();
    ctx.beginPath();ctx.ellipse(a.x,a.y,w*1.7,w*1.2,0,0,TAU);ctx.ellipse(b.x,b.y,w*1.5,w*1.1,0,0,TAU);ctx.fill();
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo(mx,my,b.x,b.y);
    ctx.strokeStyle='rgba(255,247,205,.85)';ctx.lineWidth=Math.max(.7,wm*.5);ctx.stroke();
  }
  function toco(a,para,sobra,w){
    if(sobra<=0)return;
    var dx=para.x-a.x,dy=para.y-a.y,d=Math.hypot(dx,dy)||1,l=Math.min(d,R*.3)*sobra;
    var x=a.x+dx/d*l*.6,y=a.y+dy/d*l*.6+l*.7;
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo(a.x+dx/d*l*.5,a.y+dy/d*l*.3,x,y);
    ctx.strokeStyle='#f4d67c';ctx.lineWidth=Math.max(1,w*.8*sobra);ctx.lineCap='round';ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,w*.55*sobra,0,TAU);ctx.fillStyle='#f4d67c';ctx.fill();
  }
  function desenha(){
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,W,H);
    if(!img||!img.complete||!img.naturalWidth)return;
    tabua();
    var fora=fatia>=0&&Math.hypot(pos.x,pos.y)>.6;
    ctx.save();
    if(giro){ctx.translate(cx,cy);ctx.rotate(-giro*1.6);var e=1-giro*.18;ctx.scale(e,e);ctx.translate(-cx,-cy)}
    if(fora){
      ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);setor(fatia);ctx.clip('evenodd');foto();ctx.restore();
    }else foto();
    ctx.restore();
    if(!fora)return;

    var m=desloc({x:0,y:0});
    fios.forEach(function(f){
      var a={x:cx+f.ax,y:cy+f.ay},b=desloc({x:f.bx,y:f.by});
      var ten=Math.hypot(b.x-a.x,b.y-a.y)/f.max;
      if(!f.solto&&ten>=1)f.solto=1;
      if(f.solto){toco(a,b,f.solto,f.w);toco(b,a,f.solto*.8,f.w);f.solto=Math.max(.34,f.solto-.035)}
      else corda(a,b,f,ten);
    });

    ctx.save();
    ctx.translate(m.gx+pos.x,m.gy+pos.y);ctx.rotate(m.t);ctx.scale(m.s,m.s);ctx.translate(-m.gx,-m.gy);
    var k=Math.min(1,Math.hypot(pos.x,pos.y)/(R*.4));
    ctx.save();
    ctx.shadowColor='rgba(70,35,0,'+(.45*k)+')';ctx.shadowBlur=22*dpr*.6;ctx.shadowOffsetY=16*dpr*k;
    ctx.fillStyle='#c98f45';
    ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,R*.95,fatia*SEG-Math.PI/2+.01,(fatia+1)*SEG-Math.PI/2-.01);ctx.closePath();ctx.fill();
    ctx.restore();
    ctx.beginPath();setor(fatia);ctx.clip();foto();
    ctx.restore();

    fios.forEach(function(f,i){
      if(f.solto||i%4)return;
      var b=desloc({x:f.bx,y:f.by});
      ctx.beginPath();ctx.ellipse(b.x,b.y+f.w*.6,f.w*.55,f.w,0,0,TAU);ctx.fillStyle='#f4d67c';ctx.fill();
    });
  }

  function passo(){
    var parado=true;
    if(demo){
      var t=(performance.now()-demo)/1600;
      if(t>=1){demo=null;alvo={x:0,y:0}}
      else{var a=meio(fatia),q=Math.sin(Math.PI*t)*R*.34;alvo={x:Math.cos(a)*q,y:Math.sin(a)*q}}
    }
    if(fatia>=0){
      var k=pega?.34:.14,at=pega?.5:.74;
      vel.x=(vel.x+(alvo.x-pos.x)*k)*at;vel.y=(vel.y+(alvo.y-pos.y)*k)*at;
      pos.x+=vel.x;pos.y+=vel.y;
      var resto=Math.hypot(alvo.x-pos.x,alvo.y-pos.y)+Math.hypot(vel.x,vel.y);
      if(resto>.4||pega||demo)parado=false;
      else{pos.x=alvo.x;pos.y=alvo.y;if(!alvo.x&&!alvo.y)fatia=-1}
      if(fios.some(function(f){return f.solto>.34}))parado=false;
    }
    if(giro){giro*=.84;if(giro<.004)giro=0;parado=false}
    desenha();
    if(parado){rodando=false}else requestAnimationFrame(passo);
  }
  function acordar(){if(!rodando){rodando=true;requestAnimationFrame(passo)}}

  function escolhe(i){fatia=i;pos={x:0,y:0};vel={x:0,y:0};alvo={x:0,y:0};novosFios()}
  function ponto(e){var b=cv.getBoundingClientRect();return{x:e.clientX-b.left,y:e.clientY-b.top}}
  function serve(){
    servida=true;
    var a=meio(fatia);
    alvo={x:Math.cos(a)*R*.46,y:Math.sin(a)*R*.46};
    aoServir&&aoServir(true);
  }
  function devolve(){servida=false;alvo={x:0,y:0};aoServir&&aoServir(false);acordar()}

  cv.addEventListener('pointerdown',function(e){
    var p=ponto(e),dx=p.x-cx,dy=p.y-cy;
    demo=null;
    var naFatia=false;
    if(fatia>=0){var qx=p.x-pos.x-cx,qy=p.y-pos.y-cy;naFatia=Math.hypot(qx,qy)<R*1.05&&indice(qx,qy)===fatia}
    if(!naFatia){
      if(Math.hypot(dx,dy)>R*1.05)return;
      escolhe(indice(dx,dy));servida=false;
    }
    pega={x:p.x-pos.x,y:p.y-pos.y,ox:p.x,oy:p.y,andou:false,naFatia:naFatia&&servida};
    cv.setPointerCapture(e.pointerId);
    acordar();
  });
  function indice(x,y){return Math.floor(((Math.atan2(y,x)+Math.PI/2+TAU)%TAU)/SEG)}
  cv.addEventListener('pointermove',function(e){
    if(!pega)return;
    var p=ponto(e),x=p.x-pega.x,y=p.y-pega.y,d=Math.hypot(x,y),max=R*1.15;
    if(Math.hypot(p.x-pega.ox,p.y-pega.oy)>6)pega.andou=true;
    if(d>max){x*=max/d;y*=max/d}
    alvo={x:x,y:y};acordar();
  });
  function solta(e){
    if(!pega)return;
    var toque=!pega.andou,voltar=pega.naFatia&&toque;
    pega=null;
    if(voltar)return devolve();
    if(toque&&e.type==='pointerup')return serve();
    if(Math.hypot(alvo.x,alvo.y)>R*.3){serve()}else devolve();
    acordar();
  }
  cv.addEventListener('pointerup',solta);
  cv.addEventListener('pointercancel',solta);
  window.addEventListener('resize',function(){
    var b=cv.getBoundingClientRect();
    if(b.width&&(Math.abs(b.width-W)>1||Math.abs(b.height-H)>1))medir();
  });

  return {
    medir:medir,
    sabor:function(src,girar){
      var novo=cache[src]||(cache[src]=Object.assign(new Image(),{src:src}));
      function troca(){img=novo;fatia=-1;servida=false;pos={x:0,y:0};alvo={x:0,y:0};giro=girar&&!calmo?girar*.5:0;acordar()}
      if(novo.complete&&novo.naturalWidth)troca();else novo.onload=troca;
    },
    puxar:function(){
      demo=null;
      if(servida)return devolve();
      escolhe(1);serve();acordar();
    },
    mostrar:function(){
      if(calmo||fatia>=0||!img)return;
      escolhe(1);demo=performance.now();acordar();
    }
  };
};
})();
