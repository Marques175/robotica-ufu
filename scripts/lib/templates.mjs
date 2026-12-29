import { monograma } from './midia.mjs';

export function e(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  );
}

/**
 * Monta o endereço de um link ou arquivo.
 *
 * Modo normal: prefixa com a base do site (ex.: /robotica-ufu) — é o que o
 * GitHub Pages usa, e dá endereços limpos como /equipes/powerbots/.
 *
 * Modo relativo (URL_RELATIVA=1): calcula o caminho a partir da página atual
 * e aponta para o index.html explicitamente. Fica mais feio, mas funciona em
 * qualquer lugar — abrindo o arquivo direto no navegador, dentro de uma
 * pré-visualização, ou numa subpasta qualquer.
 */
export function u(ctx, caminho) {
  if (!caminho) return caminho;
  const bruto = String(caminho);
  if (/^(https?:|mailto:|data:|#)/i.test(bruto)) return bruto;
  if (!ctx.relativo) return (ctx.urlBase || '') + bruto;

  const corte = bruto.indexOf('#');
  const hash = corte >= 0 ? bruto.slice(corte) : '';
  let destino = (corte >= 0 ? bruto.slice(0, corte) : bruto).replace(/^\//, '');
  if (destino === '' || destino.endsWith('/')) destino += 'index.html';

  const niveis = String(ctx.rotaAtual || '/')
    .replace(/^\/|\/$/g, '')
    .split('/')
    .filter(Boolean).length;

  return '../'.repeat(niveis) + destino + hash;
}

export function img(ctx, imagem, { sizes = '100vw', classe = '', prioridade = false, alt } = {}) {
  if (!imagem) return '';
  const srcset = imagem.srcset
    .split(', ')
    .map((entrada) => {
      const corte = entrada.lastIndexOf(' ');
      return u(ctx, entrada.slice(0, corte)) + entrada.slice(corte);
    })
    .join(', ');
  return `<img src="${e(u(ctx, imagem.src))}" srcset="${e(srcset)}" sizes="${e(sizes)}" width="${imagem.largura}" height="${imagem.altura}" alt="${e(
    alt ?? imagem.alt ?? ''
  )}"${classe ? ` class="${e(classe)}"` : ''} loading="${prioridade ? 'eager' : 'lazy'}" decoding="async"${
    prioridade ? ' fetchpriority="high"' : ''
  }>`;
}

function simbolo(ctx, equipe, classe, prioridade = false) {
  if (equipe.logoPronta) return img(ctx, equipe.logoPronta, { sizes: '120px', classe, prioridade, alt: '' });
  return `<img src="${e(monograma(equipe.nome, equipe.cor))}" width="120" height="120" alt="" class="${e(classe)}">`;
}

function estiloEquipe(equipe) {
  return `--equipe:${equipe.cor};--equipe-texto:${equipe.corTexto}`;
}

// ---------------------------------------------------------------- layout

export function layout(ctx, { titulo, descricao, corpo, pagina, equipe, capaSocial, noId }) {
  const s = ctx.site;
  const m = ctx.mapa;
  const no = noId ? m.porId[noId] : null;
  const tituloCompleto = titulo && titulo !== s.titulo ? `${titulo} — ${s.titulo}` : s.titulo;
  const desc = descricao || s.descricao || `Site do grupo de robótica da ${s.universidade}.`;
  const links = [
    { href: u(ctx, '/'), rotulo: 'Início', chave: 'inicio' },
    { href: u(ctx, '/#equipes'), rotulo: 'Equipes', chave: 'equipes' },
    { href: u(ctx, '/noticias/'), rotulo: 'Notícias', chave: 'noticias' },
    { href: u(ctx, '/trabalhos/'), rotulo: 'Trabalhos', chave: 'trabalhos' },
    { href: u(ctx, '/sobre/'), rotulo: 'Sobre', chave: 'sobre' },
  ];

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(tituloCompleto)}</title>
<meta name="description" content="${e(desc)}">
<meta property="og:title" content="${e(tituloCompleto)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
${capaSocial && ctx.urlAbsoluta ? `<meta property="og:image" content="${e(ctx.urlAbsoluta + u(ctx, capaSocial))}">` : ''}
<meta name="theme-color" content="${e(equipe ? equipe.cor : s.cor)}">
<link rel="icon" href="${e(u(ctx, '/favicon.svg'))}" type="image/svg+xml">
<link rel="stylesheet" href="${e(u(ctx, '/assets/estilo.css'))}">
</head>
<body${equipe ? ` style="${e(estiloEquipe(equipe))}"` : ''}>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>

<header class="barra">
  <div class="faixa barra__interna">
    <button class="mapa-botao" type="button" aria-expanded="false" aria-controls="mapa-site" title="Todos os tópicos (tecla M)">
      <span aria-hidden="true">☰</span><span class="oculto-visual">Abrir o mapa do site</span>
    </button>
    <a class="marca" href="${e(u(ctx, '/'))}">
      ${s.logoPronta ? img(ctx, s.logoPronta, { sizes: '28px', prioridade: true, alt: '' }) : ''}
      <span>${e(s.nome)}</span>
    </a>
    <button class="menu-botao" type="button" aria-expanded="false" aria-controls="menu-principal">Menu</button>
    <nav aria-label="Principal">
      <ul class="menu" id="menu-principal">
        ${links
          .map(
            (l) =>
              `<li><a href="${e(l.href)}"${pagina === l.chave ? ' aria-current="page"' : ''}>${e(l.rotulo)}</a></li>`
          )
          .join('\n        ')}
      </ul>
    </nav>
  </div>
</header>

${trilha(ctx, no)}

<main id="conteudo">
${corpo}
</main>

${rodape(ctx)}
${barraNavegacao(ctx, no)}
${mapaSite(ctx, no)}
<script src="${e(u(ctx, '/assets/site.js'))}" defer></script>
</body>
</html>
`;
}

/** A trilha mostra onde você está: Início › Powerbots › Coral-sol */
function trilha(ctx, no) {
  if (!no || no.nivel === 0) return '';
  const partes = ctx.mapa.caminho(no);
  return `<nav class="trilha" aria-label="Onde você está"${no.cor ? ` style="--equipe:${e(no.cor)}"` : ''}>
  <div class="faixa trilha__interna">
    ${partes
      .map((p, i) =>
        i === partes.length - 1
          ? `<span class="trilha__atual" aria-current="page">${e(p.curto)}</span>`
          : `<a href="${e(u(ctx, p.url))}">${e(p.curto)}</a><span class="trilha__sep" aria-hidden="true">›</span>`
      )
      .join('\n    ')}
  </div>
</nav>`;
}

/** Barra de baixo: subir um nível, andar para trás e para a frente na leitura. */
function barraNavegacao(ctx, no) {
  if (!no) return '';
  const m = ctx.mapa;
  const pai = no.pai ? m.porId[no.pai] : null;
  const ant = m.anterior(no.id);
  const prox = m.proximo(no.id);
  const pos = m.posicao(no.id) + 1;

  const botao = (destino, classe, rotulo, titulo) =>
    destino
      ? `<a class="${classe}" href="${e(u(ctx, destino.url))}" title="${e(titulo)}">${rotulo}</a>`
      : `<span class="${classe}" aria-disabled="true">${rotulo}</span>`;

  return `<nav class="barra-nav" aria-label="Navegar pelos tópicos">
  <div class="faixa barra-nav__interna">
    ${botao(pai, 'barra-nav__subir', '↑ Subir', pai ? `Voltar para ${pai.curto}` : 'Você já está no topo')}
    <div class="barra-nav__passos">
      ${botao(ant, 'barra-nav__passo', '◀', ant ? ant.curto : 'Início da navegação')}
      <span class="barra-nav__contador">${pos} / ${m.total}</span>
      ${botao(prox, 'barra-nav__passo', '▶', prox ? prox.curto : 'Fim da navegação')}
    </div>
    <span class="barra-nav__dica">use ← →</span>
  </div>
</nav>`;
}

/** Painel lateral com a árvore inteira do site. */
function mapaSite(ctx, no) {
  const m = ctx.mapa;
  const itens = m.ordem
    .map((id) => {
      const n = m.porId[id];
      const atual = no && n.id === no.id;
      return `<li style="--nivel:${n.nivel}${n.cor ? `;--equipe:${e(n.cor)}` : ''}">
        <a href="${e(u(ctx, n.url))}"${atual ? ' aria-current="page" class="atual"' : ''}>${
        n.cor ? '<span class="ponto" aria-hidden="true"></span>' : ''
      }${e(n.curto)}</a>
      </li>`;
    })
    .join('\n      ');

  return `<nav class="mapa" id="mapa-site" aria-label="Todos os tópicos" hidden>
  <div class="mapa__cabeca">
    <h2>Todos os tópicos</h2>
    <button class="mapa__fechar" type="button" title="Fechar (Esc)"><span aria-hidden="true">✕</span><span class="oculto-visual">Fechar o mapa</span></button>
  </div>
  <ul class="mapa__lista">
      ${itens}
  </ul>
</nav>
<div class="veu" hidden></div>`;
}

function rodape(ctx) {
  const s = ctx.site;
  const contato = s.contato || {};
  const colunas = [];

  colunas.push(`<div>
      <h2>${e(s.nome)}</h2>
      <p class="rodape__texto">${e(s.resumoRodape || s.descricao || '')}</p>
      ${
        s.redes.length
          ? `<ul class="redes">${s.redes
              .map((r) => `<li><a href="${e(r.url)}"${externo(r.url)}>${e(r.rotulo)}</a></li>`)
              .join('')}</ul>`
          : ''
      }
    </div>`);

  colunas.push(`<div>
      <h2>Equipes</h2>
      <ul>${ctx.equipes
        .map((eq) => `<li><a href="${e(u(ctx, eq.url))}">${e(eq.nome)}</a></li>`)
        .join('')}</ul>
    </div>`);

  const linksContato = [];
  if (contato.email) linksContato.push(`<li><a href="mailto:${e(contato.email)}">${e(contato.email)}</a></li>`);
  if (contato.telefone) linksContato.push(`<li>${e(contato.telefone)}</li>`);
  if (contato.endereco) linksContato.push(`<li>${e(contato.endereco)}</li>`);
  if (linksContato.length) {
    colunas.push(`<div><h2>Contato</h2><ul>${linksContato.join('')}</ul></div>`);
  }

  return `<footer class="rodape">
  <div class="faixa">
    <div class="rodape__grade">
      ${colunas.join('\n      ')}
    </div>
    <div class="rodape__nota">
      <span>${e(s.universidade)}</span>
    </div>
  </div>
</footer>`;
}

function externo(url) {
  return /^https?:/i.test(url) ? ' target="_blank" rel="noopener"' : '';
}

function caixaVazia(ctx, texto) {
  if (!ctx.rascunho) return '';
  return `<p class="vazio">${texto}</p>`;
}

// ------------------------------------------------------------ página inicial

export function paginaInicial(ctx) {
  const s = ctx.site;
  // Os numeros do site.yml mandam. Sem eles, o site conta o que consegue contar.
  const totalEscolas = new Set(ctx.equipes.map((eq) => eq.escola).filter(Boolean)).size;
  const totalConquistas = ctx.equipes.reduce((n, eq) => n + eq.conquistas.length, 0);

  const contadores = s.numeros?.length
    ? s.numeros.map((n) => [n.valor, n.rotulo])
    : [
        [ctx.equipes.length, ctx.equipes.length === 1 ? 'equipe' : 'equipes'],
        [totalEscolas, totalEscolas === 1 ? 'instituição' : 'instituições'],
        [totalConquistas, totalConquistas === 1 ? 'conquista' : 'conquistas'],
      ].filter(([n]) => n > 0);

  const recentes = ctx.noticias.slice(0, 5);

  const corpo = `
<section class="abertura">
  <div class="faixa abertura__grade">
    <div>
      <h1>${e(s.titulo)}</h1>
      <div class="abertura__texto">${s.chamada ? `<p>${e(s.chamada)}</p>` : s.descricaoHtml}</div>
    </div>
    <div class="abertura__lado">
      ${s.sobreResumo ? `<p>${e(s.sobreResumo)}</p>` : ''}
      <div class="contagem">
        ${contadores
          .map(([n, rotulo]) => `<div><b>${n}</b><span>${e(rotulo)}</span></div>`)
          .join('\n        ')}
      </div>
    </div>
  </div>
</section>

<section id="equipes" aria-label="Equipes">
  <div class="faixa">
    <div class="equipes-grade">
      ${ctx.equipes.map((eq, i) => placa(ctx, eq, i)).join('\n      ')}
    </div>
  </div>
</section>

${
  recentes.length
    ? `<section class="secao">
  <div class="faixa">
    <div class="secao__cabeca">
      <h2>Últimas notícias</h2>
    </div>
    <ul class="noticias">
      ${recentes.map((n) => itemNoticia(ctx, n)).join('\n      ')}
    </ul>
    ${
      ctx.noticias.length > recentes.length
        ? `<p style="margin-top:1.5rem"><a class="botao botao--vazado" href="${e(
            u(ctx, '/noticias/')
          )}">Ver todas as notícias</a></p>`
        : ''
    }
  </div>
</section>`
    : caixaVazia(
        ctx,
        'Nenhuma notícia publicada ainda. Crie um arquivo <code>AAAA-MM-DD-titulo.md</code> dentro de <code>noticias/</code> na pasta de uma equipe.'
      )
}

${
  s.patrocinadoresProntos?.length
    ? `<section class="secao">
  <div class="faixa">
    <div class="secao__cabeca"><h2>Quem apoia o grupo</h2></div>
    <div class="apoio">${s.patrocinadoresProntos.map((p) => apoiador(ctx, p)).join('')}</div>
  </div>
</section>`
    : ''
}
`;

  return layout(ctx, {
    titulo: s.titulo,
    descricao: s.descricao || s.chamada,
    corpo,
    pagina: 'inicio',
    noId: 'inicio',
  });
}

