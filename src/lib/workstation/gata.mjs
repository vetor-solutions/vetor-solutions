import { criaParaquedas } from '../paraquedas.mjs';
// Gata Alaska da Workstation pessoal — arte exclusiva (branca tigrada de cinza, olhos azuis)
// e motor de comportamento discreto adaptado à grade Bento de tela única.

export const LARGURA_ALASKA = 32;
export const ALTURA_ALASKA = 20;
export const CHAVE_ALASKA = 'ws_pessoal_alaska_v1';

// Paleta exclusiva da Alaska: branco, tigrado cinza e olhos azuis nítidos.
export const PALETA_ALASKA = /*#__PURE__*/ Object.freeze({
  branco: '#FFFFFF',
  cinzaClaro: '#B4B4B4',
  cinzaEscuro: '#6F6F6F',
  olhoAzul: '#4A90D9',
  olhoFechado: '#5A5A5A',
  bigode: '#9A9A9A',
  contornoClaro: '#4A4A4A',
  contornoEscuro: '#5C5C66',
});

// Quadros 32×20 virados para a esquerda, apoiados na base.
// K = corpo, D = pernas do lado de lá ou olho fechado, Y = olhos, L = bigode, W = dentes.
export const QUADROS_ALASKA = /*#__PURE__*/ Object.freeze({
  andaA: [
    '................................',
    '............................K...',
    '..........................KKK...',
    '....K.....K...............KK....',
    '....KK...KK...............KK....',
    '....KKK.KKK...............KK....',
    '....KKKKKKK...............KK....',
    '...KKKKKKKKK..............KK....',
    '....KKKKKKKK.............KKK....',
    '.L.KKYYKYYKK.KKKKKKKKK..KKK.....',
    '..LKKKKKKKKKKKKKKKKKKKKKKK......',
    '...LKKKKKKKKKKKKKKKKKKKKK.......',
    '..L......KKKKKKKKKKKKKKKK.......',
    '..........KKKKKKKKKKKKKKK.......',
    '..........KKKKKKKKKKKKKKD.......',
    '..........KK.DKKKKKKK..KK.......',
    '.........KKK.DD........KKD......',
    '.........KK..DD........KK.......',
    '.........KK...DD.......KK.......',
    '........KK....DD......DKK.......',
  ],
  andaB: [
    '................................',
    '...........................KK...',
    '..........................KK....',
    '....K.....K...............KK....',
    '....KK...KK...............KK....',
    '....KKKKKKK...............KK....',
    '....KKKKKKK...............KK....',
    '...KKKKKKKKK..............KK....',
    '...KKKKKKKKK...KKKKK.....KKK....',
    '.L.KKYYKYYKKKKKKKKKKKKKKKKK.....',
    '..LKKKKKKKKKKKKKKKKKKKKKKK......',
    '...LKKKKKKKKKKKKKKKKKKKKK.......',
    '..L......KKKKKKKKKKKKKKKK.......',
    '..........KKKKKKKKKKKKKKD.......',
    '..........KKKKKKKKKKKKKKD.......',
    '..........KKDD.........KKD......',
    '..........KKDD.........KKD......',
    '..........KKDD.........KKD......',
    '..........KKDD........KKDD......',
    '..........KKDD........KKD.......',
  ],
  andaC: [
    '................................',
    '............................K...',
    '...........................KK...',
    '....K.....K................KK...',
    '....KK...KK................K....',
    '....KKK.KKK...............KK....',
    '....KKKKKKK...............KK....',
    '...KKKKKKKKK..............KK....',
    '....KKKKKKKK.............KKK....',
    '.L.KKYYKYYKK.KKKKKKKKK..KKK.....',
    '..LKKKKKKKKKKKKKKKKKKKKKKK......',
    '...LKKKKKKKKKKKKKKKKKKKKK.......',
    '..L......KKKKKKKKKKKKKKKK.......',
    '..........KKKKKKKKKKKKKKK.......',
    '...........KKKKKKKKKKKKKD.......',
    '...........KKDKKKKKKK.KKDD......',
    '...........KKD........KKKD......',
    '...........KK.........KK.DD.....',
    '...........KK........KK..DD.....',
    '...........KK.......KK...DD.....',
  ],
  andaD: [
    '................................',
    '............................KK..',
    '...........................KK...',
    '....K.....K................K....',
    '....KK...KK...............KK....',
    '....KKKKKKK...............KK....',
    '....KKKKKKK...............KK....',
    '...KKKKKKKKK..............KK....',
    '...KKKKKKKKK...KKKKK.....KKK....',
    '.L.KKYYKYYKKKKKKKKKKKKKKKKK.....',
    '..LKKKKKKKKKKKKKKKKKKKKKKK......',
    '...LKKKKKKKKKKKKKKKKKKKKK.......',
    '..L......KKKKKKKKKKKKKKKK.......',
    '..........KKKKKKKKKKKKKKD.......',
    '..........KKKKKKKKKKKKKKD.......',
    '..........KKDD.........KKD......',
    '..........KKDD.........KKD......',
    '..........KKDD.........KKD......',
    '..........KKDD........KKDD......',
    '..........KKDD........KKD.......',
  ],
  correA: [
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '.......K........................',
    '......KK.KK.....................',
    '....KKKKKKK.....................',
    '...KKKKKKKK...................KK',
    '...KKKKKKKKKKKKKKKKKKKK.KKKKKKKK',
    'L..KKYYKYYKKKKKKKKKKKKKKKKKKKK..',
    '.LLKKKKKKKKKKKKKKKKKKKKKKK......',
    '..LKKKKKKKKKKKKKKKKKKKKKK.......',
    '.L.....KKKKKKKKKKKKKKKKKKK......',
    '......KKKKDD...KKKK.....KKKK....',
    '.....KKK.DD..............KKKK...',
    '....KKK.DD.................KKK..',
    '....KK.DD..................DKKK.',
    '.......D....................DD..',
  ],
  correB: [
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '.......KK..K....................',
    '......KKKKKK..KKKKKK............',
    '.....KKKKKKKKKKKKKKKKK.KKKKKKK..',
    '....KKKKKKKKKKKKKKKKKKKKKKKKKK..',
    '....KKYYKYYKKKKKKKKKKKKK........',
    '..L.KKKKKKKKKKKKKKKKKKKK........',
    '...LKKKKKKKKKKKKKKKKKKKK........',
    '....L.KKKK.KKKKKKKKKKKK.........',
    '...L........KKKKKKKKKKD.........',
    '............KKKD...KKD..........',
    '.............KKKD.KKKD..........',
    '..............KKKKKDD...........',
    '...............KKKDD............',
  ],
  pendurado: [
    '...........KK......KK...........',
    '...........KKK....KKK...........',
    '...........KKKKKKKKKK...........',
    '...........KKKKKKKKKK...........',
    '...........KKLLKKLLKK...........',
    '...........KKYYKKYYKK...........',
    '.........LLKKKKKKKKKKLL.........',
    '.......LL...KKKKKKKK...LL.......',
    '..............KKKK..............',
    '.............KKKKKK.............',
    '...........KKKKKKKKKD...........',
    '...........KKKKKKKKKD...........',
    '..........KKKKKKKKKKDD..........',
    '..........KKKKKKKKKKDD..........',
    '.............KKKKKKKK...........',
    '.............KK..KK.KK..........',
    '.............KK..DD..KK.........',
    '.............KK..DD...KK........',
    '............KKK..DDD.KKK........',
    '................................',
  ],
  sentaA: [
    '................................',
    '................................',
    '......KK....KK..................',
    '......KKK..KKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '....L.KKYYKYYK..................',
    '.....LKKKKKKKK.K................',
    '......LKKKKKKKKKKK..............',
    '.....L....KKKKKKKKK.............',
    '...........KKKKKKKKK............',
    '...........KKKKKKKKK............',
    '..........KKKKKKKKKK............',
    '...........KKKKKKKKKK...........',
    '...........KKKKKKKKKK.....KK....',
    '...........KKKKKKKKKK....KKK....',
    '...........KKKKKKKKKKKKKKKK.....',
    '..........KKDD.KKKKKKKKKK.......',
  ],
  sentaB: [
    '................................',
    '................................',
    '......KK....KK..................',
    '......KKK..KKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '....L.KKYYKYYK..................',
    '.....LKKKKKKKK.K................',
    '......LKKKKKKKKKKK..............',
    '.....L....KKKKKKKKK.............',
    '...........KKKKKKKKK............',
    '...........KKKKKKKKK............',
    '..........KKKKKKKKKK............',
    '...........KKKKKKKKKK...........',
    '...........KKKKKKKKKK...........',
    '...........KKKKKKKKKK......KK...',
    '...........KKKKKKKKKKKKKKKKKK...',
    '..........KKDD.KKKKKKKKKKKK.....',
  ],
  pisca: [
    '................................',
    '................................',
    '......KK....KK..................',
    '......KKK..KKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '....L.KKDDKDDK..................',
    '.....LKKKKKKKK.K................',
    '......LKKKKKKKKKKK..............',
    '.....L....KKKKKKKKK.............',
    '...........KKKKKKKKK............',
    '...........KKKKKKKKK............',
    '..........KKKKKKKKKK............',
    '...........KKKKKKKKKK...........',
    '...........KKKKKKKKKK.....KK....',
    '...........KKKKKKKKKK....KKK....',
    '...........KKKKKKKKKKKKKKKK.....',
    '..........KKDD.KKKKKKKKKK.......',
  ],
  mia: [
    '................................',
    '................................',
    '......KK....KK..................',
    '......KKK..KKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '....L.KKYYKYYK..................',
    '.....LKKKKKKKK.K................',
    '......LKKLLKKKKKKK..............',
    '.....L....KKKKKKKKK.............',
    '...........KKKKKKKKK............',
    '...........KKKKKKKKK............',
    '..........KKKKKKKKKK............',
    '...........KKKKKKKKKK...........',
    '...........KKKKKKKKKK.....KK....',
    '...........KKKKKKKKKK....KKK....',
    '...........KKKKKKKKKKKKKKKK.....',
    '..........KKDD.KKKKKKKKKK.......',
  ],
  lambeA: [
    '................................',
    '................................',
    '................................',
    '......KK....KK..................',
    '......KKK..KKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '....L.KKDDKDDKKK................',
    '.....LKKKKKKKKKKKK..............',
    '......LKKKKKKKKKKKK.............',
    '.....L.KKKKKKKKKKKKK............',
    '........KKKKKKKKKKKK............',
    '..........KKKKKKKKKK............',
    '...........KKKKKKKKKK...........',
    '...........KKKKKKKKKK.....KK....',
    '...........KKKKKKKKKK....KKK....',
    '............KKKKKKKKKKKKKKK.....',
    '............DD.KKKKKKKKKK.......',
  ],
  lambeB: [
    '................................',
    '................................',
    '......KK....K...................',
    '......KKK..KKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '....L.KKDDKDDK..................',
    '.....LKKKKKKKK.K................',
    '......LKKKKKKKKKKK..............',
    '.....L..K.KKKKKKKKK.............',
    '.......KKKKKKKKKKKKK............',
    '........KKKKKKKKKKKK............',
    '..........KKKKKKKKKK............',
    '...........KKKKKKKKKK...........',
    '...........KKKKKKKKKK.....KK....',
    '...........KKKKKKKKKK....KKK....',
    '............KKKKKKKKKKKKKKK.....',
    '............DD.KKKKKKKKKK.......',
  ],
  pataA: [
    '................................',
    '................................',
    '......KK....KK..................',
    '......KKK..KKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '....L.KKYYKYYK..................',
    '.....LKKKKKKKK.K................',
    '......LKKKKKKKKKKK..............',
    '.....L....KKKKKKKKK.............',
    '..........KKKKKKKKKK............',
    '.........KKKKKKKKKKK............',
    '......KKKKKKKKKKKKKK............',
    '.....KKKK..KKKKKKKKKK...........',
    '......K....KKKKKKKKKK.....KK....',
    '...........KKKKKKKKKK....KKK....',
    '............KKKKKKKKKKKKKKK.....',
    '............DD.KKKKKKKKKK.......',
  ],
  pataB: [
    '................................',
    '................................',
    '......KK....KK..................',
    '......KKK..KKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '....L.KKYYKYYK..................',
    '.....LKKKKKKKK.K................',
    '......LKKKKKKKKKKK..............',
    '.....L..K.KKKKKKKKK.............',
    '.......KKKKKKKKKKKKK............',
    '........KKKKKKKKKKKK............',
    '..........KKKKKKKKKK............',
    '...........KKKKKKKKKK...........',
    '...........KKKKKKKKKK.....KK....',
    '...........KKKKKKKKKK....KKK....',
    '............KKKKKKKKKKKKKKK.....',
    '............DD.KKKKKKKKKK.......',
  ],
  agachaA: [
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '....K.....K.....................',
    '....KK...KK.....................',
    '....KKK.KKK.....................',
    '....KKKKKKKK....................',
    '....KKKKKKKK......KKKK..........',
    '....KKKKKKKK.KKKKKKKKKKKKKK.....',
    '.L..KYYKYYKKKKKKKKKKKKKKKKKKKKKK',
    '..LKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
    '...LKKKKKKKKKKKKKKKKKKKKKKD..K..',
    '..L......KKKKKKKKKKKKK..KKD.....',
    '........KKKD...K.......KKKD.....',
    '........KKDD...........KKD......',
  ],
  agachaB: [
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '....K.....K.....................',
    '....KK...KK.....................',
    '....KKK.KKK.....................',
    '....KKKKKKKK....................',
    '....KKKKKKKK.....KKKKKK..K......',
    '....KKKKKKKK..KKKKKKKKKKKKK...KK',
    '.L..KYYKYYKKKKKKKKKKKKKKKKKKKKK.',
    '..LKKKKKKKKKKKKKKKKKKKKKKDKKKK..',
    '...LKKKKKKKKKKKKKKKKKKKKKKD.....',
    '..L......KKKKKKKKKKKKK..KKD.....',
    '........KKKD..KKKK.....KKKD.....',
    '........KKDD...........KKD......',
  ],
  sobe: [
    '....KK....K.....................',
    '....KK...KK.....................',
    '....KKKKKKK.....................',
    '....KKKKKKKK....................',
    '....KKKKKKKK....................',
    '....KKKKKKKK....................',
    '.L.KKYYKYYKKKKKK................',
    '..LLKKKKKKKKKKKKKK..............',
    '...L.KKKKKKKKKKKKKKK............',
    '..L.....KKKKKKKKKKKKKK..........',
    '.......KK.DKKKKKKKKKKKK.........',
    '.......KKDDD.KKKKKKKKKKK........',
    '.........DD....KKKKKKKKKKKK.....',
    '.................KKKKKKKKKKK....',
    '......................KKK.KKKKK.',
    '.......................KKK..KKK.',
    '........................KKK.....',
    '.........................KKKK...',
    '...........................KKK..',
    '............................KD..',
  ],
  pula: [
    '................................',
    '................................',
    '................................',
    '................................',
    '...KK....KK.....................',
    '...KKK..KKK.....................',
    '...KKKKKKKK.....................',
    '...KKKKKKKK...................KK',
    '...KKKKKKKK..KKKKKKKK....KKKKKK.',
    '...KKKKKKKKKKKKKKKKKKKKKKKKKKK..',
    '.L.KKYYKYYKKKKKKKKKKKKKKKK......',
    '..LKKKKKKKKKKKKKKKKKKKKKK.......',
    '...LKKKKKKKKKKKKKKKKKKKKK.......',
    '..L..KKKKKKKKKKKKKKKKKKKKKK.....',
    '........KDD..............KKKK...',
    '........DD................DKKK..',
    '............................KD..',
    '................................',
    '................................',
    '................................',
  ],
  desce: [
    '................................',
    '..........................KKK...',
    '.........................KKK....',
    '.........................KK.....',
    '.........................KK.....',
    '........................KKK.....',
    '.......................KKK......',
    '...................KKKKKK.......',
    '.....K.....K....KKKKKKKKK.......',
    '.....KK...KK..KKKKKKKKKKK.......',
    '.....KKKKKKK.KKKKKKKKKKKKD......',
    '.....KKKKKKKKKKKKKKKKKKKKD......',
    '....KKKKKKKKKKKKKKKKKKKKKD......',
    '....KKKKKKKKKKKKKKKK..KKD.......',
    '..L.KKYYKYYKKKKKKK....K.........',
    '...LKKKKKKKKKKK.................',
    '....LKKKKKKKD...................',
    '...L.....KKDD...................',
    '.........KKDD...................',
    '.........KK.....................',
  ],
  aterra: [
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '....K.....K..................KK.',
    '....KK...KK.................KKK.',
    '....KKK.KKK................KKK..',
    '....KKKKKKKK...............KK...',
    '....KKKKKKKK..............KKK...',
    '....KKKKKKKKKKKKKKKKKKK..KKK....',
    '.L..KYYKYYKKKKKKKKKKKKKKKKK.....',
    '..LKKKKKKKKKKKKKKKKKKKKKKK......',
    '...LKKKKKKKKKKKKKKKKKKKKKK......',
    '..L.......KKKKKKKKKKKKKKKK......',
    '.........KKKKKKKKKKKKKKKKKK.....',
    '.........KKD............KKD.....',
    '........KKDD...........KKDD.....',
  ],
  estica: [
    '................................',
    '...........................KK...',
    '..........................KK....',
    '..........................KK....',
    '..........................KK....',
    '..........................KK....',
    '..........................KK....',
    '.........................KKK....',
    '.........................KK.....',
    '..........K........KKKKKKKK.....',
    '....K....KK......KKKKKKKKK......',
    '....KK..KKK....KKKKKKKKKKK......',
    '...KKKKKKKK..KKKKKKKKKKKKD......',
    '...KKKKKKKK.KKKKKKKKKKKKKD......',
    '...KKKKKKKKKKKKKKKKKKKKKKDD.....',
    '...KKYYKYYKKKKKKKKKKK...KKD.....',
    '.L.KKKKKKKKKKKKKKKK.....KDD.....',
    '..LKKKKKKKKKKD.........KKDD.....',
    '...LKKKKKKDD...........KKDD.....',
    '..LKKKKKDD.............KKDD.....',
  ],
  dorme: [
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '......K....KK...................',
    '......KK...KK...................',
    '......KKKKKKK.KKKKKKKK..........',
    '.....KKKKKKKKKKKKKKKKKKK........',
    '.....KKKKKKKKKKKKKKKKKKK........',
    '.....KKKKKKKKKKKKKKKKKKKK.......',
    '.....KKDDKDDKKKKKKKKKKKKKK......',
    '.....KKKKKKKKKKKKKKKKKKKKKK.....',
    '......KKKKKKKKKKKKKKKKKKKKK.....',
    '........KKKKKKKKKKKKKKKKKKK.....',
  ],
  olhaTras: [
    '................................',
    '...........................KK...',
    '..........................KK....',
    '....K.....K...............KK....',
    '....KK...KK...............KK....',
    '....KKKKKKK...............KK....',
    '....KKKKKKK...............KK....',
    '...KKKKKKKKK..............KK....',
    '...KKKKKKKKK...KKKKK.....KKK....',
    '.L.KKKKYKKYYKKKKKKKKKKKKKKK.....',
    '..LKKKKKKKKKKKKKKKKKKKKKKK......',
    '...LKKKKKKKKKKKKKKKKKKKKK.......',
    '..L......KKKKKKKKKKKKKKKK.......',
    '..........KKKKKKKKKKKKKKD.......',
    '..........KKKKKKKKKKKKKKD.......',
    '..........KKDD.........KKD......',
    '..........KKDD.........KKD......',
    '..........KKDD.........KKD......',
    '..........KKDD........KKDD......',
    '..........KKDD........KKD.......',
  ],
  ourica: [
    '................................',
    '..........................K..K..',
    '.............K.K.K.K......KKKK..',
    '............KKKKKKKKK....KKKKKK.',
    '...........KKKKKKKKKKK....KKKKK.',
    '..........KKKKKKKKKKKKK..KKKKKK.',
    '..K....K.KKKKKKKKKKKKKKK..KKKK..',
    '..KK..KKKKKKKKKKKKKKKKKKKKKKK...',
    '..KKKKKKKKKKKKKKKKKKKKKKKKKK....',
    '..KKKKKKKKKKK...KKKKKKKKKKKK....',
    '.LKYYKYYKKKK......KKKKKKKKK.....',
    '..LKKKKKKKKK.......KKKKKKKK.....',
    '.LKWKKWKKKK.........KKKKKD......',
    '...KKKKKKKK.........KKKKKD......',
    '.L....KKKD..........KKK.DD......',
    '......KKKD..........KKK.DD......',
    '......KK.D..........KK..DD......',
    '......KK.D..........KK..DD......',
    '......KK.D..........KK..DD......',
    '.....KKK.DD........KKK..DD......',
  ],
  ronronaA: [
    '................................',
    '................................',
    '......KK....KK..................',
    '......KKK..KKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '....L.KKDDKDDK..................',
    '.....LKKKKKKKK.K................',
    '......LKKKKKKKKKKK..............',
    '.....L....KKKKKKKKK.............',
    '...........KKKKKKKKK............',
    '...........KKKKKKKKK............',
    '..........KKKKKKKKKK............',
    '...........KKKKKKKKKK...........',
    '...........KKKKKKKKKK.....KK....',
    '...........KKKKKKKKKK....KKK....',
    '...........KKKKKKKKKKKKKKKK.....',
    '..........KKDD.KKKKKKKKKK.......',
  ],
  ronronaB: [
    '................................',
    '................................',
    '......KK....KK..................',
    '......KKK..KKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '......KKKKKKKK..................',
    '....L.KKDDKDDK..................',
    '.....LKKKKKKKK.K................',
    '......LKKKKKKKKKKK..............',
    '.....L....KKKKKKKKK.............',
    '...........KKKKKKKKK............',
    '...........KKKKKKKKK............',
    '..........KKKKKKKKKK............',
    '...........KKKKKKKKKK...........',
    '...........KKKKKKKKKK...........',
    '...........KKKKKKKKKK......KK...',
    '...........KKKKKKKKKKKKKKKKKK...',
    '..........KKDD.KKKKKKKKKKKK.....',
  ],
});

