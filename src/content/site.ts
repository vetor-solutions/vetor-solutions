/**
 * ============================================================
 *  CONTEÚDO DO SITE — edite tudo por aqui.
 *  Textos, preços, serviços, portfólio, FAQ e mensagens de WhatsApp.
 *  Depois de salvar: git commit + push na main e o site publica sozinho.
 * ============================================================
 */

export const empresa = {
  nome: 'Vetor Solutions',
  slogan: 'Do pixel ao vetor.',
  cidade: 'Três Corações',
  uf: 'MG',
  url: 'https://vetorsolutions.dev.br',
  whatsapp: '5535984323278',
  whatsappExibicao: '(35) 98432-3278',
  instagram: 'vetor.solutions',
};

export const seo = {
  titulo: 'Vetor Solutions · Logomarca, convites e sites em Três Corações, MG',
  descricao:
    'Logomarca, identidade visual, convite digital, cardápio, sites e edição de fotos e vídeos em Três Corações, MG. Aluguel de Starlink Mini. Orçamento pelo WhatsApp.',
};

/**
 * CONTADOR DE ACESSOS (Cloudflare Web Analytics: gratuito, sem cookies, invisível no site).
 * Cole aqui o token do site criado em dash.cloudflare.com > Web Analytics. Vazio = desligado.
 */
export const analytics = { cloudflareToken: 'defbd769de3b480fbb966e684d82d232' };

/** Mensagem do botão fixo de WhatsApp e dos CTAs gerais. */
export const mensagens = {
  geral: 'Olá! Vim pelo site da Vetor e quero pedir um orçamento.',
  /** Página /orcamento/ (anúncios): {servico} e {prazo} vêm do seletor. */
  orcamento: 'Olá! Vim pelo site da Vetor e quero um orçamento de {servico}. Prazo: {prazo}.',
  portfolio: 'Olá! Vi os trabalhos no site da Vetor e quero pedir um orçamento.',
  /** {trabalho} é trocado pelo nome do trabalho. */
  trabalho: 'Olá! Vi "{trabalho}" no site da Vetor e quero um trabalho assim.',
};

export const hero = {
  titulo: 'Do pixel ao vetor.',
  texto:
    'Logomarca, identidade visual, cartão de visitas, convite interativo e site, em Três Corações, MG. Você fala direto com quem faz e pede o orçamento pelo WhatsApp.',
  cta: 'Pedir orçamento',
  ctaSecundario: 'Ver serviços',
};

export const servicos = [
  {
    id: 'design',
    numero: '01',
    titulo: 'Design',
    resumo: 'Da logo ao manual de marca: nítida no cartão, na fachada, no Instagram e na tela.',
    itens: ['Logomarcas', 'Identidade visual', 'Cartão de visitas', 'Cartão de contato digital', 'Convites', 'Cardápios e papelaria de evento', 'Artes para redes e Canva', 'Vetorização', 'Folders e adesivos'],
    cta: 'Orçar design',
    mensagem: 'Olá! Vim pelo site da Vetor e quero um orçamento de design.',
  },
  {
    id: 'foto-video',
    numero: '02',
    titulo: 'Edição de foto e vídeo',
    resumo: 'Você manda as fotos e os vídeos, a Vetor edita e entrega pronto para postar.',
    itens: ['Edição de fotos', 'Edição de vídeos', 'Mini clipes'],
    cta: 'Orçar edição',
    mensagem: 'Olá! Vim pelo site da Vetor e quero um orçamento de edição de fotos ou vídeos.',
  },
  {
    id: 'solucoes',
    numero: '03',
    titulo: 'Soluções',
    resumo: 'Site, aplicativo, planilha ou internet via satélite, feitos para o seu caso.',
    itens: ['Sites para negócios', 'Aplicativos e sistemas', 'Cronometragem de provas', 'Planilhas Excel sob medida', 'Impressão 3D', 'Aluguel de Starlink Mini'],
    cta: 'Orçar soluções',
    mensagem: 'Olá! Vim pelo site da Vetor e quero um orçamento de site, aplicativo ou planilha.',
  },
];

/**
 * PORTFÓLIO
 * Cada item vira um cartão na home e uma página própria em  /trabalhos/<slug>/ .
 *  - slug:      endereço da página (só letras minúsculas e hífen)
 *  - arte:      nome de uma ilustração em pixel de  src/content/ilustracoes.ts
 *  - imagem:    foto ou arte real (opcional). Coloque o arquivo em  public/portfolio/  (4:5, ex.: 1200 × 1500 px)
 *               e preencha  imagem: '/portfolio/arquivo.jpg'  e o  alt . Ela substitui a ilustração.
 *  - sobre:     parágrafos da página do trabalho
 *  - entregas:  lista "o que foi entregue"
 *  - link / rotuloLink: botão para abrir o trabalho (opcional)
 *  - telas:     capturas mostradas na seção "As telas" (opcional)
 * categoria: 'design' | 'foto-video' | 'solucoes'
 */
