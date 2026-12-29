# Site do projeto Robótica: Ensino e Pesquisa — IME/UFU

Site estático gerado a partir de pastas. Cada equipe tem a sua pasta em
`conteudo/equipes/`; o que for colocado lá dentro vira conteúdo do site
sem ninguém precisar escrever HTML.

Se você é líder de equipe e só quer atualizar a sua página, leia
[COMO-ATUALIZAR.md](COMO-ATUALIZAR.md). Este arquivo aqui é para quem cuida
do repositório.

---

## Proteção dos estudantes

As equipes são formadas por crianças e adolescentes, e o repositório precisa ser
**público** para o GitHub Pages funcionar no plano gratuito. Por isso o gerador
foi desenhado para não ter onde guardar nome completo ou foto de estudante:

- `estudantes:` no `equipe.yml` guarda só uma contagem ("10 alunos do 6º ano").
- `supervisao:` e a pasta `supervisao/` são para pessoas adultas.
- `npm run check` acusa **erro** se encontrar fotos com nome de pessoa numa pasta
  `membros/` antiga, e lembra da autorização de uso de imagem sempre que a
  galeria tiver fotos.

Se a decisão do projeto for outra — mostrar primeiro nome, ou fotos com
autorização documentada —, isso é uma mudança consciente a combinar com as
escolas e com os responsáveis, não um padrão do site.

---

## Primeira vez

