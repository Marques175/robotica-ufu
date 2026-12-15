# Como atualizar a página da Carneiro Mecânico

Tudo que está nesta pasta vira conteúdo do site. Você não precisa mexer em
nenhum código: é só editar o `equipe.yml` e colocar arquivos nas pastas certas.

## O arquivo equipe.yml

Abra com qualquer editor de texto (Bloco de Notas, VS Code, TextEdit).
É ali que ficam nome, descrição, redes sociais, conquistas, trabalhos e a cor da equipe.

Duas regras valem ouro:
- Use **espaços** para indentar, nunca TAB.
- Depois dos dois-pontos sempre vem um espaço: `nome: Equipe X` (e não `nome:Equipe X`).

## Regra que vale antes de qualquer outra

Os integrantes da equipe são **crianças e adolescentes**, e este site é público —
qualquer pessoa na internet abre, e o Google indexa.

**Não publique nome completo nem foto de estudante.** No `equipe.yml` existe o
campo `estudantes:`, que é só para dizer quantos são ("10 alunos do 6º ano").
Nomes e rostos ficam de fora.

Fotos da equipe trabalhando podem entrar na `galeria/`, **desde que** a escola
tenha a autorização de uso de imagem assinada pelos responsáveis de cada criança
que apareça reconhecível. Na dúvida, prefira foto de conjunto, de costas, de
longe ou focada no robô e nas mãos.

## As pastas

| Pasta | O que colocar | Vira o quê |
|---|---|---|
| (aqui na raiz) | `logo.png` | o logo da equipe |
| (aqui na raiz) | `capa.jpg` | foto de fundo do topo da página |
| `supervisao/` | foto de cada **adulto**, `Nome Sobrenome - Função.jpg` | a lista de quem acompanha |
| `projetos/` | um `.md` por robô ou pesquisa + fotos com o mesmo nome | as páginas dos projetos |
| `noticias/` | `AAAA-MM-DD-titulo.md` + foto com o mesmo nome | os posts da equipe |
| `galeria/` | fotos autorizadas | a galeria da equipe |
| `publicacoes/` | PDFs de artigos e resumos | a lista de publicações |
| `patrocinadores/` | o logo de cada apoiador | a faixa de apoio |

### Exemplos de nome de arquivo

- `supervisao/Nome Sobrenome - Professora responsável.jpg`
- `supervisao/02_Nome Sobrenome - Graduando em Matemática.png` (o `02_` só ordena; não aparece)
- `projetos/coral-sol.md` com `projetos/coral-sol.jpg` e `projetos/coral-sol-2.jpg` ao lado
- `noticias/2026-07-20-classificacao-para-a-etapa-nacional.md`

### Depois de mexer

Salve os arquivos, envie para o GitHub e o site se atualiza sozinho em
poucos minutos. Se quiser conferir antes, peça para alguém rodar `npm run dev`.

Pasta desta equipe: `conteudo/equipes/04-carneiro-mecanico/`
