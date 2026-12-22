# Fontes do Vice Hub — o que já foi "sugado" e onde buscar mais

Registro vivo. Antes de raspar algo, olhe aqui: se a fonte já está, use o que já temos.
Ao usar uma fonte nova, acrescente uma linha. Datas em dd/mm/aaaa. Uso pessoal, sem fins comerciais.

Legenda de status: **USADO** (está no app), **AVALIADO** (olhado, pouco ou nada aproveitado), **BLOQUEADO** (não deu acesso), **PISTA** (ainda não olhado).

## Usadas no app

| Fonte | O que pegamos | Como (endpoint / caminho) | Licença / termos | Quando | Status |
|---|---|---|---|---|---|
| gtadb.org (rolux/gtadb.org) | Tiles do mapa "day" z0–z6 (2 px/m), rótulos de bairro a partir dos landmarks | `git clone https://github.com/rolux/gtadb.org` → `maps/tiles/6/day/`, `map/data/6/landmarks.json` | Código MIT; dados e tiles CC BY 4.0 (arte derivada da Rockstar) | 18/12/2026 | USADO |
| Open GTA 6 Map (fbritoferreira/gta6) | 9.305 locais, 51 categorias, tradução pt-BR, 849 pontos de veículo; fotos carregadas em tempo real | `git clone --filter=blob:none --sparse https://github.com/fbritoferreira/gta6` → `public/data/locations.json`, `categories.json`, `l10n-pt-BR.json`; fotos em `https://gta6.fbritoferreira.com/screenshots/` | CC BY 4.0 (uso comercial permitido) | 18/12/2026 | USADO |
| GTA Town — dados de veículos | 560 veículos: classe, marca, stats 0–10, lugares, tração, carro real, resumo | `https://gtatown.com/creators/data/vehicles.json` (também `.csv`) | "Data: GTA Town" com link para o `url` de cada registro; proibido re-hospedar os arquivos como dataset | 18/12/2026 | USADO |
| GTA Town — páginas de veículo | Foto (588 px), registro em $, como conseguir, até 8 vagas por modelo (coordenadas) | `https://gtatown.com/garage/vehicles/<slug>` (cache em `tools/gt_fetch_pages.sh`, 0,4 s entre pedidos); foto `/img/pc/vehicles/<slug>-588.webp`; vagas no JSON `"embed":{..."pins":[...]}` | Idem; imagens © Rockstar | 18/12/2026 | USADO |
| GTA Town — tiles "detailed-v2" | Mapa nítido no zoom alto (nosso z6,5–9), carregado direto do servidor deles | `https://maptiles.gtatown.com/detailed-v2/{z}/{y}/{x}.webp`, 512 px, z deles = nosso z + 1, vai até z9 (z10 dá 404) | Redesenho da arte do gtadb (CC BY 4.0); não baixamos em massa | 18/12/2026 | USADO |
| GTAVIMap (jeanropke), via cópia suntoryl2/gtavimap-pwa | 132 itens novos (eventos, aviões/helicópteros raros, drones, pontes, saltos) | `git clone https://github.com/suntoryl2/gtavimap-pwa` → `data/gtavi/native-*.json` (coordenadas de jogo: px=(x+16384)/32, py=(16384−y)/32); resultado em `tools/dados/gtavimap_novos.json` | "Pode reusar os dados, sujeito aos direitos dos donos do jogo" (repositório original não é público) | 18/12/2026 | USADO |
| Planilha do Drive "GTA 6 Vehicles Stats - Bisons Caracaras and Owned Fleet" | Stats de estoque, estimativas com tuning e notas de 20 veículos | Google Drive, id `1jAAABF_VwUqS3DKCfZ30L2PjLY6x3RvRN2PfcnyrUjU` | Do Mauricio | 18/12/2026 | USADO |
| Guias da comunidade para a aba Guia (GameRant, games.gg, KeenGamer, gameriv, Beebom, GTABase, GTA BOOM, GameLeap, VGC, MagicGameWorld, MP1st) | Códigos, o que fecha por capítulo, garagens, dinheiro, segredos, 100%, atualizações | Lidos em 22/12/2026; resultado em `public/sunset06/data/guia.json`. Códigos cruzados em duas fontes ou mais; o resto fica em "Em dúvida" | Só fatos, texto próprio | 22/12/2026 | USADO |