export const portfolio: {
  slug: string;
  titulo: string;
  descricao: string;
  categoria: string;
  arte: string;
  imagem?: string;
  alt?: string;
  /** Vídeo curto em loop (mp4, 4:5) mostrado na página do trabalho no lugar da imagem. */
  video?: string;
  sobre: string[];
  entregas: string[];
  link?: string;
  rotuloLink?: string;
  /** true = o cartão descreve um serviço, não um trabalho já entregue (muda os títulos da página). */
  servico?: boolean;
  /** Galeria "As telas" na página do trabalho: capturas em  public/portfolio/<slug>/  (16:9). */
  telas?: { src: string; alt: string; legenda?: string }[];
  /** Nome de quem criou, mostrado na página do trabalho. */
  autoria?: string;
  /** Texto do botão de WhatsApp (padrão: "Quero um trabalho assim"). */
  rotuloContato?: string;
  /** Mensagem própria do WhatsApp (padrão: mensagens.trabalho). */
  mensagem?: string;
  /** Título da lista de entregas (padrão: "O que foi entregue" ou "O que você recebe"). */
  rotuloEntregas?: string;
  /** Prévia grande própria (WhatsApp, Instagram etc.), 1200 × 630. Sem ela, a página usa a logo do site. */
  og?: string;
  /** Texto alternativo da prévia grande. */
  ogAlt?: string;
}[] = [
  {
    slug: 'convite-interativo',
    titulo: 'Convite em livro',
    descricao: 'Convite de casamento digital que vira página, com música',
    categoria: 'design',
    arte: 'convite',
    imagem: '/portfolio/convite-interativo.jpg',
    alt: 'Demonstração de convite de casamento digital no celular, em estilo pixel: o envelope com lacre e a página de abertura com os nomes e a data',
    sobre: [
      'Um convite de casamento que abre como um livro no celular. O convidado toca no lacre, o envelope se abre e as páginas viram com o dedo, com música de fundo.',
      'Dentro do convite ficam o save the date, a foto do casal, o calendário com o dia marcado e a contagem regressiva. Na barra de baixo, o convidado acha como chegar, a lista de presentes com Pix, a confirmação de presença, o dress code e o manual do convidado.',
      'Cada convidado pode receber o próprio link, e o convite é enviado pelo WhatsApp, sem instalar nada. As imagens mostram um exemplo com nomes, data e local fictícios. O link abre uma demonstração no estilo pixel da Vetor, que funciona como o convite de verdade: o design final é exclusivo de cada casal.',
    ],
    entregas: [
      'Páginas que viram com o dedo, como um livro',
      'Música de fundo e contagem regressiva',
      'Como chegar, com mapa e botão para salvar na agenda',
      'Confirmação de presença e lista de presentes com Pix',
      'Dress code e manual do convidado',
      'Link pronto para mandar pelo WhatsApp',
    ],
    link: '/convites/exemplo/',
    rotuloLink: 'Abrir a demonstração',
    og: '/portfolio/og/convite-interativo-v2.jpg',
  },
  {
    slug: 'cardapio-digital',
    titulo: 'Menu de mesa digital',
    descricao: 'Cardápio do evento no celular do convidado, aberto por QR code',
    categoria: 'design',
    arte: 'convite',
    imagem: '/portfolio/cardapio-digital.jpg',
    alt: 'Exemplo de menu de mesa digital aberto no celular, em dois estilos: verde com ramos de oliveira e preto com dourado',
    sobre: [
      'O cardápio da festa aberto no celular do convidado: ele aponta a câmera para o QR code da mesa e vê a entrada, o prato principal, a sobremesa e as bebidas, com o nome dos noivos e a data.',
      'O menu segue o estilo do evento, do clássico com lacre de cera ao preto com dourado, e conversa com o menu impresso, a identificação dos pratos e o número da mesa. Para buffet, restaurante ou casamento.',
      'As imagens e a demonstração usam um buffet, um casal e um cardápio fictícios.',
    ],
    entregas: [
      'Menu digital que abre por QR code, sem instalar nada',
      'Estilo combinando com o convite e a decoração',
      'Menu impresso, identificação dos pratos e número de mesa',
      'Troca de pratos sem reimprimir',
    ],
    link: '/cardapios/exemplo/',
    rotuloLink: 'Abrir a demonstração',
    og: '/portfolio/og/cardapio-digital-v2.jpg',
    mensagem: 'Olá! Vi o menu de mesa digital no site da Vetor e quero um para o meu evento ou buffet.',
  },
  {
    slug: 'identidade-visual',
    titulo: 'Identidade visual',
    descricao: 'Logo, manual de marca e redes sociais da própria Vetor',
    categoria: 'design',
    arte: 'manual',
    imagem: '/portfolio/identidade-visual.jpg',
    alt: 'Identidade visual da Vetor Solutions: a logomarca, a grade de construção e a paleta de cores',
    sobre: [
      'A identidade visual da própria Vetor, do primeiro traço ao Instagram. A logo foi desenhada numa grade exata, com letras de largura igual e só três direções: horizontal, vertical e 45°.',
      'O manual de marca reúne as versões da logo, a área de proteção, as cores, as fontes, os usos incorretos e as aplicações: foto de perfil, posts, cartão de visitas e materiais impressos.',
    ],
    entregas: [
      'Logomarca em vetor, com símbolo e assinatura',
      'Manual de identidade visual',
      'Paleta de cores e fontes',
      'Foto de perfil, capas e posts para redes sociais',
      'Cartão de visitas e flyer para imprimir',
    ],
  },
  {
    slug: 'logomarca',
    titulo: 'Logomarca',
    descricao: 'Logo nova ou redesenhada',
    categoria: 'design',
    arte: 'logomarca',
    servico: true,
    sobre: ['Criamos a logomarca do zero ou redesenhamos em vetor a que você só tem em foto ou print.'],
    entregas: ['Logomarca em vetor', 'Versões para fundo claro e escuro', 'Arquivos prontos para redes sociais e impressão'],
  },
  {
    slug: 'cartao-de-visitas',
    titulo: 'Cartão de visitas',
    descricao: 'Cartão profissional para imprimir',
    categoria: 'design',
    arte: 'cartao',
    servico: true,
    sobre: [
      'Cartão de visitas com a sua marca ou o seu nome, para quem está começando a carreira ou quer passar uma imagem mais profissional.',
      'A arte vai pronta para a gráfica, com frente e verso, e pode levar um QR code que abre o seu WhatsApp, o seu Instagram ou o seu cartão de contato digital.',
    ],
    entregas: ['Arte de frente e verso', 'QR code para WhatsApp, Instagram ou site', 'Arquivo pronto para a gráfica'],
  },
  {
    slug: 'cartao-de-contato-digital',
    titulo: 'Cartão de contato digital',
    descricao: 'Seu contato num link e num QR code',
    categoria: 'design',
    arte: 'contato',
    servico: true,
    sobre: [
      'Uma página com o seu nome, a sua profissão e os seus contatos, para mandar pelo WhatsApp ou mostrar num QR code. Quem abre salva o seu contato no celular com um toque.',
      'Serve para profissional liberal, estudante que está entrando no mercado e pequeno negócio, e pode ter a mesma cara do seu cartão impresso.',
    ],
    entregas: ['Página com os seus contatos e redes', 'Botão para salvar o contato no celular', 'QR code para imprimir no cartão ou no crachá'],
  },
  {
    slug: 'figurinhas-whatsapp',
    titulo: 'Figurinhas de WhatsApp',
    descricao: 'Pacote de figurinhas com a cara da sua marca para conversar com clientes',
    categoria: 'design',
    arte: 'redes',
    imagem: '/portfolio/figurinhas-whatsapp.jpg',
    alt: 'Conversa de WhatsApp com figurinhas da Vetor: Recebido!, Aprovado!, Obrigado!, Arte pronta! e Boa noite!, com o gatinho pixelado e o cursor da marca',
    sobre: [
      'As mensagens que você manda para todo cliente, como bom dia, recebido, um minutinho, aprovado e obrigado, viram figurinhas com o seu logo, as suas cores, a sua fonte e o seu mascote. A conversa fica mais leve e o cliente reconhece a sua marca até no WhatsApp.',
      'O pacote da própria Vetor tem 20 figurinhas com o nosso gatinho pixelado e o cursor da marca. Para o seu negócio, as frases saem do seu atendimento: pedido recebido, saiu para entrega, mesa reservada, orçamento enviado.',
      'A conversa das imagens é fictícia.',
    ],
    entregas: [
      'Até 30 figurinhas com as frases do seu atendimento',
      'Mascote, logo, cores e fonte da sua marca',
      'Arquivos no formato do WhatsApp, com fundo transparente',
      'Ícone do pacote',
      'Passo a passo para instalar no celular',
    ],
    telas: [
      { src: '/portfolio/figurinhas-whatsapp/pacote.jpg', alt: 'As 20 figurinhas do pacote da Vetor lado a lado, de Bom dia! a Bom fim de semana!', legenda: 'As 20 figurinhas do pacote da Vetor.' },
      { src: '/portfolio/figurinhas-whatsapp/conversa.jpg', alt: 'Duas conversas com as figurinhas Um minutinho e Arquivo enviado respondendo a cliente', legenda: 'Na conversa: uma figurinha responde no lugar de uma frase pronta.' },
    ],
    mensagem: 'Olá! Vi as figurinhas de WhatsApp no site da Vetor e quero um pacote com a cara do meu negócio.',
  },
  {
    slug: 'artes-para-redes',
    titulo: 'Artes para redes',
    descricao: 'Posts e modelos editáveis no Canva',
    categoria: 'design',
    arte: 'redes',
    servico: true,
    sobre: [
      'Posts, capas de destaque e foto de perfil com a cara da sua marca, para o Instagram e o WhatsApp Business.',
      'Se você mesmo quiser postar no dia a dia, as artes podem ir como modelos no Canva, prontos para trocar texto e foto sem desmontar o visual.',
    ],
    entregas: ['Posts e capas de destaque', 'Foto de perfil ajustada para o círculo', 'Modelos editáveis no Canva'],
  },
  {
    slug: 'convite',
    titulo: 'Convite',
    descricao: 'Convites para imprimir e para enviar',
    categoria: 'design',
    arte: 'convite',
    servico: true,
    sobre: ['Convites para casamento, aniversário, formatura e outros eventos, prontos para imprimir ou mandar pelo WhatsApp.'],
    entregas: ['Arte exclusiva', 'Arquivo para gráfica', 'Versão digital para compartilhar'],
  },
  {
    slug: 'abducao',
    titulo: 'Abdução',
    descricao: 'Jogo de voo com disco voador sobre São Thomé das Letras, com ranking online',
    categoria: 'jogos',
    imagem: '/portfolio/abducao.jpg',
    alt: 'Tela inicial do jogo Abdução no celular, com o disco voador e a escolha do piloto',
    arte: 'abducao',
    sobre: [
      'Você pilota um disco voador sobre São Thomé das Letras: cada toque dá um impulso para cima, e o desafio é passar pelos vãos entre os pilares de quartzito sem encostar. A cada dez vãos aparece um ponto da cidade, da Igreja Matriz à Pedra da Bruxa.',
      'Dá para escolher o piloto entre o ET de Varginha, o Chupa-cabra, o Saci, o Curupira e o Lobisomem, e jogar no modo fácil ou no difícil. Abre direto no navegador, sem instalar nada.',
    ],
    entregas: ['Jogo completo para celular e computador', 'Ranking online entre todos os jogadores', 'Cinco pilotos do folclore brasileiro para escolher'],
    link: '/jogos/abducao/',
    rotuloLink: 'Jogar agora',
    og: '/jogos/abducao/og.png',
  },
  {
    slug: 'prumo',
    titulo: 'Prumo',
    descricao: 'Jogo de empilhar andares, com ranking online',
    categoria: 'jogos',
    imagem: '/portfolio/prumo.jpg',
    alt: 'Tela inicial do jogo Prumo no celular, com o prédio sendo erguido à noite',
    arte: 'torre',
    sobre: [
      'Você ergue um prédio andar por andar: a laje corre de um lado ao outro e um toque a solta. O que sobrar para fora é cortado, e acertar no prumo em sequência devolve largura.',
      'Abre direto no navegador, sem instalar nada, e pode ser fixado na tela de início do celular.',
    ],
    entregas: ['Jogo completo para celular e computador', 'Ranking online entre todos os jogadores', 'Abre em tela cheia quando fixado na tela de início'],
    link: '/jogos/prumo/',
    rotuloLink: 'Jogar agora',
    og: '/jogos/prumo/og.png',
  },
  {
    slug: 'coral',
    titulo: 'Coral',
    descricao: 'Jogo da cobrinha com uma cobra-coral, com ranking online',
    categoria: 'jogos',
    imagem: '/portfolio/coral.jpg',
    alt: 'Tela inicial do jogo Coral no celular, com a cobra-coral e um ovo',
    arte: 'cobra',
    sobre: [
      'Você conduz uma cobra-coral pelo tabuleiro, deslizando o dedo ou usando as setas. Cada ovo colhido a deixa mais comprida, e de vez em quando aparece um ratinho que anda devagar e vale cinco pontos.',
      'Abre direto no navegador, sem instalar nada, e pode ser fixado na tela de início do celular.',
    ],
    entregas: ['Jogo completo para celular e computador', 'Ranking online entre todos os jogadores', 'Controle por toque ou teclado'],
    link: '/jogos/coral/',
    rotuloLink: 'Jogar agora',
    og: '/jogos/coral/og.png',
  },
  {
    slug: 'zero-grau',
    titulo: 'Zero Grau',
    descricao: 'Jogo de restaurante com pinguins, que cresce sem parar de estação em estação',
    categoria: 'jogos',
    imagem: '/portfolio/zero-grau.jpg',
    alt: 'Tela inicial do jogo Zero Grau no celular, com as instruções e o botão Jogar',
    arte: 'trem',
    sobre: [
      'Você é um pinguim que cuida de um restaurante de estação: recebe quem chega, leva à mesa, anota o pedido, prepara, serve e limpa. Basta ficar ao lado de cada posto que a tarefa se faz. Com o dinheiro, contrata a equipe, que passa a trabalhar sozinha, e amplia o salão.',
      'Batida a meta de renome, o restaurante embarca para a próxima cidade, onde tudo custa e rende mais. A linha não tem fim, e o progresso fica salvo no aparelho.',
    ],
    entregas: ['Jogo completo para celular e computador', 'Progresso salvo no próprio aparelho', 'Estações geradas sem fim, cada uma com sua regra'],
    link: '/jogos/zero-grau/',
    rotuloLink: 'Jogar agora',
    og: '/jogos/zero-grau/og.png',
  },
  {
    slug: 'insonia',
    titulo: 'Insônia',
    descricao: 'Jogo calmo para a hora de dormir, feito sobre a ciência do sono',
    categoria: 'jogos',
    imagem: '/portfolio/insonia.jpg',
    alt: 'Tela inicial do jogo Insônia no celular: uma cidade à noite à beira-mar, com a lua, as janelas acesas e o botão Começar',
    arte: 'noite',
    sobre: [
      'Um jogo ao contrário: não tem pontos, não tem erro e não tem pressa, e você ganha quando para de jogar. Deitado, você diz como está a cabeça. Se estiver a mil, primeiro anota o que ficou para amanhã e apaga as luzes de uma cidade num jogo de memória que vai ficando mais curto e mais lento. Depois respira junto com a maré, solta o corpo parte por parte e, de olhos fechados, leva um lugar ou uma palavra para imaginar.',
      'Cada escolha foi tirada da ciência do sono, da cor da tela (âmbar-alaranjado sem azul, sobre preto) à ausência de voz e de relógio. Quando os toques param, o som do mar vai sumindo sozinho e a tela apaga. O jogo explica, com as fontes, o que cada estudo mostrou e o que ainda não se sabe.',
    ],
    entregas: ['Jogo completo para celular, com som gerado no próprio aparelho', 'Dois caminhos: cabeça quieta ou cabeça a mil', 'Explicação das técnicas com as fontes científicas'],
    link: '/jogos/insonia/',
    rotuloLink: 'Jogar agora',
    og: '/jogos/insonia/og.png',
    ogAlt: 'Insônia: o jogo que você ganha quando para de jogar. Cidade à noite com janelas acesas e a lua',
  },
  {
    slug: 'afinador',
    titulo: 'Afinador de violão',
    descricao: 'App que afina o violão pelo microfone do celular, sem instalar nada',
    categoria: 'solucoes',
    arte: 'site',
    imagem: '/portfolio/afinador.jpg',
    alt: 'Afinador da Vetor no celular: o botão Começar e o aviso de que o áudio fica no aparelho',
    sobre: [
      'Um afinador de violão que abre no navegador do celular. A pessoa toca a corda, o app escuta pelo microfone e mostra se está afinada, alta ou baixa. O áudio é processado só no aparelho e não é enviado a lugar nenhum.',
      'É um exemplo de aplicativo feito pela Vetor, do zero: funciona sem instalar nada e pode ser fixado na tela de início como qualquer app.',
    ],
    entregas: ['App que abre direto no navegador', 'Afinação pelo microfone, no próprio aparelho', 'Pode ser fixado na tela de início do celular'],
    link: '/afinador/',
    rotuloLink: 'Abrir o app',
    og: '/afinador/og.jpg',
    ogAlt: 'Afinador de violão da Vetor Solutions',
  },
  {
    slug: 'regua',
    titulo: 'Régua de celular',
    descricao: 'Régua na tela, calibrada por modelo, em centímetros e polegadas',
    categoria: 'solucoes',
    arte: 'site',
    imagem: '/portfolio/regua.jpg',
    alt: 'Régua da Vetor: a palavra Régua em letras de pixel ao lado de uma régua em centímetros',
    sobre: [
      'Uma régua que mede de verdade na tela do celular. O navegador não diz qual é o modelo do aparelho, então o app o reconhece pela tela e usa a medida exata dela, em centímetros, milímetros e polegadas. Tem modo noturno e avisa quando a medida não é confiável.',
      'É um exemplo de ferramenta pequena e útil feita sob medida: uma ideia simples, pronta para usar, sem loja de aplicativos.',
    ],
    entregas: ['Régua em cm, mm e polegadas', 'Calibrada por modelo de aparelho', 'Modo noturno e ícone próprio na tela de início'],
    link: '/regua/',
    rotuloLink: 'Abrir a régua',
    og: '/regua/og-v1.jpg',
    ogAlt: 'Régua da Vetor: calibrada para o seu celular, em cm, mm e polegadas',
  },
  {
    slug: 'diferreira',
    titulo: 'Di Ferreira Coffee',
    descricao: 'Site e loja de cafés especiais de Minas, com pedido pelo WhatsApp',
    categoria: 'solucoes',
    arte: 'site',
    imagem: '/portfolio/diferreira.jpg',
    alt: 'Site da Di Ferreira Especial Coffee Uai: a logo, o título Café especial de Minas e três embalagens de café',
    sobre: [
      'O site da Di Ferreira, torrefação de cafés especiais de Três Corações, MG, feito para o celular de quem escolhe o café e fecha o pedido direto no WhatsApp.',
      'Cada café tem a sua ficha, com a nota SCA e o jeito de preparar. O site tem ainda métodos de preparo com cronômetro, receitas, o Clube de assinatura, cursos e as notícias do café, e o dono atualiza tudo sozinho por um painel de gestão.',
    ],
    entregas: [
      'Catálogo com os rótulos, a nota SCA e a ficha de cada café',
      'Pedido montado no site e fechado pelo WhatsApp',
      'Métodos de preparo com calculadora de água e cronômetro',
      'Receitas, Clube de assinatura, cursos e notícias do café',
      'Painel para o dono mudar preços, fotos e textos sem programar',
      'Link próprio, com miniatura grande para o WhatsApp',
    ],
    link: 'https://diferreira.vetorsolutions.dev.br/',
    rotuloLink: 'Abrir o site',
    og: '/diferreira/og-v2.jpg',
    ogAlt: 'Di Ferreira Especial Coffee Uai: café especial de Minas, com três embalagens de café',
    mensagem: 'Olá! Vi o site da Di Ferreira no portfólio da Vetor e quero um site ou loja assim para o meu negócio.',
  },
  {
    slug: 'sites-para-negocios',
    titulo: 'Sites para negócios',
    descricao: 'Páginas para o comércio local',
    categoria: 'solucoes',
    arte: 'site',
    servico: true,
    sobre: ['Páginas de apresentação para negócios locais. Cada uma é publicada com um link próprio, pronto para mandar no WhatsApp e colocar no Instagram.'],
    entregas: ['Site de uma página com a cara do negócio', 'Pensado primeiro para o celular', 'Publicado e com link para compartilhar'],
  },
  {
    slug: 'mesa-de-vinhetas',
    titulo: 'Mesa de Vinhetas',
    descricao: 'Painel de vinhetas para o locutor de provas hípicas e eventos',
    categoria: 'solucoes',
    arte: 'cabine',
    imagem: '/portfolio/mesa-de-vinhetas.jpg',
    alt: 'Mesa de Vinhetas no computador: o painel de vinhetas com duas tocando, o microfone no ar e a música abaixada',
    sobre: [
      'A Mesa de Vinhetas é um programa para Windows feito para quem anuncia uma prova hípica ou um evento: locutor, cronometragem, júri. Cada vinheta vira um botão grande na tela, com nome, cor e tempo. Um clique ou uma tecla e ela toca na hora, sem procurar arquivo.',
      'Na hora de falar, a música de fundo abaixa sozinha e volta quando você termina: segurando o espaço ou só falando no microfone. O microfone ao vivo corta a microfonia na nota exata que apitar, tira o ronco e segura a voz que estoura.',
      'A mesa também comanda a música do intervalo, da própria lista ou do Spotify, YouTube Music e Apple Music, e abaixa o volume deles junto. Funciona sem internet e mostra de relance o que está tocando, se o microfone está no ar e se a música está abaixada.',
    ],
    rotuloEntregas: 'Os recursos',
    entregas: [
      'Até 20 vinhetas por aba, uma em cada tecla (1 a 0 e Q a P)',
      'Abas por momento da prova: aberturas, lideranças, desempate, premiação',
      'Locução que abaixa a música: no espaço ou pela voz no microfone',
      'Microfone ao vivo com anti-microfonia, corte de graves e limitador',
      'Música de fundo da própria lista ou do Spotify, YouTube Music e Apple Music',
      'Saída de som separada para vinhetas, música e microfone',
      'Entrada e saída suaves, volume e repetição em cada vinheta',
      'Funciona sem internet, no notebook da cabine',
    ],
    telas: [
      { src: '/portfolio/mesa-de-vinhetas/ao-vivo.jpg', alt: 'Painel no ar: duas vinhetas tocando com a contagem regressiva, microfone aberto e música abaixada', legenda: 'No ar: duas vinhetas tocando, microfone aberto e música abaixada.' },
    ],
    autoria: 'Maurício Pereira do Amaral Veiga',
    rotuloContato: 'Quero a Mesa de Vinhetas',
    mensagem: 'Olá! Vi a Mesa de Vinhetas no site da Vetor e quero usar na minha prova ou evento.',
  },
  {
    slug: 'cronometragem-de-provas',
    titulo: 'Cronometragem de provas',
    descricao: 'App de cronômetro que funciona sem internet',
    categoria: 'solucoes',
    arte: 'cronometro',
    sobre: ['App de cronometragem para provas de cross country do hipismo. Controla vários competidores em pista ao mesmo tempo, com paradas, tempo concedido, tempo limite e penalidades.', 'Funciona sem internet e pode ser instalado na tela inicial do celular.'],
    entregas: ['App que funciona sem internet', 'Vários competidores ao mesmo tempo', 'Regras da prova já calculadas'],
  },
  {
    slug: 'chronouti',
    titulo: 'ChronoUTI',
    descricao: 'Cronômetro para pesquisa de enfermagem na passagem de plantão',
    categoria: 'solucoes',
    arte: 'prancheta',
    sobre: [
      'App para uma pesquisa de enfermagem em UTI: cronometra a passagem de plantão leito por leito, registra as admissões e cada interrupção, e guarda todos os plantões no próprio celular.',
      'No fim, a planilha sai pronta para a análise, e uma tela de estatísticas junta todos os plantões salvos em gráficos. Funciona sem internet e pode ser fixado na tela de início.',
    ],
    entregas: ['App que funciona sem internet', 'Planilha pronta para a análise', 'Estatísticas e gráficos de todos os plantões'],
    link: '/chronouti-v2/',
    rotuloLink: 'Abrir o app',
    og: '/chronouti-v2/og.png',
    ogAlt: 'ChronoUTI: tempos e movimentos na passagem de plantão',
  },
  {
    slug: 'painel-de-demandas',
    titulo: 'Workstation (painel de trabalho)',
    descricao: 'Painel de trabalho da equipe, com quadro de demandas ligado a planilha',
    categoria: 'solucoes',
    arte: 'painel',
    sobre: ['Painel de trabalho para uma equipe, com quadro de demandas ligado a uma planilha Google. Cada pedido entra, anda e fecha no mesmo lugar.'],
    entregas: ['Painel único para a equipe', 'Quadro de demandas', 'Dados em planilha Google'],
  },
];

