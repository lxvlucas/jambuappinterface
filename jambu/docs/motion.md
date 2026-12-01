# Motion — Jambu

Fonte: arquivo Figma hub (`FLzZlD5DFbGyxTE4rOtVZ0`). Todas as telas das páginas 📱 iOS, 🤖 Android, ☀️ iOS · claro e ☀️ Android · claro têm a entrada animada na timeline do Figma; o quadro **Motion · especificação** (página 🧩 Componentes) resume este documento.

Princípio: movimento curto, discreto e com motivo. Nada salta, nada quica, nada anima o que a pessoa usa dezenas de vezes por minuto.

## Tokens

| Token | Valor | Uso |
|---|---|---|
| `motion.press` | 120 ms | Feedback de toque (escala) |
| `motion.fast` | 200 ms | Troca de cor/ícone, curtir, salvar, toggle |
| `motion.enter` | 320 ms | Entrada de conteúdo da tela |
| `motion.sheet` | 420 ms | Janela que sobe (comentários, seletores) |
| `motion.stagger` | 35–40 ms | Atraso entre itens; no máximo 8 itens escalonados |
| `ease.out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Padrão para tudo que entra ou responde |
| `ease.drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Sheets e painéis |
| `distance.enter` | 8 px (6 px dentro de sheets) | Deslocamento vertical da entrada |

Nunca usar `ease-in` em UI. Nada começa de `scale(0)`: o mínimo é 0,95 com opacidade.

## Padrões

