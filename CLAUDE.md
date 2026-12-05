# CLAUDE.md — site do Marlon Mello

Vale para todas as sessões. Leia inteiro antes de mexer em qualquer coisa.

## Projeto

- Vite + React + TypeScript, estilos em CSS Modules (`*.module.css`). Deploy previsto na Vercel (build `npm run build`, saída `dist/`).
- Comandos: `npm run dev` · `npm run build` (tsc + vite) · `npm run preview` · `npm run lint` (oxlint, veio com o template do Vite) · `npm run images` (sharp, `scripts/images.mjs`: gera `public/img/opt/*` em AVIF/WebP/JPG + `src/content/images.json`, `public/og.jpg` (prévia de compartilhamento 1200×630: a foto `hero3.png` com coroa e logo em preto e barra laranja) e os ícones; rode de novo ao trocar ou adicionar foto e commite o resultado).
- Dependências permitidas: `sharp` (dev, só para `npm run images`), `gsap` (com ScrollTrigger), `lenis` e as fontes `@fontsource/anton`, `@fontsource/inter` (400/500/700), `@fontsource/jetbrains-mono` (400/500), `@fontsource-variable/roboto-flex` (`standard.css` = eixos wght, wdth, slnt, opsz; família `'Roboto Flex Variable'`). **Pergunte antes de instalar qualquer outra coisa.**
- Fontes importadas em `src/main.tsx`, só o subset latin (`@fontsource/inter/latin-400.css` etc.: o CSS caiu de 65 para 36 kB). Nada de Google Fonts ou CDN.
- Roboto Flex é pesada (~250 kB só o subset latin): **não** é importada no `main.tsx`; `src/lib/pressureFont.ts` carrega em idle depois do `load` (o `PressureTitle` chama) e dá `ScrollTrigger.refresh()` na troca.

### Pastas

| Caminho | O que é |
|---|---|
| `design-system/` | Referência viva (não é o site). `assets/overview/index.html` + `assets/marlon.css` + `assets/page.js`; catálogo em `design-system.html`. |
| `brand-package/` | Pacote de marca original (logos, coroa, escrita, assinatura em SVG/PNG, `cores-e-fontes.txt`). |
| `public/brand/` | SVGs usados pelo site (coroa, wordmarks, metades, assinatura). |
| `public/img/` | Fotos. Hero da Home: `hero3.png` (passarela, fundo laranja, widescreen; o blur da abertura é a mesma foto com `filter: blur` no CSS). Também `image-upscaled-4K.png` (FORCA, asfalto) e `hero2.png` (FORCA, deitado no asfalto: revelada sob o mouse na Home, em bolha líquida com spikes (o carimbo é uma estrela de 9 pontas girando; a foto baixa já na montagem, em prioridade baixa, e a bolha liga 0.3s depois do corte do preloader) — `src/components/RevealBlob`, WebGL2 puro adaptado do pen "Helmet / Reveal" do prisoner849; só desktop com mouse, desligada no touch e com reduced motion), `work-02/03/04/06`. As fotos que também estão no Book (passarela FORCA em retrato, luvas vinho, blazer, ombros, suéter) usam a fonte maior de `photos/book` (`src: /img/book/...`); os antigos `hero.jpg`, `work-01`, `work-05`, `interlude` e `bed` saíram. `hero-blur.jpg` não é mais usado. |
| `photos/book/` | Fontes do Book (galeria), vindas da pasta "Portfólio" do Drive do Marlon, reduzidas a 2400px. Não são publicadas: o `npm run images` gera as versões em `public/img/opt/book-*` (chave `/img/book/<arquivo>` no `images.json`). |
| `public/video/` | Trechos de passarela do Book (H.264, sem áudio, `faststart`) + capa `.jpg`, convertidos com ffmpeg dos vídeos HEVC do Drive (ffmpeg não é dependência do projeto). |
| `public/img/opt/` | Fotos geradas por `npm run images` (não edite à mão). Use sempre `<Photo photo sizes>` (`src/components/Photo`): `<picture>` AVIF → WebP → JPG com srcset, lazy por padrão; só a foto da Home é `eager` + `fetchPriority="high"` (e tem preload no `index.html`). |
| `src/styles/tokens.css` | Tokens + reset mínimo. Use sempre as variáveis, nunca valores soltos. |
| `src/sections/<Nome>/` | Uma pasta por seção (`Home.tsx` + `Home.module.css`). |
| `src/content/site.ts` | Todo o conteúdo, tipado. Texto nenhum fica hardcoded em componente. |
| `scripts/composite/composite.html` | Fonte do `public/composite.pdf` (2 páginas, A4 paisagem). Para regerar: abrir no Chrome → Imprimir → Salvar como PDF, paisagem, sem margens, gráficos de fundo ligados. Fatos iguais aos do `site.ts`. |
| `public/404.html` | Página de não encontrado (a Vercel serve sozinha). Estática, sem JS, CSS inline; fontes em `public/fonts/` (cópias dos woff2 latin do @fontsource: Anton e JetBrains Mono 400). |
| `vercel.json` | Cache: `/assets/*` e `/fonts/*` 1 ano `immutable`; `/img/*` e `/video/*` 30 dias + SWR; `/brand/*` 7 dias. **Ao trocar uma foto ou vídeo, mude o nome do arquivo**, senão quem já visitou vê a antiga por até 30 dias. |
| `*.zip` | Arquivos originais, ignorados no git. |