/**
 * PÁGINA /portfolio/ (a vitrine completa, para mandar o link a quem pergunta "o que vocês fazem?")
 * Cada grupo reúne trabalhos do array  portfolio  acima, pelo slug. A ordem aqui é a ordem na página.
 *  - exemplos: o que ainda cabe dentro do grupo e não tem trabalho próprio (vira uma linha de texto)
 * Os jogos ficam no grupo "Jogos" e na página /lab/. Regra da casa: nada de carimbo sobre a arte;
 * o que é demonstração leva só o micro-rótulo abaixo do cartão (campo  demo ).
 */
export const vitrine = {
  titulo: 'Se dá para imaginar, a gente faz.',
  lead: 'Site, cardápio no celular, aplicativo, sistema, jogo, convite, marca. A Vetor não tem uma lista fechada: você conta a ideia e a gente desenha, programa e entrega pronto para usar. Estes são exemplos do que já saiu daqui.',
  semLimites: {
    titulo: 'Não achou o que você precisa? Também fazemos.',
    texto: 'Os trabalhos acima são só uma amostra. Se o seu caso é um aplicativo, um painel, uma planilha que se vira sistema, um site com algo diferente ou qualquer outra coisa que dê para fazer num computador, conte a ideia pelo WhatsApp e a gente responde com o caminho e o orçamento.',
    cta: 'Contar a minha ideia',
    mensagem: 'Olá! Vi o portfólio da Vetor e tenho uma ideia diferente. Posso contar o que preciso?',
  },
  grupos: [
    {
      id: 'sites',
      titulo: 'Sites e cardápios web',
      texto: 'A Vetor faz site personalizado de acordo com o objetivo de cada estabelecimento, empresa e marca: vitrine, cardápio, catálogo ou apresentação, com a cara do negócio e link próprio.',
      itens: ['diferreira'],
      exemplos: ['Site de uma página para o seu negócio', 'Loja e catálogo com pedido pelo WhatsApp', 'Cardápio por QR code'],
      cta: 'Quero um site ou cardápio',
      mensagem: 'Olá! Vi o portfólio da Vetor e quero um site ou cardápio web para o meu negócio.',
    },
    {
      id: 'aplicativos',
      titulo: 'Aplicativos e sistemas',
      texto: 'Ferramentas feitas sob medida: no celular, no navegador ou no Windows, e muitas funcionam sem internet.',
      itens: ['mesa-de-vinhetas', 'cronometragem-de-provas', 'chronouti', 'painel-de-demandas', 'afinador', 'regua'],
      exemplos: ['Aplicativo para celular ou computador', 'Painel de trabalho ligado a planilha', 'Planilha Excel sob medida', 'Sistema de pedidos ou de agendamento'],
      cta: 'Quero um aplicativo',
      mensagem: 'Olá! Vi o portfólio da Vetor e quero conversar sobre um aplicativo ou sistema sob medida.',
    },
    {
      id: 'convites',
      titulo: 'Convites e eventos',
      texto: 'Do convite que vira livro no celular ao menu de mesa por QR code.',
      itens: ['convite-interativo', 'cardapio-digital', 'convite'],
      exemplos: ['Convite de casamento, aniversário e formatura', 'Menu de mesa e identificação dos pratos', 'Lista de presentes e confirmação de presença'],
      cta: 'Quero um convite',
      mensagem: 'Olá! Vi o portfólio da Vetor e quero um convite ou material para o meu evento.',
    },
    {
      id: 'marca',
      titulo: 'Marca e design',
      texto: 'Logo, identidade visual e o material que faz o seu negócio parecer profissional em qualquer lugar.',
      itens: ['identidade-visual', 'logomarca', 'cartao-de-visitas', 'cartao-de-contato-digital', 'figurinhas-whatsapp', 'artes-para-redes'],
      exemplos: ['Vetorização de logo que só existe em foto ou print', 'Folders e adesivos', 'Modelos editáveis no Canva'],
      cta: 'Quero uma marca',
      mensagem: 'Olá! Vi o portfólio da Vetor e quero um trabalho de marca e design.',
    },
    {
      id: 'jogos',
      titulo: 'Jogos',
      texto: 'Jogos que abrem direto no navegador, com ranking online. Mostram o que dá para fazer quando a ideia é livre.',
      itens: ['abducao', 'prumo', 'coral', 'zero-grau', 'insonia'],
      exemplos: ['Jogo para uma campanha, uma loja ou um evento', 'Quiz e passatempo com ranking'],
      cta: 'Quero um jogo',
      mensagem: 'Olá! Vi o portfólio da Vetor e quero conversar sobre um jogo ou passatempo.',
    },
  ],
  /** Trabalhos que são proposta ou demonstração (não cliente real): ganham o micro-rótulo abaixo do cartão. */
  demo: ['convite-interativo', 'cardapio-digital'] as string[],
  /** Trabalhos de cliente real, em destaque: ganham o micro-rótulo abaixo do cartão. */
  clientes: ['diferreira'] as string[],
  /** Os que aparecem na home, no resumo do portfólio (a home só mostra estes). */
  destaquesHome: ['diferreira', 'convite-interativo', 'cardapio-digital', 'mesa-de-vinhetas', 'identidade-visual', 'afinador'] as string[],
};

