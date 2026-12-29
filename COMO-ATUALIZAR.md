# Como atualizar a página da sua equipe

Você não precisa saber programar. Tudo que aparece no site vem de arquivos
dentro da pasta da sua equipe, em `conteudo/equipes/`.

Ache a pasta com o nome da sua equipe. É só ali que você mexe.

---

## Leia isto antes de qualquer outra coisa

As equipes são formadas por **crianças e adolescentes**, e este site é público:
qualquer pessoa na internet abre, e o Google indexa.

**Não publique nome completo nem foto de estudante.** Para dizer quem faz parte,
use o campo `estudantes:` no `equipe.yml`, que é só uma contagem:

```yaml
estudantes: 10 alunos do 6º ano
```

A pasta `supervisao/` e o campo `supervisao:` são **só para pessoas adultas** —
professores, graduandos e voluntários — e só para quem concordou em aparecer.

Fotos na `galeria/` podem mostrar a equipe trabalhando, **desde que** a escola
tenha a autorização de uso de imagem assinada pelos responsáveis de cada criança
que apareça reconhecível. Na dúvida, escolha foto de conjunto, de costas, de
longe, ou focada no robô e nas mãos. Uma foto duvidosa não publicada não custa
nada; uma publicada indevidamente é difícil de tirar da internet.

---

## As duas coisas que você vai fazer

### 1. Editar o `equipe.yml`

É o arquivo de texto com os dados da equipe: nome, categoria, escola, descrição,
redes sociais, supervisão, conquistas e publicações. Abre em qualquer editor —
Bloco de Notas, VS Code, TextEdit.

Duas regras que evitam 90% dos problemas:

- Indentar com **espaços**, nunca com TAB.
- Sempre um espaço depois dos dois-pontos: `nome: Equipe X`, e não `nome:Equipe X`.

Se um texto tiver dois-pontos no meio, ponha ele entre aspas:

```yaml
lema: "Robótica: a arte de errar rápido"
```

### 2. Jogar arquivos nas pastas

| Onde você põe | O que precisa | O que aparece no site |
|---|---|---|
| raiz da pasta | `logo.png` | logo da equipe, no cartão e no topo da página |
| raiz da pasta | `capa.jpg` | foto de fundo do topo da página |
| `supervisao/` | `Nome Sobrenome - Função.jpg` (só adultos) | ficha de quem acompanha |
| `projetos/` | `zoro.md` + `zoro.jpg` | página do robô ou da pesquisa |
| `noticias/` | `2026-03-10-titulo.md` | post na lista de notícias |
| `registros/` | `2027-03-14-visita.md` + foto do mesmo nome | cartão em Registros da equipe |
| `cadernos/` | a capa de cada caderno do torneio | faixa Cadernos da equipe |
| `galeria/` | fotos autorizadas | galeria da equipe |
| `galeria/Nome do álbum/` | fotos daquela ocasião | um bloco com título próprio |
| `publicacoes/` | PDFs | lista de publicações |
| `patrocinadores/` | `Nome da Empresa.png` | faixa de apoio |

---

## Receitas

### Dizer quantos estudantes a equipe tem

No `equipe.yml`, uma linha só:

```yaml
estudantes: 10 alunas do 5º e 6º ano
```

O número vai em destaque e o resto do texto aparece do lado. Sem nomes, sem fotos.

### Acrescentar alguém da supervisão

Só pessoas adultas. No `equipe.yml`:

```yaml
supervisao:
  - Nome Sobrenome - Professora responsável
  - Nome Sobrenome - Graduando em Matemática
```

Se tiver foto, salve em `supervisao/` com exatamente o mesmo nome da pessoa:
`Nome Sobrenome - Professora responsável.jpg`. O site junta as duas coisas
sozinho. Para controlar a ordem, comece o arquivo com um número e um
traço-baixo: `01_Nome Sobrenome - Professora responsável.jpg`. O `01_` não
aparece no site.

### Acrescentar um robô

Crie um arquivo `.md` em `projetos/`, por exemplo `zoro.md`:

```markdown
---
nome: Zoro
tipo: Robô de missões — LEGO SPIKE Prime
ano: 2026
status: Em uso
specs:
  Kit: LEGO SPIKE Prime
  Programação: Aplicativo oficial, em blocos
  Sensores: Cor e distância
  Categoria: Middle 1
---

Como a equipe montou, que anexos construiu, que missões o robô resolve na
mesa e o que mudou de uma temporada para outra. Pode usar **negrito**,
*itálico*, listas e subtítulos com `##`.
```

Depois salve as fotos na mesma pasta, com o mesmo nome do arquivo:

```
zoro.jpg          vira a foto principal
zoro-2.jpg        entram na galeria do robô
zoro-detalhe.jpg
```

Tudo que estiver em `specs:` vira a ficha técnica ao lado do texto. Pode pôr
quantas linhas quiser, com o nome que vocês usam na bancada.

### Acrescentar uma pesquisa de Mérito Científico

Mesma pasta `projetos/`, mesmo formato — só muda o `tipo:`. Por exemplo,
`2026-tema-da-pesquisa.md`:

```markdown
---
nome: Nome curto da pesquisa
tipo: Mérito Científico — TBR 2026
ano: 2026
specs:
  Tema do torneio: (o tema daquele ano)
  Recorte da categoria: (o recorte da Middle 1 ou Middle 2)
  Categoria: Middle 1
---

O que a equipe investigou, o que descobriu e o que propôs.
```

Os robôs e as pesquisas aparecem juntos na mesma seção, dos mais recentes para
os mais antigos.

### Publicar uma notícia

Crie um arquivo em `noticias/` com a data no começo do nome:

```
2026-07-20-classificacao-para-a-etapa-nacional.md
```

Dentro dele:

```markdown
---
titulo: Classificação para a etapa nacional
data: 2026-07-20
resumo: Uma frase curta que aparece na lista de notícias.
---

O texto do post vai aqui.
```

A foto do post usa o mesmo nome do arquivo:
`2026-07-20-classificacao-para-a-etapa-nacional.jpg`.

### Registrar o que a equipe fez na temporada

A pasta `registros/` é o diário da equipe: evento na escola, visita técnica,
competição, treino, reunião. Cada acontecimento é um arquivo `.md`, e vira um
cartão com foto, categoria, data e resumo — que expande se você escrever mais.

Crie `registros/2027-03-14-visita-usina.md`:

```markdown
---
titulo: Visita à usina hidrelétrica
tipo: Visita técnica
data: 2027-03-14
resumo: A turma conheceu de perto o funcionamento de uma usina.
---

Esta parte é opcional. Quando existe, o cartão ganha um "Ler mais"
que abre o texto completo ali mesmo, sem sair da página.
```

O `tipo` é livre e aparece em destaque, na cor da equipe. Use o que fizer
sentido: Evento, Visita técnica, Competição, Competição interna, Reunião,
Treino, Diário de bordo.

A foto segue a regra de sempre — mesmo nome do arquivo `.md`:
`2027-03-14-visita-usina.jpg`.

**Para separar por temporada**, crie subpastas, igual aos álbuns da galeria:

```
registros/
├── Temporada 2027/
│   ├── 2027-03-14-visita-usina.md
│   └── 2027-03-14-visita-usina.jpg
└── Temporada 2026/
    └── 2026-09-12-infooweek.md
```

O nome da pasta vira o título, e a temporada mais recente aparece primeiro.
Dentro de cada uma, o mais recente vem antes.

### Publicar os cadernos do torneio

Os cadernos que a equipe entrega no TBR ganham uma faixa própria na página,
com a capa de cada um e um botão que abre o documento.

No `equipe.yml`:

```yaml
cadernos:
  - nome: Mérito Científico
    link: https://link-do-documento-na-nuvem
  - nome: Organização e Método
    arquivo: organizacao.pdf
  - nome: Tecnologia e Engenharia
    link: https://link-do-documento-na-nuvem
```

Use `link:` quando o caderno estiver no Drive ou em outro serviço, e `arquivo:`
quando for um PDF que você vai guardar na pasta `cadernos/` da equipe.

A capa de cada um é uma imagem nessa mesma pasta, **com exatamente o mesmo nome
do caderno**: `cadernos/Mérito Científico.jpg`. Sem capa, aparece o fundo
listrado da cor da equipe.

### Separar a galeria em álbuns

Jogar as fotos direto em `galeria/` continua funcionando. Mas quando elas
começam a se acumular, dá para separar por ocasião: **cada subpasta de
`galeria/` vira um álbum**, e o nome da pasta vira o título no site.

```
galeria/
├── 01_Final Nacional 2025/
│   ├── premiacao.jpg
│   └── torcida.jpg
├── 02_Etapa Regional 2025/
│   └── chegada.jpg
└── Oficina/
    ├── bancada.jpg
    └── solda.jpg
