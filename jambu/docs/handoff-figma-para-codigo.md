# Handoff — do Figma para o código (07/11/2026)

Contexto para a próxima conversa, que começa a implementação da UI nova no app Expo. Leia junto com o `CLAUDE.md` da raiz do workspace, o [motion.md](motion.md) e o `AGENTS.md` deste app.

## Como trabalhamos

- Um item por vez. O Lucas implementa (modo ensino + TDD); o Claude explica, propõe o teste e revisa. Mudança em 3+ arquivos: plano curto e confirmação antes.
- Expo SDK 58 · RN 0.88 · React 19.3 · Expo Router · Reanimated 4.7 + Worklets 0.13 · Gesture Handler 3.3. Antes de usar API do Expo, ler a doc versionada do SDK 58 e instalar com `npx expo install`.
- Gate antes de dizer "pronto": `npm run lint` e `npx tsc --noEmit`.

## Fonte da verdade visual

Arquivo Figma hub `FLzZlD5DFbGyxTE4rOtVZ0`, com 6 páginas:

| Página | Conteúdo |
|---|---|
| 🧩 Componentes | Componentes, ícones e o quadro **Motion · especificação** |
| 📱 iOS (393×852) | Todas as telas e estados, tema escuro |
| 🤖 Android (360×800) | As mesmas telas adaptadas, tema escuro |
| ☀️ iOS · claro / ☀️ Android · claro | 13 telas principais no tema claro (cópias com o modo Claro das variáveis) |
| 🎞 Animações | Estudos antigos de protótipo (curtir, comentários); referência, não especificação |

O app ainda é o protótipo antigo (`src/mobile/screens`, dados em memória, sem HTTP nem login). A UI atual é a do Figma.

## Navegação e telas

Navbar com 5 itens: **Início · Explorar · Avaliar · Eatlist · Perfil**. "Salvos" virou **Eatlist** (ícone de cloche) e "Diário" virou **Perfil** (ícone de usuário). Avaliar é o botão circular do meio. Sino de notificações com badge verde no topo do feed, e bolinha verde sobre Início.

| Tela no Figma | Rota no app (fase 0, placeholders) |
|---|---|
| Feed (Para você · Seguindo) | `src/app/(tabs)/index.tsx` |
| Post (cabeçalho "‹ Feed", autor, carrossel de pratos, crítica) | `src/app/meal/[id].tsx` |
| Comentários (sheet) | dentro do post |
| Visualizador de imagem (passa de prato deslizando) | dentro do post |
| Avaliação: restaurante → fotos → criar prato → crítica → pronta | `src/app/review/` (modal, pilha própria) |
| Explorar | `src/app/(tabs)/explore.tsx` |
| Eatlist (abas Listas · Meals · Restaurantes) | `src/app/(tabs)/eatlist.tsx` |
| Perfil (estilo Instagram, grade de meals quadradas) | `src/app/(tabs)/profile.tsx` (meu) · `src/app/user/[id].tsx` (outra pessoa) |
| Restaurante (nome, endereço, críticas recentes com filtros: mais recentes, mais antigas, mais curtidas) | `src/app/restaurant/[id].tsx` |
| Notificações | `src/app/notifications.tsx` |
| Configurações | `src/app/settings.tsx` |

Telas de estado também desenhadas: carregando (skeleton), vazio, sem conexão, erro ao publicar, publicando, teclado aberto, permissão de câmera negada, validação.

## Regras de produto decididas

- **Capa da meal no perfil e nas grades:** foto do prato marcado como **User's Choice**; sem ele, a do primeiro prato. Na avaliação, o subtítulo do User's Choice diz "Vira a capa desta meal no seu perfil".
- **Moderação:** o post vai ao ar na hora e fica em análise sem que o usuário saiba. Se reprovado, some; se não, fica. Ao publicar, só o aviso verde **"Meal publicada!"** e mais nada (sem notificação de análise, sem selo, sem notificação de remoção). Na API de hoje, o post entra no feed na hora e, com a moderação desligada (padrão), a foto já nasce aprovada. Com a moderação ligada, a foto fica escondida até ser aprovada e a reprovação esconde só a foto, não o post. Ajustar isso entra no backlog P0-4.
- **Nota:** de 0,5 a 5, em 5 faixas de cor (abaixo). O medidor "Overall" é um arco com o número no centro.
- **Listas (Eatlist):** o "+" abre o sheet **Nova lista**, com foto de capa opcional, nome (obrigatório, até 40 caracteres) e descrição (opcional, até 150 caracteres, até 3 linhas). "Escolher posts" troca o sheet para a grade com as abas **Seus posts** e **Salvos** (meals e restaurantes salvos). A ordem de toque numera os itens. **Capa sem foto escolhida:** de 1 a 3 meals, a capa é a foto da primeira; a partir de 4, é uma grade 2×2 com as 4 primeiras. O mesmo sheet de escolha é reaproveitado em **Adicionar à lista** (título "Adicionar à lista", subtítulo com o nome da lista, botão "Adicionar"). No Figma, a seção "Listas · criar lista e escolher posts" fica nas páginas iOS e Android, e a versão "· claro" nas páginas ☀️.
- **Imagem de restaurante** (Eatlist › Restaurantes, aba Salvos e listas): uma das 5 fotos mais curtidas das avaliações do restaurante, sorteada a cada carregamento. Isso precisa de endpoint na API.
- **Estrelas da nota geral no post:** ficam logo depois do nome do restaurante, que corta com reticências quando é longo.