/**
 * PÁGINAS DE SERVIÇO
 * Cada item vira uma página própria em  /<slug>/ , feita para quem procura o serviço no Google.
 *  - item:      nome igual ao da lista de serviços acima; faz o item da home virar link para a página
 *  - arte:      ilustração em pixel de  src/content/ilustracoes.ts
 *  - trabalhos: slugs do portfólio mostrados no fim da página
 * Não escreva preço nem prazo que você não cumpre: o que está aqui é promessa pública.
 */
export const paginas: {
  slug: string;
  item: string;
  categoria: string;
  titulo: string;
  tituloSeo: string;
  descricao: string;
  intro: string;
  arte: string;
  inclui: string[];
  passos: { numero: string; titulo: string; texto: string }[];
  duvidas: { pergunta: string; resposta: string }[];
  cta: string;
  mensagem: string;
  trabalhos: string[];
}[] = [
  {
    slug: 'vetorizacao-de-logomarca',
    item: 'Vetorização',
    categoria: 'design',
    titulo: 'Vetorização de logomarca',
    tituloSeo: 'Vetorização de logomarca · Três Corações, MG e online',
    descricao:
      'Sua logo só existe em foto, print ou imagem borrada? A Vetor redesenha em vetor, pronta para gráfica, fachada e redes sociais. Orçamento pelo WhatsApp.',
    intro:
      'Você manda a imagem que tem, mesmo que seja uma foto do cartão ou um print do Instagram. A logo volta redesenhada em vetor, nítida em qualquer tamanho.',
    arte: 'logomarca',
    inclui: [
      'Logo redesenhada traço a traço, fiel à original',
      'Arquivos em vetor (SVG e PDF) para gráfica, fachada e bordado',
      'Imagens em PNG com fundo transparente para redes sociais',
      'Versões para fundo claro e para fundo escuro',
    ],
    passos: [
      { numero: '01', titulo: 'Mande a imagem', texto: 'Pelo WhatsApp, do jeito que você tiver: foto, print ou arquivo antigo.' },
      { numero: '02', titulo: 'Receba o orçamento', texto: 'Você recebe valor e prazo por escrito, antes de qualquer trabalho.' },
      { numero: '03', titulo: 'Confira a prévia', texto: 'A logo redesenhada vai para você conferir e pedir ajuste.' },
      { numero: '04', titulo: 'Receba os arquivos', texto: 'Aprovou, os arquivos chegam pelo WhatsApp.' },
    ],
    duvidas: [
      { pergunta: 'O que é vetorizar uma logo?', resposta: 'É redesenhar a logo com linhas e formas, em vez de pontos de imagem. Uma logo em vetor pode ser ampliada para uma fachada ou um banner sem borrar nem serrilhar.' },
      { pergunta: 'Por que a gráfica pede a logo em vetor?', resposta: 'Porque a imagem comum perde qualidade quando aumenta. Para imprimir lona, adesivo, uniforme ou brinde, a gráfica precisa do arquivo em vetor.' },
      { pergunta: 'Preciso estar em Três Corações?', resposta: 'Não. A vetorização é feita a distância, para qualquer cidade. Tudo acontece pelo WhatsApp.' },
      { pergunta: 'A logo vai ficar igual à minha?', resposta: 'Sim. A vetorização mantém o desenho. Se você quiser aproveitar para corrigir ou modernizar algum detalhe, é só pedir no orçamento.' },
    ],
    cta: 'Mandar minha logo',
    mensagem: 'Olá! Vim pelo site da Vetor e quero vetorizar minha logo. Vou mandar a imagem que tenho.',
    trabalhos: ['logomarca'],
  },
  {
    slug: 'logomarca-tres-coracoes',
    item: 'Logomarcas',
    categoria: 'design',
    titulo: 'Criação de logomarca',
    tituloSeo: 'Criação de logomarca em Três Corações, MG',
    descricao:
      'Logomarca para o seu negócio em Três Corações, MG: desenhada em vetor, com versões para fachada, cartão e redes sociais. Orçamento pelo WhatsApp.',
    intro:
      'Uma marca para o seu negócio ser reconhecido na fachada, no cartão, no uniforme e no Instagram. Desenhada em vetor desde o primeiro traço.',
    arte: 'logomarca',
    inclui: [
      'Logomarca original, desenhada para o seu negócio',
      'Versões para fundo claro e para fundo escuro',
      'Arquivos em vetor para gráfica e fachada',
      'Imagens prontas para foto de perfil e redes sociais',
    ],
    passos: [
      { numero: '01', titulo: 'Conte sobre o negócio', texto: 'O que você faz, para quem vende e que referências você gosta.' },
      { numero: '02', titulo: 'Receba a proposta', texto: 'Valor e prazo por escrito, sem compromisso.' },
      { numero: '03', titulo: 'Veja o desenho', texto: 'Você recebe a proposta de marca e pede os ajustes.' },
      { numero: '04', titulo: 'Receba os arquivos', texto: 'Aprovou, chegam todos os arquivos, prontos para usar.' },
    ],
    duvidas: [
      { pergunta: 'O que eu preciso mandar para começar?', resposta: 'O nome do negócio, o que ele faz e para quem vende. Se tiver cores ou marcas de que gosta, mande junto: ajuda a acertar de primeira.' },
      { pergunta: 'Em que formato recebo a logomarca?', resposta: 'Em vetor, que pode ser ampliado sem perder qualidade, e também em imagem pronta para redes sociais e impressão.' },
      { pergunta: 'Já tenho uma logo, mas só em imagem. Preciso criar outra?', resposta: 'Não. Nesse caso basta vetorizar a que você já tem, que sai mais rápido e mais barato do que criar uma nova.' },
      { pergunta: 'Vocês fazem cartão, adesivo e fachada com a marca?', resposta: 'Sim. Com a logomarca pronta, a Vetor desenha as peças que você for usar: cartão, folder, adesivo e arte para fachada.' },
    ],
    cta: 'Orçar minha logomarca',
    mensagem: 'Olá! Vim pelo site da Vetor e quero um orçamento de logomarca para o meu negócio.',
    trabalhos: ['logomarca'],
  },
  {
    slug: 'convites-de-casamento',
    item: 'Convites',
    categoria: 'design',
    titulo: 'Convite de casamento',
    tituloSeo: 'Convite de casamento digital e impresso · Três Corações, MG',
    descricao:
      'Convite de casamento digital em forma de livro, com música, confirmação de presença e lista de presentes, ou arte para a gráfica. Em Três Corações, MG.',
    intro:
      'O convite é a primeira coisa que o convidado vê do casamento. A Vetor desenha uma arte só de vocês: um convite digital que abre como um livro no celular, com música, ou a versão para imprimir.',
    arte: 'convite',
    inclui: [
      'Arte exclusiva, feita para o casal',
      'Convite digital que vira página, com música e contagem regressiva',
      'Como chegar, confirmação de presença, lista de presentes com Pix e dress code',
      'Link para enviar pelo WhatsApp e arquivo para a gráfica, se quiserem imprimir',
      'Ajustes de texto antes da aprovação',
    ],
    passos: [
      { numero: '01', titulo: 'Mande os dados', texto: 'Nomes, data, local e o estilo que vocês imaginam.' },
      { numero: '02', titulo: 'Receba a proposta', texto: 'Valor e prazo por escrito, sem compromisso.' },
      { numero: '03', titulo: 'Aprove a arte', texto: 'Vocês veem o convite, conferem cada informação e pedem os ajustes.' },
      { numero: '04', titulo: 'Receba os arquivos', texto: 'O convite digital e o arquivo da gráfica chegam prontos.' },
    ],
    duvidas: [
      { pergunta: 'Com quanto tempo de antecedência devo pedir?', resposta: 'Quanto antes, melhor. Convite costuma ser enviado alguns meses antes da festa, e é bom ter folga para revisar os textos com calma. O prazo de entrega vai escrito no orçamento.' },
      { pergunta: 'Vocês imprimem o convite?', resposta: 'A Vetor entrega o arquivo pronto para impressão, que você leva à gráfica de sua preferência. Se precisar de indicação, é só pedir.' },
      { pergunta: 'Dá para fazer só o convite digital?', resposta: 'Sim. Muitos casais enviam só pelo WhatsApp. O convite digital abre no navegador do celular, sem instalar nada, e o convidado confirma a presença ali mesmo.' },
      { pergunta: 'Como funciona a confirmação de presença?', resposta: 'O convidado preenche nome, número de pessoas e restrição alimentar dentro do próprio convite, e vocês recebem a lista de quem vai.' },
      { pergunta: 'Fazem convite de aniversário, formatura e outros eventos?', resposta: 'Sim. O processo é o mesmo para qualquer ocasião.' },
    ],
    cta: 'Orçar meu convite',
    mensagem: 'Olá! Vim pelo site da Vetor e quero um orçamento de convite de casamento.',
    trabalhos: ['convite-interativo', 'convite'],
  },
  {
    slug: 'identidade-visual',
    item: 'Identidade visual',
    categoria: 'design',
    titulo: 'Identidade visual e manual de marca',
    tituloSeo: 'Identidade visual e manual de marca · Três Corações, MG',
    descricao:
      'Logomarca, cores, fontes e manual de identidade visual para o seu negócio, com artes para redes sociais e impressos. Em Três Corações, MG, e online.',
    intro:
      'A identidade visual é o conjunto que faz o seu negócio ser reconhecido em qualquer lugar: logo, cores, fontes e o jeito de aplicar tudo isso. O manual reúne as regras para a marca sair sempre igual.',
    arte: 'manual',
    inclui: [
      'Logomarca em vetor, com as versões para fundo claro e escuro',
      'Paleta de cores e fontes da marca',
      'Manual de identidade visual com usos certos e errados',
      'Aplicações: foto de perfil, posts, cartão de visitas e impressos',
      'Modelos editáveis no Canva, se você quiser postar sozinho',
    ],
    passos: [
      { numero: '01', titulo: 'Conte sobre o negócio', texto: 'O que você faz, para quem vende e que marcas você admira.' },
      { numero: '02', titulo: 'Receba a proposta', texto: 'Valor, prazo e o que entra no manual, por escrito.' },
      { numero: '03', titulo: 'Aprove a marca', texto: 'Você vê a logo e as aplicações e pede os ajustes.' },
      { numero: '04', titulo: 'Receba o manual', texto: 'Manual, arquivos da logo e artes prontas para usar.' },
    ],
    duvidas: [
      { pergunta: 'Qual a diferença entre logomarca e identidade visual?', resposta: 'A logomarca é o desenho. A identidade visual é o sistema em volta dele: cores, fontes, versões e regras de uso, para a marca aparecer igual no cartão, no Instagram e na fachada.' },
      { pergunta: 'Já tenho logo. Dá para fazer só o manual?', resposta: 'Dá. A Vetor organiza a marca que você já tem, vetoriza a logo se precisar e monta o manual com as aplicações.' },
      { pergunta: 'Vocês entregam modelos no Canva?', resposta: 'Sim. Os posts podem ir como modelos no Canva, para você trocar texto e foto sem sair do padrão da marca.' },
    ],
    cta: 'Orçar identidade visual',
    mensagem: 'Olá! Vim pelo site da Vetor e quero um orçamento de identidade visual.',
    trabalhos: ['identidade-visual', 'logomarca', 'artes-para-redes'],
  },
  {
    slug: 'cartao-de-visitas',
    item: 'Cartão de visitas',
    categoria: 'design',
    titulo: 'Cartão de visitas e cartão de contato digital',
    tituloSeo: 'Cartão de visitas e cartão de contato digital · Três Corações, MG',
    descricao:
      'Cartão de visitas para imprimir e cartão de contato digital com QR code, para profissionais, estudantes e pequenos negócios. Em Três Corações, MG, e online.',
    intro:
      'Começando a carreira ou querendo parecer mais profissional? O cartão de visitas leva o seu nome e a sua marca, e o cartão de contato digital salva os seus dados no celular de quem recebe, com um toque.',
    arte: 'cartao',
    inclui: [
      'Cartão de visitas com frente e verso, pronto para a gráfica',
      'Cartão de contato digital: uma página com seus contatos e redes',
      'Botão para salvar o contato no celular',
      'QR code para o cartão impresso, o crachá ou a mesa de atendimento',
    ],
    passos: [
      { numero: '01', titulo: 'Mande seus dados', texto: 'Nome, profissão, contatos e, se tiver, a sua logo.' },
      { numero: '02', titulo: 'Receba a proposta', texto: 'Valor e prazo por escrito, sem compromisso.' },
      { numero: '03', titulo: 'Aprove a arte', texto: 'Você confere cada informação e pede os ajustes.' },
      { numero: '04', titulo: 'Receba os arquivos', texto: 'Arquivo da gráfica, link do cartão digital e QR code.' },
    ],
    duvidas: [
      { pergunta: 'Não tenho logo. Dá para fazer o cartão?', resposta: 'Dá. O cartão pode ser feito só com o seu nome, com uma tipografia bem escolhida, ou junto com uma marca pessoal simples.' },
      { pergunta: 'Vocês imprimem o cartão?', resposta: 'A Vetor entrega o arquivo pronto para impressão, que você leva à gráfica de sua preferência. Se precisar de indicação, é só pedir.' },
      { pergunta: 'Como a pessoa recebe o cartão digital?', resposta: 'Por um link no WhatsApp ou apontando a câmera para o QR code. Abre no navegador, sem instalar nada.' },
    ],
    cta: 'Orçar meu cartão',
    mensagem: 'Olá! Vim pelo site da Vetor e quero um orçamento de cartão de visitas.',
    trabalhos: ['cartao-de-visitas', 'cartao-de-contato-digital'],
  },
  {
    slug: 'cardapio-e-papelaria-de-evento',
    item: 'Cardápios e papelaria de evento',
    categoria: 'design',
    titulo: 'Cardápio e papelaria de evento',
    tituloSeo: 'Cardápio, QR code e papelaria de evento · Três Corações, MG',
    descricao:
      'Cardápio impresso e digital com QR code, identificação dos pratos e papelaria de evento para restaurante, buffet e festa. Em Três Corações, MG.',
    intro:
      'Para restaurante, buffet, lanchonete e festa: o cardápio que o cliente lê na mesa ou no celular, a identificação dos pratos no balcão e toda a papelaria do evento com a mesma cara.',
    arte: 'convite',
    inclui: [
      'Cardápio para imprimir, com a sua marca',
      'Cardápio digital que abre por QR code, sem instalar nada',
      'Identificação dos pratos para mesa, buffet e balcão',
      'Convites, menu de mesa e papelaria do evento',
      'Identidade visual do evento ou do estabelecimento',
    ],
    passos: [
      { numero: '01', titulo: 'Conte sobre o negócio', texto: 'O tipo de casa ou de evento, os pratos e o estilo que você quer.' },
      { numero: '02', titulo: 'Receba a proposta', texto: 'Valor e prazo por escrito, sem compromisso.' },
      { numero: '03', titulo: 'Aprove a arte', texto: 'Você confere nomes, preços e textos e pede os ajustes.' },
      { numero: '04', titulo: 'Receba os arquivos', texto: 'Arquivo para a gráfica, link do cardápio digital e QR code.' },
    ],
    duvidas: [
      { pergunta: 'Dá para trocar os preços depois?', resposta: 'Dá. No cardápio digital a mudança aparece para todos na hora, sem reimprimir. No impresso, a Vetor atualiza o arquivo para a gráfica.' },
      { pergunta: 'Vocês imprimem?', resposta: 'A Vetor entrega o arquivo pronto para impressão, que você leva à gráfica de sua preferência. Se precisar de indicação, é só pedir.' },
      { pergunta: 'Fazem para um evento só, como casamento ou aniversário?', resposta: 'Sim. Menu de mesa, identificação dos pratos e convites saem com a mesma identidade do evento.' },
    ],
    cta: 'Orçar cardápio ou evento',
    mensagem: 'Olá! Vim pelo site da Vetor e quero um orçamento de cardápio, identificação dos pratos ou papelaria de evento.',
    trabalhos: ['cardapio-digital', 'convite-interativo'],
  },
  {
    slug: 'cronometragem-de-provas-hipicas',
    item: 'Cronometragem de provas',
    categoria: 'solucoes',
    titulo: 'Cronometragem de provas hípicas',
    tituloSeo: 'Cronometragem de provas hípicas · Sul de Minas',
    descricao:
      'Cronometragem de provas hípicas e de cross country no Sul de Minas, com sistema próprio que funciona sem internet e placar ao vivo no celular do público.',
    intro:
      'Um sistema próprio controla vários conjuntos em pista ao mesmo tempo e calcula tempo e penalidades na hora. O público acompanha a classificação pelo celular.',
    arte: 'cronometro',
    inclui: [
      'Cronometragem de vários competidores ao mesmo tempo',
      'Paradas, tempo concedido, tempo limite e penalidades já calculados',
      'Funciona sem internet, no local da prova',
      'Placar ao vivo para o público, onde houver internet',
    ],
    passos: [
      { numero: '01', titulo: 'Conte sobre a prova', texto: 'Data, local, modalidade e número estimado de conjuntos.' },
      { numero: '02', titulo: 'Receba a proposta', texto: 'Valor e o que será entregue, por escrito.' },
      { numero: '03', titulo: 'No dia da prova', texto: 'A cronometragem roda na pista, com as regras já configuradas.' },
      { numero: '04', titulo: 'Resultado na hora', texto: 'A classificação sai ao fim de cada série, pronta para divulgar.' },
    ],
    duvidas: [
      { pergunta: 'O local da prova não tem internet. Funciona?', resposta: 'Funciona. O cronômetro roda sem internet. Para o placar ao vivo é preciso conexão, e a Vetor pode levar uma Starlink para o evento.' },
      { pergunta: 'Para quais provas serve?', resposta: 'O sistema foi feito para o cross country do hipismo. Para outras modalidades, conte como é a prova: dá para avaliar e adaptar.' },
      { pergunta: 'Vocês atendem fora de Três Corações?', resposta: 'Sim, em provas no Sul de Minas. Para outras regiões, consulte pelo WhatsApp.' },
      { pergunta: 'O público consegue ver o resultado?', resposta: 'Sim. O placar abre no navegador do celular, por um link ou QR code divulgado no evento, sem instalar nada.' },
    ],
    cta: 'Orçar cronometragem',
    mensagem: 'Olá! Vim pelo site da Vetor e quero um orçamento de cronometragem para uma prova.',
    trabalhos: ['cronometragem-de-provas'],
  },
];