## Peças globais (já prontas, ficam por cima de todas as seções)

Montadas em `src/App.tsx`, dentro de `SmoothScrollProvider` → `StageProvider`:

- **Scroll** (`src/providers/SmoothScrollProvider.tsx`, hook `useSmoothScroll()`): Lenis (`duration 1.1`) no ticker do GSAP, `lagSmoothing(0)`, `ScrollTrigger.update` no scroll. Expõe `lenis`, `scrollTo(alvo, opts)` (1.6s), `lock()`/`unlock()` (contados: cada lock pede um unlock). Com reduced motion não há Lenis: scroll nativo. Links internos: `<a href="#bio" data-to="#bio">`.
- **Stage** (`src/providers/StageProvider.tsx`, hook `useStage()`): `homeReady`/`setHomeReady`, `pastHome` (bottom do `#home` a 70% da tela), `line.draw()`, `registerIntro()`/`playIntro()`. O ScrollTrigger já dá refresh sozinho no `load`; o Stage só chama `refreshAfterLoad()` (`src/lib/motion.ts`) no `document.fonts.ready`, e ele só roda se o `load` já passou (cada refresh custa ~100 ms num celular médio).
- **Preloader** (`src/components/Preloader/`, inspirado no da Wa Labs): o HTML e o CSS são **estáticos no `index.html`** (`markup.ts` + `preloader.css`, injetados pelo plugin em `vite.config.ts`), para pintar antes do JS; `Preloader.tsx` só controla esse DOM. Cantos em mono (`site.loader`), contador 000→100 em Anton (odômetro: só as colunas de dígitos se movem, nunca o texto, senão o contador vira o LCP), barra laranja de 4px. Progresso real (fontes, foto da Home, `load`), mínimo 2.4s na primeira visita e 0.8s depois (`sessionStorage`) ou ao chegar por link de seção (`/#bio`, `/#book/...`), teto 8s. Logo: cada letra do logo empilhado sobe por uma máscara em lâmina inclinada, em ordem de leitura, conforme o progresso; aos 100 a coroa carimba, um corte laranja percorre a diagonal da página e a tela se parte em duas nesse corte (as metades se afastam); `playIntro()` 0.25s depois do corte; scroll destrava 0.7s depois. Não aparece com reduced motion.
- **Botões** (`src/styles/buttons.module.css`): `btn.wipe` = o preenchimento entra da esquerda com a borda em diagonal (lâmina), `--wipe`/`--wipe-ink` por botão, clique afunda (`scale`, não `transform`: o GSAP usa o `transform` de alguns), hover só em `(hover: hover)`; `btn.line` = sublinhado que se desenha (Credits/Privacy). Usados nas tags da Home, "View full book", composite, Close/filtros/setas do Book. O módulo do componente não pode pôr `transition` no mesmo elemento.
- **Cursor**: tacha punk (estrela laranja de 8 spikes, ~14px, girando devagar, borda `--peach` para aparecer sobre o laranja), lerp 0.22; sobre `a`, `button` e `[data-cursor="link"]` (use isso nas linhas clicáveis) abre numa coleira de spikes de 44px. Substitui o cursor do sistema (`html.has-cursor` no `global.css`, ligado no primeiro movimento do mouse). Não renderiza no touch nem no reduced motion.
- **Grain**: `body::after` em `src/styles/global.css`.
- **DiagonalLine**: progresso guardado, recalculado no resize. Opacidade .16 depois da Home; some abaixo de 1024px.
- **Book** (`src/components/Book/`): galeria em tela cheia por cima do site, aberta por qualquer `<a href="#book">` (tag na Home, link na introdução do Highlights) ou chegando em `/#book` (link pra mandar a booker). Cada foto tem link próprio, `/#book/<arquivo sem extensão>` (ex.: `/#book/runway-dayony-moura`): o hash acompanha o visualizador (`replaceState`) e o botão Share usa `navigator.share` ou copia o link. Grade: o **Masonry do React Bits** (`src/components/Masonry/`, copiado do reactbits.dev, MIT; ícones trocados por caracteres para não instalar @hugeicons, e itens com `srcSet`/`sizes`/`badge`), carregado com `React.lazy` só quando o Book abre, com o lightbox e o arrastar dele desligados (o clique abre o nosso visualizador). Filtros por tipo (All, Runway, Editorial, Backstage, Film), visualizador com ←/→, swipe e Esc, trava o scroll da página (`lock()`), rola nativo (`data-lenis-prevent`). Conteúdo em `site.book` (`items` + `films`).
- **Links diretos** (`src/components/HashLanding/`, dentro do BelowFold): chegando em `/#bio`, `/#contact`, `/#timeline`…, espera `whenScenesReady()` (`src/lib/motion.ts`: fila do `deferredContext` vazia + refresh feito), chama `lenis.resize()` (senão o Lenis prende o alvo na altura antiga da página) e pula com `force` (o Lenis está parado sob o preloader).
- **SceneStepper** (`src/components/SceneStepper/`, pedido do Marlon: "um scroll grude em um quadro diferente"): no desktop, um gesto de roda (ou PageUp/PageDown, Espaço, setas) desliza até o próximo **quadro** com `lenis.scrollTo` (0.9–1.9s, in-out, `lock`), e as cenas tocam durante o deslize. Detecta intenção: depois de cada deslize, um clique de roda (≥ 50px), uma pausa de 140 ms ou um gesto que acelera de novo valem como novo gesto (rolar a roda sem parar continua andando); a cauda de inércia do trackpad só decai e conta como um gesto. Trava de segurança: se o Lenis abortar o deslize sem `onComplete`, libera sozinho. Desligado com o Lenis parado (preloader, Book, visualizador de fotos), em `[role="dialog"]`/`data-lenis-prevent`, no toque (scroll nativo no celular) e com reduced motion. Os quadros vêm de `src/lib/scrollStops.ts`: cada seção chama `registerStops(() => ({ stops, passages }))` num `useEffect`, medindo do DOM na hora (`pageTop(el)`). `passages` = trechos atravessados num gesto só (pin do Highlights, palco das medidas); `free` = trechos com scroll normal; passagens que se encostam contam como um trecho só; fora delas, lacunas maiores que uma tela ganham quadros extras (nada é pulado). Hoje: Home · Highlights (intro, 1 tela de fotos por gesto, painel final com a assinatura) · Timeline (um por parte: cada linha para em 55% da tela, onde ela vira a ativa) · Portal (**sem quadros**, a pedido: `free` = scroll normal do Lenis desde que ele começa a aparecer até a Bio chegar ao topo; um gesto cujo próximo quadro está do outro lado de um trecho livre também vira scroll normal, nunca pula o Portal) · Bio (só as medidas têm quadros, uma por gesto, a pedido; a abertura antes e o contato/fechamento depois são `free`, scroll normal). **Seção nova: registre os quadros dela.**
- **WhatsAppButton** (`src/components/WhatsAppButton/`): botão fixo laranja, só abaixo de 1024px, aparece depois da Home (`pastHome`) e some quando os contatos estão na tela. Texto em `site.contact.whatsappButton`.
- **SectionIndex** ("01 / 04 · home", 4 salas como na referência: home, highlights, timeline, bio; o Portal é passagem) e **Legal** (Credits · Privacy → `#credits`, aparece com `homeReady || pastHome`).

