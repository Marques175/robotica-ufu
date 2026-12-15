/**
 * O mapa transforma o site numa arvore navegavel, como um livro:
 * cada pagina sabe quem e o pai dela, quem sao os filhos, e qual vem
 * antes e depois na leitura em profundidade.
 *
 * E isso que alimenta a trilha no topo, a barra de baixo (Subir, anterior,
 * proximo) e o painel com todos os topicos.
 */
export function montarMapa(dados) {
  const nos = [];
  const add = (no) => { nos.push(no); return no; };

  add({ id: 'inicio', pai: null, url: '/', titulo: dados.site.titulo, curto: 'Início' });

  for (const eq of dados.equipes) {
    const idEq = `eq-${eq.slug}`;
    add({ id: idEq, pai: 'inicio', url: eq.url, titulo: eq.nome, curto: eq.nome, cor: eq.cor });

    for (const p of eq.projetos) {
      add({ id: `pj-${eq.slug}-${p.slug}`, pai: idEq, url: p.url, titulo: p.nome, curto: p.nome, cor: eq.cor });
    }
    for (const n of eq.noticias) {
      add({ id: `nt-${eq.slug}-${n.slug}`, pai: idEq, url: n.url, titulo: n.titulo, curto: n.titulo, cor: eq.cor });
    }
  }

  add({ id: 'noticias', pai: 'inicio', url: '/noticias/', titulo: 'Notícias', curto: 'Notícias' });
  add({ id: 'trabalhos', pai: 'inicio', url: '/trabalhos/', titulo: 'Trabalhos e publicações', curto: 'Trabalhos' });
  add({ id: 'sobre', pai: 'inicio', url: '/sobre/', titulo: 'Sobre o projeto', curto: 'Sobre' });

  const porId = Object.fromEntries(nos.map((n) => [n.id, n]));
  const filhos = (id) => nos.filter((n) => n.pai === id);

  // Ordem de leitura: raiz, depois cada ramo inteiro antes de passar para o proximo.
  const ordem = [];
  (function percorre(id) {
    ordem.push(id);
    for (const f of filhos(id)) percorre(f.id);
  })('inicio');

  const nivel = (no) => {
    let k = 0;
    let n = no;
    while (n.pai) { n = porId[n.pai]; k++; }
    return k;
  };

  const caminho = (no) => {
    const c = [no];
    let n = no;
    while (n.pai) { n = porId[n.pai]; c.unshift(n); }
    return c;
  };

  for (const n of nos) n.nivel = nivel(n);

  return {
    nos,
    porId,
    filhos,
    ordem,
    caminho,
    posicao: (id) => ordem.indexOf(id),
    total: ordem.length,
    anterior: (id) => { const i = ordem.indexOf(id); return i > 0 ? porId[ordem[i - 1]] : null; },
    proximo: (id) => { const i = ordem.indexOf(id); return i >= 0 && i < ordem.length - 1 ? porId[ordem[i + 1]] : null; },
  };
}