function escurecerHex(hex, fator) {
  const n = parseInt(hex.slice(1), 16);
  const canal = (shift) => Math.round(((n >> shift) & 255) * (1 - fator)).toString(16).padStart(2, '0');
  return `#${canal(16)}${canal(8)}${canal(0)}`;
}

function acharOlhos(rows) {
  const abertos = [];
  rows.forEach((linha, y) => {
    for (let x = 0; x < linha.length; x++) {
      if (linha[x] === 'Y') abertos.push({ x, y });
    }
  });
  if (abertos.length) return abertos;
  for (let y = 0; y < rows.length; y++) {
    const idx = rows[y].indexOf('DDKDD');
    if (idx >= 0) return [idx, idx + 1, idx + 3, idx + 4].map((x) => ({ x, y }));
  }
  return [];
}

/**
 * Pinta um quadro 32×20 exclusivamente na pelagem da Alaska:
 * branca com tigrado cinza no dorso, alto da cabeça e rabo; focinho, peito e patas brancos; olhos azuis.
 */
export function pintarAlaska(rows) {
  const vazio = (c) => !c || c === '.' || c === 'L';
  const olhos = acharOlhos(rows);
  const temOlho = olhos.length > 0;
  const ey = temOlho ? Math.min(...olhos.map((o) => o.y)) : -99;
  const exMin = temOlho ? Math.min(...olhos.map((o) => o.x)) : -99;
  const exMax = temOlho ? Math.max(...olhos.map((o) => o.x)) : -99;
  const ecx = (exMin + exMax) / 2;
  const ehOlho = (x, y) => olhos.some((o) => o.x === x && o.y === y);

  const larguraLinha = (x, y) => {
    const r = rows[y];
    let a = x;
    let b = x;
    while (!vazio(r[a - 1])) a--;
    while (!vazio(r[b + 1])) b++;
    return b - a + 1;
  };

  const profundidade = (x, y) => {
    let n = 0;
    while (y - n - 1 >= 0 && !vazio(rows[y - n - 1][x])) n++;
    return n;
  };

  const p = {
    perna: (x, y) => y >= 15 && larguraLinha(x, y) <= 4,
    cabecaAlta: (x, y) => temOlho && y < ey && x >= exMin - 2 && x <= exMax + 2,
    mascara: (x, y) => temOlho && y >= ey - 1 && y <= ey + 2 && x >= exMin - 1 && x <= exMax + 1,
    bochecha: (x, y) => temOlho && y >= ey - 1 && y <= ey + 2 && (x === exMin - 2 || x === exMax + 2),
    focinho: (x, y) => temOlho && y === ey + 1 && x > exMin && x < exMax,
    peito: (x, y) => temOlho && y >= ey + 2 && y <= ey + 5 && x >= exMin && x <= exMax,
    rabo: (x, y) =>
      temOlho &&
      !(y >= 15 && larguraLinha(x, y) <= 4) &&
      ((Math.abs(x - ecx) > 13 && larguraLinha(x, y) <= 4) || (x - ecx > 17 && y <= ey)),
  };

  const listra = (x, y) => (x + Math.floor(y / 2)) % 3 === 0;
  const tigrado = (x, y) => (listra(x, y) ? PALETA_ALASKA.cinzaEscuro : PALETA_ALASKA.cinzaClaro);

  const corDoPelo = (x, y) => {
    if (p.rabo(x, y)) return y % 2 ? PALETA_ALASKA.cinzaClaro : PALETA_ALASKA.cinzaEscuro;
    if (p.cabecaAlta(x, y) && !p.mascara(x, y)) return tigrado(x, y);
    if (p.bochecha(x, y)) return PALETA_ALASKA.cinzaClaro;
    if (p.mascara(x, y)) return x < exMin || x > exMax ? PALETA_ALASKA.cinzaClaro : PALETA_ALASKA.branco;
    if (p.perna(x, y) || p.peito(x, y) || p.focinho(x, y)) return PALETA_ALASKA.branco;
    return profundidade(x, y) < 3 ? tigrado(x, y) : PALETA_ALASKA.branco;
  };

  return rows.map((linha, y) =>
    [...linha].map((c, x) => {
      if (c === '.') return null;
      if (c === 'Y') return PALETA_ALASKA.olhoAzul;
      if (c === 'L') return PALETA_ALASKA.bigode;
      if (c === 'W') return PALETA_ALASKA.branco;
      if (c === 'D') return ehOlho(x, y) ? PALETA_ALASKA.olhoFechado : escurecerHex(corDoPelo(x, y), 0.25);
      return corDoPelo(x, y);
    })
  );
}