**Como a Home se liga nisso** (exemplo pronto em `src/sections/Home/Home.tsx`): em `useLayoutEffect`, crie um `gsap.context()` e chame `registerIntro(() => ctx.add(() => { ...timeline com tl.add(line.draw(), "<") ..., tl.add(() => setHomeReady(true)) }))`. No cleanup: `registerIntro(null)` e `ctx.revert()`. Com reduced motion o Preloader não roda: a seção nasce no estado final pelo CSS (`@media (prefers-reduced-motion: reduce)` no próprio módulo).

**ScrollTriggers globais** usam `refreshPriority: -1` para recalcular depois do pin do Highlights.

**Carregamento (Lighthouse/PageSpeed: performance 93–100, acessibilidade 100; antes 75–85 e 96).** Não desfaça sem medir:
- O CSS de entrada não bloqueia a primeira pintura (`asyncEntryCss` no `vite.config.ts`): o preloader, com CSS inline, cobre a tela, e o `main.tsx` só monta o React depois que a folha carrega (`link[data-app-css]`). Tudo que o preloader usa do CSS principal precisa ter o mesmo valor no `preloader.css` (ex.: `--pad`), senão vira layout shift.
- O primeiro render é `startTransition` (o React fatia o render).
- Tudo abaixo da Home (Highlights → Bio, mais o SectionIndex, que precisa das seções no DOM) está em `src/BelowFold.tsx`, carregado com `React.lazy`: chunk e CSS próprios, montado depois da Home. O `RevealBlob` também é lazy (o celular nem baixa).
- As cenas abaixo da dobra usam `deferredContext([etapa1, etapa2…], el)` (`src/lib/motion.ts`) no lugar de `gsap.context()`: cada etapa roda numa tarefa própria (≤ ~50 ms num celular médio), em ordem de montagem (o pin do Highlights primeiro). O refresh que o pin agenda re-mede tudo; só sem nenhum refresh durante a fila é que ela fecha com um. Highlights e Bio já estão em etapas. Seção nova abaixo da dobra: use o mesmo.
- Acessibilidade 100: as palavras apagadas do texto que acende na Bio ficam em opacidade .4 (3,4:1 sobre o preto; o mínimo do WCAG para texto grande em negrito, 22px+, é 3:1). Não baixe disso. A frase inteira vai para leitor de tela numa cópia escondida (`.sr`), e as palavras animadas são `aria-hidden`.