| Situação | Movimento | Detalhe |
|---|---|---|
| Primeira carga de uma tela (feed, explorar, eatlist, perfil, restaurante, notificações, configurações, avaliação) | opacidade 0 → 1 e translateY 8 → 0 | 320 ms, `ease.out`, atraso de 35 ms por item, de cima para baixo; listas e grades escalonam item a item, só os visíveis |
| Navbar, status bar, barra de gestos | não anima | Elementos persistentes ficam parados na troca de aba |
| Troca de aba da navbar / abas internas (Para você · Seguindo, Listas · Meals · Restaurantes) | sem animação de conteúdo | Só o indicador da aba desliza (200 ms, `ease.out`) |
| Push de tela (post, restaurante, perfil de outra pessoa) | iOS: transição nativa da stack. Android: pilha JS do React Navigation com `SlideFromRightIOS` (o post entra por cima e, na volta, sai para a direita revelando o feed) | Na pilha nativa do Android a tela que sai era desmontada no começo da volta e o post "sumia" (decisão de 08/11) |
| Comentários e outros sheets | sheet sobe 100% → 0 em 420 ms `ease.drawer`; fundo escurecido 0 → 1 em 280 ms | O conteúdo sobe junto com o sheet, sem escalonar por dentro; fechar: 280 ms, mesma curva, também por arrasto com velocidade |
| Botões e linhas tocáveis | escala 0,97 ao pressionar | 120 ms `ease.out`, volta em 160 ms |
| Curtir | coração: 1 → 0,4 → 1,55 → 0,85 → 1 e passa de contorno a preenchido verde (0–600 ms); 8 partículas verdes saem do centro e param espaçadas por igual ao longo de um contorno irregular em volta do coração (17–23 px do centro, seguindo o desenho de referência e sempre fora do coração no auge de 1,55×), entre 180 e 600 ms, crescendo e sumindo | Referência: `Post / Curtir · 12 → 13` e `· 19 → 20` na página Componentes. Háptico leve (`expo-haptics` `ImpactFeedbackStyle.Light`) no toque |
| Contador de curtidas | cada dígito que muda rola para baixo: o antigo desce e some, o novo desce de cima para o lugar (280 ms `ease.out`, com fade de 200 ms), começando em 100 ms. Da direita para a esquerda, 70 ms de atraso por casa (19 → 20: o 9 desce e entra o 0; logo depois o 1 desce e entra o 2). Dígitos que não mudam ficam parados | Cada dígito numa coluna com `overflow: hidden`; descurtir faz o inverso (sobe) |
| Salvar | ícone escala 1 → 0,85 → 1 e troca de cor | 200 ms; háptico leve |
| Toggle (User's Choice, configurações) | bolinha desliza, trilho troca cor | 200 ms `ease.out` |
| Medidor de nota (Overall) | arco desenha de 0 até a nota | 600 ms `ease.out`, começa 150 ms depois; número aparece em 250 ms. Só na primeira vez que entra na tela, não ao rolar de volta |
| Carregando (skeleton) | pulso de opacidade 1 → 0,6 (vai e volta) | 1,2 s, ease-in-out, em loop; parado com movimento reduzido (componente "Jambu / Skeleton / Publicação") |
| Aviso/toast | opacidade e translateY 8 → 0 | 200 ms; sai em 160 ms |
| Visualizador de imagem · abrir | foto cresce a partir do card (shared element) | 320 ms `ease.drawer`; fechar por arrasto para baixo |
| Visualizador de imagem · próximo prato | a foto atual desliza para a esquerda e a próxima entra pela direita, lado a lado (paginação) | A foto acompanha o dedo; ao soltar, completa em ~360 ms `ease.drawer` (ou spring sem quique) e passa de página se arrastou mais de metade ou com velocidade. Botão ‹ › faz o mesmo deslize. Nome, nota e ações do prato saem e voltam por fade (200 ms) quando a foto assenta; fechar, status bar e indicador ficam parados. Zoom não troca de página |
| Fotos dos pratos · feed e post | fileira de mesma altura com larguras pelo formato (3:4, 4:3, 16:9, 9:16, 1:1); 2 fotos justificam a linha; 3+ rolam e sangram até a borda | Rolagem livre, sem encaixe nem escala/esmaecer: para onde o dedo deixou. Para focar num prato, toca e abre o visualizador (foto inteira). Sem animação própria |
| Nova lista e Escolher posts (sheets) | mesmas do sheet de comentários: sobe 100% → 0 em 420 ms `ease.drawer`, fundo 0 → 1 em 280 ms | "Escolher posts" troca de conteúdo dentro do mesmo sheet (sem empilhar outro): o formulário sai por fade de 200 ms e a grade entra com a entrada padrão (8 px, escalonada, só os visíveis). As abas Seus posts · Salvos só deslizam o indicador |
| Selecionar post na grade | selo: escala 0,9 → 1 e passa de contorno a verde com o número da ordem; anel verde aparece por opacidade | 200 ms `ease.out`; háptico de seleção (`Haptics.selectionAsync`). Desmarcar renumera os outros sem animar posição |
| Barra de seleção (prévia da capa) | prévia troca por fade de 200 ms (foto da 1ª meal → grade 2×2 ao chegar em 4); número troca rolando como o contador de curtidas | Botão "Criar lista"/"Adicionar" escala 0,97 ao pressionar |
| Indicador de páginas (visualizador) | cápsula de fundo; bolinha atual no tamanho cheio (8), as outras 25% menores | escala e cor em 200 ms `ease.out` (transição CSS) |

## Movimento reduzido

Com `useReducedMotion()` ativo: sem deslocamento nem escala, só opacidade (200 ms). O medidor aparece já preenchido.

## Referência de código (Reanimated 4)

```ts
import { Easing, FadeInDown, withTiming, useReducedMotion } from 'react-native-reanimated';

export const motion = {
  press: 120,
  fast: 200,
  enter: 320,
  sheet: 420,
  stagger: 35,
  easeOut: Easing.bezier(0.23, 1, 0.32, 1),
  easeDrawer: Easing.bezier(0.32, 0.72, 0, 1),
} as const;

// Entrada de item de lista (index limitado a 8)
export const enterItem = (index: number) =>
  FadeInDown.duration(motion.enter)
    .delay(Math.min(index, 8) * motion.stagger)
    .easing(motion.easeOut.factory())
    .withInitialValues({ transform: [{ translateY: 8 }] });
```

Confirmar a assinatura exata de `easing` e `withInitialValues` na doc do Reanimated instalado antes de usar.
