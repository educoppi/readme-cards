# readme-stats

[English](README.md) · **Português**

Um card animado de estatísticas do GitHub para o README do seu perfil: fundo escuro com brilhos pulsando, seus principais números e as linguagens que você mais usa. Ele é gerado por uma GitHub Action **dentro do seu próprio repositório** e atualizado todo dia, sem depender de um servidor externo que pode cair ou estourar o limite de requisições.

![Card de exemplo](examples/preview.svg)

## Recursos

- Estrelas, repositórios públicos, seguidores e seguindo
- Linguagens mais usadas, pelo volume de código nos seus repositórios (forks ficam de fora por padrão)
- Animado: brilhos pulsando, linhas que se desenham e barras que crescem (e respeita `prefers-reduced-motion`)
- Cores, títulos, rótulos e fonte personalizáveis
- Roda no seu repositório com o `GITHUB_TOKEN` padrão, sem token ou segredo para configurar
- Só faz commit quando algum número muda de verdade

## Como usar

**1.** No repositório do seu perfil (o que tem o mesmo nome do seu usuário, ex. `octocat/octocat`), crie `.github/workflows/stats.yml`:

```yaml
name: Update stats card

on:
  schedule:
    - cron: '0 6 * * *' # todo dia às 06:00 UTC
  workflow_dispatch: # permite rodar manualmente pela aba Actions

permissions:
  contents: write # necessário para commitar o SVG gerado

jobs:
  stats:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: educoppi/readme-stats@v1
```

**2.** Rode uma vez pela aba **Actions** (*Update stats card → Run workflow*). Isso cria o `assets/stats.svg`. Depois adicione no seu `README.md`:

```html
<img src="assets/stats.svg" alt="Minhas estatísticas no GitHub" width="100%">
```

Pronto. A partir daí o card se atualiza sozinho todo dia.

## Opções

Todas são opcionais.

| Opção | Padrão | Descrição |
| --- | --- | --- |
| `username` | dono do repositório | Usuário do GitHub do card |
| `output` | `assets/stats.svg` | Onde salvar o SVG, a partir da raiz do repositório |
| `langs_count` | `5` | Quantas linguagens mostrar (1–8) |
| `exclude_langs` | | Linguagens a ignorar, separadas por vírgula, ex. `HTML,CSS` |
| `include_forks` | `false` | Contar também as linguagens dos forks |
| `include_private` | `false` | Contar também seus repositórios privados ([precisa de um token pessoal](#incluir-repositórios-privados)) |
| `title_stats` | `GitHub Stats` | Título da coluna de estatísticas |
| `title_langs` | `Most Used Languages` | Título da coluna de linguagens |
| `labels` | `Stars Earned,Public Repos,Followers,Following` | Os 4 rótulos, nessa ordem |
| `font_path` | Bebas Neue | Caminho no seu repositório para uma fonte `.ttf`, `.otf`, `.woff` ou `.woff2` |
| `accent` | `#e83151` | Linhas dos títulos e borda do card |
| `glow_primary` | igual ao `accent` | Brilho do canto superior esquerdo (e início do gradiente de baixo) |
| `glow_secondary` | `#147de5` | Brilho do canto inferior direito (e fim do gradiente de baixo) |
| `background` | `#141414` | Fundo do card |
| `text_color` | `#ffffff` | Texto principal |
| `muted_color` | `#9a9a9a` | Rótulos e porcentagens |
| `commit` | `true` | Commitar e enviar o SVG quando mudar. Use `false` para só gerar |
| `commit_message` | `chore: update GitHub stats card` | Mensagem do commit |
| `token` | `github.token` | Token usado para ler a API do GitHub (um token pessoal para `include_private`) |

Saídas: `path` (caminho absoluto do SVG) e `changed` (`"true"` quando o card mudou).

### Exemplos

**Card em português**

```yaml
- uses: educoppi/readme-stats@v1
  with:
    title_stats: 'Estatísticas'
    title_langs: 'Linguagens mais usadas'
    labels: 'Estrelas,Repositórios,Seguidores,Seguindo'
```

**Suas cores**

```yaml
- uses: educoppi/readme-stats@v1
  with:
    accent: '#b191ff'
    glow_secondary: '#00d4aa'
```

**Sua fonte.** Coloque o arquivo da fonte no seu repositório e aponte para ele:

```yaml
- uses: educoppi/readme-stats@v1
  with:
    font_path: assets/fonts/MinhaFonte.otf
```

> Confira se a licença da fonte permite embuti-la. A fonte inteira vai dentro do SVG, então um arquivo de até ~100 KB mantém o card leve.

**Esconder linguagens que distorcem os números**

```yaml
- uses: educoppi/readme-stats@v1
  with:
    exclude_langs: 'HTML,CSS,Jupyter Notebook'
```

## Incluir repositórios privados

Por padrão só os repositórios públicos entram na conta. O `GITHUB_TOKEN` automático não enxerga seus outros repositórios privados, então isso precisa de um token seu:

1. Crie um **token fine-grained** em [Settings → Developer settings → Personal access tokens](https://github.com/settings/personal-access-tokens/new):
   - **Repository access:** *All repositories*
   - **Permissions:** só **Metadata: Read-only** (o padrão). Ele lista repositórios e linguagens, mas **não lê nem altera seu código**.
2. No repositório do seu perfil, vá em *Settings → Secrets and variables → Actions → New repository secret* e salve como `STATS_TOKEN`.
3. Passe para a Action:

```yaml
- uses: educoppi/readme-stats@v1
  with:
    include_private: 'true'
    token: ${{ secrets.STATS_TOKEN }}
```

O que aparece no card: só as porcentagens somadas das linguagens (e as estrelas). Nomes e conteúdo dos repositórios privados nunca aparecem no card nem nos logs da Action. *Public Repos* continua mostrando só a contagem pública.

> Se o token vencer, a Action falha com uma mensagem clara. Gere um token novo e atualize o segredo.

## Como funciona

1. A Action lê seu perfil público e seus repositórios próprios (sem forks) pela API REST do GitHub, e também os privados com `include_private`.
2. Soma os bytes de cada linguagem que o GitHub reporta nesses repositórios e fica com as principais.
3. Gera um SVG com a fonte embutida (o GitHub não carrega fontes externas em imagens do README) e só faz commit se algo mudou.

Para dados públicos o `GITHUB_TOKEN` padrão basta. Nesse caso ele serve apenas para aumentar o limite de requisições da API.

## Rodar localmente

Precisa do Node.js 18 ou mais novo. Sem dependências.

```bash
# seus dados reais (o token evita o limite de 60 requisições/hora sem autenticação)
USERNAME=octocat GITHUB_TOKEN=ghp_xxx node src/generate.mjs

# dados de exemplo, sem internet, bom para testar cores e fontes
DEMO=1 OUTPUT=preview.svg ACCENT='#b191ff' node src/generate.mjs
```

Toda opção também funciona como variável de ambiente em `MAIÚSCULAS` (`LANGS_COUNT`, `FONT_PATH`, `GLOW_SECONDARY`, …).

## Contribuindo

Ideias e PRs são bem-vindos. Alguma linguagem aparecendo cinza? Adicione a cor dela em [`src/colors.mjs`](src/colors.mjs).

## Licença

Código sob a [Licença MIT](LICENSE). A fonte padrão, [Bebas Neue](https://github.com/dharmatype/Bebas-Neue), é © Dharma Type e licenciada pela [SIL Open Font License 1.1](fonts/OFL.txt).