function placa(ctx, eq, i) {
  const numeros = [];
  if (eq.estudantes?.quantidade) {
    numeros.push(`<span><b>${eq.estudantes.quantidade}</b> ${eq.estudantes.quantidade === 1 ? 'estudante' : 'estudantes'}</span>`);
  }
  if (eq.projetos.length) numeros.push(`<span><b>${eq.projetos.length}</b> ${eq.projetos.length === 1 ? 'trabalho' : 'trabalhos'}</span>`);
  if (eq.conquistas.length) numeros.push(`<span><b>${eq.conquistas.length}</b> ${eq.conquistas.length === 1 ? 'conquista' : 'conquistas'}</span>`);

  return `<a class="placa" data-zoom href="${e(u(ctx, eq.url))}" style="${e(estiloEquipe(eq))};--i:${i}">
        ${simbolo(ctx, eq, 'placa__simbolo', i < 6)}
        <span class="placa__corpo">
          <span class="placa__nome">${e(eq.nome)}</span>
          ${eq.categoria ? `<span class="placa__categoria">${e(eq.categoria)}</span>` : ''}
          ${eq.escola ? `<span class="placa__escola">${e(eq.escola)}</span>` : ''}
          ${
            eq.resumo
              ? `<span class="placa__resumo">${e(eq.resumo)}</span>`
              : eq.vazia
              ? '<span class="placa__espera">Página em construção</span>'
              : ''
          }
          ${numeros.length ? `<span class="placa__numeros">${numeros.join('')}</span>` : ''}
        </span>
      </a>`;
}