## Avaliadas ou bloqueadas

| Fonte | O que tem | Resultado | Quando |
|---|---|---|---|
| gtadb — camadas "satellite,1" (até z7) e "gtadb,1" (mapa v2) | Satélite e mapa v2, melhores que o "day" | **BLOQUEADO**: `https://maps.gtadb.org/tiles/6/<camada>/<z>/<z>,<y>,<x>.jpg` responde 403 para acesso fora do site deles. Não estão no repositório do GitHub. Caminho: pedir ao autor (issue em rolux/gtadb.org) | 18/12/2026 |
| gtadb — camadas antigas no repositório (`maps/tiles/5/satellite`, `hybrid`, `terrain`, `roadmap`, `radar`; `6/yanis,15`, `yanis,18`, `dupzor,51`) | Mapas de fã de antes do lançamento | AVALIADO: só até z5 ou desenhos antigos, piores que o "day" | 18/12/2026 |
| GTAVIMap — `road-graph` e `road-shapes` | Malha viária em vetor (59 mil nós, sem nome nem classe de via) | AVALIADO: bate com as ruas do Open GTA 6 Map (0,1–0,3 px); só serviria para rota/GPS | 18/12/2026 |
| GTAVIMap — `vehicle-spawns` | ~10 mil pontos de spawn sem nome de modelo | AVALIADO: não usado (poluiria o mapa) | 18/12/2026 |
| GTA Town — `collectibles.json`, `locations.json` | 5.429 colecionáveis e 3.860 lugares | AVALIADO: são compilados de gtadb, Open GTA 6 Map, mapheist e vice-city.app, que já temos ou que não licenciam. `locations.json` serviu para calibrar as coordenadas do GTA Town (ver abaixo) | 18/12/2026 |
| GTA6Help (clientswebynite-blip/gta6-leonida-data) | 10.254 lugares, lojas de roupa, armas, 68 Standouts | AVALIADO: quase tudo vem de GTAVIMap/gtadb; lojas de roupa (84) e armas (185) são PISTA para versões futuras. CC BY 4.0 | 18/12/2026 |
| peyton78hockey-rgb/gta6-vehicles-master | 25 veículos com stats | AVALIADO: coberto pelo GTA Town | 18/12/2026 |
| ozqari/VI-Vehicles | Índice de bases de veículos (GTA Town, GTADB, GTABase…) | AVALIADO: foi o que apontou o GTA Town | 18/12/2026 |
| therym1br/gta6-vehicle-research | Peças, pinturas e spawns de 146 modelos (MIT) | PISTA: pinturas e peças, se um dia houver tuning | 18/12/2026 |
| cherryyan1987/gta6cars (gta6cars.pro) | 578 veículos, rastreador, 515 spawns | PISTA: só README no repositório; o site não foi testado | 18/12/2026 |
| GTABase | 599 veículos | Não usar: proíbe copiar/raspar | 18/12/2026 |
| vicehub6.vercel.app (original), vetorsolutions.dev.br/gta6/ | — | Não usar como base (regra do projeto) | 18/12/2026 |

## Coordenadas (para não recalcular)

- Nosso sistema: pixels do zoom 0 do gtadb, mundo de 1024 × 1024, y para baixo.
- gtadb / GTAVIMap (jogo, metros): `px = (x + 16384) / 32`, `py = (16384 − y) / 32`.
- GTA Town (`map_x`, `map_y` e pins das páginas): afim ajustada em 259 lugares, erro mediano de 0,3 px:
  `px = 0.0156474*mx − 0.0000018*my − 0.394`, `py = −0.0000157*mx + 0.0156448*my − 0.061` (≈ dividir por 64).
- Tiles do GTA Town: mesma grade que a nossa, com 512 px; z deles = nosso z + 1.

## Bloqueios de rede deste ambiente (Claude Code na nuvem)

Liberados no ambiente Default: `gtatown.com`, `maps.gtadb.org`, `maptiles.gtatown.com`.
Sem acesso daqui: `gta6.fbritoferreira.com`, `vicehub6.vercel.app`, `vetorsolutions.dev.br`. O GitHub funciona por `git clone`.