export const conceito = {
  rotulo: 'A marca',
  titulo: 'Como a marca foi desenhada',
  texto: [
    'O cursor em pixel é o começo. As letras em vetor são o resultado: nítidas em qualquer tamanho.',
    'A logo usa só três direções: horizontal, vertical e 45°. É a regra que mantém o desenho limpo, alinhado e sem excesso.',
  ],
  passos: [
    { numero: '01', titulo: 'Pixel', texto: 'O cursor original, quadrado por quadrado.' },
    { numero: '02', titulo: 'Três direções', texto: 'Horizontal, vertical e 45°.' },
    { numero: '03', titulo: 'Vetor', texto: 'Letras de 16 × 18 numa grade exata.' },
  ],
};

export const starlink = {
  titulo: 'Starlink Mini',
  chamada: 'Internet via satélite onde o sinal não chega.',
  texto: 'Alugue o Starlink Mini para sítio, evento, obra, camping ou viagem. Cabe na mochila e liga em minutos.',
  minimoDias: 4,
  maximoDias: 60,
  /**
   * PLANOS: o cliente escolhe o plano de internet. "mensalidade" é o que a Starlink cobra de você por mês
   * (confira na sua conta Starlink e atualize aqui quando houver reajuste).
   * O aluguel sempre cobre a mensalidade inteira do plano, então você nunca sai no prejuízo.
   */
  planos: [
    { id: 'fixo', nome: 'Fixo', uso: 'Para usar parado', descricao: 'Até 100 Mbps, dados ilimitados. Para sítio, camping e evento.', mensalidade: 189 },
    { id: 'viagem', nome: 'Viagem 100 GB', uso: 'Em movimento, até 100 GB', descricao: '100 GB em alta velocidade, na estrada ou em qualquer lugar.', mensalidade: 339 },
    { id: 'ilimitado', nome: 'Viagem Ilimitado', uso: 'Em movimento, sem limite', descricao: 'Dados ilimitados em alta velocidade, em qualquer lugar.', mensalidade: 619 },
  ],
  /**
   * EQUIPAMENTO: o seu ganho, cobrado por dia em cima do plano.
   * Leia assim: do dia 1 ao 7, R$ 25 por dia; do dia 8 em diante, R$ 15 por dia.
   */
  equipamento: [
    { ate: 7, valor: 25 },
    { ate: 999, valor: 15 },
  ],
  /** A Starlink cobra o plano por mês cheio: a cada 30 dias de aluguel entra mais uma mensalidade. */
  cicloDias: 30,
  /** Preço do kit Starlink Mini para quem compra, usado no comparativo "alugar ou comprar". Confira o valor atual. */
  kitPreco: 1199,
  /** Exemplos mostrados na tabela da página do Starlink. */
  exemplos: [4, 7, 14, 30],
  publico: ['Sítio', 'Evento', 'Obra', 'Camping', 'Viagem'],
  regras: [
    'Mínimo de 4 dias de aluguel.',
    'Plano de internet já incluso no valor.',
    'Do 8º dia em diante, o equipamento sai mais barato por dia.',
    'Até 60 dias pelo site. Para mais tempo, consulte.',
    'Retirada em Três Corações, MG.',
    'Caução de R$ 200 na retirada, devolvida quando você entrega o equipamento.',
    'Termo de responsabilidade assinado.',
  ],
  cta: 'Reservar pelo WhatsApp',
  /** {dias}, {plano} e {total} são trocados automaticamente pela calculadora. */
  // Opções do campo "Para quê" do mini formulário
  usos: ['Sítio ou fazenda', 'Evento', 'Obra', 'Camping', 'Viagem', 'Outro'],
  mensagem: 'Olá! Quero reservar o Starlink Mini por {dias} dias, no plano {plano} (total de {total}). Tem disponibilidade?',
  /** Dúvidas mostradas só na página do Starlink, junto com as do FAQ que falam dele. */
  duvidas: [
    { pergunta: 'Como funciona a caução?', resposta: 'São R$ 200, pagos na retirada. Você recebe o valor de volta quando devolve o equipamento em bom estado.' },
    { pergunta: 'Precisa de internet ou sinal de celular no local?', resposta: 'Não. O Starlink Mini recebe a internet por satélite. Precisa só de energia e de vista livre para o céu.' },
    { pergunta: 'Posso alugar por mais de 30 dias?', resposta: 'Pode. A cada 30 dias entra mais uma mensalidade do plano, e a calculadora já mostra o total.' },
  ],
  comoFunciona: [
    { numero: '01', titulo: 'Reserve', texto: 'Chame no WhatsApp com as datas. Confirmamos a disponibilidade.' },
    { numero: '02', titulo: 'Retire', texto: 'Retire em Três Corações, com caução de R$ 200 e termo de responsabilidade.' },
    { numero: '03', titulo: 'Conecte', texto: 'Ligue na tomada, deixe a antena com vista para o céu e use.' },
    { numero: '04', titulo: 'Devolva', texto: 'Devolva no fim do período e receba a caução de volta.' },
  ],
};