```

Vira três blocos na página, cada um com seu título e sua própria sequência
quando se clica para ver em tela cheia — as setas andam dentro do álbum, não
atravessam para o seguinte.

O nome da pasta pode ter maiúsculas, acentos e espaços, exatamente como você
quer que apareça. O `01_` do começo serve só para ordenar e não aparece.

Fotos deixadas soltas na raiz de `galeria/` continuam valendo: se houver
álbuns, elas aparecem no fim, sob o título "Outras fotos".

### Registrar uma conquista

No `equipe.yml`, dentro de `conquistas:`:

```yaml
conquistas:
  - ano: 2025
    evento: Torneio Brasil de Robótica — etapa nacional
    local: Belo Horizonte, MG
    resultado: 3º lugar na classificação geral (Middle 1, entre 34 equipes)
```

Cada bloco desses vira uma linha na tabela de conquistas. Repare que o traço
`-` marca o começo de cada item e que as linhas seguintes ficam alinhadas.

### Registrar uma publicação

No `equipe.yml`, dentro de `publicacoes:`:

```yaml
publicacoes:
  - titulo: "Título do trabalho, entre aspas se tiver dois-pontos"
    autores: "Sobrenome, N.; Sobrenome, N."
    veiculo: Nome do evento ou da revista
    tipo: Resumo
    ano: 2025
    link: https://exemplo.com
    arquivo: nome-do-arquivo.pdf
```

Se tiver o PDF, salve em `publicacoes/` e aponte o nome dele em `arquivo:`.
Um PDF solto na pasta, sem cadastro, também aparece na lista — só que com
menos informação.

Publicações do projeto inteiro, que não são de uma equipe só, vão em
`conteudo/site.yml`, no mesmo formato.

### Acrescentar um apoiador

Salve o logo em `patrocinadores/` com o nome da instituição:
`FAPEMIG.png`. PNG com fundo transparente fica melhor.

Para o logo virar link, acrescente no `equipe.yml`:

```yaml
patrocinadores:
  - nome: FAPEMIG
    site: https://fapemig.br
```

### Mudar a cor da equipe

No `equipe.yml`, no campo `cor:`. Use o formato `#RRGGBB`:

```yaml
cor: "#d6336c"
```

Essa cor aparece na lombada do cartão da equipe, nos títulos e nos destaques
da página. Escolha uma cor com bom contraste — cores muito claras somem no
fundo branco.

---

## Dúvidas comuns

**Posso mover uma foto de pasta pelo site do GitHub?**
Não. Renomear o caminho funciona para arquivo de texto, mas **destrói imagem**:
o editor do site só lida com texto e grava a foto em branco, com 2 bytes. Para
mudar uma foto de lugar, entre na pasta de destino, use **Add file → Upload
files** para enviar a foto de novo, e só então apague a que estava no lugar
antigo. O `npm run check` acusa como erro qualquer imagem que tenha ficado
vazia desse jeito.

**Posso jogar a foto direto do celular?**
Pode. O site reduz e converte tudo sozinho. Só evite mandar dezenas de arquivos
de 10 MB de uma vez, porque isso pesa no repositório.

**Mudei o arquivo e o site não mudou.**
A publicação leva dois ou três minutos depois do envio. Se passar disso, veja a
aba **Actions** no GitHub: se tiver um X vermelho, clique para ver a mensagem.
Quase sempre é um TAB no lugar de espaço, ou um texto com dois-pontos sem aspas.

**Como eu vejo se está tudo certo antes de publicar?**
Quem tiver o projeto no computador roda:

```bash
npm run check
```

Ele lista, equipe por equipe, o que está faltando — inclusive avisos sobre fotos
que precisam de autorização. E `npm run dev` abre o site no navegador para você
conferir antes de enviar.

**Apaguei algo sem querer.**
Nada se perde: o GitHub guarda todas as versões. Peça para quem administra o
repositório recuperar.

**Minha equipe mudou de nome.**
Mude o campo `nome:` no `equipe.yml`. O nome da pasta pode continuar o mesmo —
só o `nome:` aparece no site.
