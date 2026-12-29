import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { slug, garantirPasta, escrever, existe, listar } from './lib/util.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EQUIPES = path.join(RAIZ, 'conteudo', 'equipes');

const PALETA = [
  '#e4572e', '#1b998b', '#e0a500', '#6d4bd6', '#00a0a8',
  '#16a34a', '#2563eb', '#c026d3', '#dc2626', '#0f766e',
];

const LEIA_ME = (nome, pasta) => `# Como atualizar a página da ${nome}

Tudo que está nesta pasta vira conteúdo do site. Você não precisa mexer em
nenhum código: é só editar o \`equipe.yml\` e colocar arquivos nas pastas certas.

## O arquivo equipe.yml

Abra com qualquer editor de texto (Bloco de Notas, VS Code, TextEdit).
É ali que ficam nome, descrição, redes sociais, conquistas, trabalhos e a cor da equipe.

Duas regras valem ouro:
- Use **espaços** para indentar, nunca TAB.
- Depois dos dois-pontos sempre vem um espaço: \`nome: Equipe X\` (e não \`nome:Equipe X\`).

## Regra que vale antes de qualquer outra

Os integrantes da equipe são **crianças e adolescentes**, e este site é público —
qualquer pessoa na internet abre, e o Google indexa.

**Não publique nome completo nem foto de estudante.** No \`equipe.yml\` existe o
campo \`estudantes:\`, que é só para dizer quantos são ("10 alunos do 6º ano").
Nomes e rostos ficam de fora.

Fotos da equipe trabalhando podem entrar na \`galeria/\`, **desde que** a escola
tenha a autorização de uso de imagem assinada pelos responsáveis de cada criança
que apareça reconhecível. Na dúvida, prefira foto de conjunto, de costas, de
longe ou focada no robô e nas mãos.

## As pastas

| Pasta | O que colocar | Vira o quê |
|---|---|---|
| (aqui na raiz) | \`logo.png\` | o logo da equipe |
| (aqui na raiz) | \`capa.jpg\` | foto de fundo do topo da página |
| \`supervisao/\` | foto de cada **adulto**, \`Nome Sobrenome - Função.jpg\` | a lista de quem acompanha |
| \`projetos/\` | um \`.md\` por robô ou pesquisa + fotos com o mesmo nome | as páginas dos projetos |
| \`registros/\` | um \`.md\` por acontecimento da temporada | os cartões de Registros |
| \`cadernos/\` | a capa de cada caderno do torneio | a faixa Cadernos da equipe |
| \`noticias/\` | \`AAAA-MM-DD-titulo.md\` + foto com o mesmo nome | os posts da equipe |
| \`galeria/\` | fotos autorizadas | a galeria da equipe |
| \`publicacoes/\` | PDFs de artigos e resumos | a lista de publicações |
| \`patrocinadores/\` | o logo de cada apoiador | a faixa de apoio |

### Exemplos de nome de arquivo

- \`supervisao/Nome Sobrenome - Professora responsável.jpg\`
- \`supervisao/02_Nome Sobrenome - Graduando em Matemática.png\` (o \`02_\` só ordena; não aparece)
- \`projetos/coral-sol.md\` com \`projetos/coral-sol.jpg\` e \`projetos/coral-sol-2.jpg\` ao lado
- \`noticias/2026-07-20-classificacao-para-a-etapa-nacional.md\`

### Depois de mexer

Salve os arquivos, envie para o GitHub e o site se atualiza sozinho em
poucos minutos. Se quiser conferir antes, peça para alguém rodar \`npm run dev\`.

Pasta desta equipe: \`conteudo/equipes/${pasta}/\`
`;