export const orcamento = {
  titulo: 'Como pedir orçamento',
  passos: [
    { numero: '01', titulo: 'Chame no WhatsApp', texto: 'Conte o que você precisa. Se tiver referência, mande junto.' },
    { numero: '02', titulo: 'Receba a proposta', texto: 'Você recebe valor e prazo, sem compromisso.' },
    { numero: '03', titulo: 'Aprove e pronto', texto: 'Aprovou, o trabalho começa. Você acompanha até a entrega.' },
  ],
  cta: 'Começar pelo WhatsApp',
};

/**
 * DEPOIMENTOS — a seção só aparece quando houver pelo menos um item.
 * Exemplo: { nome: 'Maria S.', contexto: 'Logomarca', texto: 'Ficou perfeito.' }
 */
export const depoimentos: { nome: string; contexto: string; texto: string }[] = [];

export const faq = [
  {
    pergunta: 'Como peço um orçamento?',
    resposta: 'Pelo WhatsApp. Conte o que você precisa e receba valor e prazo, sem compromisso.',
  },
  {
    pergunta: 'Vocês atendem fora de Três Corações?',
    resposta:
      'Sim. Fazemos design, convites, sites, planilhas e edição de fotos e vídeos a distância, para qualquer cidade. Só a retirada do Starlink é em Três Corações e região.',
  },
  {
    pergunta: 'Em que formato recebo minha logomarca?',
    resposta:
      'Em vetor, que pode ser ampliado sem perder qualidade, e também em imagem pronta para redes sociais e impressão.',
  },
  {
    pergunta: 'Qual é o prazo de entrega?',
    resposta: 'Depende do serviço. O prazo vai escrito no orçamento, antes de você aprovar.',
  },
  {
    pergunta: 'Como funciona o aluguel do Starlink Mini?',
    resposta:
      'Você escolhe o plano de internet e a quantidade de dias, com mínimo de 4. O valor já inclui o plano de internet. A retirada é feita com caução de R$ 200, devolvida quando você entrega o equipamento, e termo de responsabilidade.',
  },
  {
    pergunta: 'Como funciona o convite de casamento digital?',
    resposta:
      'Ele abre como um livro no celular, com música, contagem regressiva, como chegar, confirmação de presença e lista de presentes com Pix. Cada convidado recebe o link pelo WhatsApp, sem instalar nada. Também entregamos a versão para imprimir.',
  },
  {
    pergunta: 'Vocês fazem cardápio e identificação dos pratos para buffet e restaurante?',
    resposta:
      'Sim. Cardápio para imprimir, cardápio digital por QR code, identificação dos pratos para mesa e balcão e a papelaria do evento, tudo com a mesma identidade. A arte vai pronta para a gráfica.',
  },
  {
    pergunta: 'Vocês vetorizam uma logo que só tenho em foto ou print?',
    resposta: 'Sim. Mande a imagem que você tem. Redesenhamos em vetor, pronta para qualquer tamanho.',
  },
  {
    pergunta: 'Estou começando a carreira. Por onde começo?',
    resposta:
      'Por um cartão de visitas e um cartão de contato digital com QR code. Se quiser, junto com uma marca pessoal simples. É o que mais ajuda quem está entrando no mercado a parecer profissional desde o primeiro contato.',
  },
  {
    pergunta: 'Vocês fazem artes no Canva?',
    resposta: 'Sim. Além dos arquivos finais, as artes para redes podem ir como modelos editáveis no Canva, para você mesmo trocar textos e fotos.',
  },
];

