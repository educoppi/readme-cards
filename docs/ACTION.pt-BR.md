# A Action dos cards (stats, streak, header)

[English](ACTION.md) · **Português**

Card animado de **estatísticas do GitHub** (GitHub stats), card de **sequência de contribuições** (streak) e **header de perfil** para o README do seu perfil: brilhos pulsando, seus principais números, as linguagens que você mais usa, sua sequência e um banner combinando com o seu nome. Ele é gerado por uma GitHub Action **dentro do seu próprio repositório** e atualizado todo dia, sem depender de um servidor externo que pode cair ou estourar o limite de requisições.

![Card de exemplo](../examples/preview.svg)

**[Abra o editor](https://educoppi.github.io/readme-editor/cards.html)** para escolher tema, fonte e layout, ver o card ao vivo e copiar o workflow.

## Recursos

- Estrelas, repositórios públicos, seguidores e seguindo
- Um **header de perfil** combinando, com seu nome, título e subtítulo
- Um **card de sequência**: total de contribuições, sequência atual e maior sequência, em 4 estilos animados
- Linguagens mais usadas, pelo volume de código nos seus repositórios (forks ficam de fora por padrão)
- Animado: brilhos pulsando, linhas que se desenham e barras que crescem (e respeita `prefers-reduced-motion`)
- 19 temas, 6 fontes gratuitas e 3 layouts, além de qualquer cor, título, rótulo ou fonte sua
- Tema opcional para o modo claro, que segue o esquema de cores de quem vê
- Cenários temáticos (cidade à noite, montanhas, floresta, espaço, horizonte retrô, placa de circuito) e efeitos animados (chuva, neve, vaga-lumes, brasas...)
- Roda no seu repositório com o `GITHUB_TOKEN` padrão, sem token ou segredo para configurar
- Só faz commit quando algum número muda de verdade

## Como usar

**1.** No repositório do seu perfil (o que tem o mesmo nome do seu usuário, ex. `octocat/octocat`), crie `.github/workflows/stats.yml` (*Add file → Create new file*, e digite o nome completo com o ponto e as barras: arquivo fora de `.github/workflows/` é ignorado):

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
      - uses: educoppi/readme-editor@v1
```

**2.** Rode uma vez pela aba **Actions**: escolha *Update stats card* na lista à esquerda e clique em *Run workflow* à direita. (Se a aba mostrar *Get started with GitHub Actions*, o arquivo não está em `.github/workflows/`: corrija o nome.) Isso cria o `assets/stats.svg`. Depois adicione no seu `README.md`:

```html
<img src="assets/stats.svg" alt="Minhas estatísticas no GitHub" width="100%">
```

Pronto. A partir daí o card se atualiza sozinho todo dia.

## Header do perfil

Um banner para o topo do seu README, no mesmo estilo do card de estatísticas. Ele não depende de dados, então não roda todo dia: é gerado quando você faz commit do workflow. Crie `.github/workflows/header.yml`:

```yaml
name: Update profile header

on:
  push:
    paths: ['.github/workflows/header.yml']
  workflow_dispatch:

permissions:
  contents: write

jobs:
  header:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: educoppi/readme-editor@v1
        with:
          card: header
          name: 'Seu Nome'
          title: 'Desenvolvedor de Software'
          subtitle: 'Backend · Java · Spring Boot'
```

Ele gera o `assets/header.svg`:

```html
<img src="assets/header.svg" alt="Seu Nome — Desenvolvedor de Software" width="100%">
```

![Exemplo de header](../examples/header.svg)
![Exemplo de header alinhado à esquerda](../examples/header-left.svg)

Todas as opções de visual (tema, `theme_light`, fonte, cores, textura, brilhos, borda, animações) também valem para o header, então ele pode combinar com o card de estatísticas. Para mudar os textos depois, basta editar o arquivo do workflow. Você também pode montar no [editor](https://educoppi.github.io/readme-editor/cards.html) e baixar o SVG direto.

## Card de sequência

O total de contribuições, sua sequência atual e sua maior sequência (streak), em quatro estilos animados. Crie `.github/workflows/streak.yml`:

```yaml
name: Update streak card

on:
  schedule:
    - cron: '0 6 * * *' # todo dia às 06:00 UTC
  workflow_dispatch:

permissions:
  contents: write

jobs:
  streak:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: educoppi/readme-editor@v1
        with:
          card: streak
          streak_style: ring # ring, flame, pulse ou calendar
          streak_labels: 'Contribuições,Sequência atual,Maior sequência,Hoje'
          date_locale: pt-BR
```

Ele gera `assets/streak.svg`. O tamanho é o mesmo do card de estatísticas com `layout: stats` ou `layout: langs`, então com `width="49%"` os dois ficam lado a lado:

```html
<img src="assets/stats.svg" alt="Estatísticas do GitHub" width="49%">
<img src="assets/streak.svg" alt="Sequência de contribuições no GitHub" width="49%">
```

| `ring` | `flame` |
| --- | --- |
| ![Estilo anel](../examples/streak/ring.svg) | ![Estilo chama](../examples/streak/flame.svg) |
| **`pulse`** | **`calendar`** |
| ![Estilo pulso](../examples/streak/pulse.svg) | ![Estilo calendário](../examples/streak/calendar.svg) |

- `ring` vai se completando conforme a sequência atual se aproxima do seu recorde.
- `calendar` mostra suas últimas 26 semanas de contribuições, como o gráfico do seu perfil.
- Os dias são contados em UTC, como no calendário de contribuições do GitHub. A sequência não quebra enquanto hoje ainda não tem contribuições: ela só termina depois que um dia inteiro passa sem nenhuma.
- Contribuições em repositórios privados só contam se você ativou *Include private contributions on my profile* nas configurações do seu perfil no GitHub.

Tema, fonte, cores, cenário e efeitos funcionam como nos outros cards. O `GITHUB_TOKEN` padrão basta.

## Opções

Todas são opcionais.

| Opção | Padrão | Descrição |
| --- | --- | --- |
| `username` | dono do repositório | Usuário do GitHub do card |
| `card` | `stats` | `stats`, `header` ([header do perfil](#header-do-perfil)) ou `streak` ([card de sequência](#card-de-sequência)) |
| `output` | `assets/<card>.svg` | Onde salvar o SVG, a partir da raiz do repositório |
| `name` | usuário | Header: o nome grande |
| `title` | | Header: a linha abaixo do nome |
| `subtitle` | | Header: a linha pequena de baixo |
| `align` | `center` | Header: `center` ou `left` |
| `uppercase` | `true` | Header: escrever os textos em maiúsculas |
| `streak_style` | `ring` | Sequência: `ring`, `flame`, `pulse` ou `calendar` |
| `streak_labels` | `Total Contributions,Current Streak,Longest Streak,Present` | Sequência: os 4 textos, nessa ordem (o último fecha o período do total) |
| `date_locale` | `en-US` | Sequência: idioma das datas, ex.: `pt-BR` |
| `langs_count` | `5` | Quantas linguagens mostrar (1–8) |
| `exclude_langs` | | Linguagens a ignorar, separadas por vírgula, ex. `HTML,CSS` |
| `include_forks` | `false` | Contar também as linguagens dos forks |
| `include_private` | `false` | Contar também seus repositórios privados ([precisa de um token pessoal](#incluir-repositórios-privados)) |
| `title_stats` | `GitHub Stats` | Título da coluna de estatísticas |
| `title_langs` | `Most Used Languages` | Título da coluna de linguagens |
| `labels` | `Stars Earned,Public Repos,Followers,Following` | Os 4 rótulos, nessa ordem |
| `theme` | `glow` | Tema de cores, veja [Temas](#temas) |
| `theme_light` | | Tema para quem usa modo claro, ex. `paper`. Com ele, o card segue o esquema de cores de quem vê |
| `layout` | `full` | `full` (estatísticas + linguagens), `stats` ou `langs` |
| `font` | `bebas-neue` | `bebas-neue`, `oswald`, `anton`, `rajdhani`, `space-grotesk` ou `jetbrains-mono` |
| `font_path` | | Caminho no seu repositório para uma fonte sua `.ttf`, `.otf`, `.woff` ou `.woff2` (substitui `font`) |
| `font_scale` | ajustado por fonte | Multiplicador do tamanho do texto, 0.4–1.6. Útil para encaixar uma fonte sua |
| `number_format` | `full` | Estatísticas e sequência: `full` (1,234) ou `short` (1.2k) |
| `scene` | `none` | Fundo temático, veja [Cenários e efeitos](#cenários-e-efeitos) |
| `effects` | | Camadas animadas, separadas por vírgula: `rain`, `snow`, `stars`, `fireflies`, `embers`, `binary` |
| `pattern` | `dots` | Textura do fundo: `dots`, `grid` ou `none` |
| `glow` | `true` | Mostrar os brilhos pulsando |
| `hide_border` | `false` | Esconder a borda do card |
| `animations` | `true` | Animar o card |
| `accent` | do tema | Linhas dos títulos e borda do card |
| `glow_primary` | do tema (ou `accent`, quando definido) | Brilho do canto superior esquerdo (e início do gradiente de baixo) |
| `glow_secondary` | do tema | Brilho do canto inferior direito (e fim do gradiente de baixo) |
| `background` | do tema | Fundo do card |
| `text_color` | do tema | Texto principal |
| `muted_color` | do tema | Rótulos e porcentagens |
| `commit` | `true` | Commitar e enviar o SVG quando mudar. Use `false` para só gerar |
| `commit_message` | `chore: update GitHub stats card` | Mensagem do commit |
| `token` | `github.token` | Token usado para ler a API do GitHub (um token pessoal para `include_private`) |

Saídas: `path` (caminho absoluto do SVG) e `changed` (`"true"` quando o card mudou).

### Temas

Escuros: `glow` (padrão), `midnight`, `sunset`, `forest`, `ocean`, `mono`, `dracula`, `nord`, `tokyo-night`, `catppuccin`, `gruvbox`, `medieval`, `arcane`, `pumpkin`, `evergreen`, `frost` (os cinco últimos precisam da Action a partir da v1.3).
Claros: `paper`, `snow`, `catppuccin-latte`.

As opções de cor substituem cores avulsas do tema. [Dracula](https://draculatheme.com), [Nord](https://www.nordtheme.com), [Tokyo Night](https://github.com/folke/tokyonight.nvim), [Catppuccin](https://catppuccin.com) e [Gruvbox](https://github.com/morhetz/gruvbox) são paletas desses projetos de código aberto.

<img src="../examples/midnight.svg" alt="tema midnight com Space Grotesk" width="49%"> <img src="../examples/paper.svg" alt="tema paper com Oswald" width="49%">
<img src="../examples/stats.svg" alt="layout stats, tema dracula" width="49%"> <img src="../examples/langs.svg" alt="layout langs, tema gruvbox" width="49%">

### Cenários e efeitos

Um **cenário** (`scene`) desenha um fundo temático atrás do conteúdo. Os **efeitos** (`effects`) são camadas animadas por cima dele, e dá para combinar vários. Os dois funcionam no card de estatísticas e no header, e usam as cores do tema.

| `scene` | |
| --- | --- |
| `city` | Prédios à noite com janelas acendendo |
| `mountains` | Montanhas sumindo na distância sob a lua |
| `forest` | Floresta de pinheiros com névoa passando |
| `space` | Planeta com anel, estrelas e estrelas cadentes |
| `horizon` | Sol retrô listrado sobre um chão quadriculado em movimento |
| `circuit` | Placa de circuito com pulsos de luz correndo pelas trilhas |

`effects` (separados por vírgula): `rain` (chuva), `snow` (neve), `stars` (brilhos), `fireflies` (vaga-lumes), `embers` (brasas), `binary` (0 e 1 caindo).

```yaml
- uses: educoppi/readme-editor@v1
  with:
    scene: city
    effects: 'rain,fireflies'
```

<img src="../examples/scenes/city.svg" alt="cenário city com chuva" width="49%"> <img src="../examples/scenes/mountains.svg" alt="cenário mountains com neve" width="49%">
<img src="../examples/scenes/forest.svg" alt="cenário forest com vaga-lumes" width="49%"> <img src="../examples/scenes/space.svg" alt="cenário space com brilhos" width="49%">
<img src="../examples/scenes/horizon.svg" alt="cenário horizon" width="49%"> <img src="../examples/scenes/circuit.svg" alt="cenário circuit com chuva binária" width="49%">

![Card de estatísticas com o cenário city e chuva](../examples/scenes/stats-city.svg)

### Exemplos

**Tema que acompanha o modo claro e escuro**

```yaml
- uses: educoppi/readme-editor@v1
  with:
    theme: tokyo-night
    theme_light: snow
```

**Dois cards pela metade, lado a lado**

```yaml
- uses: educoppi/readme-editor@v1
  with:
    layout: stats
    output: assets/stats.svg
- uses: educoppi/readme-editor@v1
  with:
    layout: langs
    output: assets/langs.svg
```

```html
<img src="assets/stats.svg" alt="Estatísticas do GitHub" width="49%"> <img src="assets/langs.svg" alt="Linguagens mais usadas" width="49%">
```

**Card em português**

```yaml
- uses: educoppi/readme-editor@v1
  with:
    title_stats: 'Estatísticas'
    title_langs: 'Linguagens mais usadas'
    labels: 'Estrelas,Repositórios,Seguidores,Seguindo'
```

**Suas cores**

```yaml
- uses: educoppi/readme-editor@v1
  with:
    accent: '#b191ff'
    glow_secondary: '#00d4aa'
```

**Sua fonte.** Coloque o arquivo da fonte no seu repositório e aponte para ele:

```yaml
- uses: educoppi/readme-editor@v1
  with:
    font_path: assets/fonts/MinhaFonte.otf
```

> Confira se a licença da fonte permite embuti-la. A fonte inteira vai dentro do SVG, então um arquivo de até ~100 KB mantém o card leve (`.woff2` é o menor). Se o texto ficar largo ou estreito demais, ajuste o `font_scale`.

**Esconder linguagens que distorcem os números**

```yaml
- uses: educoppi/readme-editor@v1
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
- uses: educoppi/readme-editor@v1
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

Já o card de sequência lê o calendário de contribuições pela API GraphQL do GitHub (uma requisição a cada quatro anos de conta). Essa API sempre exige um token, e o `GITHUB_TOKEN` padrão funciona.

## Rodar localmente

Precisa do Node.js 18 ou mais novo. Sem dependências.

```bash
# seus dados reais (o token evita o limite de 60 requisições/hora sem autenticação)
USERNAME=octocat GITHUB_TOKEN=ghp_xxx node src/generate.mjs

# dados de exemplo, sem internet, bom para testar cores e fontes
DEMO=1 OUTPUT=preview.svg ACCENT='#b191ff' node src/generate.mjs
```

Toda opção também funciona como variável de ambiente em `MAIÚSCULAS` (`THEME`, `LANGS_COUNT`, `FONT_PATH`, …).

```bash
node --test                 # testes: todos os temas, fontes e layouts
node scripts/serve.mjs      # o site editor em http://localhost:4173
```

O editor (`site/`) importa o mesmo `src/render.mjs` que a Action usa, então a prévia é exatamente o card que você recebe. Ele é publicado no GitHub Pages pelo `.github/workflows/pages.yml`.

## Contribuindo

Ideias e PRs são bem-vindos. Alguma linguagem aparecendo cinza? Adicione a cor dela em [`src/colors.mjs`](src/colors.mjs).

## Licença

Código sob a [Licença MIT](LICENSE). As fontes incluídas (Bebas Neue, Oswald, Anton, Rajdhani, Space Grotesk e JetBrains Mono, subconjunto latino do Google Fonts) são licenciadas pela SIL Open Font License 1.1; os avisos de copyright estão em [`fonts/licenses`](fonts/licenses).