## Quem é e pra que serve o site

- Marlon Mello (Marlon Pires de Melo), modelo, São Paulo, 1,93 m. Fez passarela e editorial e quer mais desfiles, campanhas e fashion.
- Não está com agência e **NÃO quer nenhuma agência no site**. O contato é direto com ele.
- Site **só em inglês**. É uma vitrine pra fora do Brasil: talvez Coreia em janeiro, e a temporada no Brasil começa em fevereiro. **Precisa estar no ar antes de janeiro.**
- Público: bookers, diretores de casting, agências estrangeiras e marcas, quase sempre no celular. Em segundos a pessoa precisa entender quem ele é, ver fotos e medidas e saber como falar com ele.
- Objetivo dele: "mais trabalhos e facilidade". O site substitui o Instagram, o PDF, a pasta no Drive e as fotos soltas no WhatsApp que ele manda hoje.
- Domínio desejado: marlonmello.com (não verificado).

## Essência (do briefing, não pode se perder)

- Três palavras: **restless, ambitious, warrior**.
- "Minha estética sempre foi algo exótico e diferente, como o punk… é o que me vende." Ele quer algo "estranhamente foda", com beleza exótica.
- Laranja em vários tons, sobre preto de couro e papel. Atitude punk, cara de fanzine.
- Admira os modelos Dame ("bem exótico"), Chico e Marlon Teixeira.
- Fora da moda: basquete e jogos no PC. Só como detalhe na Bio.
- **Evitar:** bege, minimalismo frio, cara de "modelo de catálogo", template genérico, qualquer menção à agência.
- As fotos clássicas (terno, luvas vinho, suéter) entram como contraponto: ele vai do punk à alfaiataria.

