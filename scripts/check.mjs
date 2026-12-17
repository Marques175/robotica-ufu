import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lerConteudo, avisos } from './lib/conteudo.mjs';
import { listarImagens, listarArquivos, existe, EXT_IMAGEM } from './lib/util.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONTEUDO = path.join(RAIZ, 'conteudo');
const LIMITE_MB = 8;

const cor = {
  erro: (t) => `\x1b[31m${t}\x1b[0m`,
  alerta: (t) => `\x1b[33m${t}\x1b[0m`,
  ok: (t) => `\x1b[32m${t}\x1b[0m`,
  fraco: (t) => `\x1b[90m${t}\x1b[0m`,
  forte: (t) => `\x1b[1m${t}\x1b[0m`,
};

const erros = [];
const alertas = [];
const pendencias = [];

function erro(onde, msg) { erros.push({ onde, msg }); }
function alerta(onde, msg) { alertas.push({ onde, msg }); }
function pendencia(onde, msg) { pendencias.push({ onde, msg }); }

let dados;
try {
  dados = lerConteudo(CONTEUDO);
} catch (e) {
  console.error(`\n  ${cor.erro('O site não consegue nem ser montado:')}\n  ${e.message}\n`);
  process.exit(1);
}

for (const a of avisos) alerta(path.relative(RAIZ, a.arquivo), a.mensagem);

// ---------------------------------------------------------------- site.yml
if (dados.site.exemplo) {
  pendencia('conteudo/site.yml', 'ainda está com os textos de exemplo. Revise e troque "exemplo: true" por "exemplo: false".');
}
if (!dados.site.chamada && !dados.site.descricao) {
  alerta('conteudo/site.yml', 'sem "chamada" nem "descricao" — a página inicial fica sem texto de abertura.');
}
if (!dados.site.contato?.email) {
  alerta('conteudo/site.yml', 'sem e-mail em "contato" — ninguém consegue falar com o grupo pelo site.');
}
if (!dados.site.urlSite) {
  alerta('conteudo/site.yml', 'sem "url_site" — o sitemap e as prévias de link no WhatsApp/Instagram não são gerados.');
}

// ----------------------------------------------------------------- equipes
if (dados.equipes.length === 0) {
  erro('conteudo/equipes/', 'nenhuma equipe encontrada. Crie uma com: npm run nova-equipe "Nome da Equipe"');
}

for (const eq of dados.equipes) {
  const onde = `conteudo/equipes/${eq.nomePasta}`;

  if (eq.exemplo) {
    pendencia(onde, 'ficha ainda não revisada. Depois de preencher, troque "exemplo: true" por "exemplo: false" no equipe.yml.');
  }
  if (!eq.categoria) pendencia(onde, 'sem "categoria" — não dá para saber em que a equipe compete.');
  if (!eq.descricaoHtml) pendencia(onde, 'sem "descricao" — a página da equipe abre vazia.');
  if (!eq.logo) pendencia(onde, 'sem logo. Coloque um arquivo chamado logo.png (ou .jpg/.svg) na raiz da pasta.');
  if (!eq.escola) pendencia(onde, 'sem "escola" — não dá para saber onde a equipe funciona.');
  if (!eq.estudantes) pendencia(onde, 'sem "estudantes" — diga quantos são, sem nomes. Ex.: estudantes: 10 alunos do 6º ano.');
  if (!eq.supervisao.length) pendencia(onde, 'sem "supervisao" — liste quem acompanha a equipe (docentes, graduandos).');
  if (!eq.projetos.length) pendencia(onde, 'sem trabalhos. Crie um arquivo .md dentro de projetos/.');
  if (!eq.redes.length) alerta(onde, 'sem redes sociais no equipe.yml.');
  if (!contarFotos(eq)) alerta(onde, 'galeria vazia — jogue algumas fotos em galeria/.');

  // Projetos sem foto
  for (const p of eq.projetos) {
    if (!p.imagens.length) {
      alerta(
        path.relative(RAIZ, p.arquivo),
        `sem foto. Coloque uma imagem chamada "${path.basename(p.arquivo, '.md')}.jpg" na mesma pasta.`
      );
    }
  }

  conferirImagensDeMenores(eq);

  // Notícias sem data
  for (const n of eq.noticias) {
    if (!n.data) erro(path.relative(RAIZ, n.arquivo), 'sem data válida — a notícia aparece fora de ordem.');
  }

  conferirImagens(path.join(eq.pasta));
}

conferirImagens(CONTEUDO, false);