const EQUIPE_YML = (nome, cor) => `# Ficha da ${nome}
# Use espacos para indentar (nunca TAB) e deixe um espaco depois dos dois-pontos.
# Enquanto "exemplo" estiver como true, o "npm run check" avisa que falta preencher.
exemplo: true

nome: ${nome}

# Categoria do Torneio Brasil de Robotica. Ex.: "Middle 1 — TBR", "Middle 2 — TBR".
categoria: ""

# Onde a equipe se reune (escola, colegio, instituicao).
escola: ""
cidade: Uberlândia — MG

# Uma frase curta que resume a equipe. Aparece embaixo do nome na pagina dela.
lema: ""

# Ano em que a equipe comecou.
fundacao: ""

# Cor da equipe: aparece na lombada do cartao e nos destaques da pagina.
cor: "${cor}"

# A descricao aceita varios paragrafos. Mantenha a barra vertical e a indentacao
# de dois espacos. Pode usar **negrito**, *italico* e listas.
descricao: ""
# descricao: |
#   Em que competicoes a equipe entra, como e a divisao de trabalho,
#   o que voces constroem e o que diferencia voces das outras equipes.
#
#   Um segundo paragrafo vai aqui.

# Apague as linhas que a equipe nao usar.
redes:
  instagram: ""
  youtube: ""
  email: ""

# ATENCAO: os integrantes das equipes sao criancas e adolescentes, e este site e
# publico. NUNCA escreva nome completo nem coloque foto de estudante.
# Aqui vai so quantos sao, e nada que identifique alguem.
# Ex.: "10 alunos do 6o ano", "10 alunas do 5o e 6o ano", "8 estudantes".
estudantes: ""

# Quem acompanha a equipe. Somente pessoas ADULTAS (docentes, graduandos,
# voluntarios) e somente quem concordou em aparecer no site.
# As fotos, se houver, vao na pasta supervisao/, com o mesmo nome.
supervisao: []
# supervisao:
#   - Nome Sobrenome - Professor responsavel
#   - Nome Sobrenome - Graduando em Matematica

# Cada conquista vira uma linha na tabela da página.
conquistas: []
# conquistas:
#   - ano: 2026
#     evento: Winter Challenge
#     local: São Paulo, SP
#     resultado: 1º lugar — Sumô 3 kg

# Artigos, resumos e trabalhos academicos. O PDF correspondente vai em publicacoes/.
publicacoes: []
# publicacoes:
#   - titulo: Controle de um robô de sumô autônomo com sensores infravermelhos
#     autores: Silva, A. B.; Lima, C. D.
#     veiculo: Congresso Brasileiro de Automática
#     tipo: Artigo completo
#     ano: 2025
#     link: https://doi.org/exemplo
#     arquivo: controle-sumo.pdf

# Cadernos entregues no Torneio Brasil de Robotica. As capas vao na pasta cadernos/.
cadernos: []
# cadernos:
#   - nome: Merito Cientifico
#     link: https://link-do-documento
#   - nome: Organizacao e Metodo
#     arquivo: organizacao.pdf

# Os logos ficam em patrocinadores/. Aqui voce so acrescenta o link do site.
patrocinadores: []
# patrocinadores:
#   - nome: Empresa Exemplo
#     site: https://exemplo.com.br
`;

const LEIA_ME_PASTA = {
  supervisao: `IMPORTANTE: esta pasta é SÓ para pessoas adultas — professores,
graduandos e voluntários que acompanham a equipe, e apenas quem concordou
em aparecer no site.

NÃO coloque aqui fotos de estudantes. Os integrantes das equipes são crianças
e adolescentes, e o site é público. Para dizer quantos são, use o campo
"estudantes:" no equipe.yml, sem nomes.

Uma foto por pessoa, nomeada assim:

    Nome Sobrenome - Função.jpg

Exemplos:
    Nome Sobrenome - Professora responsável.jpg
    02_Nome Sobrenome - Graduando em Matemática.png   (o "02_" só ordena)

As fotos são recortadas em quadrado automaticamente, então centralize o rosto.
Qualquer tamanho serve: o site gera as versões reduzidas sozinho.
`,
  projetos: `Um arquivo .md por robô OU por pesquisa de Mérito Científico.
Comece copiando um dos modelos abaixo para um arquivo novo.

Para um robô, por exemplo "zoro.md":

    ---
    nome: Zoro
    tipo: Robô de missões — LEGO SPIKE Prime
    ano: 2026
    status: Em uso
    specs:
      Kit: LEGO SPIKE Prime
      Programação: Aplicativo oficial, em blocos
      Sensores: Cor e distância
    ---

    Como a equipe montou, o que o robô resolve na mesa e o que mudou
    de uma temporada para outra.

Para uma pesquisa, por exemplo "2026-tema-da-pesquisa.md":

    ---
    nome: Nome curto da pesquisa
    tipo: Mérito Científico — TBR 2026
    ano: 2026
    specs:
      Tema do torneio: (o tema daquele ano)
      Recorte da categoria: (o recorte da Middle 1 ou Middle 2)
    ---

    O que a equipe investigou, o que descobriu e o que propôs.

As fotos entram nesta mesma pasta, com o mesmo nome do arquivo .md:
    zoro.jpg        (vira a foto principal)
    zoro-2.jpg      (entram na galeria do projeto)
`,
  noticias: `Um arquivo .md por post, com a data no começo do nome:

    2026-03-10-vitoria-na-winter-challenge.md

Dentro do arquivo:

    ---
    titulo: Vitória na Winter Challenge
    data: 2026-03-10
    resumo: Uma frase que aparece na lista de notícias.
    ---

    O texto do post vai aqui.

A foto do post usa o mesmo nome do arquivo:
    2026-03-10-vitoria-na-winter-challenge.jpg
`,
  registros: `O diário da equipe na temporada: eventos, visitas técnicas,
competições, reuniões, treinos.

Um arquivo .md por acontecimento. Comece copiando este modelo:

    ---
    titulo: Visita à usina hidrelétrica
    tipo: Visita técnica
    data: 2027-03-14
    resumo: Uma frase que aparece no cartão, sem precisar abrir.
    ---

    Texto mais longo, opcional. Quando existe, o cartão ganha
    um "Ler mais" que abre aqui.

O campo "tipo" é livre: Evento, Visita técnica, Competição,
Competição interna, Reunião, Treino, Diário de bordo.

A foto usa o mesmo nome do arquivo .md:
    2027-03-14-visita-usina.md
    2027-03-14-visita-usina.jpg

PARA SEPARAR POR TEMPORADA, crie subpastas. O nome da pasta vira
o título, e a temporada mais recente aparece primeiro:

    Temporada 2027/2027-03-14-visita-usina.md
    Temporada 2026/2026-09-12-infooweek.md

Arquivos soltos aqui na raiz aparecem antes das temporadas.

Vale o mesmo cuidado da galeria: o site é público e os integrantes
são crianças e adolescentes. Só publique foto com autorização.
`,
  cadernos: `Capas dos cadernos que a equipe entrega no Torneio Brasil
de Robótica — um arquivo de imagem por caderno.

O nome do arquivo tem que ser igual ao nome do caderno no equipe.yml:

    Mérito Científico.jpg
    Organização e Método.jpg
    Tecnologia e Engenharia.jpg

E no equipe.yml:

    cadernos:
      - nome: Mérito Científico
        link: https://link-do-documento
      - nome: Organização e Método
        arquivo: organizacao.pdf

Use "link:" para documento na nuvem (Drive, por exemplo) ou
"arquivo:" para um PDF colocado aqui nesta pasta.
`,
  galeria: `ANTES DE SUBIR QUALQUER FOTO: confirme que a escola tem a autorização
de uso de imagem assinada pelos responsáveis de cada criança que apareça
reconhecível. O site é público. Na dúvida, prefira foto de conjunto, de costas,
de longe, ou focada no robô e nas mãos.

Há duas formas de usar esta pasta, e elas podem conviver.

1) SIMPLES — jogue as fotos aqui dentro e pronto:
       foto-1.jpg
       foto-2.jpg

2) EM ÁLBUNS — crie uma subpasta para cada ocasião. O nome da
   pasta vira o título que aparece no site:

       Final Nacional 2025/premiacao.jpg
       Etapa Regional 2025/chegada.jpg
       Oficina/bancada.jpg

   Pode escrever o nome da pasta com maiúsculas, acentos e espaços,
   exatamente como quer ver no site.

Para controlar a ordem (dos álbuns ou das fotos), comece o nome com
um número e um traço-baixo:
    01_Final Nacional 2025/
    02_Etapa Regional 2025/
    01_pit.jpg

O "01_" serve só para ordenar e não aparece no site.

Fotos soltas aqui na raiz, quando existem álbuns, aparecem no fim
sob o título "Outras fotos".

O site reduz e converte as imagens sozinho, então pode jogar a foto
original do celular aqui sem medo.
`,
  publicacoes: `Coloque aqui os PDFs de artigos, resumos e trabalhos acadêmicos.

Para que o trabalho apareça com autores e ano certinhos, cadastre ele
em "publicacoes:" no equipe.yml e aponte o campo "arquivo:" para o PDF.

Um PDF colocado aqui sem cadastro também aparece na lista, usando o
nome do arquivo como título.
`,
  patrocinadores: `Um arquivo de imagem por patrocinador. O nome do arquivo vira o
nome que aparece no site:

    Empresa Exemplo.png
    Metalúrgica Silva.svg

Para que o logo vire link, acrescente o patrocinador em "patrocinadores:"
no equipe.yml com o mesmo nome e o endereço do site.

PNG com fundo transparente fica melhor.
`,
};