/** Agrupa pixels contíguos da mesma cor em retângulos SVG (para SSR sem innerHTML). */
export function gerarRetangulosAlaska(rows) {
  const retangulos = [];
  pintarAlaska(rows).forEach((linha, y) => {
    let x = 0;
    while (x < linha.length) {
      const cor = linha[x];
      if (!cor) {
        x++;
        continue;
      }
      let w = 1;
      while (linha[x + w] === cor) w++;
      retangulos.push({ x, y, w, fill: cor });
      x += w;
    }
  });
  return retangulos;
}

/** Agrupa todos os pixels de mesma cor em um único <path> por cor (mínimo de nós DOM). */
export function gerarCaminhosAlaska(rows) {
  const porCor = new Map();
  for (const r of gerarRetangulosAlaska(rows)) {
    const seg = `M${r.x} ${r.y}h${r.w}v1h-${r.w}z`;
    const lista = porCor.get(r.fill);
    if (lista) lista.push(seg);
    else porCor.set(r.fill, [seg]);
  }
  return [...porCor.entries()].map(([fill, segs]) => ({ fill, d: segs.join('') }));
}

/** Gera um único <path> de contorno 1px vetorial em volta da silhueta (evita 4x CSS drop-shadow). */
export function gerarContornoAlaska(rows) {
  const grade = pintarAlaska(rows);
  const h = grade.length;
  const w = h ? grade[0].length : 0;
  const segs = [];
  for (let y = -1; y <= h; y++) {
    let x = -1;
    while (x <= w) {
      const ocupado = y >= 0 && y < h && x >= 0 && x < w && Boolean(grade[y][x]);
      const viz =
        !ocupado &&
        ((y - 1 >= 0 && x >= 0 && x < w && Boolean(grade[y - 1][x])) ||
          (y + 1 < h && x >= 0 && x < w && Boolean(grade[y + 1][x])) ||
          (y >= 0 && y < h && x - 1 >= 0 && Boolean(grade[y][x - 1])) ||
          (y >= 0 && y < h && x + 1 < w && Boolean(grade[y][x + 1])));
      if (!viz) {
        x++;
        continue;
      }
      let len = 1;
      while (x + len <= w) {
        const nx = x + len;
        const occN = y >= 0 && y < h && nx >= 0 && nx < w && Boolean(grade[y][nx]);
        const vizN =
          !occN &&
          ((y - 1 >= 0 && nx >= 0 && nx < w && Boolean(grade[y - 1][nx])) ||
            (y + 1 < h && nx >= 0 && nx < w && Boolean(grade[y + 1][nx])) ||
            (y >= 0 && y < h && nx - 1 >= 0 && Boolean(grade[y][nx - 1])) ||
            (y >= 0 && y < h && nx + 1 < w && Boolean(grade[y][nx + 1])));
        if (!vizN) break;
        len++;
      }
      segs.push(`M${x} ${y}h${len}v1h-${len}z`);
      x += len;
    }
  }
  return segs.join('');
}

