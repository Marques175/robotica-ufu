import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { slug, garantirPasta, existe } from './util.mjs';
import { avisos } from './conteudo.mjs';

const PERFIS = {
  foto: { larguras: [480, 960, 1600], quadrado: false, qualidade: 76 },
  retrato: { larguras: [320, 640], quadrado: true, qualidade: 78 },
  logo: { larguras: [240, 480], quadrado: false, qualidade: 86, manterAlfa: true },
  capa: { larguras: [960, 1600, 2200], quadrado: false, qualidade: 72 },
};

export class Midia {
  constructor({ saida, cacheDir }) {
    this.saida = saida;
    this.cacheDir = cacheDir;
    this.cacheArquivo = path.join(cacheDir, 'midia.json');
    this.cache = existe(this.cacheArquivo)
      ? JSON.parse(fs.readFileSync(this.cacheArquivo, 'utf8'))
      : {};
    this.novoCache = {};
    this.processadas = 0;
    this.reaproveitadas = 0;
  }

  salvarCache() {
    garantirPasta(this.cacheDir);
    fs.writeFileSync(this.cacheArquivo, JSON.stringify(this.novoCache));
  }

  /** Devolve {src, srcset, largura, altura, alt} pronto para o <img>. */
  async preparar(ref, perfilNome = 'foto') {
    if (!ref?.origem) return null;
    const perfil = PERFIS[perfilNome] ?? PERFIS.foto;
    const st = fs.statSync(ref.origem);
    const chave = crypto
      .createHash('sha1')
      .update([ref.origem, st.size, st.mtimeMs, perfilNome, '2'].join('|'))
      .digest('hex')
      .slice(0, 12);

    if (this.cache[chave] && this.cache[chave].arquivos.every((a) => existe(path.join(this.saida, a)))) {
      this.novoCache[chave] = this.cache[chave];
      this.reaproveitadas++;
      return { ...this.cache[chave].resultado, alt: ref.alt || '' };
    }

    // Uma foto corrompida ou vazia nao pode derrubar o site inteiro: vira aviso.
    if (st.size < 1024) {
      avisos.push({
        arquivo: ref.origem,
        mensagem:
          `imagem vazia (${st.size} bytes) — foi ignorada. Quase sempre e sinal de que a foto foi ` +
          'movida pelo GitHub renomeando o caminho: o editor do site so lida com texto e grava a ' +
          'imagem em branco. Apague este arquivo e envie a foto de novo por ' +
          '"Add file > Upload files" ja dentro da pasta de destino.',
      });
      return null;
    }

    const base = slug(path.basename(ref.origem, path.extname(ref.origem))) || 'imagem';
    const pastaRel = path.join('midia', chave.slice(0, 2));
    garantirPasta(path.join(this.saida, pastaRel));

    let meta;
    try {
      meta = await sharp(ref.origem, { failOn: 'none' }).rotate().metadata();
    } catch (erro) {
      avisos.push({
        arquivo: ref.origem,
        mensagem: `nao foi possivel ler esta imagem (${erro.message.split('\n')[0]}) — foi ignorada. ` +
          'Confira se o arquivo abre normalmente no computador e, se abrir, envie de novo.',
      });
      return null;
    }
    const larguraOriginal = meta.width ?? perfil.larguras[0];
    const larguras = [...new Set(perfil.larguras.filter((w) => w <= larguraOriginal))];
    if (larguras.length === 0) larguras.push(Math.min(larguraOriginal, perfil.larguras[0]));

    const arquivos = [];
    const fontes = [];
    for (const w of larguras) {
      const rel = path.join(pastaRel, `${base}-${w}.webp`);
      let img = sharp(ref.origem, { failOn: 'none' }).rotate();
      img = perfil.quadrado
        ? img.resize(w, w, { fit: 'cover', position: 'attention' })
        : img.resize({ width: w, withoutEnlargement: true });
      try {
        await img.webp({ quality: perfil.qualidade, effort: 4 }).toFile(path.join(this.saida, rel));
      } catch (erro) {
        avisos.push({
          arquivo: ref.origem,
          mensagem: `falhou ao converter (${erro.message.split('\n')[0]}) — foi ignorada.`,
        });
        return null;
      }
      arquivos.push(rel);
      fontes.push(`/${rel.split(path.sep).join('/')} ${w}w`);
    }

    const maior = larguras[larguras.length - 1];
    const resultado = {
      src: '/' + arquivos[arquivos.length - 1].split(path.sep).join('/'),
      srcset: fontes.join(', '),
      largura: maior,
      altura: perfil.quadrado
        ? maior
        : Math.round((meta.height ?? maior) * (maior / larguraOriginal)) || maior,
    };

    this.novoCache[chave] = { arquivos, resultado };
    this.processadas++;
    return { ...resultado, alt: ref.alt || '' };
  }

  async prepararLista(refs, perfil) {
    const saida = [];
    for (const r of refs ?? []) {
      const p = await this.preparar(r, perfil);
      if (p) saida.push(p);
    }
    return saida;
  }

  /** Copia um PDF (ou outro anexo) para /arquivos/ e devolve a URL. */
  copiarArquivo(origem, nomePreferido) {
    if (!origem || !existe(origem)) return null;
    const st = fs.statSync(origem);
    const chave = crypto.createHash('sha1').update(origem + st.size + st.mtimeMs).digest('hex').slice(0, 8);
    const ext = path.extname(origem);
    const base = slug(nomePreferido || path.basename(origem, ext)) || 'arquivo';
    const rel = path.posix.join('arquivos', `${base}-${chave}${ext}`);
    const destino = path.join(this.saida, rel);
    garantirPasta(path.dirname(destino));
    fs.copyFileSync(origem, destino);
    return '/' + rel;
  }
}

/** Monograma SVG usado quando a equipe ainda nao tem logo. */
export function monograma(nome, cor) {
  const iniciais = String(nome)
    .replace(/\b(de|da|do|dos|das|e)\b/gi, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="${escapar(nome)}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${cor}" stop-opacity="0.95"/>
    <stop offset="1" stop-color="${cor}" stop-opacity="0.45"/>
  </linearGradient></defs>
  <rect width="120" height="120" rx="28" fill="url(#g)"/>
  <text x="60" y="60" text-anchor="middle" dominant-baseline="central"
    font-family="Inter, Segoe UI, Helvetica, Arial, sans-serif" font-weight="700"
    font-size="46" letter-spacing="-1" fill="rgba(8,10,14,.86)">${escapar(iniciais || '?')}</text>
</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function escapar(t) {
  return String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