function itemNoticia(ctx, n, { mostrarEquipe = true } = {}) {
  return `<li class="noticia" data-zoom data-url="${e(u(ctx, n.url))}" style="--equipe:${e(n.equipe.cor)}">
        <time datetime="${e(n.dataISO)}">${e(n.dataTexto || 'sem data')}</time>
        <div>
          <h3><a href="${e(u(ctx, n.url))}">${e(n.titulo)}</a></h3>
          ${n.resumo ? `<p>${e(n.resumo)}</p>` : ''}
        </div>
        ${
          mostrarEquipe
            ? `<a class="selo" href="${e(u(ctx, '/equipes/' + n.equipe.slug + '/'))}">${e(n.equipe.nome)}</a>`
            : '<span></span>'
        }
      </li>`;
}

function apoiador(ctx, p) {
  const miolo = p.logoPronta
    ? img(ctx, p.logoPronta, { sizes: '180px', alt: p.nome })
    : `<span>${e(p.nome)}</span>`;
  return p.site
    ? `<a href="${e(p.site)}"${externo(p.site)} title="${e(p.nome)}">${miolo}</a>`
    : `<span title="${e(p.nome)}">${miolo}</span>`;
}

// -------------------------------------------------------------- página equipe

export function paginaEquipe(ctx, eq) {
  const secoes = [];
  const ancoras = [];

  if (eq.descricaoHtml) {
    ancoras.push(['sobre', 'Sobre']);
    secoes.push(`<section class="secao" id="sobre">
  <div class="faixa">
    <div class="secao__cabeca"><h2>Sobre a equipe</h2></div>
    <div class="prosa">${eq.descricaoHtml}</div>
  </div>
</section>`);
  } else {
    secoes.push(
      vazioSecao(
        ctx,
        `Sem descrição. Preencha o campo <code>descricao:</code> em <code>conteudo/equipes/${e(
          eq.nomePasta
        )}/equipe.yml</code>.`
      )
    );
  }

  if (eq.projetos.length) {
    ancoras.push(['robos', 'Projetos']);
    secoes.push(`<section class="secao" id="robos">
  <div class="faixa">
    <div class="secao__cabeca"><h2>Robôs e pesquisas</h2></div>
    <div class="projetos">
      ${eq.projetos.map((p) => cartaoProjeto(ctx, p)).join('\n      ')}
    </div>
  </div>
</section>`);
  } else {
    secoes.push(
      vazioSecao(
        ctx,
        `Nenhum robô cadastrado. Crie um arquivo <code>.md</code> dentro de <code>conteudo/equipes/${e(
          eq.nomePasta
        )}/projetos/</code> e coloque uma foto com o mesmo nome ao lado dele.`
      )
    );
  }

  if (eq.supervisao.length || eq.estudantes) {
    ancoras.push(['equipe', 'A equipe']);
    // "10 alunas do 5º e 6º ano" usa a propria descricao; sem ela, cai em "estudantes".
    const est = eq.estudantes;
    const linhaEstudantes = est
      ? `<p class="turma">${est.quantidade ? `<b>${est.quantidade}</b> ` : ''}${
          est.descricao
            ? e(est.descricao)
            : est.quantidade === 1
            ? 'estudante'
            : 'estudantes'
        }</p>`
      : '';
    secoes.push(`<section class="secao" id="equipe">
  <div class="faixa">
    <div class="secao__cabeca"><h2>A equipe</h2></div>
    ${linhaEstudantes}
    ${
      eq.supervisao.length
        ? `<h3 class="subtitulo">Supervisão</h3>
    <ul class="pessoas">
      ${eq.supervisao.map((m) => cartaoPessoa(ctx, m)).join('\n      ')}
    </ul>`
        : ''
    }
  </div>
</section>`);
  } else {
    secoes.push(
      vazioSecao(
        ctx,
        `Sem informação de equipe. Preencha <code>estudantes:</code> e <code>supervisao:</code> em <code>conteudo/equipes/${e(
          eq.nomePasta
        )}/equipe.yml</code>.`
      )
    );
  }

  if (eq.conquistas.length) {
    ancoras.push(['conquistas', 'Conquistas']);
    secoes.push(`<section class="secao" id="conquistas">
  <div class="faixa">
    <div class="secao__cabeca"><h2>Conquistas</h2></div>
    <table class="registros">
      <thead><tr><th scope="col">Ano</th><th scope="col">Competição</th><th scope="col">Resultado</th></tr></thead>
      <tbody>
        ${eq.conquistas
          .map(
            (c) => `<tr>
          <td class="ano">${e(c.ano)}</td>
          <td>${e(c.evento)}${c.local ? `<br><span style="color:var(--tinta-3);font-size:.875rem">${e(c.local)}</span>` : ''}</td>
          <td class="resultado">${e(c.resultado)}</td>
        </tr>`
          )
          .join('\n        ')}
      </tbody>
    </table>
  </div>
</section>`);
  }

  if (eq.publicacoes.length) {
    ancoras.push(['trabalhos', 'Publicações']);
    secoes.push(`<section class="secao" id="trabalhos">
  <div class="faixa">
    <div class="secao__cabeca">
      <h2>Publicações</h2>
      <p>Artigos e resumos publicados sobre o trabalho da equipe.</p>
    </div>
    <ul class="trabalhos">
      ${eq.publicacoes.map((p) => itemTrabalho(ctx, p)).join('\n      ')}
    </ul>
  </div>
</section>`);
  }

  if (eq.noticias.length) {
    ancoras.push(['noticias', 'Notícias']);
    secoes.push(`<section class="secao" id="noticias">
  <div class="faixa">
    <div class="secao__cabeca"><h2>Notícias da equipe</h2></div>
    <ul class="noticias">
      ${eq.noticias.slice(0, 8).map((n) => itemNoticia(ctx, n, { mostrarEquipe: false })).join('\n      ')}
    </ul>
  </div>
</section>`);
  }

  if (eq.registros?.length) {
    ancoras.push(['registros', 'Registros']);
    secoes.push(`<section class="secao" id="registros">
  <div class="faixa">
    <div class="secao__cabeca">
      <h2>Registros da equipe</h2>
      <p>O que a equipe fez ao longo da temporada: eventos, visitas, treinos e competições.</p>
    </div>
    ${eq.registros
      .map(
        (temporada) => `<div class="temporada">
      ${temporada.titulo ? `<h3 class="temporada__titulo">${e(temporada.titulo)}</h3>` : ''}
      <div class="registros-grade">
        ${temporada.itens.map((item) => cartaoRegistro(ctx, item)).join('\n        ')}
      </div>
    </div>`
      )
      .join('\n    ')}
  </div>
</section>`);
  }

  if (eq.cadernos?.length) {
    ancoras.push(['cadernos', 'Cadernos']);
    secoes.push(`<section class="secao" id="cadernos">
  <div class="faixa">
    <div class="painel painel--destaque">
      <div class="secao__cabeca">
        <h2 style="font-size:1.5rem">Cadernos da equipe</h2>
        <p>Os documentos que a ${e(eq.nome)} entrega em cada dimensão avaliada no torneio.</p>
      </div>
      <div class="cadernos">
        ${eq.cadernos.map((c) => cartaoCaderno(ctx, c)).join('\n        ')}
      </div>
    </div>
  </div>
</section>`);
  }

  if (eq.galeriaPronta?.length) {
    ancoras.push(['galeria', 'Galeria']);
    secoes.push(`<section class="secao" id="galeria">
  <div class="faixa">
    <div class="secao__cabeca"><h2>Galeria</h2></div>
    ${eq.galeriaPronta
      .map(
        (album) => `<div class="album">
      ${album.titulo ? `<h3 class="album__titulo">${e(album.titulo)}</h3>` : ''}
      <div class="galeria" data-galeria>
        ${album.prontas.map((g) => itemGaleria(ctx, g)).join('\n        ')}
      </div>
    </div>`
      )
      .join('\n    ')}
  </div>
</section>`);
  }

  if (eq.patrocinadoresProntos?.length) {
    secoes.push(`<section class="secao" id="apoio">
  <div class="faixa">
    <div class="secao__cabeca"><h2>Quem apoia a equipe</h2></div>
    <div class="apoio">${eq.patrocinadoresProntos.map((p) => apoiador(ctx, p)).join('')}</div>
  </div>
</section>`);
  }

  const corpo = `
${capaEquipe(ctx, eq)}
${
  ancoras.length > 1
    ? `<nav class="ancoras" aria-label="Seções da equipe"><div class="faixa"><ul>
  ${ancoras.map(([id, rotulo]) => `<li><a href="#${id}">${e(rotulo)}</a></li>`).join('\n  ')}
</ul></div></nav>`
    : ''
}
${
  eq.vazia
    ? `<section class="secao"><div class="faixa"><div class="prosa"><p>Esta equipe está montando a página dela. Volte em breve.</p></div></div></section>`
    : secoes.filter(Boolean).join('\n')
}
`;

  return layout(ctx, {
    titulo: eq.nome,
    descricao: eq.resumo || `${eq.nome}, equipe de robótica da ${ctx.site.universidade}.`,
    corpo,
    pagina: 'equipes',
    equipe: eq,
    noId: `eq-${eq.slug}`,
    capaSocial: eq.capaPronta?.src || eq.logoPronta?.src,
  });
}