/** Cria nós SVG de todos os quadros ausentes sob demanda (sem innerHTML). */
function montarQuadrosRestantes(corpo, quadrosExistentes) {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const frag = document.createDocumentFragment();
  for (const [nome, rows] of Object.entries(QUADROS_ALASKA)) {
    if (quadrosExistentes.has(nome)) continue;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'alaska-q');
    svg.setAttribute('data-q', nome);
    svg.setAttribute('viewBox', `-1 -1 ${LARGURA_ALASKA + 2} ${ALTURA_ALASKA + 2}`);
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('hidden', '');
    const contornoD = gerarContornoAlaska(rows);
    if (contornoD) {
      const pc = document.createElementNS(SVG_NS, 'path');
      pc.setAttribute('d', contornoD);
      pc.setAttribute('fill', 'var(--alaska-contorno)');
      svg.appendChild(pc);
    }
    for (const c of gerarCaminhosAlaska(rows)) {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', c.d);
      p.setAttribute('fill', c.fill);
      svg.appendChild(p);
    }
    frag.appendChild(svg);
    quadrosExistentes.set(nome, svg);
  }
  if (frag.childNodes.length) corpo.appendChild(frag);
}

function lerPreferenciaLigada() {
  try {
    return localStorage.getItem(CHAVE_ALASKA) !== '0';
  } catch {
    return true;
  }
}

function gravarPreferenciaLigada(ligada) {
  try {
    localStorage.setItem(CHAVE_ALASKA, ligada ? '1' : '0');
  } catch {
    // Modo privado: mantém apenas em memória
  }
}

/**
 * Controla a gata Alaska pela Workstation.
 * - Sempre usa position: fixed (nunca gera rolagem na página).
 * - Pausa totalmente com aba oculta, tela de login ou interruptor desligado.
 * - Respeita prefers-reduced-motion (fica sentada e quase parada).
 */


