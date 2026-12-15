import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

export const EXT_IMAGEM = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif']);
export const EXT_DOC = new Set(['.pdf']);

/** Converte "Equipe Pão de Queijo" em "equipe-pao-de-queijo". */
export function slug(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

/** Remove o prefixo de ordenacao "01_" / "01-" / "01 " do inicio de um nome. */
export function semPrefixoOrdem(nome) {
  return nome.replace(/^\s*\d{1,3}\s*[_.\-]\s*/, '');
}

export function ordemDoPrefixo(nome) {
  const m = nome.match(/^\s*(\d{1,3})\s*[_.\-]/);
  return m ? Number(m[1]) : Number.POSITIVE_INFINITY;
}

export function existe(p) {
  try {
    fs.accessSync(p);
    return true;
  } catch {
    return false;
  }
}

export function listar(dir) {
  if (!existe(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => !e.name.startsWith('.') && !/^(LEIA-ME|README)/i.test(e.name));
}

export function listarArquivos(dir, filtroExt) {
  return listar(dir)
    .filter((e) => e.isFile())
    .map((e) => e.name)
    .filter((n) => (filtroExt ? filtroExt.has(path.extname(n).toLowerCase()) : true))
    .sort((a, b) => {
      const oa = ordemDoPrefixo(a);
      const ob = ordemDoPrefixo(b);
      if (oa !== ob) return oa - ob;
      return a.localeCompare(b, 'pt-BR');
    })
    .map((n) => ({ nome: n, caminho: path.join(dir, n) }));
}

export function listarImagens(dir) {
  return listarArquivos(dir, EXT_IMAGEM);
}

/** Primeiro arquivo da pasta cujo nome-base bate (logo.png, capa.jpg, ...). */
export function acharArquivo(dir, base) {
  const alvo = base.toLowerCase();
  const achado = listar(dir)
    .filter((e) => e.isFile())
    .map((e) => e.name)
    .find((n) => path.basename(n, path.extname(n)).toLowerCase() === alvo);
  return achado ? path.join(dir, achado) : null;
}

/** Le um YAML opcional; devolve {} se nao existir e lanca erro legivel se estiver quebrado. */
export function lerYaml(caminho) {
  if (!existe(caminho)) return {};
  const bruto = fs.readFileSync(caminho, 'utf8');
  try {
    return yaml.load(bruto) ?? {};
  } catch (erro) {
    const e = new Error(
      `YAML invalido em ${caminho}\n  ${erro.message.split('\n')[0]}\n  Dica: confira a indentacao (use espacos, nunca TAB) e os dois-pontos.`
    );
    e.arquivoDoUsuario = caminho;
    throw e;
  }
}

/** Separa o bloco --- ... --- do corpo em markdown. */
export function lerMarkdown(caminho) {
  const bruto = fs.readFileSync(caminho, 'utf8').replace(/^﻿/, '');
  const m = bruto.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { dados: {}, corpo: bruto.trim() };
  let dados = {};
  try {
    dados = yaml.load(m[1]) ?? {};
  } catch (erro) {
    const e = new Error(
      `Cabecalho invalido em ${caminho}\n  ${erro.message.split('\n')[0]}\n  Dica: o trecho entre as linhas "---" usa espacos, nunca TAB.`
    );
    e.arquivoDoUsuario = caminho;
    throw e;
  }
  return { dados, corpo: m[2].trim() };
}

/**
 * Imagens de uma pasta que pertencem a um item: mesmo nome-base do .md,
 * opcionalmente seguido de separador ("zeus.jpg", "zeus-2.jpg", "zeus_detalhe.png").
 */
export function imagensDoItem(dir, baseDoMd) {
  const alvo = slug(semPrefixoOrdem(baseDoMd));
  const baseDe = ({ nome }) => slug(semPrefixoOrdem(path.basename(nome, path.extname(nome))));
  return listarImagens(dir)
    .filter((item) => {
      const base = baseDe(item);
      return base === alvo || base.startsWith(alvo + '-');
    })
    // A imagem com o nome exato do .md e a principal; as demais vem depois.
    .sort((a, b) => {
      const ea = baseDe(a) === alvo ? 0 : 1;
      const eb = baseDe(b) === alvo ? 0 : 1;
      if (ea !== eb) return ea - eb;
      return baseDe(a).localeCompare(baseDe(b), 'pt-BR', { numeric: true });
    });
}

export function garantirPasta(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

export function escrever(caminho, conteudo) {
  garantirPasta(path.dirname(caminho));
  fs.writeFileSync(caminho, conteudo);
}

export function copiarPasta(origem, destino) {
  if (!existe(origem)) return;
  fs.cpSync(origem, destino, { recursive: true });
}

const MESES = [
  'janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];
const MESES_ACENTO = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** Aceita Date, "2026-03-10" ou "10/03/2026". */
export function normalizarData(valor) {
  if (!valor) return null;
  if (valor instanceof Date && !Number.isNaN(valor.valueOf())) return valor;
  const texto = String(valor).trim();
  let m = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  m = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
  const d = new Date(texto);
  return Number.isNaN(d.valueOf()) ? null : d;
}

export function dataPorExtenso(d) {
  if (!d) return '';
  return `${d.getUTCDate()} de ${MESES_ACENTO[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
}

export function dataISO(d) {
  return d ? d.toISOString().slice(0, 10) : '';
}

export { MESES };
