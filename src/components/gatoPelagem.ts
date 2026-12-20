// Pelagens do gato da Vetor. Os quadros são desenhados uma vez só, em preto (K corpo, D pernas do
// lado de lá ou olho fechado, Y olhos, L bigode, W dentes); aqui cada pixel ganha a cor da pelagem
// sorteada, pela posição dele em relação aos olhos, às patas e ao rabo. Assim nenhum quadro é redesenhado.

export const CORES_GATO = { K: '#141414', D: '#4A4A4A', Y: '#F4D35E', L: '#A8A8A8', W: '#FFFFFF' } as const;

export const PELAGENS = ['preto', 'laranja', 'alaska', 'frajola', 'siames'] as const;
export type Pelagem = (typeof PELAGENS)[number];

// Contorno de 1 pixel em volta do gato: branco no gato escuro, escuro no gato claro.
export const CONTORNO: Record<Pelagem, string> = {
  preto: '#FFFFFF',
  laranja: '#FFFFFF',
  alaska: '#4A4A4A',
  frajola: '#8C8C8C',
  siames: '#4A4A4A',
};

const escurece = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (s: number) => Math.round(((n >> s) & 255) * (1 - k)).toString(16).padStart(2, '0');
  return `#${c(16)}${c(8)}${c(0)}`;
};

type Ponto = { x: number; y: number };

// Onde estão os olhos: Y aberto, ou o "DDKDD" do olho fechado.
const achaOlhos = (rows: string[]): Ponto[] => {
  const abertos: Ponto[] = [];
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === 'Y') abertos.push({ x, y }); }));
  if (abertos.length) return abertos;
  for (let y = 0; y < rows.length; y++) {
    const i = rows[y].indexOf('DDKDD');
    if (i >= 0) return [i, i + 1, i + 3, i + 4].map((x) => ({ x, y }));
  }
  return [];
};

