import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lerConteudo, avisos } from './lib/conteudo.mjs';
import { montarMapa } from './lib/mapa.mjs';
import { Midia } from './lib/midia.mjs';
import {
  paginaInicial, paginaEquipe, paginaProjeto, paginaNoticia,
  paginaNoticias, paginaTrabalhos, paginaSobre, pagina404, favicon,
} from './lib/templates.mjs';
import { escrever, garantirPasta, existe, dataISO } from './lib/util.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTEUDO = path.join(RAIZ, 'conteudo');
const SAIDA = path.join(RAIZ, '_site');
const CACHE = path.join(RAIZ, '.cache');

export async function construir({ rascunho = false, silencioso = false } = {}) {
  const inicio = Date.now();
  const log = (...a) => { if (!silencioso) console.log(...a); };

  if (!existe(CONTEUDO)) {
    throw new Error(`Pasta "conteudo/" nao encontrada em ${RAIZ}`);
  }

  // Limpa apenas o HTML; a midia fica para o cache reaproveitar.
  if (existe(SAIDA)) {
    for (const entrada of fs.readdirSync(SAIDA)) {
      if (entrada === 'midia') continue;
      fs.rmSync(path.join(SAIDA, entrada), { recursive: true, force: true });
    }
  }
  garantirPasta(SAIDA);

  const dados = lerConteudo(CONTEUDO);
  const midia = new Midia({ saida: SAIDA, cacheDir: CACHE });

  const urlBase = (process.env.URL_BASE ?? dados.site.urlBase ?? '').replace(/\/+$/, '');
  const urlAbsoluta = (process.env.URL_SITE || dados.site.urlSite || '').replace(/\/+$/, '');

  // ---- imagens -----------------------------------------------------------
  dados.site.logoPronta = await midia.preparar(dados.site.logo, 'logo');
  dados.site.capaPronta = await midia.preparar(dados.site.capa, 'capa');
  dados.site.patrocinadoresProntos = await prepararApoio(midia, dados.site.patrocinadores);
  for (const m of dados.site.coordenacao) m.fotoPronta = await midia.preparar(m.foto, 'retrato');
  for (const p of dados.site.publicacoes) {
    p.arquivoUrl = p.arquivo ? midia.copiarArquivo(p.arquivo.caminho, p.titulo) : null;
  }

  for (const eq of dados.equipes) {
    eq.logoPronta = await midia.preparar(eq.logo, 'logo');
    eq.capaPronta = await midia.preparar(eq.capa, 'capa');
    for (const album of eq.galeria) album.prontas = await midia.prepararLista(album.imagens, 'foto');
    eq.galeriaPronta = eq.galeria.filter((album) => album.prontas.length);
    eq.patrocinadoresProntos = await prepararApoio(midia, eq.patrocinadores);
    for (const m of eq.supervisao) m.fotoPronta = await midia.preparar(m.foto, 'retrato');
    for (const p of eq.projetos) p.imagensProntas = await midia.prepararLista(p.imagens, 'foto');
    for (const n of eq.noticias) n.imagensProntas = await midia.prepararLista(n.imagens, 'foto');
    for (const temporada of eq.registros) {
      for (const item of temporada.itens) item.imagensProntas = await midia.prepararLista(item.imagens, 'foto');
    }
    for (const caderno of eq.cadernos) {
      caderno.capaPronta = await midia.preparar(caderno.capa, 'foto');
      caderno.arquivoUrl = caderno.arquivo ? midia.copiarArquivo(caderno.arquivo.caminho, caderno.nome) : null;
    }
    for (const p of eq.publicacoes) {
      p.arquivoUrl = p.arquivo ? midia.copiarArquivo(p.arquivo.caminho, p.titulo) : null;
    }
  }
  midia.salvarCache();

  const ctx = {
    site: dados.site,
    equipes: dados.equipes,
    noticias: dados.noticias,
    mapa: montarMapa(dados),
    urlBase,
    urlAbsoluta,
    rascunho,
    // Caminhos relativos: o site passa a funcionar em qualquer pasta,
    // inclusive aberto direto do disco, sem servidor.
    relativo: process.env.URL_RELATIVA === '1',
    rotaAtual: '/',
  };

  // ---- páginas -----------------------------------------------------------
  const paginas = [];
  // A rota precisa estar definida ANTES de montar a página: no modo relativo,
  // é dela que sai a quantidade de "../" em cada link.
  const registrar = (rota, montar) => {
    ctx.rotaAtual = rota;
    const html = montar();
    const destino = rota === '/' ? 'index.html' : path.join(rota.replace(/^\/|\/$/g, ''), 'index.html');
    escrever(path.join(SAIDA, destino), html);
    paginas.push(rota);
  };

  registrar('/', () => paginaInicial(ctx));
  registrar('/noticias/', () => paginaNoticias(ctx));
  registrar('/trabalhos/', () => paginaTrabalhos(ctx));
  registrar('/sobre/', () => paginaSobre(ctx));

  for (const eq of dados.equipes) {
    registrar(eq.url, () => paginaEquipe(ctx, eq));
    for (const p of eq.projetos) registrar(p.url, () => paginaProjeto(ctx, eq, p));
    for (const n of eq.noticias) registrar(n.url, () => paginaNoticia(ctx, eq, n));
  }

  ctx.rotaAtual = '/';
  escrever(path.join(SAIDA, '404.html'), pagina404(ctx));

  // ---- estáticos ---------------------------------------------------------
  copiarAssets();
  copiarFontes();
  escrever(path.join(SAIDA, 'favicon.svg'), favicon(dados.site.cor));
  escrever(path.join(SAIDA, '.nojekyll'), '');
  escrever(path.join(SAIDA, 'robots.txt'), montarRobots(urlAbsoluta, urlBase));
  if (urlAbsoluta) escrever(path.join(SAIDA, 'sitemap.xml'), montarSitemap(paginas, urlAbsoluta, urlBase));

  // ---- resumo ------------------------------------------------------------
  const segundos = ((Date.now() - inicio) / 1000).toFixed(1);
  log(`\n  ${dados.equipes.length} equipes · ${paginas.length} páginas · ${dados.noticias.length} notícias`);
  log(`  imagens: ${midia.processadas} geradas, ${midia.reaproveitadas} do cache`);
  log(`  pronto em ${segundos}s → _site/`);

  if (avisos.length) {
    log(`\n  ${avisos.length} ${avisos.length === 1 ? 'aviso' : 'avisos'} (o site funciona assim mesmo):`);
    for (const a of avisos.slice(0, 20)) {
      log(`    · ${path.relative(RAIZ, a.arquivo)}\n      ${a.mensagem}`);
    }
    if (avisos.length > 20) log(`    … e mais ${avisos.length - 20}. Rode "npm run check" para ver todos.`);
  }
  log('');

  return { paginas, avisos: [...avisos], equipes: dados.equipes.length };
}

