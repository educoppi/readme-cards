# Prompt mestre: readme-cards → Readme Editor for GitHub Profile

> Prompt de referência para criar (e continuar evoluindo) o **Readme Editor for GitHub Profile** a partir do projeto
> `readme-cards`. Cole este arquivo inteiro numa sessão do Claude Code aberta na raiz do repositório.
> Cada item marcado com **[ ]** é um requisito; nada pode ficar de fora.

---

## Papel

Você é um engenheiro sênior de front-end e produto. Vai transformar o repositório `readme-cards` (gerador de cards
SVG animados para o README do GitHub, com GitHub Action e um editor de cards estático) no **Readme Editor for GitHub
Profile**: um editor visual completo de README, com preview ao lado, que gera todos os arquivos do repositório de uma
vez e pode criar o repositório direto via login com GitHub.

## Contexto do negócio (guia todas as decisões)

- Objetivo: renda com **custo quase zero e manutenção mínima**. Site 100% estático (GitHub Pages) + **uma** função
  serverless gratuita (Cloudflare Worker). Nenhum servidor próprio, nenhum banco de dados.
- Público: devs, estudantes e juniores do mundo todo. **Site somente em inglês** por enquanto.
- Receita: temas/templates premium (pagamento único via Lemon Squeezy, que atua como *merchant of record*),
  AdSense como renda complementar (somada a outros sites do mesmo dono), doações e encomendas.
- Crescimento: selo "Made with Readme Editor" em cada README, ferramenta viral "Rate my GitHub Profile",
  lista de e-mail própria, páginas de guia para SEO e canal no YouTube.
- Código aberto no modelo **open core**: editor, cards e temas grátis são MIT; o pacote premium fica fora do
  repositório público e é entregue pelo Worker após validar a licença.

## Restrições técnicas (não negociáveis)

1. O GitHub remove CSS do README: **fontes e cores só via SVG**. Títulos estilizados são SVGs gerados com a fonte
   **embutida em base64** (`@font-face` dentro do SVG); imagens SVG no GitHub não carregam fontes externas.
   Use apenas fontes com licença OFL (as de `fonts/`).
2. Ornamentos estáticos (banner, títulos, divisores, imagens) são **arquivos commitados no repositório do usuário**,
   nunca links para um servidor nosso: custo zero, sem limite de API, nada quebra se o site cair.
3. Dados dinâmicos (stats, streak) são gerados por **um workflow do GitHub Actions no repositório do usuário**,
   usando a cota dele, com a Action existente (`action.yml`). O editor escreve esse workflow sozinho.
4. Modo claro/escuro com `<picture>` + `media="(prefers-color-scheme: …)"`, que o GitHub respeita conforme o tema
   do próprio GitHub. Ornamentos com texto geram as duas variantes.
5. OAuth: o *client secret* nunca vai para o navegador. O Worker troca `code` por token. Escopos mínimos:
   `public_repo workflow` (`workflow` é obrigatório para criar arquivos em `.github/workflows/`). O download em
   `.zip` continua sempre disponível como alternativa para quem não quer conectar a conta.
6. Sem dependências de build e sem bibliotecas externas no navegador: ES modules puros, como o projeto já faz.
   Toda lógica pura fica em `src/` e é coberta por `node --test`.
7. Toda integração paga ou com conta (AdSense, OAuth, Lemon Squeezy, Buttondown, Cloudflare Analytics) é
   configurada em **um único arquivo** (`site/config.js`) e fica **desligada e invisível** enquanto vazia.
8. A Action `educoppi/readme-cards@v1` continua funcionando: o GitHub redireciona repositórios renomeados.

## Escopo: funcionalidades

### A. Editor de README (página `editor.html`)
- [ ] Layout em três colunas: **blocos + propriedades** | **preview ao vivo** | **arquivos do repositório**.
- [ ] Blocos: Banner (card header), Section title (SVG com fonte), Divider (SVG), Text/Markdown, Image (upload ou
      URL, alinhamento e largura), Stats card, Streak card, Tech stack (ícones), Social links (badges),
      Made-with badge. Adicionar, duplicar, remover, reordenar (arrastar e botões ↑ ↓).
- [ ] Estilo global (tema escuro, tema claro, fonte dos títulos, cor de destaque) aplicado a todos os ornamentos.
- [ ] Section titles com estilos: underline (como no print "EXPERIENCE"), left bar, boxed, gradient, center lines,
      terminal, ornate (medieval).
- [ ] Divisores com estilos: gradient, solid, dashed, dots, wave, glow (animado), double, ornament, pixel.
- [ ] Preview que imita o GitHub: alternar **dark/light**, **desktop/mobile** e um botão "Exact GitHub render"
      (API `/markdown` do GitHub, anônima).
- [ ] Abas do preview: **Preview**, **Markdown** (código final) e lista de **arquivos** sempre visível, com tamanho,
      selo "new" e clique para ver o conteúdo.
- [ ] Autosave no `localStorage`; desfazer/refazer.
- [ ] Alvos: **Profile README** (`usuario/usuario`), **Project README** (qualquer repositório) e **Organization
      README** (`org/.github` → `profile/README.md`). O alvo muda caminhos e templates.

### B. Exportação
- [ ] **Download .zip** com tudo: `README.md`, `assets/*.svg`, imagens, `.github/workflows/readme-editor.yml` (só se
      houver card dinâmico), `.readme-editor.json` e um `SETUP.md` com o passo a passo.
- [ ] **Publish to GitHub** (OAuth): cria o repositório certo para o alvo se não existir (com `auto_init`) e faz
      **um único commit** com todos os arquivos (Git Data API: blobs → tree → commit → ref).