/** Devolve a cor de cada pixel do quadro (null onde é vazio). */
export function pinta(rows: string[], pel: Pelagem): (string | null)[][] {
  const vazio = (c: string | undefined) => !c || c === '.' || c === 'L';
  const olhos = achaOlhos(rows);
  const temOlho = olhos.length > 0;
  const ey = temOlho ? Math.min(...olhos.map((o) => o.y)) : -99;
  const exMin = temOlho ? Math.min(...olhos.map((o) => o.x)) : -99;
  const exMax = temOlho ? Math.max(...olhos.map((o) => o.x)) : -99;
  const ecx = (exMin + exMax) / 2;
  const ehOlho = (x: number, y: number) => olhos.some((o) => o.x === x && o.y === y);

  // Largura do trecho cheio da linha em que o pixel está: pata e rabo são estreitos.
  const largura = (x: number, y: number) => {
    const r = rows[y];
    let a = x, b = x;
    while (!vazio(r[a - 1])) a--;
    while (!vazio(r[b + 1])) b++;
    return b - a + 1;
  };
  // Quantos pixels cheios há logo acima, na mesma coluna: o dorso é o que está perto do topo.
  const fundo = (x: number, y: number) => {
    let n = 0;
    while (y - n - 1 >= 0 && !vazio(rows[y - n - 1][x])) n++;
    return n;
  };

  const p = {
    perna: (x: number, y: number) => y >= 15 && largura(x, y) <= 4,
    pata: (x: number, y: number) => y >= 17 && largura(x, y) <= 4,
    cabecaAlta: (x: number, y: number) => temOlho && y < ey && x >= exMin - 2 && x <= exMax + 2,
    mascara: (x: number, y: number) => temOlho && y >= ey - 1 && y <= ey + 2 && x >= exMin - 1 && x <= exMax + 1,
    bochecha: (x: number, y: number) => temOlho && y >= ey - 1 && y <= ey + 2 && (x === exMin - 2 || x === exMax + 2),
    orelha: (x: number, y: number) => temOlho && y <= ey - 4 && x >= exMin - 2 && x <= exMax + 2,
    focinho: (x: number, y: number) => temOlho && y === ey + 1 && x > exMin && x < exMax,
    peito: (x: number, y: number) => temOlho && y >= ey + 2 && y <= ey + 5 && x >= exMin && x <= exMax,
    // Rabo: trecho estreito longe da cabeça, ou o que fica bem atrás e no alto (rabo erguido ou eriçado).
    rabo: (x: number, y: number) => temOlho && !(y >= 15 && largura(x, y) <= 4)
      && ((Math.abs(x - ecx) > 13 && largura(x, y) <= 4) || (x - ecx > 17 && y <= ey)),
  };
  const listra = (x: number, y: number, passo: number) => (x + Math.floor(y / 2)) % passo === 0;

  const corDoPelo = (x: number, y: number): string => {
    switch (pel) {
      case 'laranja': {
        // Tigrado laranja, queixo e peito creme.
        if (p.focinho(x, y) || p.peito(x, y)) return '#F6D9AA';
        if (p.perna(x, y)) return y % 2 ? '#E8923A' : '#B8621F';
        return listra(x, y, 4) ? '#B8621F' : '#E8923A';
      }
      case 'alaska': {
        // Branca com tigrado cinza no dorso, no alto da cabeça e no rabo; focinho, peito e patas brancos.
        const cinza = (a: number, b: number) => (listra(a, b, 3) ? '#6F6F6F' : '#B4B4B4');
        if (p.rabo(x, y)) return y % 2 ? '#B4B4B4' : '#6F6F6F';
        if (p.cabecaAlta(x, y) && !p.mascara(x, y)) return cinza(x, y);
        if (p.bochecha(x, y)) return '#B4B4B4';
        if (p.mascara(x, y)) return x < exMin || x > exMax ? '#B4B4B4' : '#FFFFFF';
        if (p.perna(x, y) || p.peito(x, y) || p.focinho(x, y)) return '#FFFFFF';
        return fundo(x, y) < 3 ? cinza(x, y) : '#FFFFFF';
      }
      case 'frajola': {
        // Preto e branco: focinho, peito e patas brancos.
        if (p.focinho(x, y) || p.peito(x, y) || p.pata(x, y)) return '#FFFFFF';
        return '#141414';
      }
      case 'siames': {
        // Corpo creme, pontas marrom escuro: máscara, orelhas, pernas e rabo.
        if (p.mascara(x, y) || p.orelha(x, y) || p.perna(x, y) || p.rabo(x, y)) return '#4B3326';
        if (p.cabecaAlta(x, y) || p.bochecha(x, y)) return '#A07E62';
        return fundo(x, y) < 2 ? '#E3CFA9' : '#F0E3C8';
      }
      default:
        return CORES_GATO.K;
    }
  };

  const olhoAberto: Record<Pelagem, string> = {
    preto: CORES_GATO.Y, laranja: '#D8D24A', alaska: '#5AA9F0', frajola: '#C8D84B', siames: '#4FA3E8',
  };
  const olhoFechado: Record<Pelagem, string> = {
    preto: CORES_GATO.D, laranja: '#7A3E14', alaska: '#5A5A5A', frajola: '#4A4A4A', siames: '#2A1A12',
  };

  return rows.map((r, y) => [...r].map((c, x) => {
    if (c === '.') return null;
    if (pel === 'preto') return (CORES_GATO as Record<string, string>)[c] ?? null;
    if (c === 'Y') return olhoAberto[pel];
    if (c === 'L') return CORES_GATO.L;
    if (c === 'W') return CORES_GATO.W;
    if (c === 'D') return ehOlho(x, y) ? olhoFechado[pel] : escurece(corDoPelo(x, y), 0.25);
    return corDoPelo(x, y);
  }));
}

/** Monta os caminhos SVG do gato agrupando pixels por cor (mínimo de nós DOM). */
export function svgPintado(rows: string[], pel: Pelagem): string {
  const porCor = new Map<string, string[]>();
  pinta(rows, pel).forEach((linha, y) => {
    let x = 0;
    while (x < linha.length) {
      const cor = linha[x];
      if (!cor) { x++; continue; }
      let w = 1;
      while (linha[x + w] === cor) w++;
      const seg = `M${x} ${y}h${w}v1h-${w}z`;
      const lista = porCor.get(cor);
      if (lista) lista.push(seg);
      else porCor.set(cor, [seg]);
      x += w;
    }
  });
  let s = '';
  for (const [fill, segs] of porCor) {
    s += `<path d="${segs.join('')}" fill="${fill}"/>`;
  }
  return s;
}