export function iniciarGataAlaska({ raiz, btnToggle, modalDetalhe } = {}) {
  if (!raiz) {
    return {
      definirTelaAtiva() {},
      estaLigada: () => false,
    };
  }

  const corpo = raiz.querySelector('[data-alaska-corpo]');
  const hit = raiz.querySelector('[data-alaska-hit]') || corpo;
  const balao = raiz.querySelector('[data-alaska-balao]');
  const para = criaParaquedas(raiz);
  let comPara = false;
  let suprimeClickAte = 0;
  const quadros = new Map();
  raiz.querySelectorAll('[data-q]').forEach((svg) => {
    if (svg.dataset.q) quadros.set(svg.dataset.q, svg);
  });

  if (!corpo || !balao || !quadros.size) {
    return {
      definirTelaAtiva() {},
      estaLigada: () => false,
    };
  }

  let quadrosMontados = false;
  const garantirQuadros = () => {
    if (quadrosMontados) return;
    quadrosMontados = true;
    montarQuadrosRestantes(corpo, quadros);
  };

  const mediaCalmo = window.matchMedia('(prefers-reduced-motion: reduce)');
  let calmo = mediaCalmo.matches;
  let ligada = lerPreferenciaLigada();
  let telaAtiva = false;
  let rafId = 0;
  let idleTimerId = 0;
  let timerBalaoCalmo = 0;
  let ocultaEm = 0;

  if (!calmo && ligada) garantirQuadros();

  // Cache de geometria para evitar forced reflow (getBoundingClientRect) dentro do loop de 60fps
  let cacheVw = window.innerWidth;
  let cacheVh = window.innerHeight;
  let cacheLarg = 64;
  let cacheAlt = 40;
  let cacheTopo = 52;
  let cacheCartoes = null;
  let cacheSupRect = null;
  const atualizarCacheViewport = () => {
    cacheVw = window.innerWidth;
    cacheVh = window.innerHeight;
    cacheLarg = raiz.offsetWidth || 64;
    cacheAlt = raiz.offsetHeight || 40;
    const topbar = document.querySelector('.topbar');
    cacheTopo = topbar ? topbar.getBoundingClientRect().bottom + 4 : 52;
    cacheCartoes = [...document.querySelectorAll('#appPrincipal .card')];
    cacheSupRect = sup ? sup.getBoundingClientRect() : null;
  };
  const atualizarCacheSup = () => {
    cacheSupRect = sup ? sup.getBoundingClientRect() : null;
  };

  const rand = (a, b) => a + Math.random() * (b - a);
  const sorteia = (lista) => lista[Math.floor(Math.random() * lista.length)];
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  const largura = () => cacheLarg || 64;
  const altura = () => cacheAlt || 40;
  const unidade = () => largura() / 18;
  const modalAberto = () => Boolean(modalDetalhe && modalDetalhe.open);

  const topoSeguro = () => cacheTopo;

  // Faixa livre no chão (borda inferior): respeita margem lateral discreta.
  const faixaChao = () => {
    const maxX = Math.max(12, cacheVw - largura() - 16);
    return [12, maxX];
  };

  // Faixa de um painel (.card), respeitando os cantos arredondados (14px) para as patas não flutuarem.
  const faixa = (s) => {
    if (!s) return faixaChao();
    const r = s === sup && cacheSupRect ? cacheSupRect : s.getBoundingClientRect();
    const folga = 14;
    const min = r.left + folga;
    const max = r.right - largura() - folga;
    if (max < min) {
      const meio = r.left + (r.width - largura()) / 2;
      return [meio, meio];
    }
    return [min, max];
  };

  const chaoDe = (s) => {
    if (!s) return cacheVh - altura();
    const r = s === sup && cacheSupRect ? cacheSupRect : s.getBoundingClientRect();
    return r.top - altura() + 1;
  };

  // Só sobe em cartões visíveis com espaço livre acima da borda superior.
  const cabeNoCartao = (card) => {
    const r = card.getBoundingClientRect();
    if (r.width < largura() + 36 || r.height < 60) return false;
    if (r.left < 0 || r.right > cacheVw) return false;
    // Garante espaço para a gata ficar empoleirada sem cobrir a barra superior.
    if (r.top < topoSeguro() + altura() + 4) return false;
    if (r.top > cacheVh - 48) return false;
    return true;
  };

  const aindaCabe = (card) => {
    const r = card === sup && cacheSupRect ? cacheSupRect : card.getBoundingClientRect();
    return r.width > largura() + 20 && r.top >= topoSeguro() + altura() - 4 && r.top <= cacheVh - 24;
  };

  const listarCartoes = () => (cacheCartoes && cacheCartoes.length ? cacheCartoes : [...document.querySelectorAll('#appPrincipal .card')]);

  let quadroAtual = '';
  const mostra = (nome) => {
    if (nome === quadroAtual) return;
    const ant = quadros.get(quadroAtual);
    if (ant) ant.setAttribute('hidden', '');
    const prox = quadros.get(nome);
    if (prox) prox.removeAttribute('hidden');
    quadroAtual = nome;
  };

  let balaoAte = 0;
  const fala = (texto, ms = 1600, estilo = '') => {
    balao.textContent = texto;
    balao.dataset.tipo = estilo;
    balao.hidden = false;
    balaoAte = performance.now() + ms;
  };

  const esconderBalao = () => {
    balao.hidden = true;
    balao.dataset.tipo = '';
  };

  // Estado cinemático e comportamental da Alaska
  let sup = null; // null = borda inferior da janela; Element = borda superior de um .card
  let ox = 0;
  let x = 80;
  let y = 0;
  let olhaDireita = true;
  let estado = 'senta';
  let inicio = 0;
  let fim = 0;
  let alvo = x;
  let vel = 0;
  let passada = 0;
  let trote = false;
  let retoma = '';
  let piscaEm = 0;
  let ultimoSalto = -1e9;
  let ultimaPerseguicao = -1e9;
  let ultimaAtividadeUsuario = performance.now();
  let sx = 0;
  let sy = 0;
  let destino = null;
  let destinoRectLeft = 0;
  let dox = 0;
  let duracao = 600;
  let vy0 = 0;
  let alvoSalto = null;
  let alvoSaltoChao = false;
  let voltas = 0;

  // Rastreamento do ponteiro (para olhar o cursor, carinho, perseguição e leve susto)
  let mx = -999;
  let my = -999;
  let mt = 0;
  let dAnt = Infinity;
  let rapidez = 0;
  let carinho = 0;
  let ameacaEm = 0;
  let soltouCarinho = -1e9;
  let ponteiroAtivo = false;

  // Cache do último transform aplicado para evitar escrita de DOM desnecessária
  let ultimoPx = NaN;
  let ultimoPy = NaN;
  let ultimoDir = null;
  let ultimoInterativo = null;

  const ESTADOS_EM_TRANSITO = new Set(['salta', 'mira', 'agacha', 'aterra', 'zoom', 'persegue', 'pula', 'cai']);
  const MIADOS_CARINHO = ['♥', 'prrr ♥', 'miau ♥'];
  const MIADOS_SUAVES = ['miau', 'mrrr', 'prrr', 'nhaa'];

  const desenha = (topo) => {
    const px = Math.round(clamp(x, 2, Math.max(2, window.innerWidth - largura() - 2)));
    const py = Math.round(clamp(topo, 2, Math.max(2, window.innerHeight - altura())));
    if (px !== ultimoPx || py !== ultimoPy) {
      raiz.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      ultimoPx = px;
      ultimoPy = py;
    }
    if (olhaDireita !== ultimoDir) {
      corpo.classList.toggle('vira', olhaDireita);
      ultimoDir = olhaDireita;
    }
    const interativo = !modalAberto() && !ESTADOS_EM_TRANSITO.has(estado);
    if (interativo !== ultimoInterativo) {
      hit.classList.toggle('sem-toque', !interativo);
      ultimoInterativo = interativo;
    }
  };

  const gravidade = () => 260 * unidade();

  const muda = (novo, agora) => {
      if (estado === 'dorme' && novo !== 'dorme') esconderBalao();
    estado = novo;
    inicio = agora;
    if (novo === 'anda') {
      const [a, b] = faixa(sup);
      alvo = rand(a, b);
      if (!sup && Math.abs(alvo - x) < 70) {
        alvo = x < (a + b) / 2 ? Math.min(b, x + 170) : Math.max(a, x - 170);
      }
      fim = Infinity;
      trote = false;
    } else if (novo === 'senta') {
      fim = agora + rand(2200, 4800);
    } else if (novo === 'lambe') {
      fim = agora + rand(2400, 4200);
    } else if (novo === 'estica') {
      fim = agora + 1750;
    } else if (novo === 'aterra') {
      fim = agora + 180;
    } else if (novo === 'mia') {
      fim = agora + 1450;
      fala(sorteia(MIADOS_SUAVES), 1500);
    } else if (novo === 'pula') {
      fim = agora + 620;
    } else if (novo === 'dorme') {
      fim = agora + rand(11000, 20000);
      fala('zzz', 99999, 'sono');
    } else if (novo === 'ronrona') {
      fim = agora + 1800;
      fala(sorteia(MIADOS_CARINHO), 1800, 'amor');
    } else if (novo === 'ourica') {
      fim = agora + 1300;
      fala('!', 900);
    } else if (novo === 'zoom') {
      const [a, b] = faixaChao();
      voltas = Math.floor(rand(2, 4));
      alvo = x < (a + b) / 2 ? Math.min(b, x + rand(200, 420)) : Math.max(a, x - rand(200, 420));
      vel = 0;
      fim = Infinity;
    } else if (novo === 'persegue') {
      ultimaPerseguicao = agora;
      vel = 0;
      fim = agora + rand(2400, 3800);
    } else if (novo === 'patinha') {
      fim = agora + 680;
    }
  };

  const escolheCartao = () => {
    const cy = chaoDe(sup);
    const opcoes = listarCartoes()
      .filter((c) => c !== sup && cabeNoCartao(c))
      .map((c) => {
        const r = c.getBoundingClientRect();
        return { c, d: Math.hypot(r.left + r.width / 2 - x, r.top - cy) };
      })
      .filter((o) => o.d < window.innerHeight * 0.95)
      .sort((a, b) => a.d - b.d);

    const perto = opcoes.slice(0, 4);
    return perto.length ? sorteia(perto).c : null;
  };

  const preparaSalto = (card, agora) => {
    alvoSalto = card;
    alvoSaltoChao = !card;
    const r = card ? card.getBoundingClientRect() : null;
    if (r) olhaDireita = r.left + r.width / 2 > x + largura() / 2;
    estado = 'mira';
    inicio = agora;
    fim = agora + rand(320, 680);
  };

  const salta = (card, agora) => {
    if (estado === 'dorme') esconderBalao();
    sx = x;
    sy = chaoDe(sup) - y;
    destino = card;
    destinoRectLeft = card ? card.getBoundingClientRect().left : 0;
    const [a, b] = faixa(card);
    const perto = clamp(x, a, b);
    dox = (card ? rand(a, b) : perto) - destinoRectLeft;
    const tx = destinoRectLeft + dox;
    const ty = chaoDe(destino);
    const dist = Math.hypot(tx - sx, ty - sy);
    duracao = clamp(320 + dist * 0.55, 380, 780);
    const T = duracao / 1000;
    vy0 = (ty - sy - 0.5 * gravidade() * T * T) / T;
    sup = null;
    y = 0;
    estado = 'salta';
    inicio = agora;
    fim = Infinity;
    ultimoSalto = agora;
  };

  const podePerseguir = (agora) => {
    if (modalAberto() || !ponteiroAtivo) return false;
    if (agora - mt > 1600) return false;
    if (agora - ultimaPerseguicao < 28000) return false;
    const [a, b] = faixa(sup);
    if (b - a < largura() * 1.8) return false;
    const distY = Math.abs(my - (chaoDe(sup) + altura() * 0.5));
    const distX = Math.abs(mx - (x + largura() / 2));
    return distY < 160 && distX > 55 && distX < 460;
  };

  const proximo = (agora) => {
    const inativo = agora - ultimaAtividadeUsuario > 25000;
    const noChao = !sup;
    const podePular = !modalAberto() && agora - ultimoSalto > 4000;

    if (inativo && Math.random() < 0.55) {
      muda('dorme', agora);
      return;
    }

    if (podePerseguir(agora) && Math.random() < 0.32) {
      muda('persegue', agora);
      return;
    }

    const opcoes = [
      ['anda', inativo ? 12 : 30],
      ['senta', 22],
      ['lambe', 14],
      ['estica', 6],
      ['dorme', inativo ? 28 : 4],
      ['mia', 3],
      ['sobe', podePular ? (noChao ? 22 : 18) : 0],
      ['zoom', noChao && !inativo ? 3 : 0],
    ];

    let r = Math.random() * opcoes.reduce((s, [, n]) => s + n, 0);
    for (const [nome, peso] of opcoes) {
      if ((r -= peso) > 0) continue;
      if (nome === 'sobe') {
        const card = escolheCartao();
        if (card || !noChao) {
          preparaSalto(card && Math.random() < 0.78 ? card : null, agora);
          return;
        }
        muda('senta', agora);
        return;
      }
      if (nome === 'anda') {
        muda('anda', agora);
        trote = Math.random() < 0.22;
        return;
      }
      muda(nome, agora);
      return;
    }
    muda('senta', agora);
  };

  // Interações gentis (clique, carinho e acompanhamento de cursor)
  const acariciar = (agora) => {
    if (estado === 'ronrona') {
      fim = Math.max(fim, agora + 1400);
      fala('♥', 1500, 'amor');
      return;
    }
    vel = 0;
    y = 0;
    muda('ronrona', agora);
    if (idleTimerId) {
      clearTimeout(idleTimerId);
      idleTimerId = 0;
      agendarProximo(agora);
    }
    mostra('ronronaA');
  };

  hit.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const agora = performance.now();
    if (agora < suprimeClickAte) return;
    ultimaAtividadeUsuario = agora;
    if (!ligada || !telaAtiva || modalAberto()) return;

    if (calmo) {
      mostra('ronronaA');
      fala(sorteia(MIADOS_CARINHO), 1700, 'amor');
      window.clearTimeout(timerBalaoCalmo);
      timerBalaoCalmo = window.setTimeout(() => {
        if (calmo) {
          esconderBalao();
          mostra('sentaA');
        }
      }, 1700);
      return;
    }

    if (ESTADOS_EM_TRANSITO.has(estado)) return;
    if (agora - soltouCarinho < 650) return;

    if (estado === 'dorme') {
      esconderBalao();
      fala('♥', 1500, 'amor');
      muda('estica', agora);
      pararLoop();
      passo(agora);
      return;
    }
    if (estado === 'ronrona') {
      fim = Math.max(fim, agora + 1400);
      fala('prrr ♥', 1600, 'amor');
      return;
    }
    fala(sorteia(MIADOS_CARINHO), 1500, 'amor');
    muda(Math.random() < 0.55 ? 'ronrona' : 'pula', agora);
    pararLoop();
    passo(agora);
  });

  // Toque longo no celular = carinho
  let timerToque = 0;
  let segurando = false;
  let tx = 0;
  let ty = 0;
  const soltarDedo = () => {
    window.clearTimeout(timerToque);
    if (segurando) soltouCarinho = performance.now();
    segurando = false;
  };
  hit.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || calmo) return;
    soltarDedo();
    tx = e.clientX;
    ty = e.clientY;
    timerToque = window.setTimeout(() => {
      if (ESTADOS_EM_TRANSITO.has(estado)) return;
      segurando = true;
      acariciar(performance.now());
    }, 380);
  });
  hit.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' && Math.hypot(e.clientX - tx, e.clientY - ty) > 12) soltarDedo();
  });
  hit.addEventListener('pointerup', soltarDedo);
  hit.addEventListener('pointercancel', soltarDedo);

  // Arrastar a gata e soltar no alto: ela abre o paraquedas e desce devagar.
  let arrasto = null;
  let topoArr = 0;
  let vyc = 0;
  let x0c = 0;
  let caiY = 0;
  hit.addEventListener('pointerdown', (e) => {
    if (calmo || !ligada || !telaAtiva || modalAberto()) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (ESTADOS_EM_TRANSITO.has(estado) || estado === 'arrasta') return;
    arrasto = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ativo: false };
    try { hit.setPointerCapture(e.pointerId); } catch { /* sem captura */ }
  });
  hit.addEventListener('pointermove', (e) => {
    if (!arrasto || e.pointerId !== arrasto.id) return;
    if (!arrasto.ativo) {
      if (Math.hypot(e.clientX - arrasto.sx, e.clientY - arrasto.sy) < (e.pointerType === 'touch' ? 12 : 6)) return;
      arrasto.ativo = true;
      soltarDedo();
      try { hit.setPointerCapture(e.pointerId); } catch { /* sem captura */ }
      const agora = performance.now();
      pararLoop();
      sup = null;
      cacheSupRect = null;
      y = 0;
      esconderBalao();
      estado = 'arrasta';
      inicio = agora;
      fim = Infinity;
      para.some();
      mostra('pendurado');
    }
    x = e.clientX - largura() / 2;
    topoArr = e.clientY - altura() * 0.35;
    desenha(topoArr);
  });
  const fimArrasto = (e) => {
    if (!arrasto || e.pointerId !== arrasto.id) return;
    const a = arrasto;
    arrasto = null;
    if (!a.ativo) return;
    const agora = performance.now();
    suprimeClickAte = agora + 400;
    const [fa, fb] = faixaChao();
    x = clamp(x, fa, fb);
    caiY = clamp(topoArr, 2, Math.max(2, window.innerHeight - altura()));
    vyc = 0;
    x0c = x;
    estado = 'cai';
    inicio = agora;
    fim = Infinity;
    comPara = chaoDe(null) - caiY > 1.5 * altura();
    if (comPara) para.abre();
    antes = agora;
    pararLoop();
    passo(agora);
  };
  hit.addEventListener('pointerup', fimArrasto);
  hit.addEventListener('pointercancel', fimArrasto);

  // Movimento do cursor: olhar curioso, carinho suave e leve susto se vier rápido demais
  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      const agora = performance.now();
      ultimaAtividadeUsuario = agora;
      ponteiroAtivo = true;
      if (estado === 'arrasta' || estado === 'cai') return;

      if (!ligada || !telaAtiva || calmo || modalAberto()) {
        mx = e.clientX;
        my = e.clientY;
        mt = agora;
        return;
      }

      const voltou = agora - mt > 220;
      const dt = Math.max(8, agora - mt) / 1000;
      const mov = voltou ? 0 : Math.hypot(e.clientX - mx, e.clientY - my);
      rapidez = voltou ? 0 : rapidez * 0.6 + (mov / dt) * 0.4;
      mx = e.clientX;
      my = e.clientY;
      mt = agora;

      const r = raiz.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.6;
      const d = Math.hypot(mx - cx, my - cy);
      const aproxima = voltou || !Number.isFinite(dAnt) ? 0 : (dAnt - d) / dt;
      dAnt = d;

      // Quando sentada ou parada, vira a cabeça para olhar o cursor se estiver por perto
      if ((estado === 'senta' || estado === 'mia') && d < 320 && Math.abs(mx - cx) > 22) {
        olhaDireita = mx > cx;
      }

      if (ESTADOS_EM_TRANSITO.has(estado)) {
        carinho = 0;
        return;
      }

      const L = largura();
      const encostou =
        mx > r.left + r.width * 0.14 &&
        mx < r.right - r.width * 0.14 &&
        my > r.top + r.height * 0.18 &&
        my < r.bottom;

      if (encostou) {
        if (rapidez > 1400 && estado !== 'ourica') {
          olhaDireita = mx > cx;
          ameacaEm = agora;
          carinho = 0;
          muda('ourica', agora);
          return;
        }
        if (rapidez <= 850) {
          carinho += mov;
          if (estado === 'ronrona' || carinho > 0.75 * L) {
            acariciar(agora);
          }
        }
        return;
      }

      if (d > 1.5 * L) carinho = 0;
      if (estado !== 'ronrona' && estado !== 'ourica' && estado !== 'dorme' && d < 2.2 * L && aproxima > 1300 && rapidez > 1400) {
        olhaDireita = mx > cx;
        ameacaEm = agora;
        muda('ourica', agora);
      }
    },
    { passive: true }
  );

  window.addEventListener(
    'keydown',
    () => {
      ultimaAtividadeUsuario = performance.now();
    },
    { passive: true }
  );

  const ESTADOS_ESTATICOS = new Set(['senta', 'dorme', 'lambe', 'estica', 'mia', 'ronrona', 'ourica', 'patinha']);
  let timerResizeAlaska = 0;
  window.addEventListener(
    'resize',
    () => {
      if (!ligada || !telaAtiva) return;
      if (timerResizeAlaska) clearTimeout(timerResizeAlaska);
      timerResizeAlaska = setTimeout(() => {
        atualizarCacheViewport();
        if (calmo) {
          posicionarCalma();
          return;
        }
        if (sup && !aindaCabe(sup)) {
          sup = null;
          cacheSupRect = null;
        }
        const [a, b] = faixa(sup);
        x = clamp(x, a, b);
        if (sup && cacheSupRect) ox = x - cacheSupRect.left;
        ultimoPx = NaN;
        desenha(chaoDe(sup) - y);
      }, 120);
    },
    { passive: true }
  );

  const agendarProximo = (agora) => {
    if (!ligada || !telaAtiva || document.hidden || calmo) return;
    if (ESTADOS_ESTATICOS.has(estado)) {
      const espera = estado === 'dorme' ? Math.max(250, Math.min(2000, fim - agora)) : 160;
      idleTimerId = window.setTimeout(() => {
        idleTimerId = 0;
        passo(performance.now());
      }, espera);
    } else {
      rafId = window.requestAnimationFrame(passo);
    }
  };

  let antes = performance.now();

  const passo = (agora) => {
    rafId = 0;
    if (idleTimerId) {
      clearTimeout(idleTimerId);
      idleTimerId = 0;
    }
    if (!ligada || !telaAtiva || document.hidden || calmo) return;

    const dt = Math.min(64, Math.max(0, agora - antes)) / 1000;
    antes = agora;
    const t = agora - inicio;
    const u = unidade();

    if (estado === 'arrasta') return;
    if (estado === 'cai') {
      const chao = chaoDe(null);
      const [fa, fb] = faixaChao();
      if (comPara) {
        vyc = Math.min(150, vyc + 500 * dt);
        x = clamp(x0c + Math.sin((t / 1000) * 2.4) * 16, fa, fb);
      } else {
        vyc += gravidade() * dt;
      }
      caiY += vyc * dt;
      mostra(comPara ? 'pendurado' : 'desce');
      if (caiY >= chao) {
        caiY = chao;
        para.pousa();
        sup = null;
        y = 0;
        muda('aterra', agora);
        desenha(chao);
        agendarProximo(agora);
        return;
      }
      desenha(caiY);
      rafId = window.requestAnimationFrame(passo);
      return;
    }

    // Salto parabólico até a borda de um painel ou de volta ao chão
    if (estado === 'salta') {
      const T = duracao / 1000;
      const ts = Math.min(t / 1000, T);
      const k = ts / T;
      const tx = destinoRectLeft + dox;
      const ty = chaoDe(destino);
      const g = gravidade();
      const vy = (ty - sy - 0.5 * g * T * T) / T;
      vy0 = vy0 * 0.85 + vy * 0.15;
      const px = sx + (tx - sx) * k;
      const py = Math.max(topoSeguro(), sy + vy0 * ts + 0.5 * g * ts * ts);
      const vv = vy0 + g * ts;
      const lim = 40 * u;
      olhaDireita = tx > sx;
      mostra(t < 70 ? 'agachaA' : vv < -lim ? 'sobe' : vv > lim ? 'desce' : 'pula');
      x = px;
      if (k >= 1) {
        sup = destino;
        atualizarCacheSup();
        x = tx;
        ox = destino && cacheSupRect ? x - cacheSupRect.left : 0;
        muda('aterra', agora);
        desenha(chaoDe(sup));
      } else {
        desenha(py);
      }
      if (!balao.hidden && agora > balaoAte) esconderBalao();
      agendarProximo(agora);
      return;
    }

    // Se estava num painel que sumiu/encolheu (ex.: mobile rolando ou resize), desce suavemente pro chão
    if (sup) {
      if (!aindaCabe(sup)) {
        sup = null;
        cacheSupRect = null;
        const [a, b] = faixaChao();
        x = clamp(x, a, b);
        muda('aterra', agora);
      } else if (cacheSupRect) {
        const [a, b] = faixa(sup);
        x = clamp(cacheSupRect.left + ox, a, b);
      }
    } else {
      const [a, b] = faixaChao();
      if (x > b && estado !== 'anda') x = b;
      if (x < a && estado !== 'anda') x = a;
    }

    if (estado === 'mira') {
      mostra('andaB');
      if (agora >= fim) {
        estado = 'agacha';
        inicio = agora;
        fim = agora + rand(420, 820);
      }
    } else if (estado === 'agacha') {
      mostra(Math.floor(t / 95) % 2 ? 'agachaB' : 'agachaA');
      if (agora >= fim) {
        const card = alvoSalto;
        alvoSalto = null;
        const ok = alvoSaltoChao || (card && cabeNoCartao(card));
        if (ok) {
          salta(alvoSaltoChao ? null : card, agora);
          rafId = window.requestAnimationFrame(passo);
          return;
        }
        muda('senta', agora);
      }
    } else if (estado === 'aterra') {
      mostra('aterra');
      if (agora >= fim) {
        muda(Math.random() < 0.35 ? 'lambe' : 'senta', agora);
      }
    } else if (estado === 'anda') {
      const dist = Math.abs(alvo - x);
      const maxVel = (trote ? 28 : 10) * u;
      const quer = Math.min(maxVel, dist * 3 + 2 * u);
      vel += (quer - vel) * Math.min(1, dt * 5);
      const d1 = Math.min(vel * dt, dist);
      olhaDireita = alvo > x;
      x += Math.sign(alvo - x) * d1;
      passada += d1;
      mostra(['andaA', 'andaB', 'andaC', 'andaD'][Math.floor(passada / (1.7 * u)) % 4]);
      if (!trote && dist > 6 * u && Math.random() < dt * 0.22) {
        retoma = 'anda';
        estado = 'congela';
        inicio = agora;
        fim = agora + rand(700, 1800);
        vel = 0;
      } else if (dist < 0.6) {
        vel = 0;
        proximo(agora);
      }
    } else if (estado === 'persegue') {
      // Persegue o X do ponteiro mantendo distância respeitosa para nunca ficar embaixo do clique.
      const [a, b] = faixa(sup);
      const margem = largura() * 0.75;
      const querX = mx > x + largura() / 2 ? mx - largura() - margem * 0.4 : mx + margem * 0.4;
      const alvoPtr = clamp(querX, a, b);
      const dist = Math.abs(alvoPtr - x);
      if (t < 240) {
        olhaDireita = mx > x + largura() / 2;
        mostra(Math.floor(t / 90) % 2 ? 'agachaB' : 'agachaA');
      } else if (dist > 6) {
        const querVel = Math.min(44 * u, dist * 4.5 + 4 * u);
        vel += (querVel - vel) * Math.min(1, dt * 7);
        const d1 = Math.min(vel * dt, dist);
        olhaDireita = alvoPtr > x;
        x += Math.sign(alvoPtr - x) * d1;
        passada += d1;
        mostra(vel > 30 * u ? (Math.floor(t / 85) % 2 ? 'correB' : 'correA') : ['andaA', 'andaB', 'andaC', 'andaD'][Math.floor(passada / (1.6 * u)) % 4]);
      } else {
        vel = 0;
        olhaDireita = mx > x + largura() / 2;
        muda('patinha', agora);
      }
      if (agora >= fim) {
        vel = 0;
        muda('senta', agora);
      }
    } else if (estado === 'patinha') {
      mostra(Math.floor(t / 170) % 2 ? 'pataB' : 'pataA');
    } else if (estado === 'congela') {
      mostra(t > 280 && t < fim - inicio - 280 ? 'olhaTras' : 'andaB');
      if (agora >= fim) {
        estado = retoma || 'senta';
        inicio = agora;
        fim = estado === 'anda' ? Infinity : agora + rand(1500, 3000);
      }
    } else if (estado === 'zoom') {
      const [a, b] = faixaChao();
      const dist = Math.abs(alvo - x);
      vel += (84 * u - vel) * Math.min(1, dt * 8);
      olhaDireita = alvo > x;
      x += Math.sign(alvo - x) * Math.min(vel * dt, dist);
      mostra(Math.floor(t / 75) % 2 ? 'correB' : 'correA');
      if (dist < 1.5) {
        vel = 0;
        if (--voltas > 0) {
          alvo = x < (a + b) / 2 ? Math.min(b, x + rand(200, 420)) : Math.max(a, x - rand(200, 420));
          inicio = agora;
        } else {
          muda('aterra', agora);
          fim = agora + 240;
        }
      }
    } else if (estado === 'senta') {
      if (agora > piscaEm + 140) piscaEm = agora + rand(2600, 6200);
      mostra(agora > piscaEm ? 'pisca' : Math.floor(t / 700) % 2 ? 'sentaB' : 'sentaA');
    } else if (estado === 'lambe') {
      const ciclo = t % 1800;
      mostra(ciclo < 1080 ? (Math.floor(ciclo / 180) % 2 ? 'lambeB' : 'lambeA') : 'sentaA');
    } else if (estado === 'estica') {
      mostra(t < 1300 ? 'estica' : 'agachaA');
    } else if (estado === 'mia') {
      mostra(t < 900 ? 'mia' : 'sentaA');
    } else if (estado === 'pula') {
      const k = Math.min(1, t / 600);
      y = k < 0.12 ? 0 : 4 * 8.5 * u * ((k - 0.12) / 0.88) * (1 - (k - 0.12) / 0.88);
      mostra(k < 0.12 ? 'agachaA' : k < 0.5 ? 'sobe' : k < 0.88 ? 'desce' : 'aterra');
      if (k >= 1) y = 0;
    } else if (estado === 'dorme') {
      mostra('dorme');
    } else if (estado === 'ronrona') {
      mostra(Math.floor(t / 580) % 2 ? 'ronronaB' : 'ronronaA');
      if (agora >= fim) {
        esconderBalao();
        muda('senta', agora);
      }
    } else if (estado === 'ourica') {
      mostra('ourica');
      if (agora - ameacaEm > 1300) {
        muda('senta', agora);
      }
    }

    if (sup && cacheSupRect) ox = x - cacheSupRect.left;
    if (agora >= fim) {
      y = 0;
      if (estado === 'dorme') {
        esconderBalao();
        muda('estica', agora);
      } else {
        proximo(agora);
      }
    }

    if (!balao.hidden && agora > balaoAte) esconderBalao();
    desenha(chaoDe(sup) - y);
    agendarProximo(agora);
  };

  const pararLoop = () => {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (idleTimerId) {
      clearTimeout(idleTimerId);
      idleTimerId = 0;
    }
  };

  const posicionarCalma = () => {
    sup = null;
    y = 0;
    const [, maxX] = faixaChao();
    x = Math.max(16, Math.min(maxX, window.innerWidth - largura() - 120));
    olhaDireita = false;
    mostra('sentaA');
    ultimoPx = NaN;
    desenha(chaoDe(null));
  };

  const iniciarLoop = () => {
    pararLoop();
    if (!ligada || !telaAtiva) {
      raiz.hidden = true;
      esconderBalao();
      return;
    }
    raiz.hidden = false;
    atualizarCacheViewport();
    if (calmo) {
      posicionarCalma();
      return;
    }
    garantirQuadros();
    if (document.hidden) return;
    antes = performance.now();
    ultimoPx = NaN;
    desenha(chaoDe(sup) - y);
    agendarProximo(antes);
  };

  const atualizarBotao = () => {
    if (!btnToggle) return;
    btnToggle.setAttribute('aria-pressed', ligada ? 'true' : 'false');
    btnToggle.title = ligada ? 'Esconder a Alaska' : 'Mostrar a Alaska';
  };

  if (btnToggle) {
    atualizarBotao();
    btnToggle.addEventListener('click', () => {
      ligada = !ligada;
      gravarPreferenciaLigada(ligada);
      atualizarBotao();
      if (ligada) {
        const agora = performance.now();
        sup = null;
        y = 0;
        const [a, b] = faixaChao();
        x = clamp(rand(a + 40, Math.max(a + 40, b - 40)), a, b);
        muda('senta', agora);
        iniciarLoop();
      } else {
        pararLoop();
        esconderBalao();
        raiz.hidden = true;
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      ocultaEm = performance.now();
      pararLoop();
    } else if (ligada && telaAtiva && !calmo) {
      const agora = performance.now();
      // Se a aba ficou parada oculta por mais de 20s, a Alaska já está tirando um cochilo ao voltar.
      if (ocultaEm && agora - ocultaEm > 20000) {
        y = 0;
        vel = 0;
        muda('dorme', agora);
      }
      ocultaEm = 0;
      iniciarLoop();
    }
  });

  if (typeof mediaCalmo.addEventListener === 'function') {
    mediaCalmo.addEventListener('change', (ev) => {
      calmo = ev.matches;
      pararLoop();
      iniciarLoop();
    });
  }

  // Posição inicial discreta na borda inferior
  const [aIni, bIni] = faixaChao();
  x = clamp(rand(aIni + 40, Math.max(aIni + 40, bIni - 40)), aIni, bIni);
  const agoraIni = performance.now();
  piscaEm = agoraIni + rand(2500, 5500);
  muda('senta', agoraIni);

  return {
    definirTelaAtiva(ativa) {
      telaAtiva = Boolean(ativa);
      atualizarBotao();
      if (telaAtiva && ligada) {
        const agora = performance.now();
        ultimaAtividadeUsuario = agora;
        if (!calmo) {
          sup = null;
          y = 0;
          const [a, b] = faixaChao();
          x = clamp(x, a, b);
          muda('senta', agora);
        }
        iniciarLoop();
      } else {
        pararLoop();
        esconderBalao();
        raiz.hidden = true;
      }
    },
    estaLigada: () => ligada,
  };
}
