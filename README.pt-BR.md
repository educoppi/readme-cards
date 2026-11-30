# Readme Editor for GitHub Profile

[English](README.md) · **Português**

Monte um **README de perfil do GitHub** caprichado **de forma visual**: banners animados, títulos de seção em
qualquer fonte, divisores, texto digitando, cards de estatísticas e de sequência, ícones de tecnologias e badges de
redes sociais, com um **preview ao vivo** igual ao GitHub. No final, **baixe todos os arquivos** ou **publique
direto no GitHub** em um único commit.

**[Abrir o Readme Editor →](https://educoppi.github.io/readme-editor/)** (site em inglês)

![Banner feito com o Readme Editor](examples/header.svg)

## Por quê

O GitHub remove o CSS dos READMEs, então fontes, cores e layouts só podem vir de imagens, e os cards de estatísticas
de servidores públicos quebram quando estouram o limite de requisições. O Readme Editor gera **o README inteiro e
todos os arquivos que ele precisa** (SVGs com a fonte embutida, cópias para o modo claro, imagens e um workflow
diário) e mostra exatamente o que vai para o seu repositório.

## Recursos

- **Editor por blocos**: banner, título de seção, divisor, texto (Markdown), texto digitando, imagem, estatísticas,
  sequência de contribuições, tech stack, redes sociais e espaçador. Arraste para reordenar, duplique, desfaça,
  salvamento automático.
- **Qualquer fonte, de verdade**: títulos são SVGs com a fonte embutida, em 7 estilos (underline, barra lateral,
  caixa, gradiente, linhas centrais, terminal, ornamentado) e 6 fontes OFL.
- **9 estilos de divisor** e **texto digitando** gerados como arquivos SVG estáticos e animados.
- **Preview fiel ao GitHub**: claro/escuro, desktop/mobile e render exato pela API de Markdown do GitHub.
- **Painel de arquivos**: cada arquivo que vai para o repositório, ao vivo, com tamanho e visualizador.
- **Modo claro e escuro**: imagens transparentes ganham uma cópia clara, trocada com `<picture>` conforme o tema do GitHub.
- **Estatísticas sem limite de API**: os cards de stats e streak são atualizados por um workflow no *seu* repositório.
- **Baixar .zip** (com guia de instalação) ou **Publicar no GitHub** (OAuth; cria o repositório se precisar).
- **Reabrir e editar depois**: o `.readme-editor.json` guarda o design no repositório. Também dá para **importar**
  qualquer README existente.
- **README de perfil, de projeto e de organização**.
- **Templates** (incluindo sazonais) e o **pacote Pro** opcional.
- **Rate my GitHub Profile**: nota de 0 a 100 com checklist de correções e botão "Fix it in the editor".
- **Card studio**: já tem README? Gere só um card de stats, streak ou banner e cole um workflow.
- Badge **"Made with Readme Editor"**, ligado por padrão e removível com um clique.

## Como funciona

- Site 100% estático (GitHub Pages). Tudo é gerado no navegador com os mesmos módulos puros cobertos pelos testes (`src/`).
- Ornamentos estáticos são **arquivos commitados no seu repositório**: nenhum servidor nosso participa quando alguém vê o seu perfil.
- Os cards dinâmicos vêm da [`action.yml`](action.yml), que roda no seu repositório uma vez por dia. Documentação
  completa da Action: [docs/ACTION.pt-BR.md](docs/ACTION.pt-BR.md).
- Um Cloudflare Worker opcional ([`worker/`](worker)) cuida do login com GitHub, da validação de licenças Pro e de eventos anônimos.
- **Open core**: editor, cards e templates grátis são MIT. O pacote Pro não fica neste repositório.

## Rodar localmente

```bash
node scripts/serve.mjs        # http://localhost:4173
node --test                   # testes
node scripts/build-site.mjs   # build de produção em _site/
```

Sem dependências e sem ferramentas de build: ES modules puros e Node.js 20+.

## Configuração

Publicação, Pro, anúncios, newsletter e analytics ficam desligados até serem configurados. Passo a passo (em inglês):
[docs/SETUP.md](docs/SETUP.md).

## Licença

[MIT](LICENSE). Fontes incluídas sob a SIL Open Font License 1.1 (veja `fonts/licenses/`). Sem afiliação com o GitHub.
