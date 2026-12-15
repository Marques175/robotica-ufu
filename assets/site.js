// Menu em telas estreitas
(() => {
  const botao = document.querySelector('.menu-botao');
  const menu = document.getElementById('menu-principal');
  if (!botao || !menu) return;

  const estreito = () => window.matchMedia('(max-width: 760px)').matches;
  const ajustar = () => {
    if (estreito()) {
      menu.hidden = botao.getAttribute('aria-expanded') !== 'true';
    } else {
      menu.hidden = false;
    }
  };

  botao.addEventListener('click', () => {
    const aberto = botao.getAttribute('aria-expanded') === 'true';
    botao.setAttribute('aria-expanded', String(!aberto));
    ajustar();
  });

  document.addEventListener('click', (e) => {
    if (!estreito()) return;
    if (menu.contains(e.target) || botao.contains(e.target)) return;
    botao.setAttribute('aria-expanded', 'false');
    ajustar();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && botao.getAttribute('aria-expanded') === 'true') {
      botao.setAttribute('aria-expanded', 'false');
      ajustar();
      botao.focus();
    }
  });

  window.addEventListener('resize', ajustar);
  ajustar();
})();

// Mapa do site: painel lateral com a árvore inteira
(() => {
  const painel = document.getElementById('mapa-site');
  const botao = document.querySelector('.mapa-botao');
  const veu = document.querySelector('.veu');
  if (!painel || !botao || !veu) return;

  let devolverFoco = null;
  const aberto = () => painel.classList.contains('aberto');

  function abrir() {
    devolverFoco = document.activeElement;
    painel.hidden = false;
    veu.hidden = false;
    requestAnimationFrame(() => painel.classList.add('aberto'));
    botao.setAttribute('aria-expanded', 'true');
    (painel.querySelector('a.atual') || painel.querySelector('a'))?.focus();
  }

  function fechar() {
    if (!aberto()) return;
    painel.classList.remove('aberto');
    veu.hidden = true;
    botao.setAttribute('aria-expanded', 'false');
    const esconder = () => { painel.hidden = true; };
    matchMedia('(prefers-reduced-motion: reduce)').matches ? esconder() : setTimeout(esconder, 300);
    devolverFoco?.focus?.();
    devolverFoco = null;
  }

  botao.addEventListener('click', () => (aberto() ? fechar() : abrir()));
  veu.addEventListener('click', fechar);
  painel.querySelector('.mapa__fechar')?.addEventListener('click', fechar);
  painel.addEventListener('click', (e) => { if (e.target.closest('a')) fechar(); });

  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const digitando = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
    if (e.key === 'Escape' && aberto()) { e.preventDefault(); return fechar(); }
    if (digitando) return;
    if (e.key === 'm' || e.key === 'M') { e.preventDefault(); aberto() ? fechar() : abrir(); }
  });

  window.__fecharMapa = fechar;
})();

// Teclado: ← → andam na leitura, ↑ sobe um nível
(() => {
  const barra = document.querySelector('.barra-nav');
  if (!barra) return;
  const ir = (sel) => {
    const el = barra.querySelector(sel);
    if (el && el.tagName === 'A') el.click();
  };
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '')) return;
    if (document.querySelector('.mapa.aberto')) return;
    if (document.querySelector('dialog.lente[open]')) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); ir('.barra-nav__passos a:first-of-type'); }
    if (e.key === 'ArrowRight') { e.preventDefault(); ir('.barra-nav__passos a:last-of-type'); }
    if (e.key === 'ArrowUp') { e.preventDefault(); ir('.barra-nav__subir'); }
  });
})();

