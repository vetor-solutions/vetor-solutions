window.MARCA = {
  nome: 'Varanda Grill',
  chamada: ['Do freezer', 'para a brasa.'],
  frase: 'Escolha o espetinho no freezer. Em poucos minutos ele sai da brasa direto para a sua mesa.',
  proposta: true,
  fuso: 'America/Sao_Paulo',

  simbolo: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M4 32h56" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M16 22h12v20H16zM31 22h12v20H31z" fill="currentColor"/></svg>',

  cores: {
    gelo: '#E8ECED', geada: '#D5DCDE', tinta: '#15181A', suave: '#535D61',
    carvao: '#100D0B', cinza: '#2B2521', claro: '#F6F1EC', apagado: '#B3A79D',
    brasa: '#F0622A', brasaEscura: '#B23C10', fagulha: '#FFC08F',
    fundo: '#15181A', sobreFundo: '#FFFFFF', papel: '#F3F5F6', forte: '#15181A', sobreForte: '#FFFFFF', sobreBrasa: '#15181A'
  },
  fontes: { titulo: 'Bodoni Moda', texto: 'Albert Sans', google: 'family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..600;1,6..96,400..500&family=Albert+Sans:wght@400;500;600;700' },

  contato: { whatsapp: '', telefone: '(35) 3235-2246', instagram: 'varandagrilloficial' },
  endereco: { rua: 'Avenida Brasil, 377', bairro: 'Jardim América', cidade: 'Três Corações, MG' },

  horarios: [[], [], [['18:00', '23:00']], [['18:00', '23:00']], [['18:00', '23:00']], [['18:00', '23:00']], [['18:00', '23:00']]],
  excecoes: {
    '2026-12-21': { abre: true }, '2026-12-22': { abre: true }, '2026-12-23': { abre: true },
    '2026-12-24': { motivo: 'véspera de Natal' }, '2026-12-25': { motivo: 'Natal' },
    '2026-12-26': { abre: true }, '2026-12-27': {},
    '2026-12-28': { abre: true }, '2026-12-29': { abre: true }, '2026-12-30': { abre: true },
    '2026-12-31': { motivo: 'véspera de Ano-Novo' }, '2027-01-01': { motivo: 'Ano-Novo' }, '2027-01-02': { abre: true }
  },
  turnoEspecial: ['18:00', '23:00'],

  recursos: { pedido: true, reserva: true },
  api: '',

  categorias: [
    { id: 'espetinhos', nome: 'Espetinhos', lugar: 'Freezer', capa: 'cru-legumes', nota: 'Toque no espetinho para pôr na brasa.' },
    { id: 'cozinha', nome: 'Porções', lugar: 'Cozinha', capa: 'prato-mandioca', nota: 'Porque espetinho gosta de companhia.' },
    { id: 'bar', nome: 'Bebidas', lugar: 'Bar', nota: 'Chopp gelado combina com brasa acesa.' }
  ],

  itens: [
    { id: 'carne', cat: 'espetinhos', nome: 'Carne', desc: 'Em cubos, no ponto que você pedir.', preco: 0, exemplo: true, tira: 'carne' },
    { id: 'frango', cat: 'espetinhos', nome: 'Frango', desc: 'Temperado com ervas.', preco: 0, exemplo: true, tira: 'frango' },
    { id: 'medalhao', cat: 'espetinhos', nome: 'Medalhão com bacon', desc: 'Frango enrolado no bacon.', preco: 0, exemplo: true, tira: 'medalhao' },
    { id: 'linguica', cat: 'espetinhos', nome: 'Linguiça', desc: 'Em gomos, tostada por fora.', preco: 0, exemplo: true, tira: 'linguica' },
    { id: 'queijo', cat: 'espetinhos', nome: 'Queijo coalho', desc: 'Casquinha dourada, macio por dentro.', preco: 0, selos: ['veg'], exemplo: true, tira: 'queijo' },
    { id: 'legumes', cat: 'espetinhos', nome: 'Legumes', desc: 'Pimentão, cebola e abobrinha.', preco: 0, selos: ['veg'], exemplo: true, tira: 'legumes' },

    { id: 'tropeiro', cat: 'cozinha', nome: 'Feijão tropeiro', desc: 'O clássico do lado da brasa.', preco: 0, prato: 'tropeiro' },
    { id: 'mandioca', cat: 'cozinha', nome: 'Mandioca com bacon', desc: 'Cremosa e gratinada.', preco: 0, prato: 'mandioca' },
    { id: 'mac', cat: 'cozinha', nome: 'Mac cheese', desc: 'Macarrão com muito queijo.', preco: 0, prato: 'mac' },
    { id: 'caldo', cat: 'cozinha', nome: 'Caldo', desc: 'Para as noites de frio.', preco: 0, prato: 'caldo' },

    { id: 'chopp', cat: 'bar', nome: 'Chopp', desc: 'Bem gelado.', preco: 0 },
    { id: 'cerveja', cat: 'bar', nome: 'Cerveja', desc: 'Sempre gelada.', preco: 0 },
    { id: 'drink', cat: 'bar', nome: 'Drink da casa', desc: 'Pergunte qual é o de hoje.', preco: 0 },
    { id: 'refrigerante', cat: 'bar', nome: 'Refrigerante', desc: 'Pergunte os sabores.', preco: 0, exemplo: true },
    { id: 'agua', cat: 'bar', nome: 'Água', desc: 'Com ou sem gás.', preco: 0, exemplo: true }
  ]
};