function capaEquipe(ctx, eq) {
  return `<section class="equipe-capa alvo-zoom">
  ${eq.capaPronta ? img(ctx, eq.capaPronta, { sizes: '100vw', classe: 'equipe-capa__foto', prioridade: true, alt: '' }) : ''}
  <div class="faixa equipe-capa__interna">
    ${simbolo(ctx, eq, 'equipe-capa__simbolo', true)}
    <div class="equipe-capa__texto">
      ${eq.categoria ? `<p class="equipe-capa__categoria">${e(eq.categoria)}</p>` : ''}
      <h1>${e(eq.nome)}</h1>
      ${eq.lema ? `<p class="equipe-capa__lema">${e(eq.lema)}</p>` : ''}
      ${
        eq.escola || eq.cidade || eq.fundacao
          ? `<dl class="identificacao">
        ${eq.escola ? `<div><dt>Onde funciona</dt><dd>${e(eq.escola)}</dd></div>` : ''}
        ${eq.cidade ? `<div><dt>Cidade</dt><dd>${e(eq.cidade)}</dd></div>` : ''}
        ${eq.fundacao ? `<div><dt>Desde</dt><dd>${e(eq.fundacao)}</dd></div>` : ''}
      </dl>`
          : ''
      }
      ${
        eq.redes.length
          ? `<ul class="redes">${eq.redes
              .map((r) => `<li><a href="${e(r.url)}"${externo(r.url)}>${e(r.rotulo)}</a></li>`)
              .join('')}</ul>`
          : ''
      }
    </div>
  </div>
</section>`;
}