// Zoom entre páginas: o cartão clicado vira o cabeçalho da página de destino.
// Onde o navegador não tem View Transitions, nada disto roda e a navegação é normal.
(() => {
  const profundidade = (url) => {
    try {
      return new URL(url, location.href).pathname.replace(/\/+$/, '').split('/').filter(Boolean).length;
    } catch { return 0; }
  };
  const sentido = (de, para) => {
    const a = profundidade(de), b = profundidade(para);
    return b > a ? 'mergulho' : b < a ? 'subida' : 'lado';
  };
  const mesmaPagina = (a, b) => {
    try {
      const n = (u) => new URL(u, location.href).pathname.replace(/\/+$/, '') || '/';
      return n(a) === n(b);
    } catch { return false; }
  };
  const linkDe = (el) => (el.matches('a[href]') ? el : el.querySelector('a[href]'));

  function marcarZoom(el) {
    document.querySelectorAll('.alvo-zoom').forEach((x) => { x.style.viewTransitionName = 'none'; });
    document.querySelectorAll('[data-zoom-ativo]').forEach((x) => {
      x.style.viewTransitionName = '';
      x.removeAttribute('data-zoom-ativo');
    });
    el.style.viewTransitionName = 'zoom-alvo';
    el.setAttribute('data-zoom-ativo', '');
  }

  document.addEventListener('click', (e) => {
    const clicado = e.target.closest('a[href]');
    if (!clicado || clicado.classList.contains('selo')) return;
    const cartao = clicado.closest('[data-zoom]');
    if (!cartao) return;
    const principal = linkDe(cartao);
    if (!principal || !mesmaPagina(principal.href, clicado.href)) return;
    marcarZoom(cartao);
  });

  window.addEventListener('pageswap', (e) => {
    if (!e.viewTransition || !e.activation) return;
    const de = e.activation.from?.url;
    const para = e.activation.entry?.url;
    if (de && para) document.documentElement.dataset.sentido = sentido(de, para);
  });

  window.addEventListener('pagereveal', (e) => {
    if (!e.viewTransition) return;
    const act = window.navigation?.activation;
    const de = act?.from?.url;
    const para = act?.entry?.url || location.href;
    document.documentElement.dataset.sentido = de ? sentido(de, para) : 'lado';

    // Voltando para trás: o cabeçalho encolhe de volta para o cartão que o abriu.
    if (de && profundidade(de) > profundidade(para)) {
      for (const cartao of document.querySelectorAll('[data-zoom]')) {
        const link = linkDe(cartao);
        if (link && mesmaPagina(link.href, de)) { marcarZoom(cartao); break; }
      }
    }

    e.viewTransition.finished.finally(() => {
      document.querySelectorAll('[data-zoom-ativo]').forEach((x) => {
        x.style.viewTransitionName = '';
        x.removeAttribute('data-zoom-ativo');
      });
      document.querySelectorAll('.alvo-zoom').forEach((x) => { x.style.viewTransitionName = ''; });
    }).catch?.(() => {});
  });
})();

// Galeria em tela cheia
(() => {
  const galerias = document.querySelectorAll('[data-galeria]');
  if (!galerias.length) return;

  const dialogo = document.createElement('dialog');
  dialogo.className = 'lente';
  dialogo.innerHTML = `
    <img alt="">
    <div class="controles">
      <button type="button" data-anterior>Anterior</button>
      <span class="passo" aria-live="polite"></span>
      <button type="button" data-proxima>Próxima</button>
      <button type="button" data-fechar>Fechar</button>
    </div>`;
  document.body.appendChild(dialogo);

  const img = dialogo.querySelector('img');
  const passo = dialogo.querySelector('.passo');
  let itens = [];
  let indice = 0;

  function mostrar(i) {
    if (!itens.length) return;
    indice = (i + itens.length) % itens.length;
    const alvo = itens[indice];
    img.src = alvo.dataset.cheia || alvo.src;
    img.alt = alvo.alt || '';
    passo.textContent = `${indice + 1} de ${itens.length}`;
  }

  for (const galeria of galerias) {
    galeria.addEventListener('click', (e) => {
      const botao = e.target.closest('button[data-item]');
      if (!botao) return;
      itens = [...galeria.querySelectorAll('button[data-item] img')];
      mostrar(itens.indexOf(botao.querySelector('img')));
      dialogo.showModal();
    });
  }

  dialogo.querySelector('[data-anterior]').addEventListener('click', () => mostrar(indice - 1));
  dialogo.querySelector('[data-proxima]').addEventListener('click', () => mostrar(indice + 1));
  dialogo.querySelector('[data-fechar]').addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });
  dialogo.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); mostrar(indice + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); mostrar(indice - 1); }
  });
})();