async function prepararApoio(midia, lista) {
  const saida = [];
  for (const p of lista ?? []) {
    saida.push({ ...p, logoPronta: await midia.preparar(p.logo, 'logo') });
  }
  return saida;
}

function copiarAssets() {
  const origem = path.join(RAIZ, 'assets');
  if (!existe(origem)) return;
  fs.cpSync(origem, path.join(SAIDA, 'assets'), { recursive: true });
}

/** Copia os .woff2 da Archivo para dentro do site e gera o @font-face local. */
function copiarFontes() {
  const pacote = path.join(RAIZ, 'node_modules', '@fontsource-variable', 'archivo', 'files');
  const destino = path.join(SAIDA, 'assets', 'fontes');
  garantirPasta(destino);

  const subconjuntos = [
    { arquivo: 'archivo-latin-standard-normal.woff2', estilo: 'normal', faixa: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' },
    { arquivo: 'archivo-latin-ext-standard-normal.woff2', estilo: 'normal', faixa: 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF' },
    { arquivo: 'archivo-latin-standard-italic.woff2', estilo: 'italic', faixa: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD' },
  ];

  const regras = [];
  for (const sub of subconjuntos) {
    const de = path.join(pacote, sub.arquivo);
    if (!existe(de)) continue;
    fs.copyFileSync(de, path.join(destino, sub.arquivo));
    regras.push(`@font-face {
  font-family: "Archivo Variable";
  font-style: ${sub.estilo};
  font-weight: 100 900;
  font-stretch: 62% 125%;
  font-display: swap;
  src: url("./${sub.arquivo}") format("woff2-variations");
  unicode-range: ${sub.faixa};
}`);
  }

  if (!regras.length) {
    regras.push('/* Fontes nao encontradas: rode "npm install". O site usa a fonte do sistema. */');
  }
  escrever(path.join(destino, 'archivo.css'), regras.join('\n\n') + '\n');
}

function montarRobots(urlAbsoluta, urlBase) {
  const linhas = ['User-agent: *', 'Allow: /'];
  if (urlAbsoluta) linhas.push(`Sitemap: ${urlAbsoluta}${urlBase}/sitemap.xml`);
  return linhas.join('\n') + '\n';
}

function montarSitemap(rotas, urlAbsoluta, urlBase) {
  const hoje = dataISO(new Date());
  const itens = rotas
    .map((r) => `  <url><loc>${urlAbsoluta}${urlBase}${r}</loc><lastmod>${hoje}</lastmod></url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${itens}\n</urlset>\n`;
}

// Execução direta: npm run build
if (import.meta.url === `file://${process.argv[1]}`) {
  construir({ rascunho: process.argv.includes('--rascunho') }).catch((erro) => {
    console.error(`\n  Erro: ${erro.message}\n`);
    process.exitCode = 1;
  });
}

export { RAIZ, CONTEUDO, SAIDA };