## Design system (fonte da verdade)

- Referência viva: `design-system/assets/overview/index.html` + `assets/marlon.css` + `assets/page.js`. Catálogo: `design-system/design-system.html`.
- Toda seção deve reproduzir a mesma estrutura, os mesmos tempos de animação e os mesmos tamanhos. **Na dúvida, abra a referência e copie os valores.**
- Estrutura (inspirada em giselebundchen.com): UMA página só, sem navegação entre telas. Um palco preto que rola em sequência: **Home → Highlights → Timeline → Portal → Bio**.
- Movimento e escala tipográfica do Grotesk Zero. Easing da marca: `cubic-bezier(.16,1,.3,1)`. Smooth scroll com Lenis; scroll scenes com GSAP + ScrollTrigger.
- Tamanhos (iguais ao marlon.css; tokens em `tokens.css`):

| Uso | Valor | Token |
|---|---|---|
| títulos | `clamp(44px, 9.4vw, 146px)` | `--fs-title` |
| medida gigante | `clamp(120px, 24vw, 360px)` | `--fs-measure` |
| ano | `clamp(96px, 15vw, 240px)` | `--fs-year` |
| h3 | `clamp(24px, 3.4vw, 46px)` | `--fs-h3` |
| faixa | `clamp(20px, 2.8vw, 36px)` (≈35% menor que a referência, a pedido, em dois passos) | `--fs-ribbon` |
| texto que acende | `clamp(22px, min(4.2vw, 6.8vh), 58px)` | `--fs-breath` |
| corpo | 15px | `--fs-body` |
| mono | 13 / 12 / 11 / 10px | `--fs-mono-13` … `--fs-mono-10` |

## Tokens

- `--paper #EFE9E1` · `--ink #0E0E0E` · `--blood #FF4D1A`
- `--hair-ink rgba(14,14,14,.16)` · `--hair-paper rgba(239,233,225,.18)`
- Apoio (pouco uso): Tangerina `--tang #FF8A3D` · Ferrugem `--rust #C2410C` · Pêssego `--peach #FFC9A3`
- Fontes: Anton (títulos, `--anton`) · Roboto Flex (só o Text Pressure, `--flex`) · Inter (texto, `--inter`) · JetBrains Mono (legendas, medidas, navegação, `--mono`)
- `--ease: cubic-bezier(.16,1,.3,1)` · `--pad: 3.2vw` (22px abaixo de 1024px)

## Regras de marca (inegociáveis)

