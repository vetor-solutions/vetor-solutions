/** Imagens do portfólio: o JPG original fica guardado; o site serve WebP em dois tamanhos
 *  (gerados por scripts/portfolio-webp.mjs). Outras imagens passam como estão. */
export function portfolioImg(src: string | undefined) {
  if (!src || !/^\/portfolio\/[^/]+\.jpg$/.test(src)) return { src, srcset: undefined };
  const base = src.slice(0, -4);
  return { src: `${base}.webp`, srcset: `${base}-600.webp 600w, ${base}.webp 1200w` };
}
