var PAPEIS = {
  aldeao: { nome: 'Aldeão', time: 'aldeia', base: 1, faz: 'Não tem poder. Observa, pergunta e desconfia.', dica: 'Preste atenção em quem esteve nas missões que deram errado.' },
  vidente: { nome: 'Vidente', time: 'aldeia', faz: 'Sabe quem é da seita. Se a seita descobrir quem é o vidente no final, a aldeia perde.', dica: 'Dê pistas sem dar certeza.' },
  guardiao: { nome: 'Guardião', time: 'aldeia', pede: 'vidente', faz: 'Sabe quem é o vidente e ajuda a escondê-lo.', dica: 'Finja que o vidente é você.' },
  avo: { nome: 'Avó ranzinza', time: 'aldeia', faz: 'Uma vez por partida, quando está na missão, bate a bengala e desfaz uma sabotagem.', dica: 'Guarde a bengala para a missão que decide.' },
  gemeas: { nome: 'Gêmeas', time: 'aldeia', vagas: 2, faz: 'São duas e sabem quem é a outra.', dica: 'Você tem uma pessoa de confiança. Use com cuidado.' },
  fofoqueira: { nome: 'Fofoqueira', time: 'aldeia', faz: 'Começa sabendo dois nomes. Um deles é da seita.', dica: 'Espalhe a dúvida certa.' },
  capanga: { nome: 'Capanga', time: 'seita', base: 1, faz: 'Conhece os parceiros e pode sabotar as missões.', dica: 'Nem toda missão precisa ser sabotada por você.' },
  sombra: { nome: 'Sombra', time: 'seita', faz: 'É da seita, mas o vidente não consegue ver.', dica: 'Ninguém tem prova contra você. Aproveite.' },
  farsante: { nome: 'Farsante', time: 'seita', pede: 'guardiao', faz: 'Aparece para o guardião como se fosse o vidente.', dica: 'Fale como um vidente falaria.' },
  solitario: { nome: 'Solitário', time: 'seita', faz: 'É da seita, mas não conhece os parceiros nem é conhecido por eles.', dica: 'Descubra quem está do seu lado.' }
};

var ROSTOS = {
  aldeao: '........ ....WWWW ....WWWW ....RRRR WWWWWWWW ...WWWWW ...WKWWW ...WKWWW ...WWWWW ...WWWKK ....WWWW ......WW ..GGGGWW .GGGGGGW .GGGGGGG .GGGGGGG',
  vidente: '......GG ....GGGG ...GGGGG ..GGWWWW ..GWWWRR ..GWWRRK ..GWWWRR ..GWWWWW ..GWKKKW ..GWWWWW ..GWWWWW ..GGWWKK ..GGGWWW .GGGGGGW GGGGGGGG GGGGGGGG',
  guardiao: '......RR ......RR ....WWWW ...WWWWW ..WWWWWW ..WWWWWW ..WKKKKW ..WKKKKW ..WWWWWW ..WWKWKW ..WWKWKW ...WKWKW ....WWWW .GGGGGGG GGGGGGGG GGGGGGGG',
  avo: '......GG .....GGG ......GG ....GGGG ...GGGGG ..GGGWWW ..GWWWWW ..GKKKKK ..GKWWKW ..GKWKKW ..GKKKKW ..GWWWWW ...WWWKK ...WWKWW .RRRWWWW RRRRRRRR',
  gemeas: '........ ........ ..GGGG.. .GGGGGG. .GWWWWG. .WKWWKW. .WKWWKW. .WWWWWW. .WWKKWW. ..WWWW.. ...WW... .RRWWRR. RRRRRRRR RRRRRRRR RRRRRRRR RRRRRRRR',
  fofoqueira: '........ ....RRRR ...RRRRR ..RRRRRR ..RRWWWW ..RWWWWW ..RWKKWW ..RWKKWW ..RWWWWW ..RWWWKK ..RWWWKK ..RRWWKK ...RRWWW ..GGRRWW .GGGGRRR GGGGGGGR',
  capanga: '......RR ....RRRR ...RRRRR ..RRRRRR ..RRKKKK ..RKKKKK ..RKWWKK ..RKWWKK ..RKKKKK ..RKKKKK ..RRKKKK ..RRRKKK .RRRRRRK .RRRRRRR RRRRRRRR RRRRRRRR',
  sombra: '......GG ....GGGG ...GGKKK ..GGKKKK ..GKKKKK ..GKKKKK ..GKKKKK ..GKRRRK ..GKKRRK ..GKKKKK ..GKKKKK ..GGKKKK .GGKKKKK .GKKKKKK GGKKKKKK GKKKKKKK',
  farsante: '......RR ....RRRR ...RRRRR ..RRWWWW ..RWWWKK ..RWWKKW ..RWWWKK ..RWWWWW ..RWKKKW ..RWWWWW ..RWKWWW ..RRWKKK ..RRRWWW .RRRRRRW RRRRRRRR RRRRRRRR',
  solitario: '........ ....RRRR ....RRRR ....WWWW RRRRRRRR ...WWWWW ...WKKWW ...WWWWW ...RRRRR ...RRRRR ....RRRR .....RRR ..GGGGRR .GGGGGGG GGGGGGGG GGGGGGGG'
};

var MISSOES = ['O poço', 'A ponte', 'A colheita', 'O sino', 'A última noite'];
var TIMES = { 4: 1, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
var EQUIPES = { 4: [2, 2, 3, 2, 3], 5: [2, 3, 2, 3, 3], 6: [2, 3, 4, 3, 4], 7: [2, 3, 3, 4, 4], 8: [3, 4, 4, 5, 5], 9: [3, 4, 4, 5, 5], 10: [3, 4, 4, 5, 5] };
var SUGESTAO = {
  4: ['vidente'], 5: ['vidente', 'guardiao', 'avo', 'farsante'], 6: ['vidente', 'guardiao', 'avo', 'farsante'],
  7: ['vidente', 'guardiao', 'avo', 'farsante', 'sombra'], 8: ['vidente', 'guardiao', 'avo', 'fofoqueira', 'farsante', 'sombra'],
  9: ['vidente', 'guardiao', 'avo', 'fofoqueira', 'gemeas', 'farsante', 'sombra'],
  10: ['vidente', 'guardiao', 'avo', 'fofoqueira', 'gemeas', 'farsante', 'sombra', 'solitario']
};