function vazioSecao(ctx, texto) {
  if (!ctx.rascunho) return '';
  return `<section class="secao"><div class="faixa"><p class="vazio">${texto}</p></div></section>`;
}

function cartaoProjeto(ctx, p) {
  const meta = [];
  if (p.tipo) meta.push(`<span class="marcador">${e(p.tipo)}</span>`);
  if (p.ano) meta.push(`<span>${e(p.ano)}</span>`);
  if (p.status) meta.push(`<span>${e(p.status)}</span>`);

  return `<a class="projeto" data-zoom href="${e(u(ctx, p.url))}">
        ${
          p.imagensProntas?.[0]
            ? img(ctx, p.imagensProntas[0], { sizes: '(max-width: 700px) 100vw, 320px', classe: 'projeto__foto' })
            : '<span class="projeto__vazio"></span>'
        }
        <span class="projeto__corpo">
          <span class="projeto__nome">${e(p.nome)}</span>
          ${meta.length ? `<span class="projeto__meta">${meta.join('')}</span>` : ''}
          ${p.resumo ? `<span class="projeto__resumo">${e(p.resumo)}</span>` : ''}
        </span>
      </a>`;
}

/** Um acontecimento da temporada: foto, categoria, título e resumo. */
function cartaoRegistro(ctx, item) {
  const meta = [];
  if (item.dataTexto) meta.push(`<time datetime="${e(item.dataISO)}">${e(item.dataTexto)}</time>`);

  return `<article class="registro">
          ${
            item.imagensProntas?.[0]
              ? img(ctx, item.imagensProntas[0], {
                  sizes: '(max-width: 700px) 100vw, 380px',
                  classe: 'registro__foto',
                })
              : '<span class="projeto__vazio registro__foto" aria-hidden="true"></span>'
          }
          <div class="registro__corpo">
            ${item.tipo ? `<p class="registro__tipo">${e(item.tipo)}</p>` : ''}
            <h4 class="registro__titulo">${e(item.titulo)}</h4>
            ${meta.length ? `<p class="registro__meta">${meta.join('')}</p>` : ''}
            ${item.resumo ? `<p class="registro__resumo">${e(item.resumo)}</p>` : ''}
            ${
              item.corpoHtml
                ? `<details class="registro__mais">
              <summary>Ler mais</summary>
              <div class="prosa">${item.corpoHtml}</div>
            </details>`
                : ''
            }
          </div>
        </article>`;
}

