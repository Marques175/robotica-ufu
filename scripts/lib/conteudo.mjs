import path from 'node:path';
import { marked } from 'marked';
import {
  slug, semPrefixoOrdem, ordemDoPrefixo, existe, listar, listarArquivos, listarImagens,
  acharArquivo, lerYaml, lerMarkdown, imagensDoItem, normalizarData,
  dataPorExtenso, dataISO, EXT_DOC,
} from './util.mjs';

marked.setOptions({ breaks: false, gfm: true });

export const avisos = [];
function avisar(arquivo, mensagem) {
  avisos.push({ arquivo, mensagem });
}

const REDES = {
  instagram: { rotulo: 'Instagram', prefixo: 'https://instagram.com/' },
  youtube: { rotulo: 'YouTube', prefixo: 'https://youtube.com/@' },
  linkedin: { rotulo: 'LinkedIn', prefixo: 'https://linkedin.com/company/' },
  github: { rotulo: 'GitHub', prefixo: 'https://github.com/' },
  facebook: { rotulo: 'Facebook', prefixo: 'https://facebook.com/' },
  tiktok: { rotulo: 'TikTok', prefixo: 'https://tiktok.com/@' },
  x: { rotulo: 'X', prefixo: 'https://x.com/' },
  twitter: { rotulo: 'X', prefixo: 'https://x.com/' },
  site: { rotulo: 'Site', prefixo: '' },
  email: { rotulo: 'E-mail', prefixo: 'mailto:' },
  whatsapp: { rotulo: 'WhatsApp', prefixo: 'https://wa.me/' },
};

function montarRedes(obj, arquivo) {
  if (!obj || typeof obj !== 'object') return [];
  return Object.entries(obj)
    .filter(([, v]) => v !== null && v !== undefined && String(v).trim() !== '')
    .map(([chave, valor]) => {
      const cfg = REDES[chave.toLowerCase()];
      const bruto = String(valor).trim();
      if (!cfg) {
        avisar(arquivo, `rede social "${chave}" nao reconhecida — vai aparecer como link simples`);
        return { tipo: slug(chave), rotulo: chave, url: bruto };
      }
      let url = bruto;
      if (!/^(https?:|mailto:)/i.test(bruto)) {
        url = cfg.prefixo + bruto.replace(/^@/, '').replace(/^\+?/, chave === 'whatsapp' ? '' : '');
      }
      return { tipo: slug(chave), rotulo: cfg.rotulo, url };
    });
}