export function criarEquipe(nome, { cor, dirBase = EQUIPES, ordem } = {}) {
  const s = slug(nome);
  if (!s) throw new Error('Informe o nome da equipe.');

  const numero = ordem ?? listar(dirBase).filter((e) => e.isDirectory()).length + 1;
  const pasta = `${String(numero).padStart(2, '0')}-${s}`;
  const destino = path.join(dirBase, pasta);

  if (existe(destino)) {
    return { criada: false, pasta, destino };
  }

  const corEscolhida = cor ?? PALETA[(numero - 1) % PALETA.length];

  garantirPasta(destino);
  escrever(path.join(destino, 'equipe.yml'), EQUIPE_YML(nome, corEscolhida));
  escrever(path.join(destino, 'LEIA-ME.md'), LEIA_ME(nome, pasta));

  for (const [sub, texto] of Object.entries(LEIA_ME_PASTA)) {
    garantirPasta(path.join(destino, sub));
    escrever(path.join(destino, sub, 'LEIA-ME.txt'), texto);
  }

  return { criada: true, pasta, destino, cor: corEscolhida };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const nome = process.argv.slice(2).join(' ').trim();
  if (!nome) {
    console.error('\n  Use assim:  npm run nova-equipe "Nome da Equipe"\n');
    process.exit(1);
  }
  const r = criarEquipe(nome);
  if (!r.criada) {
    console.log(`\n  A pasta conteudo/equipes/${r.pasta}/ já existe. Nada foi alterado.\n`);
  } else {
    console.log(`\n  Equipe "${nome}" criada em conteudo/equipes/${r.pasta}/`);
    console.log(`  Cor sorteada: ${r.cor} (troque no equipe.yml se quiser outra)`);
    console.log('  Abra o LEIA-ME.md dessa pasta para saber o que colocar em cada lugar.\n');
  }
}
