window.MARCA = {
  nome: 'Ponteiro',
  assinatura: 'Café de dia. Bar de noite.',
  fuso: 'America/Sao_Paulo',
  whatsapp: '',
  endereco: 'Rua do Relógio, 24 · Centro',
  mapa: '',

  tinta: { escura: '#1D1712', clara: '#F3E9D6' },
  acento: { dia: '#B93A18', noite: '#F2B544' },
  ceu: [
    ['00:00', '#0C1020'], ['05:00', '#141A33'], ['06:00', '#3A3358'], ['06:45', '#E8A27C'],
    ['07:30', '#F6DFC2'], ['10:00', '#F5EBD8'], ['13:00', '#F7F1E3'], ['16:00', '#F2DFBC'],
    ['17:15', '#EDBE8A'], ['18:00', '#D9774F'], ['18:40', '#6E3550'], ['19:30', '#1B2140'],
    ['22:00', '#101630'], ['24:00', '#0C1020']
  ],

  // dom a sáb
  semana: [
    [['08:00', '14:00', 'cafe']],
    [['07:00', '17:00', 'cafe']],
    [['07:00', '17:00', 'cafe'], ['18:00', '24:00', 'bar']],
    [['07:00', '17:00', 'cafe'], ['18:00', '24:00', 'bar']],
    [['07:00', '17:00', 'cafe'], ['18:00', '24:00', 'bar']],
    [['07:00', '17:00', 'cafe'], ['18:00', '24:00', 'bar']],
    [['07:00', '17:00', 'cafe'], ['18:00', '24:00', 'bar']]
  ],

  frases: {
    manha: ['Bom dia.', 'O café acabou de passar.'],
    almoco: ['Meio-dia.', 'O prato do dia saiu.'],
    tarde: ['Boa tarde.', 'Tem bolo saindo do forno.'],
    noite: ['Boa noite.', 'O bar está aberto.'],
    virada: ['Quase lá.', 'Uma hora para virar a casa.'],
    madrugada: ['Shh.', 'A casa dorme. O forno acende às cinco.'],
    folga: ['Por hoje é só.', 'Amanhã tem mais.']
  },

  saber: [
    ['De dia', 'Wi-fi aberto e tomada em quase toda mesa. Pode abrir o computador.'],
    ['Das 17h às 18h', 'A casa fecha uma hora para trocar a louça, baixar a luz e virar bar.'],
    ['De noite', 'Sem reserva para até seis pessoas. Grupo maior, avise antes.'],
    ['Sempre', 'Cachorro é bem-vindo na varanda. Água para ele é por nossa conta.']
  ],

  pratoDoDia: [
    'Galinhada de domingo com quiabo tostado',
    'Picadinho com arroz, ovo e banana',
    'Frango com quiabo e angu',
    'Costelinha com canjiquinha',
    'Massa fresca ao sugo com polpetone',
    'Peixe do dia com pirão e arroz de coco',
    'Feijoada da casa com couve e laranja'
  ],

  turnos: [
    {
      id: 'manha', nome: 'Manhã', de: '07:00', ate: '11:30', hora: '08:30',
      nota: 'Tudo assado e passado aqui, a partir das cinco.',
      grupos: [
        ['Do forno', [
          { id: 'pq', nome: 'Pão de queijo da casa', desc: 'Polvilho azedo e queijo meia-cura. Sai a cada vinte minutos.', preco: 7, tem: ['leite', 'ovo'] },
          { id: 'broa', nome: 'Broa de fubá', desc: 'Com erva-doce, casca fina e miolo úmido.', preco: 8, tem: ['glúten', 'leite', 'ovo'] },
          { id: 'bolo', nome: 'Bolo do dia', desc: 'Uma fatia generosa. Pergunte qual é o de hoje.', preco: 12, tem: ['glúten', 'leite', 'ovo'] }
        ]],
        ['Da chapa', [
          { id: 'chapa', nome: 'Pão na chapa', desc: 'Pão de fermentação lenta e manteiga até a borda.', preco: 9, tem: ['glúten', 'leite'] },
          { id: 'misto', nome: 'Misto quente', desc: 'Presunto cozido, queijo prato e casquinha tostada.', preco: 19, tem: ['glúten', 'leite'] },
          { id: 'ovos', nome: 'Ovos mexidos', desc: 'Cremosos, com cebolinha e duas torradas.', preco: 22, tem: ['ovo', 'leite', 'glúten'] }
        ]],
        ['No copo', [
          { id: 'coado', nome: 'Café coado', desc: 'Passado na hora, no coador de pano.', preco: 8 },
          { id: 'pingado', nome: 'Pingado', desc: 'Café coado com leite quente, no copo americano.', preco: 9, tem: ['leite'] },
          { id: 'laranja', nome: 'Suco de laranja', desc: 'Espremido na hora, sem açúcar.', preco: 12 }
        ]]
      ]
    },
    {
      id: 'almoco', nome: 'Almoço', de: '11:30', ate: '14:30', hora: '12:30',
      nota: 'Um prato por dia, feito cedo e servido até acabar.',
      grupos: [
        ['Hoje', [
          { id: 'dia', nome: 'Prato do dia', doDia: true, preco: 42 }
        ]],
        ['Sempre tem', [
          { id: 'salada', nome: 'Salada da horta', desc: 'Folhas, grãos, legumes assados e queijo coalho tostado.', preco: 34, tem: ['leite'] },
          { id: 'quiche', nome: 'Quiche de alho-poró', desc: 'Massa amanteigada, com salada verde ao lado.', preco: 32, tem: ['glúten', 'leite', 'ovo'] },
          { id: 'pernil', nome: 'Sanduíche de pernil', desc: 'Pernil assado devagar, vinagrete e pão da casa.', preco: 36, tem: ['glúten'] },
          { id: 'abobora', nome: 'Abóbora assada', desc: 'Com lentilha, coalhada e semente tostada. Sem carne.', preco: 38, tem: ['leite'] }
        ]],
        ['No copo', [
          { id: 'limonada', nome: 'Limonada da casa', desc: 'Limão, hortelã e pouco açúcar.', preco: 10 },
          { id: 'mate', nome: 'Mate gelado', desc: 'Com limão, feito aqui.', preco: 9 }
        ]]
      ]
    },
    {
      id: 'tarde', nome: 'Tarde', de: '14:30', ate: '17:00', hora: '15:30',
      nota: 'Hora de sentar sem pressa. O forno ainda está quente.',
      grupos: [
        ['Doce', [
          { id: 'fuba', nome: 'Bolo de fubá com goiabada', desc: 'Morno, com a goiabada derretendo por cima.', preco: 12, tem: ['glúten', 'leite', 'ovo'] },
          { id: 'limao', nome: 'Torta de limão', desc: 'Base crocante, creme azedinho e merengue tostado.', preco: 16, tem: ['glúten', 'leite', 'ovo'] },
          { id: 'brownie', nome: 'Brownie', desc: 'Chocolate amargo e castanha-do-pará.', preco: 14, tem: ['glúten', 'leite', 'ovo', 'castanhas'] }
        ]],
        ['Salgado', [
          { id: 'tostada', nome: 'Tostada de queijo e mel', desc: 'Queijo meia-cura derretido e um fio de mel.', preco: 21, tem: ['glúten', 'leite'] },
          { id: 'pq2', nome: 'Pão de queijo recheado', desc: 'Com pernil desfiado do almoço.', preco: 16, tem: ['leite', 'ovo'] }
        ]],
        ['No copo', [
          { id: 'capu', nome: 'Cappuccino', desc: 'Espresso, leite vaporizado e canela se quiser.', preco: 13, tem: ['leite'] },
          { id: 'tonica', nome: 'Café com tônica', desc: 'Espresso duplo sobre tônica e gelo.', preco: 16 },
          { id: 'affogato', nome: 'Affogato', desc: 'Sorvete de creme afogado no espresso.', preco: 18, tem: ['leite'] }
        ]]
      ]
    },
    {
      id: 'noite', nome: 'Noite', de: '18:00', ate: '24:00', hora: '20:30',
      nota: 'A mesma cozinha, com a luz mais baixa.',
      grupos: [
        ['Para começar', [
          { id: 'bolinho', nome: 'Bolinho de mandioca', desc: 'Seis unidades, recheadas de queijo.', preco: 32, tem: ['leite'] },
          { id: 'torresmo', nome: 'Torresmo de barriga', desc: 'Pururuca por fora, macio por dentro, com limão.', preco: 34 },
          { id: 'tabua', nome: 'Tábua de queijos', desc: 'Três queijos mineiros, geleia e pão da manhã tostado.', preco: 58, tem: ['leite', 'glúten'] }
        ]],
        ['Para ficar', [
          { id: 'costela', nome: 'Sanduíche de costela', desc: 'Costela desfiada, cebola na chapa e picles.', preco: 42, tem: ['glúten'] },
          { id: 'polenta', nome: 'Polenta cremosa', desc: 'Com ragu de cogumelos. Sem carne.', preco: 39, tem: ['leite'] }
        ]],
        ['No copo', [
          { id: 'chope', nome: 'Chope claro', desc: '300 ml, bem tirado.', preco: 12, tem: ['glúten'], alcool: true },
          { id: 'gin', nome: 'Gim-tônica da casa', desc: 'Com casca de tangerina e alecrim.', preco: 29, alcool: true },
          { id: 'negroni', nome: 'Negroni', desc: 'O clássico, sem invenção.', preco: 32, alcool: true },
          { id: 'martini', nome: 'Espresso martini', desc: 'Com o mesmo café que passa de manhã.', preco: 34, alcool: true },
          { id: 'soda', nome: 'Soda de tangerina', desc: 'Feita aqui. Sem álcool.', preco: 14 }
        ]]
      ]
    }
  ],

  destaques: {
    manha: ['chapa', 'coado', 'pq'],
    almoco: ['dia', 'salada', 'limonada'],
    tarde: ['fuba', 'capu', 'limao'],
    noite: ['chope', 'bolinho', 'negroni']
  }
};
