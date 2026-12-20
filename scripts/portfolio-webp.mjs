import sharp from 'sharp';
import { readdirSync, statSync } from 'node:fs';
const dir = process.argv[2];
let antes = 0, depois = 0;
for (const f of readdirSync(dir)) {
  if (!f.endsWith('.jpg')) continue;
  const base = f.slice(0, -4), src = `${dir}/${f}`;
  antes += statSync(src).size;
  await sharp(src).webp({ quality: 78 }).toFile(`${dir}/${base}.webp`);
  await sharp(src).resize({ width: 600 }).webp({ quality: 78 }).toFile(`${dir}/${base}-600.webp`);
  depois += statSync(`${dir}/${base}.webp`).size;
}
console.log('jpg', antes, 'webp1200', depois);