/** Um caderno do torneio: capa, nome e o botão que abre o documento. */
function cartaoCaderno(ctx, c) {
  const destino = c.arquivoUrl ? u(ctx, c.arquivoUrl) : c.link;
  const capa = c.capaPronta
    ? img(ctx, c.capaPronta, { sizes: '(max-width: 700px) 100vw, 320px', classe: 'caderno__capa', alt: '' })
    : '<span class="projeto__vazio caderno__capa" aria-hidden="true"></span>';

  return `<div class="caderno">
          ${capa}
          <div class="caderno__rodape">
            <span class="caderno__nome">${e(c.nome)}</span>
            ${
              destino
                ? `<a class="botao botao--vazado caderno__botao" href="${e(destino)}"${externo(destino)}>Caderno <span aria-hidden="true">↗</span><span class="oculto-visual"> da ${e(c.nome)}</span></a>`
                : ''
            }
          </div>
          ${c.descricao ? `<p class="caderno__texto">${e(c.descricao)}</p>` : ''}
        </div>`;
}

function cartaoPessoa(ctx, m) {
  const iniciais = m.nome.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
  return `<li class="pessoa">
        ${
          m.fotoPronta
            ? img(ctx, m.fotoPronta, { sizes: '(max-width: 600px) 45vw, 160px', alt: m.nome })
            : `<span class="pessoa__vazio" aria-hidden="true">${e(iniciais)}</span>`
        }
        <b>${e(m.nome)}</b>
        ${m.funcao ? `<span class="funcao">${e(m.funcao)}</span>` : ''}
      </li>`;
}

function itemTrabalho(ctx, p) {
  const partes = [];
  if (p.autores) partes.push(`${e(p.autores)}.`);
  partes.push(`<span class="titulo">${e(p.titulo)}</span>.`);
  if (p.veiculo) partes.push(`<span class="fonte">${e(p.veiculo)}</span>.`);
  if (p.tipo) partes.push(`${e(p.tipo)}.`);
  if (p.ano) partes.push(`<span class="ano">${e(p.ano)}</span>.`);
  const destinos = [];
  if (p.arquivoUrl) destinos.push(`<a href="${e(u(ctx, p.arquivoUrl))}">Ler o PDF</a>`);
  if (p.link) destinos.push(`<a href="${e(p.link)}"${externo(p.link)}>Acessar</a>`);
  return `<li>${partes.join(' ')}${destinos.length ? ` ${destinos.join(' · ')}` : ''}</li>`;
}