/** Menu principal: 4 caminhos. O botão de WhatsApp fica ao lado, no cabeçalho. */
export const menu = [
  { rotulo: 'Serviços', href: '/#servicos' },
  { rotulo: 'Portfólio', href: '/portfolio/' },
  { rotulo: 'A marca', href: '/#marca' },
  { rotulo: 'Dúvidas', href: '/#faq' },
];

/** Só no rodapé: o que não é o foco da vitrine, mas continua no ar. */
export const rodapeMais = [
  { rotulo: 'Aluguel de Starlink Mini', href: '/starlink/' },
  { rotulo: 'Lab: jogos e experimentos', href: '/lab/' },
  { rotulo: 'Cartão de contato', href: '/cartao/' },
  { rotulo: 'Privacidade', href: '/privacidade/' },
];

/** Manifesto logo abaixo do topo da home. */
export const manifesto = {
  rotulo: 'Manifesto',
  titulo: 'Do pixel ao vetor.',
  linhas: [
    'Todo trabalho começa em pixel: uma ideia solta, uma logo borrada, uma foto de celular.',
    'A Vetor transforma isso em vetor: nítido em qualquer tamanho, alinhado, sem excesso.',
    'Você fala direto com quem faz, em Três Corações, e pede o orçamento pelo WhatsApp.',
  ],
};