Precisa de [Node.js 20 ou mais novo](https://nodejs.org).

```bash
npm install          # instala as ferramentas (só na primeira vez)
npm run dev          # abre a pré-visualização em http://localhost:4321
```

Com o `npm run dev` rodando, qualquer arquivo que você salvar dentro de
`conteudo/` reconstrói o site e recarrega a página sozinho.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | pré-visualização local que recarrega sozinha |
| `npm run build` | gera o site final na pasta `_site/` |
| `npm run build:avulso` | o mesmo, mas com caminhos relativos: abre em qualquer pasta, até sem servidor |
| `npm run check` | lista o que está faltando ou escrito errado em cada equipe |
| `npm run nova-equipe "Nome"` | cria a pasta de uma equipe nova, já com o modelo dentro |

## Como o conteúdo vira site

```
conteudo/
├── site.yml                     projeto, textos da home, números, coordenação,
│                                publicações, contato, cor
├── logo.png                     logo do projeto (opcional)
├── publicacoes/                 PDFs dos trabalhos do projeto
├── patrocinadores/              logos de quem financia e apoia
└── equipes/
    └── 05-powerbots/
        ├── equipe.yml           ficha: nome, categoria, escola, descrição,
        │                        estudantes, supervisão, conquistas, publicações
        ├── logo.png             logo da equipe
        ├── capa.jpg             foto de fundo do topo da página (opcional)
        ├── supervisao/          "Nome Sobrenome - Função.jpg" (só adultos)
        ├── projetos/            "zoro.md" + "zoro.jpg" → robô ou pesquisa
        ├── noticias/            "2026-03-10-titulo.md" → post
        ├── registros/           diário da temporada; subpasta = temporada
        ├── cadernos/            capas dos cadernos do TBR
        ├── galeria/             fotos autorizadas → galeria
        │   └── Final Nacional/   cada subpasta vira um álbum com título
        ├── publicacoes/         PDFs de artigos e resumos
        └── patrocinadores/      logo de cada apoiador da equipe
```

As regras em uma frase cada:

- **Nome de arquivo é conteúdo.** `Fulana de Tal - Professora.jpg` vira uma
  pessoa chamada Fulana de Tal com a função Professora.
- **Foto segue o arquivo.** Uma imagem com o mesmo nome de um `.md` vira a foto
  dele; `zoro-2.jpg`, `zoro-3.jpg` entram na galeria daquele projeto.
- **Prefixo numérico só ordena.** `03_Fulana de Tal - Professora.jpg` aparece
  como "Fulana de Tal"; o `03_` serve para controlar a ordem.
- **Subpasta de `registros/` vira temporada**, a mais recente primeiro.
- **Subpasta de `galeria/` vira álbum.** O nome da pasta é o título; fotos
  soltas na raiz continuam valendo e vão para o fim.
- **Seção sem conteúdo não aparece.** Uma equipe sem galeria simplesmente não
  mostra a seção de galeria — nada quebra.
- **Imagem entra como veio do celular.** O gerador reduz, corta e converte para
  WebP em três tamanhos, e guarda em cache para não refazer a cada build.

A ordem das equipes na página inicial vem do número no começo do nome da pasta
(`01-`, `02-`, …). Para reordenar, renomeie as pastas. Para tirar uma equipe do
site, apague a pasta dela.

## Navegação em árvore com zoom

O site é lido como uma árvore: `Início › Powerbots › Coral-sol`. O gerador monta
esse mapa sozinho a partir das pastas (`scripts/lib/mapa.mjs`) e usa ele em três
lugares — a trilha no topo, a barra de baixo (`↑ Subir`, `◀`, `▶`, posição) e o
painel com todos os tópicos, que abre no botão ☰ ou na tecla **M**.

Atalhos de teclado: `←` e `→` andam na leitura, `Esc` fecha o
painel.

O zoom entre as páginas usa a **View Transitions API**: ao clicar num cartão de
equipe ou de projeto, ele se expande e vira o cabeçalho da página de destino; no
botão voltar, encolhe de volta para o cartão de onde saiu. A direção da animação
é deduzida da profundidade da URL — descer é mergulho, subir é afastamento.

O ponto importante: **isso não é uma página única**. Cada equipe, cada robô e
cada pesquisa continua tendo URL própria, que o Google indexa, que dá para
mandar num link e que funciona com o botão voltar do navegador. Onde o navegador
não suporta a animação, a navegação acontece normalmente, sem nada quebrado.

Para desligar o zoom, apague o bloco "Transição com zoom entre páginas" em
`assets/estilo.css`. O resto continua funcionando.

## Publicação

O arquivo `.github/workflows/publicar.yml` já publica no GitHub Pages a cada
envio para a branch `main`. Para ligar, uma vez só:

1. Suba este projeto para um repositório no GitHub.
2. No repositório, vá em **Settings → Pages**.
3. Em **Source**, escolha **GitHub Actions**.
4. Faça qualquer alteração e dê push. Em dois ou três minutos o site está no ar.

O endereço e a subpasta são descobertos sozinhos pelo workflow, então não
precisa configurar `url_base` à mão para o GitHub Pages. Preencha `url_site`
no `conteudo/site.yml` quando souber o endereço final — é o que gera o
`sitemap.xml` e as prévias de link no WhatsApp e no Instagram.

Para hospedar em outro lugar (servidor da universidade, Netlify, Vercel), rode
`npm run build` e suba o conteúdo da pasta `_site/`. Se o site for ficar numa
subpasta, preencha `url_base` no `site.yml` antes.

### Quando não souber onde o site vai parar

`npm run build` gera endereços que começam na raiz do domínio (`/assets/estilo.css`).
É o certo para o GitHub Pages, mas quebra se o site for parar dentro de uma
subpasta qualquer, ou se alguém abrir o `index.html` com dois cliques.

Para esses casos existe `npm run build:avulso`, que gera tudo com caminhos
relativos (`../../assets/estilo.css`). Funciona em qualquer lugar, inclusive sem
servidor nenhum — útil para mandar o site num pendrive ou por e-mail para alguém
conferir. O preço é endereço mais feio: `/equipes/powerbots/index.html` em vez
de `/equipes/powerbots/`.

### Sobre o `package-lock.json`

Este projeto é entregue sem lockfile, e por isso o fluxo de publicação **não**
usa `cache: npm` no passo do Node — esse cache falha se não houver
`package-lock.json`, e a mensagem de erro não é nada óbvia.

Se quiser builds mais rápidos e instalação reproduzível, rode `npm install` uma
vez, **versione o `package-lock.json` que aparecer** e só então acrescente
`cache: npm` de volta em `.github/workflows/publicar.yml`. Uma coisa depende da
outra: lockfile primeiro, cache depois.

## Como os líderes atualizam sem mexer em código

Três caminhos, do mais simples ao mais técnico:

1. **Pelo site do GitHub.** Entrar na pasta da equipe, clicar em *Add file →
   Upload files*, arrastar as fotos, escrever uma frase e confirmar. Funciona
   do celular. É o caminho recomendado para quem nunca usou Git.
2. **Pelo GitHub Desktop.** Instalar, clonar o repositório, mexer nas pastas
   pelo explorador de arquivos normal e clicar em *Commit* e *Push*.
3. **Por linha de comando**, para quem já usa Git.

Vale dar acesso de escrita só à pasta da própria equipe usando um
[CODEOWNERS](https://docs.github.com/pt/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners)
ou simplesmente combinando entre vocês.

## Estrutura do código

```
assets/          CSS, JavaScript e as fontes copiadas para o site
scripts/
├── build.mjs    monta o site inteiro
├── dev.mjs      servidor local com recarga automática
├── check.mjs    confere o conteúdo e lista pendências
├── nova-equipe.mjs
└── lib/
    ├── util.mjs       leitura de arquivos, datas, slugs
    ├── conteudo.mjs   traduz as pastas em dados
    ├── midia.mjs      redimensiona e converte as imagens
    └── templates.mjs  gera o HTML de cada página
```