function itemGaleria(ctx, g) {
  return `<button type="button" data-item>${img(ctx, g, {
    sizes: '(max-width: 700px) 50vw, 240px',
  }).replace('<img ', `<img data-cheia="${e(u(ctx, g.src))}" `)}</button>`;
}

// ------------------------------------------------------------ página projeto

export function paginaProjeto(ctx, eq, p) {
  const extras = p.imagensProntas?.slice(1) ?? [];
  const corpo = `
<section class="equipe-capa alvo-zoom" style="padding-bottom:0">
  <div class="faixa equipe-capa__interna" style="padding-block:2rem 1.5rem">
    ${simbolo(ctx, eq, 'placa__simbolo')}
    <div class="equipe-capa__texto">
      <p class="equipe-capa__categoria"><a href="${e(u(ctx, eq.url))}" style="text-decoration:none">${e(eq.nome)}</a></p>
      <h1>${e(p.nome)}</h1>
    </div>
  </div>
</section>

<section class="secao" style="border-top:none">
  <div class="faixa projeto-layout">
    <div>
      ${
        p.imagensProntas?.[0]
          ? img(ctx, p.imagensProntas[0], { sizes: '(max-width: 880px) 100vw, 760px', classe: 'artigo-capa', prioridade: true })
          : ''
      }
      <div class="prosa">${p.corpoHtml || `<p>${e(p.resumo)}</p>`}</div>
      ${
        extras.length
          ? `<div class="galeria" data-galeria style="margin-top:2rem">${extras
              .map((g) => itemGaleria(ctx, g))
              .join('')}</div>`
          : ''
      }
    </div>
    <aside>
      ${
        p.specs.length || p.tipo || p.ano || p.status
          ? `<div class="painel">
        <h2 style="font-size:1rem;margin-bottom:.6rem">Ficha técnica</h2>
        <table class="ficha">
          <tbody>
            ${[
              p.tipo ? { rotulo: 'Categoria', valor: p.tipo } : null,
              p.ano ? { rotulo: 'Ano', valor: p.ano } : null,
              p.status ? { rotulo: 'Situação', valor: p.status } : null,
              ...p.specs,
            ]
              .filter(Boolean)
              .map((s) => `<tr><th scope="row">${e(s.rotulo)}</th><td>${e(s.valor)}</td></tr>`)
              .join('\n            ')}
          </tbody>
        </table>
      </div>`
          : ''
      }
      <p style="margin-top:1.25rem"><a class="botao botao--vazado" href="${e(u(ctx, eq.url))}#robos">Ver tudo da ${e(eq.nome)}</a></p>
    </aside>
  </div>
</section>
`;

  return layout(ctx, {
    titulo: `${p.nome} — ${eq.nome}`,
    descricao: p.resumo,
    corpo,
    pagina: 'equipes',
    equipe: eq,
    noId: `pj-${eq.slug}-${p.slug}`,
    capaSocial: p.imagensProntas?.[0]?.src,
  });
}

// ------------------------------------------------------------ página notícia

export function paginaNoticia(ctx, eq, n) {
  const extras = n.imagensProntas?.slice(1) ?? [];
  const corpo = `
<article class="secao alvo-zoom" style="border-top:none;padding-top:clamp(2rem,5vw,3.5rem)">
  <div class="faixa">
    <div style="max-width:72ch">
      <p class="equipe-capa__categoria" style="margin-bottom:.4rem">
        <a href="${e(u(ctx, eq.url))}" style="text-decoration:none">${e(eq.nome)}</a>
      </p>
      <h1 style="font-size:clamp(1.9rem,4.6vw,3rem);font-weight:740;font-stretch:116%;letter-spacing:-.033em">${e(n.titulo)}</h1>
      <p style="margin-top:.8rem;color:var(--tinta-3);font-size:.9375rem">
        <time datetime="${e(n.dataISO)}">${e(n.dataTexto)}</time>
      </p>
    </div>
    <div style="max-width:72ch;margin-top:2rem">
      ${
        n.imagensProntas?.[0]
          ? img(ctx, n.imagensProntas[0], { sizes: '(max-width: 900px) 100vw, 760px', classe: 'artigo-capa', prioridade: true })
          : ''
      }
      <div class="prosa">${n.corpoHtml}</div>
      ${
        extras.length
          ? `<div class="galeria" data-galeria style="margin-top:2rem">${extras.map((g) => itemGaleria(ctx, g)).join('')}</div>`
          : ''
      }
      <p style="margin-top:2.25rem"><a class="botao botao--vazado" href="${e(u(ctx, '/noticias/'))}">Voltar para as notícias</a></p>
    </div>
  </div>
</article>
`;

  return layout(ctx, {
    titulo: n.titulo,
    descricao: n.resumo,
    corpo,
    pagina: 'noticias',
    equipe: eq,
    noId: `nt-${eq.slug}-${n.slug}`,
    capaSocial: n.imagensProntas?.[0]?.src,
  });
}

// ------------------------------------------------------------- lista notícias