/** Luminancia relativa para escolher texto claro ou escuro sobre a cor da equipe. */
export function contraste(hex) {
  const m = String(hex || '').match(/^#?([0-9a-f]{6})$/i);
  if (!m) return '#0b0d10';
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.4 ? '#0b0d10' : '#ffffff';
}

function corValida(valor, arquivo, padrao) {
  if (!valor) return padrao;
  const texto = String(valor).trim();
  if (/^#[0-9a-f]{6}$/i.test(texto)) return texto.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(texto)) {
    return ('#' + texto.slice(1).split('').map((c) => c + c).join('')).toLowerCase();
  }
  avisar(arquivo, `cor "${texto}" nao entendida — use o formato #RRGGBB (ex.: #f0b429). Usando a cor padrao.`);
  return padrao;
}

function imagemRef(caminho, alt) {
  return caminho ? { origem: caminho, alt: alt || '' } : null;
}

function primeiroParagrafo(texto, limite = 180) {
  const limpo = String(texto || '')
    .replace(/^---[\s\S]*?---/, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*_`>]/g, '')
    .trim();
  const p = limpo.split(/\n\s*\n/)[0]?.replace(/\s+/g, ' ').trim() ?? '';
  return p.length > limite ? p.slice(0, limite - 1).replace(/\s+\S*$/, '') + '…' : p;
}

// ---------------------------------------------------------------- membros

function separarNomeFuncao(texto) {
  const partes = String(texto).split(/\s+[-–—]\s+/);
  return { nome: partes[0]?.trim() || String(texto), funcao: partes.slice(1).join(' – ').trim() };
}

/**
 * A equipe de supervisao (pessoas adultas: docentes, graduandos, voluntarios).
 * Vem da lista "supervisao:" do equipe.yml e/ou das fotos da pasta supervisao/.
 * Quem aparece nas duas vira um so.
 *
 * Os estudantes da educacao basica NAO entram aqui: sao criancas e adolescentes,
 * e o site e publico. Use o campo "estudantes:" para dizer quantos sao.
 */
function lerSupervisao(dirEquipe, ficha, fichaPath) {
  const dir = existe(path.join(dirEquipe, 'supervisao'))
    ? path.join(dirEquipe, 'supervisao')
    : path.join(dirEquipe, 'membros');

  const bruto = ficha.supervisao ?? ficha.membros;
  const daLista = [];
  if (Array.isArray(bruto)) {
    for (const item of bruto) {
      if (typeof item === 'string') daLista.push(separarNomeFuncao(item));
      else if (item?.nome) daLista.push({ nome: String(item.nome), funcao: String(item.funcao ?? item.cargo ?? '') });
    }
  } else if (bruto) {
    avisar(fichaPath, 'campo "supervisao" deve ser uma lista (cada linha comecando com "- ") — ignorado');
  }

  const daPasta = listarImagens(dir).map(({ nome, caminho }) => {
    const base = semPrefixoOrdem(path.basename(nome, path.extname(nome)));
    const { nome: pessoa, funcao } = separarNomeFuncao(base);
    return { nome: pessoa, funcao, caminho, arquivo: path.join(dir, nome) };
  });

  const porNome = new Map(daPasta.map((m) => [slug(m.nome), m]));
  const usados = new Set();

  const juntos = daLista.map((m) => {
    const foto = porNome.get(slug(m.nome));
    if (foto) usados.add(slug(m.nome));
    return {
      nome: m.nome,
      funcao: m.funcao || foto?.funcao || '',
      foto: foto ? imagemRef(foto.caminho, m.nome) : null,
    };
  });

  for (const m of daPasta) {
    if (usados.has(slug(m.nome))) continue;
    if (!m.funcao) {
      avisar(
        m.arquivo,
        `sem funcao no nome do arquivo — renomeie para "${m.nome} - Funcao${path.extname(m.arquivo)}" se quiser mostrar o cargo`
      );
    }
    juntos.push({ nome: m.nome, funcao: m.funcao, foto: imagemRef(m.caminho, m.nome) });
  }

  return juntos;
}

/** Quantos estudantes a equipe tem, sem expor nome nem rosto de menor de idade. */
function lerEstudantes(ficha) {
  const bruto = ficha.estudantes;
  if (bruto === null || bruto === undefined || bruto === '') return null;
  if (typeof bruto === 'number') return { quantidade: bruto, descricao: '' };
  if (typeof bruto === 'string') {
    const m = bruto.match(/^\s*(\d+)\s*(.*)$/);
    return m
      ? { quantidade: Number(m[1]), descricao: m[2].trim() }
      : { quantidade: null, descricao: bruto.trim() };
  }
  if (typeof bruto === 'object') {
    return {
      quantidade: bruto.quantidade ?? bruto.total ?? null,
      descricao: String(bruto.descricao ?? bruto.turma ?? ''),
    };
  }
  return null;
}

// --------------------------------------------------------------- projetos

function lerProjetos(dirEquipe, slugEquipe) {
  const dir = path.join(dirEquipe, 'projetos');
  const lista = listarArquivos(dir, new Set(['.md'])).map(({ nome, caminho }) => {
    const base = path.basename(nome, '.md');
    const prefixo = ordemDoPrefixo(nome);
    const { dados, corpo } = lerMarkdown(caminho);
    const titulo = dados.nome || dados.titulo || primeiraLinhaTitulo(corpo) || semPrefixoOrdem(base);
    const s = slug(dados.slug || semPrefixoOrdem(base));
    const specs = normalizarSpecs(dados.specs || dados.ficha, caminho);
    return {
      slug: s,
      arquivo: caminho,
      nome: titulo,
      tipo: dados.tipo || dados.categoria || '',
      ano: dados.ano ? String(dados.ano) : '',
      status: dados.status || '',
      specs,
      resumo: dados.resumo || primeiroParagrafo(corpo),
      corpoHtml: marked.parse(removerTituloRepetido(corpo, titulo)),
      imagens: imagensDoItem(dir, base).map(({ caminho: c, nome: n }) =>
        imagemRef(c, `${titulo} — ${path.basename(n, path.extname(n))}`)
      ),
      url: `/equipes/${slugEquipe}/projetos/${s}/`,
      prefixo,
    };
  });

  // Ordem: o prefixo numerico do arquivo manda; sem ele, o mais recente primeiro.
  return lista.sort((a, b) => {
    if (a.prefixo !== b.prefixo) return a.prefixo - b.prefixo;
    if (a.ano !== b.ano) return String(b.ano).localeCompare(String(a.ano));
    return a.nome.localeCompare(b.nome, 'pt-BR');
  });
}

function normalizarSpecs(valor, arquivo) {
  if (!valor) return [];
  if (Array.isArray(valor)) {
    return valor.map((item) => {
      if (item && typeof item === 'object') {
        const [k, v] = Object.entries(item)[0] ?? [];
        return { rotulo: String(k ?? ''), valor: String(v ?? '') };
      }
      const [k, ...resto] = String(item).split(':');
      return { rotulo: k.trim(), valor: resto.join(':').trim() };
    });
  }
  if (typeof valor === 'object') {
    return Object.entries(valor).map(([k, v]) => ({ rotulo: String(k), valor: String(v) }));
  }
  avisar(arquivo, 'campo "specs" deve ser uma lista de "Rotulo: valor" — ignorado');
  return [];
}

function primeiraLinhaTitulo(corpo) {
  const m = String(corpo).match(/^\s*#\s+(.+)$/m);
  return m ? m[1].trim() : '';
}

function removerTituloRepetido(corpo, titulo) {
  const m = String(corpo).match(/^\s*#\s+(.+)\n?/);
  if (m && m[1].trim() === String(titulo).trim()) return corpo.slice(m[0].length);
  return corpo;
}

// --------------------------------------------------------------- noticias

function lerNoticias(dirEquipe, equipe) {
  const dir = path.join(dirEquipe, 'noticias');
  return listarArquivos(dir, new Set(['.md']))
    .map(({ nome, caminho }) => {
      const base = path.basename(nome, '.md');
      const { dados, corpo } = lerMarkdown(caminho);
      const porNome = base.match(/^(\d{4}-\d{2}-\d{2})[-_ ]?(.*)$/);
      const data = normalizarData(dados.data || (porNome ? porNome[1] : null));
      if (!data) {
        avisar(
          caminho,
          'sem data — nomeie o arquivo como "AAAA-MM-DD-titulo.md" ou coloque "data: 2026-03-10" no cabecalho'
        );
      }
      const titulo =
        dados.titulo || primeiraLinhaTitulo(corpo) || (porNome ? porNome[2].replace(/[-_]/g, ' ') : base);
      const s = slug(dados.slug || (porNome ? porNome[2] : base) || base);
      return {
        slug: s,
        arquivo: caminho,
        titulo,
        data,
        dataISO: dataISO(data),
        dataTexto: dataPorExtenso(data),
        resumo: dados.resumo || primeiroParagrafo(corpo),
        corpoHtml: marked.parse(removerTituloRepetido(corpo, titulo)),
        imagens: imagensDoItem(dir, base).map(({ caminho: c }) => imagemRef(c, titulo)),
        equipe: { slug: equipe.slug, nome: equipe.nome, cor: equipe.cor },
        url: `/equipes/${equipe.slug}/noticias/${s}/`,
      };
    })
    .sort((a, b) => (b.data?.valueOf() ?? 0) - (a.data?.valueOf() ?? 0));
}

// ------------------------------------------------ conquistas e publicacoes

function lerConquistas(dados, arquivo) {
  const lista = dados.conquistas;
  if (!lista) return [];
  if (!Array.isArray(lista)) {
    avisar(arquivo, 'campo "conquistas" deve ser uma lista com "- ano:" em cada item — ignorado');
    return [];
  }
  return lista
    .map((c) => {
      if (typeof c === 'string') return { ano: '', evento: c, resultado: '', local: '' };
      return {
        ano: c.ano ? String(c.ano) : '',
        evento: c.evento || c.competicao || '',
        resultado: c.resultado || c.colocacao || '',
        local: c.local || '',
      };
    })
    .sort((a, b) => String(b.ano).localeCompare(String(a.ano)));
}

function lerPublicacoes(dados, dirEquipe, arquivo) {
  const lista = Array.isArray(dados.publicacoes) ? dados.publicacoes : [];
  if (dados.publicacoes && !Array.isArray(dados.publicacoes)) {
    avisar(arquivo, 'campo "publicacoes" deve ser uma lista — ignorado');
  }
  const dirPdf = path.join(dirEquipe, 'publicacoes');
  const pdfs = listarArquivos(dirPdf, EXT_DOC);
  const usados = new Set();

  const doYaml = lista.map((p) => {
    const titulo = p.titulo || p.nome || 'Sem titulo';
    let arquivoPdf = null;
    if (p.arquivo) {
      const alvo = slug(path.basename(String(p.arquivo), path.extname(String(p.arquivo))));
      const achado = pdfs.find(({ nome }) => slug(path.basename(nome, path.extname(nome))) === alvo);
      if (achado) {
        arquivoPdf = achado;
        usados.add(achado.nome);
      } else {
        avisar(arquivo, `publicacao "${titulo}" aponta para "${p.arquivo}", que nao esta na pasta publicacoes/`);
      }
    } else {
      const alvo = slug(titulo);
      const achado = pdfs.find(({ nome }) => slug(path.basename(nome, path.extname(nome))) === alvo);
      if (achado) {
        arquivoPdf = achado;
        usados.add(achado.nome);
      }
    }
    return {
      titulo,
      autores: p.autores || p.autor || '',
      veiculo: p.veiculo || p.evento || p.revista || '',
      ano: p.ano ? String(p.ano) : '',
      tipo: p.tipo || '',
      link: p.link || p.doi || '',
      arquivo: arquivoPdf,
    };
  });

  // PDFs soltos na pasta tambem viram entradas.
  const soltos = pdfs
    .filter(({ nome }) => !usados.has(nome))
    .map(({ nome, caminho }) => ({
      titulo: semPrefixoOrdem(path.basename(nome, path.extname(nome))).replace(/[-_]+/g, ' '),
      autores: '', veiculo: '', ano: '', tipo: '', link: '',
      arquivo: { nome, caminho },
    }));

  return [...doYaml, ...soltos].sort((a, b) => String(b.ano).localeCompare(String(a.ano)));
}

function lerPatrocinadores(dados, dirEquipe) {
  const dir = path.join(dirEquipe, 'patrocinadores');
  const links = new Map();
  if (Array.isArray(dados.patrocinadores)) {
    for (const p of dados.patrocinadores) {
      if (typeof p === 'string') links.set(slug(p), { nome: p, site: '' });
      else if (p?.nome) links.set(slug(p.nome), { nome: p.nome, site: p.site || p.link || '' });
    }
  }
  const comLogo = listarImagens(dir).map(({ nome, caminho }) => {
    const base = semPrefixoOrdem(path.basename(nome, path.extname(nome)));
    const info = links.get(slug(base));
    links.delete(slug(base));
    return {
      nome: info?.nome || base,
      site: info?.site || '',
      logo: imagemRef(caminho, info?.nome || base),
    };
  });
  const semLogo = [...links.values()].map((p) => ({ ...p, logo: null }));
  return [...comLogo, ...semLogo];
}

/**
 * A galeria aceita duas formas, e as duas podem conviver:
 *
 *   galeria/foto.jpg                       -> fotos soltas, como sempre foi
 *   galeria/Final Nacional 2025/foto.jpg   -> cada subpasta vira um album
 *
 * O nome da pasta e o titulo que aparece no site. Um prefixo numerico
 * ("01_Final Nacional 2025") so serve para ordenar e nao aparece.
 */
function lerGaleria(dirEquipe, nomeEquipe) {
  const dir = path.join(dirEquipe, 'galeria');

  const albuns = listar(dir)
    .filter((entrada) => entrada.isDirectory())
    .map((entrada) => {
      const titulo = semPrefixoOrdem(entrada.name).replace(/[_]+/g, ' ').trim();
      return {
        slug: slug(titulo) || 'album',
        titulo,
        ordem: ordemDoPrefixo(entrada.name),
        imagens: listarImagens(path.join(dir, entrada.name)).map(({ caminho }) =>
          imagemRef(caminho, `${nomeEquipe} — ${titulo}`)
        ),
      };
    })
    .filter((album) => album.imagens.length)
    .sort((a, b) => {
      if (a.ordem !== b.ordem) return a.ordem - b.ordem;
      return a.titulo.localeCompare(b.titulo, 'pt-BR');
    });

  // Fotos soltas na raiz de galeria/ continuam valendo. Sozinhas, sao a galeria
  // inteira e nem ganham titulo; junto com albuns, ficam por ultimo.
  const soltas = listarImagens(dir).map(({ caminho }) => imagemRef(caminho, nomeEquipe));
  if (soltas.length) {
    albuns.push({
      slug: 'fotos',
      titulo: albuns.length ? 'Outras fotos' : '',
      ordem: Number.POSITIVE_INFINITY,
      imagens: soltas,
    });
  }

  return albuns;
}

// ------------------------------------------------- registros da temporada

/**
 * O diario da equipe: eventos, visitas, competicoes, reunioes.
 *
 *   registros/infooweek.md                      -> temporada atual, sem titulo
 *   registros/Temporada 2027/infooweek.md       -> agrupado por temporada
 *
 * Cada .md tem titulo, tipo, data e resumo no cabecalho. O texto abaixo do
 * cabecalho e opcional: quando existe, o cartao ganha um "Ler mais".
 * A foto segue a mesma regra dos projetos: mesmo nome do arquivo .md.
 */
function lerRegistros(dirEquipe, equipe) {
  const dir = path.join(dirEquipe, 'registros');

  const lerPasta = (pasta) =>
    listarArquivos(pasta, new Set(['.md']))
      .map(({ nome, caminho }) => {
        const base = path.basename(nome, '.md');
        const { dados, corpo } = lerMarkdown(caminho);
        const porNome = base.match(/^(\d{4}-\d{2}-\d{2})[-_ ]?(.*)$/);
        const data = normalizarData(dados.data || (porNome ? porNome[1] : null));
        const titulo =
          dados.titulo || primeiraLinhaTitulo(corpo) || semPrefixoOrdem(porNome ? porNome[2] : base).replace(/[-_]+/g, ' ');
        const texto = removerTituloRepetido(corpo, titulo).trim();
        return {
          slug: slug(dados.slug || titulo || base),
          arquivo: caminho,
          titulo,
          tipo: dados.tipo || dados.categoria || '',
          data,
          dataISO: dataISO(data),
          dataTexto: dataPorExtenso(data),
          resumo: dados.resumo || primeiroParagrafo(corpo, 200),
          corpoHtml: texto ? marked.parse(texto) : '',
          prefixo: ordemDoPrefixo(nome),
          imagens: imagensDoItem(pasta, base).map(({ caminho: c }) => imagemRef(c, titulo)),
        };
      })
      .sort((a, b) => {
        if (a.prefixo !== b.prefixo) return a.prefixo - b.prefixo;
        const da = a.data?.valueOf() ?? 0;
        const db = b.data?.valueOf() ?? 0;
        if (da !== db) return db - da;
        return a.titulo.localeCompare(b.titulo, 'pt-BR');
      });

  // Temporadas mais recentes primeiro; o prefixo numerico, se houver, manda.
  const temporadas = listar(dir)
    .filter((entrada) => entrada.isDirectory())
    .map((entrada) => {
      const titulo = semPrefixoOrdem(entrada.name).replace(/[_]+/g, ' ').trim();
      return {
        slug: slug(titulo) || 'temporada',
        titulo,
        ordem: ordemDoPrefixo(entrada.name),
        itens: lerPasta(path.join(dir, entrada.name)),
      };
    })
    .filter((t) => t.itens.length)
    .sort((a, b) => {
      if (a.ordem !== b.ordem) return a.ordem - b.ordem;
      return b.titulo.localeCompare(a.titulo, 'pt-BR', { numeric: true });
    });

  const soltos = lerPasta(dir);
  if (soltos.length) {
    temporadas.unshift({ slug: 'registros', titulo: '', ordem: -1, itens: soltos });
  }

  for (const t of temporadas) for (const item of t.itens) item.equipe = equipe.slug;
  return temporadas;
}

// ------------------------------------------------------ cadernos do torneio

/**
 * Os cadernos que a equipe entrega no Torneio Brasil de Robotica.
 * Vem de "cadernos:" no equipe.yml; cada um aponta para um link ou para um
 * PDF da pasta cadernos/. A capa e uma imagem dessa pasta com o mesmo nome.
 */
function lerCadernos(ficha, dirEquipe, fichaPath) {
  const lista = Array.isArray(ficha.cadernos) ? ficha.cadernos : [];
  if (ficha.cadernos && !Array.isArray(ficha.cadernos)) {
    avisar(fichaPath, 'campo "cadernos" deve ser uma lista (cada linha comecando com "- ") — ignorado');
  }
  if (!lista.length) return [];

  const dir = path.join(dirEquipe, 'cadernos');
  const imagens = listarImagens(dir);
  const pdfs = listarArquivos(dir, EXT_DOC);

  return lista
    .map((c) => {
      const nome = typeof c === 'string' ? c : c?.nome || c?.titulo || '';
      if (!nome) return null;
      const alvo = slug(nome);
      const capa = imagens.find(({ nome: n }) => slug(path.basename(n, path.extname(n))) === alvo);

      let arquivo = null;
      const apontado = typeof c === 'object' ? c.arquivo : null;
      if (apontado) {
        const esperado = slug(path.basename(String(apontado), path.extname(String(apontado))));
        arquivo = pdfs.find(({ nome: n }) => slug(path.basename(n, path.extname(n))) === esperado) ?? null;
        if (!arquivo) avisar(fichaPath, `caderno "${nome}" aponta para "${apontado}", que nao esta na pasta cadernos/`);
      } else {
        arquivo = pdfs.find(({ nome: n }) => slug(path.basename(n, path.extname(n))) === alvo) ?? null;
      }

      const link = typeof c === 'object' ? c.link || c.url || '' : '';
      if (!link && !arquivo) {
        avisar(fichaPath, `caderno "${nome}" nao tem "link:" nem um PDF em cadernos/ — vai aparecer sem botao`);
      }
      return { nome, descricao: (typeof c === 'object' && c.descricao) || '', link, arquivo, capa: capa ? imagemRef(capa.caminho, nome) : null };
    })
    .filter(Boolean);
}

// ----------------------------------------------------------------- equipe

function lerEquipe(dirEquipe) {
  const pasta = path.basename(dirEquipe);
  const fichaPath = path.join(dirEquipe, 'equipe.yml');
  const ficha = lerYaml(fichaPath);
  if (!existe(fichaPath)) {
    avisar(path.join(dirEquipe, 'equipe.yml'), 'arquivo equipe.yml nao encontrado — a equipe vai aparecer so com o nome da pasta');
  }

  const nome = ficha.nome || semPrefixoOrdem(pasta).replace(/[-_]+/g, ' ');
  const s = slug(ficha.slug || semPrefixoOrdem(pasta));
  const cor = corValida(ficha.cor, fichaPath, '#4da3ff');

  const equipe = {
    pasta: dirEquipe,
    nomePasta: pasta,
    slug: s,
    nome,
    sigla: (ficha.sigla || nome).toString(),
    categoria: ficha.categoria || '',
    escola: ficha.escola || ficha.local || '',
    cidade: ficha.cidade || '',
    lema: ficha.lema || ficha.slogan || '',
    fundacao: ficha.fundacao ? String(ficha.fundacao) : '',
    cor,
    corTexto: contraste(cor),
    descricaoHtml: ficha.descricao ? marked.parse(String(ficha.descricao)) : '',
    resumo: ficha.resumo || primeiroParagrafo(ficha.descricao || '', 150),
    redes: montarRedes(ficha.redes, fichaPath),
    logo: imagemRef(acharArquivo(dirEquipe, 'logo'), `Logo da ${nome}`),
    capa: imagemRef(acharArquivo(dirEquipe, 'capa'), nome),
    supervisao: lerSupervisao(dirEquipe, ficha, fichaPath),
    estudantes: lerEstudantes(ficha),
    conquistas: lerConquistas(ficha, fichaPath),
    publicacoes: lerPublicacoes(ficha, dirEquipe, fichaPath),
    cadernos: lerCadernos(ficha, dirEquipe, fichaPath),
    patrocinadores: lerPatrocinadores(ficha, dirEquipe),
    galeria: lerGaleria(dirEquipe, nome),
    ordem: ficha.ordem ?? null,
    exemplo: ficha.exemplo === true,
    url: `/equipes/${s}/`,
  };

  equipe.projetos = lerProjetos(dirEquipe, s);
  equipe.registros = lerRegistros(dirEquipe, equipe);
  equipe.noticias = lerNoticias(dirEquipe, equipe);
  equipe.vazia =
    !equipe.descricaoHtml &&
    equipe.supervisao.length === 0 &&
    equipe.projetos.length === 0 &&
    equipe.noticias.length === 0 &&
    equipe.registros.length === 0 &&
    equipe.galeria.length === 0 &&
    equipe.conquistas.length === 0;

  return equipe;
}

export function lerConteudo(raizConteudo) {
  avisos.length = 0;
  const site = lerYaml(path.join(raizConteudo, 'site.yml'));
  const dirEquipes = path.join(raizConteudo, 'equipes');

  const equipes = listar(dirEquipes)
    .filter((e) => e.isDirectory())
    .map((e) => lerEquipe(path.join(dirEquipes, e.name)))
    .sort((a, b) => {
      const oa = a.ordem ?? Number.POSITIVE_INFINITY;
      const ob = b.ordem ?? Number.POSITIVE_INFINITY;
      if (oa !== ob) return oa - ob;
      const pa = require_ordem(a.nomePasta);
      const pb = require_ordem(b.nomePasta);
      if (pa !== pb) return pa - pb;
      return a.nome.localeCompare(b.nome, 'pt-BR');
    });

  const noticias = equipes
    .flatMap((e) => e.noticias)
    .sort((a, b) => (b.data?.valueOf() ?? 0) - (a.data?.valueOf() ?? 0));

  const corPrincipal = corValida(site.cor, path.join(raizConteudo, 'site.yml'), '#4da3ff');

  return {
    site: {
      nome: site.nome || 'Robótica UFU',
      titulo: site.titulo || site.nome || 'Robótica UFU',
      descricao: site.descricao || '',
      descricaoHtml: site.descricao ? marked.parse(String(site.descricao)) : '',
      chamada: site.chamada || '',
      sobreResumo: site.sobre_resumo ?? site.sobreResumo ?? '',
      resumoRodape: site.resumo_rodape ?? site.descricao ?? '',
      urlSite: String(site.url_site ?? site.urlSite ?? '').replace(/\/+$/, ''),
      exemplo: site.exemplo === true,
      numeros: Array.isArray(site.numeros)
        ? site.numeros
            .map((n) => {
              if (typeof n === 'string') {
                const m = n.match(/^\s*(\S+)\s+(.*)$/);
                return m ? { valor: m[1], rotulo: m[2] } : null;
              }
              return n?.valor !== undefined ? { valor: String(n.valor), rotulo: String(n.rotulo ?? '') } : null;
            })
            .filter(Boolean)
        : [],
      universidade: site.universidade || 'Universidade Federal de Uberlândia',
      cor: corPrincipal,
      corTexto: contraste(corPrincipal),
      urlBase: String(site.url_base ?? site.urlBase ?? '').replace(/\/+$/, ''),
      redes: montarRedes(site.redes, path.join(raizConteudo, 'site.yml')),
      contato: site.contato || {},
      sobreHtml: site.sobre ? marked.parse(String(site.sobre)) : '',
      logo: imagemRef(acharArquivo(raizConteudo, 'logo'), site.nome || 'Robótica UFU'),
      capa: imagemRef(acharArquivo(raizConteudo, 'capa'), site.nome || 'Robótica UFU'),
      patrocinadores: lerPatrocinadores(site, raizConteudo),
      coordenacao: lerSupervisao(raizConteudo, site, path.join(raizConteudo, 'site.yml')),
      publicacoes: lerPublicacoes(site, raizConteudo, path.join(raizConteudo, 'site.yml')),
    },
    equipes,
    noticias,
  };
}

function require_ordem(nomePasta) {
  const m = nomePasta.match(/^\s*(\d{1,3})\s*[_.\-]/);
  return m ? Number(m[1]) : Number.POSITIVE_INFINITY;
}