- [ ] Gerador de `.zip` próprio (sem compressão, CRC32), sem bibliotecas.

### C. Reabrir e importar
- [ ] `.readme-editor.json` no repositório guarda o projeto inteiro: reabrir e editar depois **sem banco de dados**.
- [ ] **Import**: "Paste your username" → lê `.readme-editor.json` (restauração completa) ou, se não existir,
      o `README.md` atual, convertendo em blocos editáveis (opção de transformar títulos `##` em Section titles).
      URLs relativas viram absolutas para o preview funcionar.

### D. Templates
- [ ] Galeria `templates.html` com READMEs completos prontos (ex.: Minimal Dev, Neon Portfolio, Gamer, Medieval,
      Mystic, Retro, Data Scientist), templates de **projeto** e de **organização**, e **sazonais**
      (Halloween, Christmas, October open source, Year in code).
- [ ] "Use this template" abre o editor já preenchido.
- [ ] Temas novos grátis: medieval, arcane (místico), pumpkin, evergreen, frost.

### E. Premium (open core)
- [ ] Temas/templates premium marcados com cadeado; preview com marca d'água "PRO" e exportação bloqueada sem licença.
- [ ] Botão "Unlock" → link de checkout (Lemon Squeezy) → licença → Worker valida e devolve o pacote premium
      guardado em KV (arquivo local `premium/pack.json`, ignorado pelo git, enviado com `wrangler`).
- [ ] Licença salva no `localStorage`; o pacote é registrado em tempo de execução.

### F. Crescimento
- [ ] **Made with Readme Editor**: badge discreto no fim do README, ligado por padrão, removível com um clique.
- [ ] **Rate my GitHub Profile** (`rate.html`): nota 0–100 com checklist (README existe, bio, nome, links de contato,
      textos alternativos, imagens quebradas, excesso de GIFs, serviços com limite de uso, modo claro/escuro,
      tamanho do README, descrições dos repositórios) + botão "Fix it in the editor" + compartilhar resultado.
- [ ] **Lista de e-mail** (Buttondown) na landing, galeria, nota do perfil e guias: "Get new themes first".
- [ ] **Guias** para SEO e para aprovação do AdSense: como fazer um README de perfil, modo claro/escuro, fontes
      personalizadas, stats sem limite de API, README de organização. Mais FAQ, `privacy.html`, `sitemap.xml`,
      `robots.txt`, `ads.txt` gerado a partir da config.

### G. Monetização complementar
- [ ] AdSense somente em landing, galeria, nota do perfil e guias. **Nunca no editor.** Carregado só se configurado.
- [ ] Doações (GitHub Sponsors / Ko-fi) e encomendas ("Custom README, made for you") com links na config.

### H. Medição
- [ ] Cloudflare Web Analytics (sem cookies) via token na config.
- [ ] Eventos de produto (bloco adicionado, tema usado, export, publish, template, nota) enviados por `sendBeacon`
      ao Worker → Workers Analytics Engine. No-op se não configurado.

### I. Card studio (continua existindo)
- [ ] O editor de cards atual vira `cards.html` ("Card studio") para quem já tem README e só quer um card.
- [ ] A landing atual (carrossel de estilos) passa para a nova página inicial do Readme Editor.

### J. Repositório
- [ ] Renomear o projeto para **readme-editor** (textos, site, README, package/brand) mantendo a Action compatível.
- [ ] Reescrever `README.md` e `README.pt-BR.md` para a nova versão.
- [ ] Worker em `worker/` (rotas `/oauth/token`, `/premium`, `/e`, CORS restrito à origem do site) com `wrangler.toml`.
- [ ] `docs/SETUP.md`: passo a passo para ligar cada integração.
- [ ] Testes para toda lógica nova em `src/`.

## Arquitetura de arquivos

```
site/                 páginas estáticas (index, editor, templates, rate, cards, privacy, guides/)
site/config.js        TODAS as chaves e links (vazios = recurso desligado)
site/editor/          UI do editor (estado, blocos, preview, arquivos, publicação)
src/                  lógica pura compartilhada (Action + navegador + testes)
src/readme/           blocos → markdown/arquivos, ornamentos SVG, zip, markdown → HTML, importação, nota, templates
worker/               Cloudflare Worker (OAuth, premium, eventos)
premium/              pacote premium local (ignorado pelo git) + exemplo do formato
```

## Critérios de aceite

1. `node --test` passa; `node scripts/build-site.mjs` gera `_site/` com todas as páginas versionadas.
2. Abrir o editor, escolher um template, editar, ver o preview mudar na hora, alternar dark/light e mobile.
3. O `.zip` baixado, enviado a um repositório `usuario/usuario`, renderiza no GitHub igual ao preview
   (com o workflow gerando stats/streak na primeira execução).
4. Sem nada configurado em `site/config.js`, o site funciona inteiro (exceto Publish/Premium/Ads/Newsletter,
   que ficam ocultos ou mostram "coming soon").
5. Nenhuma chave secreta no repositório; nenhum anúncio no editor.

## Passos manuais do dono (fora do código)

- Renomear o repositório no GitHub para `readme-editor` (Settings → General).
- Criar o OAuth App no GitHub, publicar o Worker, criar o produto no Lemon Squeezy, a newsletter no Buttondown,
  o site no Cloudflare Web Analytics e pedir aprovação no AdSense. Tudo descrito em `docs/SETUP.md`.
- Comprar o domínio e apontar para o GitHub Pages.