/** Quantas fotos a equipe tem no total, somando todos os albuns. */
function contarFotos(eq) {
  return (eq.galeria ?? []).reduce((n, album) => n + album.imagens.length, 0);
}

/**
 * O site e publico e as equipes sao formadas por criancas e adolescentes.
 * Estes avisos existem para que ninguem publique rosto ou nome de menor sem querer.
 */
function conferirImagensDeMenores(eq) {
  const onde = `conteudo/equipes/${eq.nomePasta}`;

  const pastaMembros = path.join(eq.pasta, 'membros');
  const fotosMembros = listarImagens(pastaMembros);
  if (fotosMembros.length) {
    erro(
      `${onde}/membros`,
      `${fotosMembros.length} foto(s) com nome de pessoa nesta pasta. Ela foi substituída por "supervisao/", que é só para pessoas adultas. ` +
        'Se forem estudantes, apague as fotos: nome completo e rosto de menor de idade não devem ir para um site público.'
    );
  }

  if (contarFotos(eq)) {
    alerta(
      `${onde}/galeria`,
      `${contarFotos(eq)} foto(s) na galeria. Confirme que a escola tem autorização de uso de imagem assinada ` +
        'pelos responsáveis de cada criança que aparece reconhecível, e prefira fotos de conjunto, de costas ou focadas no robô.'
    );
  }

  if (eq.supervisao.length) {
    alerta(
      `${onde}`,
      `${eq.supervisao.length} pessoa(s) em "supervisao". Confirme que são maiores de idade e que cada uma concordou em aparecer no site.`
    );
  }
}

/** Avisa sobre arquivos pesados demais e formatos que o navegador não abre. */
function conferirImagens(dir, recursivo = true) {
  const pilha = [dir];
  while (pilha.length) {
    const atual = pilha.pop();
    if (!existe(atual)) continue;
    for (const entrada of fs.readdirSync(atual, { withFileTypes: true })) {
      if (entrada.name.startsWith('.')) continue;
      const completo = path.join(atual, entrada.name);
      if (entrada.isDirectory()) {
        if (recursivo) pilha.push(completo);
        continue;
      }
      const ext = path.extname(entrada.name).toLowerCase();
      if (!EXT_IMAGEM.has(ext)) continue;
      const bytes = fs.statSync(completo).size;
      if (bytes < 1024) {
        erro(
          path.relative(RAIZ, completo),
          `imagem vazia (${bytes} bytes). Acontece ao mover imagem pelo GitHub renomeando o caminho — ` +
            'o editor do site só lida com texto. Apague o arquivo e envie a foto de novo por ' +
            '"Add file > Upload files" já dentro da pasta de destino.'
        );
        continue;
      }
      const mb = bytes / (1024 * 1024);
      if (mb > LIMITE_MB) {
        alerta(
          path.relative(RAIZ, completo),
          `tem ${mb.toFixed(1)} MB. O site reduz na publicação, mas o repositório fica pesado — vale diminuir antes de enviar.`
        );
      }
      if (/\s{2,}/.test(entrada.name)) {
        alerta(path.relative(RAIZ, completo), 'tem espaços duplicados no nome do arquivo.');
      }
    }
  }
}

// ------------------------------------------------------------------ relatório
console.log('');

function bloco(titulo, lista, pintar) {
  if (!lista.length) return;
  console.log(`  ${pintar(cor.forte(titulo))}`);
  const porOnde = new Map();
  for (const item of lista) {
    if (!porOnde.has(item.onde)) porOnde.set(item.onde, []);
    porOnde.get(item.onde).push(item.msg);
  }
  for (const [onde, msgs] of porOnde) {
    console.log(`    ${cor.fraco(onde)}`);
    for (const m of msgs) console.log(`      · ${m}`);
  }
  console.log('');
}

bloco('Erros — isso precisa ser corrigido', erros, cor.erro);
bloco('Falta preencher', pendencias, cor.alerta);
bloco('Dá para melhorar', alertas, cor.fraco);

if (!dados.site.publicacoes?.length) {
  alerta('conteudo/site.yml', 'sem "publicacoes" — a página Trabalhos fica vazia.');
}

const prontas = dados.equipes.filter((eq) => !eq.vazia && !eq.exemplo).length;
console.log(
  `  ${dados.equipes.length} equipes · ${prontas} com a página pronta · ` +
    `${dados.noticias.length} notícias · ${erros.length} erros · ${pendencias.length} pendências`
);

if (!erros.length && !pendencias.length) {
  console.log(`  ${cor.ok('Tudo certo. Pode publicar.')}`);
}
console.log('');

process.exitCode = erros.length ? 1 : 0;