/**
 * PÁGINA /orcamento/ (para anúncios): o cliente escolhe o serviço e o prazo,
 * e o botão abre o WhatsApp com a mensagem montada. A página não entra no Google (noindex).
 */
export const pedido = {
  /** Atalhos para anúncios: /orcamento/?s=convite já deixa o serviço marcado. */
  atalhos: { logo: 'logomarca', identidade: 'identidade visual', convite: 'convite', cardapio: 'cardápio ou papelaria de evento', site: 'site', foto: 'edição de foto ou vídeo' } as Record<string, string>,
  servicos: ['logomarca', 'identidade visual', 'convite', 'cardápio ou papelaria de evento', 'site', 'edição de foto ou vídeo', 'outro serviço'],
  prazos: ['urgente', 'nas próximas semanas', 'sem pressa'],
};

/* ---------- utilitários (não precisa mexer) ---------- */

export const wa = (mensagem: string) =>
  `https://wa.me/${empresa.whatsapp}?text=${encodeURIComponent(mensagem)}`;

export const reais = (valor: number) => `R$ ${Math.round(valor).toLocaleString('pt-BR')}`;

/** Total do aluguel do Starlink: mensalidade do plano (por ciclo de 30 dias) + equipamento por dia. */
export function totalStarlink(dias: number, planoId: string = starlink.planos[0].id): number {
  const plano = starlink.planos.find((p) => p.id === planoId) ?? starlink.planos[0];
  let total = plano.mensalidade * Math.ceil(dias / starlink.cicloDias);
  let de = 0;
  for (const faixa of starlink.equipamento) {
    if (dias <= de) break;
    total += (Math.min(dias, faixa.ate) - de) * faixa.valor;
    de = faixa.ate;
  }
  return total;
}

/** Quanto custa comprar o kit e pagar o mesmo plano pelo mesmo período. */
export function comprarStarlink(dias: number, planoId: string = starlink.planos[0].id): number {
  const plano = starlink.planos.find((p) => p.id === planoId) ?? starlink.planos[0];
  return starlink.kitPreco + plano.mensalidade * Math.ceil(dias / starlink.cicloDias);
}