- O nome "Marlon Mello" **NUNCA é digitado em fonte**. Use sempre o SVG: escrita desmanchada com o M de lâmina, empilhada (`wordmark-light.svg`) ou em linha (`wordmark-line-light.svg`). Na Home, as metades `marlon-light.svg` e `mello-light.svg`. Em legendas pequenas, use "Model · São Paulo" sem o nome. (O `<title>` e as meta tags do HTML podem ter o nome em texto; são para SEO, não aparecem como tipografia.)
- Ícone principal: coroa neo-tribal (`crown-light/ink/blood/outline.svg`).
- Uma cor por logo ou assinatura (papel, preto ou laranja). Nunca duas cores no mesmo logo.
- A assinatura dele (`signature-light.svg`) só aparece em três lugares: no fechamento da página; a pedido, escrevendo-se sobre o logo do último painel do Highlights (`src/components/Signature`, traço a traço); e, a pedido, nos fragmentos que sobem no Portal (no lugar dos logos empilhados).
- Não esticar, girar, contornar nem recolorir em gradiente.
- Do pacote de marca: logo mínimo 120px de largura; coroa mínima 28px; respiro ao redor do logo = altura do M.

## Conteúdo (não inventar fatos)

- Tudo editável em `src/content/site.ts`.
- Medidas: Height 1.93 m · Chest 92 · Waist 70 · Hips 92 · Shoes 43 BR · Hair Blond · Eyes Brown.
- Base: São Paulo, Brazil · available worldwide. Idiomas: Portuguese, some English.
- Contato: e-mail marlonpiresdemelo@gmail.com · Instagram @marlonmellopirez · WhatsApp: **TODO (pergunte o número)**.
- Trabalhos de 2026 (passarela):
  - São Paulo Fashion Week: FORCA, À La Garçonne
  - Casa de Criadores 58 (nov/2026): Dayony Moura (grafia confirmada pela descrição do arquivo no Drive), Leandro Castro
- Editoriais: TODO, com campo de crédito. Entradas `todo` da Timeline não aparecem no site (filtro em `timelineEntries`).
- Cada foto tem `src`, `alt` (inglês, descritivo), `credit` e `kind` (`runway | editorial | polaroid | backstage`).
  - Crédito conhecido: Casa de Criadores 58 (Dayony Moura e Leandro Castro), foto de Marcelo Soubhia / @agfotosite (`runway-dayony-moura`, `runway-leandro-castro`, `runway-leandro-castro-finale` no Book). O resto é TODO. Os vídeos da SPFW têm a marca da transmissão oficial da SPFW: crédito TODO.
- Composite: link `/composite.pdf` (gerado de `scripts/composite/composite.html`). O botão some se o arquivo não existir.
- Nada de prêmios, números, clientes ou marcas inventados. **Todo texto escrito pela IA leva o marcador `// REVIEW`.**

## Armadilhas já vistas no protótipo

- CSS com `transform` + GSAP `xPercent`/`yPercent`: passe sempre `x: 0` / `y: 0` junto, senão o elemento fica fora da tela. No protótipo, o logo da Home e o ano da Timeline sumiram por isso.
- Crie os ScrollTriggers depois do pin do Highlights, ou use `refreshPriority`, senão as posições saem erradas.
- Logo com foto dentro: use SVG inline com `<clipPath>`, com `transform` em cada `<path>` (nunca `<g>` dentro do clipPath), e `<image>`. Não use `mask-image` no CSS.
- GSAP lê o `transform` computado e grava inline. Se o CSS muda o `scale` por breakpoint, o valor congela no resize. Separe: o wrapper externo leva o movimento do GSAP, o interno leva o `scale` do CSS (como `.lockup` / `.lockupInner` na Home).
- Os SVGs da coroa e do logo não têm width/height: **sempre dê largura ou altura explícita**.
- React: animações em `useLayoutEffect` + `gsap.context()`, com `revert` no unmount (o StrictMode monta duas vezes em dev).

## Padrões de qualidade

- Celular primeiro: teste em 375px. A linha diagonal some abaixo de 1024px.
- `prefers-reduced-motion`: tudo no estado final, sem cortina, sem pin, sem animação de scroll.
- Lighthouse mobile ≥ 90 em performance e acessibilidade. Sem layout shift.
- Sem cookies e sem analytics.
- Um commit por sessão. No fim de cada sessão, liste o que ficou pronto e os TODO/REVIEW novos.