## Tokens (Figma `Jambu / Cor`, modos Escuro e Claro)

O `src/design/theme.tsx` atual está desatualizado em relação ao Figma. Principais diferenças e tokens novos:

| Token | Escuro | Claro | Nota |
|---|---|---|---|
| `cor/fundo` | #000000 (era #101110 até 30/11) | #FFFFFF | código em preto puro; **atualizar no Figma** |
| `cor/acao` (botões verdes) | #3BE058 | **#3BE058** | no código o claro ainda é #072C0D |
| `cor/sobre-acao` | #072C0D | **#072C0D** | no código o claro ainda é branco |
| `cor/estrela-vazia` | #636863 | #DBE3DB | |
| `nota/1…5` | #FF3333 #FFBE33 #FFF833 #96FF33 #33FF63 | #E52B2B #E8A317 #E1CA16 #7ACC1F #1FCC4B | o código só tem `ratingLow/Middle` |
| `nota/N-texto` (número do medidor) | = `nota/N` | = `cor/texto` | |
| `nota/fundo`, `nota/fundo-estrelas` | transparente | transparente | círculo/pílula existem no Figma mas estão invisíveis |
| `vidro/navbar` | #101110 58% | branco 21% | fundo da navbar iOS e dos botões de vidro claros |
| `vidro/navbar-borda` | branco 14% | #072C0D 10% | contorno de 1 px |
| `vidro/botao` | #101110 20% | = `vidro/navbar` | botões de vidro (fechar, voltar, barra de comentário) |
| `vidro/selecao-ios` | #D9D9D9 21% | #072C0D 12% | pílula da aba ativa (iOS) |
| `vidro/android` | #1A1D1A 76% | branco 78% | fundo da navbar Android |
| `vidro/selecao` | branco 14% | #072C0D 12% | pílula da aba ativa (Android) |
| `sombra/flutuante` | preto 24% | #101E12 12% | navbar iOS (blur 24, y 6) e Android (blur 14, y 3) |

Ver os valores exatos com `get_variable_defs` no Figma antes de copiar. `Jambu / Medidas` tem espaçamentos, raios e alvos (48 px).

## Plataforma

- **iOS:** vidro real com `expo-glass-effect` (já instalado; só funciona no iOS). Navbar flutuante com a pílula de seleção em vidro.
- **Android:** sem vidro nativo. Superfície translúcida (`vidro/android`) com blur de fundo **2,6** e sombra suave, contorno fino. Para o blur, avaliar o `expo-blur` (não instalado; no Android é experimental e custa desempenho — testar num aparelho intermediário).
- **Web:** depois do mobile.
- Figtree é TTF variável: conferir pesos no Android.

## Motion

Tudo em [motion.md](motion.md): tokens (120/200/320/420 ms, `ease.out` e `ease.drawer`), entrada escalonada das telas, sheet de comentários, visualizador deslizando lado a lado, curtir/salvar com háptico, toggle, skeleton e movimento reduzido. No Figma, cada tela tem a entrada animada na timeline (selecione a tela e dê play).

## Desempenho (react-native-best-practices)

- Feed, grades do perfil/Eatlist/Explorar, críticas do restaurante, comentários e notificações: lista virtualizada (FlashList ou FlatList) com `keyExtractor` estável. Nunca `.map` dentro de `ScrollView` para dados ilimitados.
- Fotos com `expo-image` (cache e recycling) e tamanho certo para a grade.
- Animações em worklets do Reanimated (`useSharedValue`, `useAnimatedStyle`), só `transform` e `opacity`; a entrada escalonada só nos itens visíveis da primeira carga.
- Medir antes de otimizar: nada de `useMemo`/`useCallback` sem perfil mostrando problema.
- Importar direto do arquivo, sem barrel imports.

## Pendências relacionadas

- Ícone temporário do app: o Lucas ainda vai mandar a print.
- Variáveis `zz-legado/*` ainda existem no Figma.
- O medidor desenhando o arco só está animado no componente `Meal / Overall` (o Figma não anima dentro de instâncias).
- Backlog do `CLAUDE.md`: P1-1 (contrato UI×API), P1-2 (TanStack Query), P1-3 (listas virtualizadas), P1-4 (bugs do protótipo) e P0-8 (login) encostam nesta implementação.

## Sugestão de primeiro passo

Atualizar `src/design/theme.tsx` com os tokens do Figma (cores, nota/1–5, vidro, motion) e escrever um teste de domínio simples para o mapeamento nota → faixa de cor. É pequeno, destrava todas as telas e não depende da API.

## Prompt para abrir a próxima conversa

> Vou começar a implementar a UI nova do Jambu no app Expo (`jambu-interface/jambu`). Leia `docs/handoff-figma-para-codigo.md` e `docs/motion.md`. Seguimos o modo de sempre: um item por vez, eu implemento, você explica, propõe o teste e revisa. Primeiro item: atualizar `src/design/theme.tsx` com os tokens do Figma hub `FLzZlD5DFbGyxTE4rOtVZ0`.
