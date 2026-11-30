# Handoff: where the Readme Editor stands

> Para continuar em outro computador: abra o Claude Code na pasta do projeto e peça
> **"Leia docs/HANDOFF.md e docs/PROMPT.md e vamos continuar"**.

Última atualização: 30/11/2026 (Action em `educoppi/readme-editor@v1`, tag `v1.3.0`).

## O que já existe

O `readme-cards` evoluiu para o **Readme Editor for GitHub Profile** (site só em inglês). A especificação
completa, com todas as ideias combinadas, está em [`PROMPT.md`](PROMPT.md); o passo a passo de configuração está em
[`SETUP.md`](SETUP.md).

- **Editor** (`site/editor.html`, `site/editor/`): blocos | preview estilo GitHub | arquivos do repositório.
  Download em .zip, publicação via OAuth, importação, `.readme-editor.json` para reabrir depois.
- **Templates** (`site/templates.html`, `src/readme/templates.mjs`): 14 grátis + 4 Pro (prévias em `site/premium/`).
- **Rate my GitHub Profile** (`site/rate.html`, `src/readme/score.mjs`).
- **Card studio** (`site/cards.html`): o editor de cards antigo, para quem já tem README.
- **Guias** (`site/guides/`), privacidade, sitemap, robots, ads.txt automático.
- **Worker** (`worker/`): troca do código OAuth por token, validação de licença Pro (Lemon Squeezy), eventos.
- **Config** (`site/config.js`): tudo vazio = recurso desligado e oculto.
- Testes: `node --test` (53 passando). Local: `node scripts/serve.mjs` → http://localhost:4173.

## Decisões tomadas

- Site estático (GitHub Pages) + **um** Cloudflare Worker grátis. Sem servidor próprio, sem banco de dados.
- Ornamentos (banner, títulos, divisores, texto digitando, imagens) são **arquivos commitados no repositório do
  usuário**; stats e streak vêm de um **workflow diário** no repositório dele (a Action deste repositório).
- Fontes só via SVG com a fonte embutida (o GitHub remove CSS). Modo claro/escuro com `<picture>`.
- **Open core**: editor e temas grátis são MIT; o pacote Pro fica em `premium/pack.json` (ignorado pelo git)
  e é entregue pelo Worker depois de validar a licença.
- Receita: Pro (pagamento único) como principal; AdSense fora do editor como complemento; doações e encomendas.
- Crescimento: selo "Made with Readme Editor", Rate my profile, newsletter, guias para SEO, YouTube.
- Commits sem linha de co-autor.

## Pendências

1. **Testar tudo** no navegador (editor, templates, rate, card studio, guias) e trazer os ajustes.
2. ~~Renomear o repositório para `readme-editor`~~ (feito). Em clones antigos:
   `git remote set-url origin https://github.com/educoppi/readme-editor.git`.
3. ~~Mover a tag `v1`~~ (feito em 30/11/2026: `v1` e `v1.3.0` no commit que troca o `ACTION_REF`, já com o card
   de streak). Para as próximas versões: `git tag -a v1.4.0 -m "..." && git tag -f v1 && git push origin v1.4.0 &&
   git push -f origin v1`.
4. ~~Trocar `ACTION_REF` e `ACTION` para `educoppi/readme-editor@v1`~~ (feito; docs e guias também).
5. ~~Ligar o GitHub Pages~~ (ligado, Source: GitHub Actions): https://educoppi.github.io/readme-editor/.
   O endereço antigo `/readme-cards/` dá 404 (o Pages não redireciona).
6. Configurar o **Worker** e o **OAuth App**, e testar a publicação de verdade (ainda não testada).
7. Criar o produto no **Lemon Squeezy**, subir o `premium/pack.json` para o KV e testar a licença (não testado).
   O `pack.json` não está no git: **fazer backup privado** e copiá-lo para o computador onde for configurar.
8. Depois: AdSense, Buttondown, Cloudflare Web Analytics, links de doação/encomenda e domínio próprio.
9. Ideia para depois: adicionar uma fonte medieval (ex.: Cinzel, licença OFL) em `fonts/`.
10. **Ao concluir todas as etapas: apagar `docs/PROMPT.md`** (e este arquivo), para os planos não ficarem no
    repositório quando ele for divulgado. O histórico do git ainda guarda versões antigas; se for preciso, limpar
    também o histórico antes de tornar o repositório público.