export function paginaNoticias(ctx) {
  const corpo = `
<section class="abertura" style="padding-bottom:1rem">
  <div class="faixa">
    <h1 style="font-size:clamp(2.2rem,5.5vw,3.6rem)">Notícias</h1>
    <p class="abertura__texto" style="margin-top:1rem">O que as equipes andam fazendo: competições, projetos novos e o dia a dia do laboratório.</p>
  </div>
</section>
<section class="secao" style="border-top:none">
  <div class="faixa">
    ${
      ctx.noticias.length
        ? `<ul class="noticias">${ctx.noticias.map((n) => itemNoticia(ctx, n)).join('\n      ')}</ul>`
        : `<p class="vazio">Nenhuma notícia publicada ainda.</p>`
    }
  </div>
</section>
`;
  return layout(ctx, { titulo: 'Notícias', corpo, pagina: 'noticias', noId: 'noticias' });
}

// ------------------------------------------------------------ página trabalhos

export function paginaTrabalhos(ctx) {
  const doProjeto = ctx.site.publicacoes ?? [];
  const porEquipe = ctx.equipes.filter((eq) => eq.publicacoes.length);

  const corpo = `
<section class="abertura" style="padding-bottom:1rem">
  <div class="faixa">
    <h1 style="font-size:clamp(2.2rem,5.5vw,3.6rem)">Trabalhos e publicações</h1>
    <p class="abertura__texto" style="margin-top:1rem">
      Artigos, resumos e relatos produzidos no projeto — por docentes, por graduandos
      e pelas próprias equipes.
    </p>
  </div>
</section>

${
  doProjeto.length
    ? `<section class="secao" style="border-top:none">
  <div class="faixa">
    <div class="secao__cabeca"><h2>Do projeto</h2></div>
    <ul class="trabalhos">
      ${doProjeto.map((p) => itemTrabalho(ctx, p)).join('\n      ')}
    </ul>
  </div>
</section>`
    : ''
}

${porEquipe
  .map(
    (eq) => `<section class="secao" style="--equipe:${e(eq.cor)}">
  <div class="faixa">
    <div class="secao__cabeca">
      <h2><a href="${e(u(ctx, eq.url))}" style="text-decoration:none">${e(eq.nome)}</a></h2>
    </div>
    <ul class="trabalhos">
      ${eq.publicacoes.map((p) => itemTrabalho(ctx, p)).join('\n      ')}
    </ul>
  </div>
</section>`
  )
  .join('\n')}

${
  !doProjeto.length && !porEquipe.length
    ? `<section class="secao" style="border-top:none"><div class="faixa">
  <p class="vazio">Nenhum trabalho cadastrado ainda.</p>
</div></section>`
    : ''
}
`;
  return layout(ctx, {
    titulo: 'Trabalhos e publicações',
    descricao: 'Artigos, resumos e relatos produzidos no projeto.',
    corpo,
    pagina: 'trabalhos',
    noId: 'trabalhos',
  });
}

// ---------------------------------------------------------------- página sobre

export function paginaSobre(ctx) {
  const s = ctx.site;
  const corpo = `
<section class="abertura" style="padding-bottom:1rem">
  <div class="faixa">
    <h1 style="font-size:clamp(2.2rem,5.5vw,3.6rem)">Sobre o grupo</h1>
  </div>
</section>
<section class="secao" style="border-top:none">
  <div class="faixa">
    <div class="prosa">${s.sobreHtml || s.descricaoHtml || '<p>Preencha o campo <code>sobre:</code> em <code>conteudo/site.yml</code>.</p>'}</div>
  </div>
</section>
${
  s.coordenacao?.length
    ? `<section class="secao">
  <div class="faixa">
    <div class="secao__cabeca"><h2>Quem coordena</h2></div>
    <ul class="pessoas">
      ${s.coordenacao.map((m) => cartaoPessoa(ctx, m)).join('\n      ')}
    </ul>
  </div>
</section>`
    : ''
}
${
  s.contato?.email
    ? `<section class="secao">
  <div class="faixa">
    <div class="secao__cabeca"><h2>Quer entrar para uma equipe?</h2>
    <p>Escreva para a gente contando qual equipe te interessa e em que curso você está.</p></div>
    <a class="botao" href="mailto:${e(s.contato.email)}">Falar com o grupo</a>
  </div>
</section>`
    : ''
}
`;
  return layout(ctx, { titulo: 'Sobre', corpo, pagina: 'sobre', noId: 'sobre' });
}

export function pagina404(ctx) {
  const corpo = `
<section class="abertura">
  <div class="faixa">
    <h1 style="font-size:clamp(2.2rem,5.5vw,3.6rem)">Página não encontrada</h1>
    <p class="abertura__texto" style="margin-top:1rem">O endereço que você abriu não existe mais ou foi digitado errado.</p>
    <p style="margin-top:1.5rem"><a class="botao" href="${e(u(ctx, '/'))}">Ir para a página inicial</a></p>
  </div>
</section>`;
  return layout(ctx, { titulo: 'Página não encontrada', corpo });
}

export function favicon(cor) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="${cor}"/>
  <rect x="16" y="20" width="32" height="24" rx="7" fill="rgba(255,255,255,.92)"/>
  <circle cx="26" cy="31" r="3.4" fill="${cor}"/>
  <circle cx="38" cy="31" r="3.4" fill="${cor}"/>
  <rect x="26" y="37" width="12" height="2.6" rx="1.3" fill="${cor}" opacity=".55"/>
  <rect x="30.6" y="11" width="2.8" height="9" rx="1.4" fill="rgba(255,255,255,.92)"/>
  <circle cx="32" cy="10" r="3.2" fill="rgba(255,255,255,.92)"/>
</svg>`;
}
