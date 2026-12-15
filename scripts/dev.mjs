import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { construir, RAIZ, CONTEUDO, SAIDA } from './build.mjs';

const PORTA = Number(process.env.PORTA || 4321);

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

let versao = Date.now();
let reconstruindo = false;
let pendente = false;

const RECARGA = `
<script>
(() => {
  let atual = null;
  setInterval(async () => {
    try {
      const r = await fetch('/__versao', { cache: 'no-store' });
      const v = await r.text();
      if (atual === null) atual = v;
      else if (v !== atual) location.reload();
    } catch {}
  }, 700);
})();
</script>`;

async function reconstruir(motivo) {
  if (reconstruindo) { pendente = true; return; }
  reconstruindo = true;
  try {
    if (motivo) console.log(`\n  alterado: ${motivo}`);
    await construir({ rascunho: true, silencioso: false });
    versao = Date.now();
  } catch (erro) {
    console.error(`\n  Erro: ${erro.message}\n`);
  } finally {
    reconstruindo = false;
    if (pendente) { pendente = false; reconstruir(); }
  }
}

function servir(req, res) {
  const url = decodeURIComponent(req.url.split('?')[0]);

  if (url === '/__versao') {
    res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' });
    return res.end(String(versao));
  }

  let alvo = path.join(SAIDA, url);
  if (!alvo.startsWith(SAIDA)) { res.writeHead(403); return res.end('403'); }

  try {
    if (fs.existsSync(alvo) && fs.statSync(alvo).isDirectory()) alvo = path.join(alvo, 'index.html');
    if (!fs.existsSync(alvo)) {
      const erro = path.join(SAIDA, '404.html');
      if (fs.existsSync(erro)) {
        res.writeHead(404, { 'content-type': TIPOS['.html'] });
        return res.end(fs.readFileSync(erro, 'utf8').replace('</body>', RECARGA + '</body>'));
      }
      res.writeHead(404); return res.end('404');
    }

    const ext = path.extname(alvo).toLowerCase();
    const tipo = TIPOS[ext] || 'application/octet-stream';

    if (ext === '.html') {
      const html = fs.readFileSync(alvo, 'utf8').replace('</body>', RECARGA + '</body>');
      res.writeHead(200, { 'content-type': tipo, 'cache-control': 'no-store' });
      return res.end(html);
    }

    res.writeHead(200, { 'content-type': tipo, 'cache-control': 'no-store' });
    fs.createReadStream(alvo).pipe(res);
  } catch (erro) {
    res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    res.end(String(erro.message));
  }
}

await reconstruir();

let agendado = null;
for (const alvo of [CONTEUDO, path.join(RAIZ, 'assets'), path.join(RAIZ, 'scripts')]) {
  if (!fs.existsSync(alvo)) continue;
  fs.watch(alvo, { recursive: true }, (_evento, arquivo) => {
    clearTimeout(agendado);
    agendado = setTimeout(() => reconstruir(arquivo || path.basename(alvo)), 180);
  });
}

http.createServer(servir).listen(PORTA, () => {
  console.log(`\n  Pré-visualização em http://localhost:${PORTA}`);
  console.log('  Salve qualquer arquivo em conteudo/ que a página recarrega sozinha.');
  console.log('  Para parar, aperte Ctrl + C.\n');
});
