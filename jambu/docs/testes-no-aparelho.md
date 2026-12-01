# Testes no aparelho pendentes

Lista do que já está no código, passou nos testes automáticos (Jest, tsc, lint, bundles iOS/Android),
mas ainda **não foi conferido no iPhone e no S24**. Marque `[x]` ao testar e anote o que achar.

> Desde 30/11 não há mais galeria própria: as fotos vêm do **seletor do sistema** (funciona igual no
> Expo Go e na development build) ou da câmera do Jambu.

## Login — boas-vindas e formulários (30/11)

Abrir por **Perfil › menu › Ajustes › Sair** (ainda sem sessão de verdade: só abre a tela).

- [ ] Boas-vindas: os dois pratos entram girando e subindo, depois "jambu" e os botões; brilho verde no rodapé.
- [ ] "Já tenho conta" sobe o sheet **Entrar** e escurece o fundo; arrastar a alça para baixo ou tocar no fundo fecha.
- [ ] Teclado aberto: o sheet sobe junto e nada fica escondido; em **Criar conta** dá para rolar até o botão.
- [ ] Senha: "Mostrar/Ocultar" troca na hora; o teclado do sistema oferece salvar/preencher a senha.
- [ ] Criar conta: digitar no usuário põe o "@" sozinho; "lu." mostra o erro em vermelho; o motivo aparece acima do botão desabilitado.
- [ ] "Esqueci minha senha" → Recuperar senha (já com o e-mail digitado) → **Enviar link** → Confira seu e-mail, com a contagem de 1:00 para reenviar.
- [ ] Entrar/Criar conta válidos: carrega um instante e volta para o feed.
- [ ] Voltar do Android fecha o sheet; sem sheet, volta para Ajustes.
- [ ] **Compartilhar perfil** (S24 com fonte grande): cabe numa linha.

## iPhone — barra de abas nativa (NativeTabs, 30/11)

- [ ] A barra é a do sistema (Liquid Glass no iOS 26): ao trocar de aba, a seleção "gelatinosa" desliza.
- [ ] **Avaliar** abre o modal de avaliação e **não** fica selecionada nem pisca; ao fechar o modal, a aba anterior continua ativa.
- [ ] Bolinha de notificação no Início quando há notificação nova — agora **verde** (o tamanho é o do sistema).
- [ ] O "+" do **Avaliar** é verde (anel na cor de ação), nos temas claro e escuro.
- [ ] Tocar de novo no Início com o feed rolado: volta ao topo (e recarrega).
- [ ] Fim do feed, Explorar, Eatlist e Perfil: o último item fica acima da barra (o espaço é estimado).
- [ ] Toast aparece acima da barra.
- [ ] Tema claro e escuro: ícones e textos legíveis.
- [ ] **Perfil (iPhone e S24):** "Editar perfil" e "Compartilhar perfil" dividem a largura toda, metade cada. O mesmo em **Restaurante** ("Avaliar aqui" / "Salvar na Eatlist").
- [ ] **S24:** nada mudou — continua a navbar própria (a rota nova `avaliar` não aparece).
- [ ] Estrelas da nota do prato no iPhone um pouco maiores (41 pt), parecidas com as do S24.

## Comentários — responder e rodapé (30/11)

- [ ] Tocar em **Responder** abre o teclado sozinho, com o cartão "Respondendo a…" acima do campo (sem precisar tocar na caixa).
- [ ] Com o teclado aberto, o texto dos comentários **não aparece por trás** do cartão nem do campo: o fundo é sólido e esfuma uns 28 px acima.
- [ ] Rolar até o último comentário com o teclado aberto: ele para **acima** do cartão de resposta, não escondido atrás.
- [ ] Em 74% (sem teclado), o último comentário também fica visível acima do campo.
- [ ] Arrastar o sheet para fechar: o fundo do rodapé desce junto, sem faixa sobrando.

## "Foto do prato" — sheet câmera ou galeria (30/11)

- [ ] Tocar num restaurante em "Onde foi essa experiência?": o fundo escurece e o sheet sobe com o nome do restaurante embaixo de "Foto do prato".
- [ ] Fecha pelo X, tocando no fundo escuro, arrastando a alça/título para baixo (um puxão rápido também fecha) e pelo voltar do Android. Soltar antes volta com mola.
- [ ] Puxar para cima quase não mexe (resistência).
- [ ] As linhas encolhem de leve ao tocar.
- [ ] **Escolher da galeria** abre o seletor do sistema **por cima do sheet** (iOS e S24), com várias fotos e a numeração da ordem; o limite é de 10 menos os pratos já preenchidos.
- [ ] Cancelar o seletor: o sheet continua aberto.
- [ ] Escolher 2 fotos → "Novo prato 1 de 2" na ordem escolhida; o sheet já não está aberto ao voltar.
- [ ] Voltar do 1º prato e escolher outra foto: aparece **só** a foto nova (os pratos vazios da escolha anterior somem, sem duplicar).
- [ ] **Tirar foto** abre a câmera do Jambu; fotografar abre o prato.
- [ ] Câmera bloqueada nos Ajustes: a linha diz "Sem acesso à câmera · abrir Ajustes" e abre os Ajustes.
- [ ] **"Avaliar aqui"** (página do restaurante): abre direto no sheet sobre o fundo verde; fechar o sheet fecha a avaliação; voltar do prato mostra o sheet de novo.
- [ ] **Sua avaliação → adicionar prato**: o sheet abre ali; depois do(s) prato(s) novo(s), volta para a **mesma** "Sua avaliação" (voltar dela não mostra outra igual), com crítica e ordem mantidas.
- [ ] Movimento reduzido ligado: o sheet só aparece/some (sem subir).
- [ ] Leitor de tela: com o sheet aberto, só ele é lido; fechado, não é lido.

## Etapa 3 — "Sua avaliação": lápis e arrastar para reordenar

- [ ] **iPhone:** o lápis (canto superior direito do card) e a alça "=" (canto superior esquerdo) aparecem com fundo de vidro escuro.
- [ ] **S24:** os mesmos dois botões aparecem iguais.
- [ ] Com **1 prato**, a alça não aparece (não há o que reordenar).
- [ ] Com **3 pratos**: segurar a alça do primeiro (~0,2 s) → o card cresce e vibra.
- [ ] Arrastar para a direita → os outros abrem espaço deslizando; cada troca de vaga dá um tique.
- [ ] Soltar no fim → o card desliza até a vaga e volta ao tamanho; a ordem fica certa.
- [ ] Depois de reordenar: "N pratos", o Overall e o selo do User's Choice continuam certos.
- [ ] Publicar depois de reordenar → no feed/post os pratos aparecem na nova ordem.
- [ ] Arrastar a fileira **sem segurar a alça** continua rolando normalmente.
- [ ] Enquanto arrasta um prato, a fileira não rola junto.
- [ ] (Leitor de tela, opcional) a alça diz "Mover <prato>, posição 1 de 3"; deslizar para cima/baixo move uma posição.

**Sabido e não feito:** a fileira não rola sozinha ao arrastar um prato até a borda da tela.

## Etapa 4 — Corte de foto (agora na tela do prato, iPhone e S24)

- [ ] Na tela do prato, o botão de **corte** (vidro, canto inferior esquerdo da foto) aparece acima do degradê.
- [ ] Abrir o corte: a foto aparece inteira, com o retângulo, a **grade de terços** e os 4 cantos em "L".
- [ ] **Livre:** arrastar um canto muda o tamanho à vontade; o canto oposto fica parado; não passa da foto nem fica minúsculo.
- [ ] Arrastar **dentro** do retângulo move o corte sem sair da foto.
- [ ] **1:1, 3:4, 9:16:** o retângulo vira o maior possível na proporção, centralizado; arrastar o canto mantém a proporção.
- [ ] **Girar:** a foto gira 90° (sentido horário) e o retângulo volta ao tamanho cheio na proporção escolhida.
- [ ] **Concluir:** a foto do prato passa a ser a cortada; nome, nota e User's Choice continuam.
- [ ] **Cancelar (X):** nada muda.
- [ ] Cortar de novo na mesma tela: parte da foto com que a tela abriu (dá para desfazer um corte ruim).
- [ ] O prato usa a foto cortada em "Sua avaliação", no feed e no post depois de publicar, com a proporção do corte.
- [ ] Editar prato (lápis em "Sua avaliação") também mostra o corte.
- [ ] Foto grande da câmera (12 MP+): o corte abre sem travar.

**Sabido:** ao reabrir o prato pelo lápis, o corte parte da foto já cortada (a original fica só enquanto a tela está aberta).

## Etapa 5 — Editor da crítica ("Sua avaliação")

- [ ] Tocar na crítica: aparece a **barra acima do teclado** (B, I, link, "@ Prato", Concluir) e ela acompanha o teclado.
- [ ] Sair da crítica (Concluir ou tocar fora): a barra some.
- [ ] Selecionar um trecho e tocar **B**: fica em negrito e o B acende; tocar de novo tira.
- [ ] Mesmo com **I** (itálico), e os dois juntos no mesmo trecho.
- [ ] Sem seleção: tocar B e digitar → o texto novo sai em negrito; tocar B de novo → volta ao normal.
- [ ] Digitar e apagar texto **antes** de um trecho formatado: a formatação continua no lugar certo.
- [ ] **Link** com trecho selecionado: digitar `jambu.app` → o trecho fica verde e sublinhado.
- [ ] Link sem seleção: entra `jambu.app` no texto, já como link; o cursor fica depois dele.
- [ ] Endereço inválido (ex.: "não é link"): aparece o aviso e nada entra.
- [ ] **@ Prato**: lista os pratos com nome; escolher → o nome entra no cursor, verde e sublinhado.
- [ ] Editar por dentro do nome de um prato marcado: a marcação some (não aponta para o prato errado).
- [ ] Publicar → no **post**, negrito/itálico aparecem; tocar no **prato marcado** abre o visualizador naquele prato; tocar no **link** abre o site.
- [ ] Remover um prato que estava marcado e publicar: o nome fica como texto normal (sem link quebrado).
- [ ] Teclado não cobre a linha que está sendo digitada (nem atrás da barra).

## Fase 5 — Perfil e Restaurante

### Meu perfil (aba Perfil)
- [ ] Topo: @usuário e o menu ≡ (abre Configurações).
- [ ] Avatar, números (posts · seguidores · seguindo), nome e bio iguais ao Figma.
- [ ] "Seguindo" muda quando eu sigo/deixo de seguir alguém em outro lugar do app.
- [ ] "Editar perfil" aparece apagado (sem tela ainda); "Compartilhar perfil" abre o compartilhar do sistema.
- [ ] Ícone de grade com a linha embaixo; grade de 3 colunas com as minhas meals, mais recentes primeiro.
- [ ] Bloco da grade: capa = prato User's Choice (ou o primeiro), nome do restaurante (até 2 linhas), Overall pequeno, ícone de "vários pratos" só quando há 2+ pratos.
- [ ] Tocar num bloco abre o post; voltar mostra "‹ Perfil".
- [ ] Publicar uma avaliação nova: ela aparece no topo da grade e o número de posts sobe.
- [ ] A grade não fica atrás da navbar no fim da rolagem.

### Perfil de outra pessoa (avatar ou nome no feed/post)
- [ ] ‹ voltar, @usuário e "…" apagado.
- [ ] "Seguir" (verde) ↔ "Seguindo" (contorno); seguidores sobe/desce 1.
- [ ] Pessoa com 1 post: "1 post" no singular.

### Restaurante (nome do restaurante no feed/post)
- [ ] Nome (até 2 linhas), endereço com pin, "N avaliações · M pratos avaliados" (singular quando for 1) e o Overall.
- [ ] Filtros Mais recentes / Mais antigas / Mais curtidas reordenam a grade; o selecionado fica claro.
- [ ] Grade com o @ de quem avaliou.
- [ ] "Salvar na Eatlist" ↔ "Salvo na Eatlist".
- [ ] **"Avaliar aqui"** abre a avaliação direto em "Foto do prato", com esse restaurante; fechar o sheet fecha a avaliação; publicar → o post aparece na grade do restaurante.

## Fase 6 — Explorar e Eatlist

### Explorar (aba)
- [ ] Título, busca ("Buscar pratos, restaurantes ou pessoas") e filtros Tudo · Pratos · Restaurantes · Pessoas.
- [ ] Sem busca, **Tudo/Pratos**: "Em alta em São Luís · Esta semana" em grade de 2 colunas (blocos maiores).
- [ ] Sem busca, **Restaurantes**: "Restaurantes em alta" em linhas (foto, bairro · avaliações, Overall). **Pessoas**: "Pessoas para seguir" (eu não apareço).
- [ ] Digitar "queijo" / "QUEIJO" / "pão": acha os pratos (blocos), restaurantes e pessoas, sem ligar para acento ou maiúsculas.
- [ ] Buscar "@" + parte do usuário acha a pessoa.
- [ ] Filtro escolhido com busca mostra só aquele tipo; busca sem resultado mostra "Nada encontrado para …".
- [ ] Tocar abre o post (voltar "‹ Explorar"), o restaurante ou o perfil. Rolar a lista recolhe o teclado.

### Eatlist (aba)
- [ ] "Eatlist" com o **+**; abas Listas · Posts · Restaurantes com o indicador deslizando.
- [ ] **Listas**: mosaico 2 × 2 (ou 1 foto, ou o ícone se vazia), nome, "N itens · X posts, Y restaurantes" e a seta.
- [ ] Tocar numa lista abre a tela da lista: título, "Sua lista"/"Lista de @…", restaurantes em linhas e posts em grade.
- [ ] (Substituído pelo fluxo novo de listas, logo abaixo.)
- [ ] **Posts**: as meals salvas em grade; salvar/remover um post no feed atualiza aqui.
- [ ] **Restaurantes**: os salvos; "Salvar na Eatlist" na página do restaurante atualiza aqui.
- [ ] (Estado vazio de Listas: só aparece se não houver listas — com as fixtures há 3.)

### Listas · criar e adicionar (Figma 09/11)
- [ ] **Foto que faltava:** no Los Pollos Hermanos (meal-007), o "Purê de Batatas com Gravy Apimentado" agora tem foto (feed, post, perfil).
- [ ] **Puxar para atualizar** nas 3 abas da Eatlist, na tela da lista, no Explorar, no perfil e no restaurante: o spinner aparece só ao puxar (curtir/salvar não faz ele piscar).
- [ ] **+** → "Nova lista": capa tracejada "Adicionar", "Nome da lista" 0/40, "Descrição · opcional" 0/150, "Escolher posts" apagado enquanto não tem nome.
- [ ] Tocar "Escolher posts" sem nome: borda vermelha e "Dê um nome à lista.". Os contadores sobem ao digitar e travam em 40/150.
- [ ] Capa: abre a galeria com recorte quadrado; com foto, aparece o selo da câmera e o texto "Sua foto vira a capa…"; tocar de novo dá "Trocar foto / Remover foto".
- [ ] No iOS e no Android, o teclado não cobre o campo de descrição.
- [ ] "Escolher posts": janela quase da tela toda, subtítulo com o nome da lista, abas **Seus posts · Salvos**.
- [ ] Tocar nos posts numera 1, 2, 3… com contorno verde; tocar de novo tira e os seguintes sobem um número. A numeração continua entre as abas.
- [ ] **Salvos**: seções "Posts" (grade) e "Restaurantes" (foto quadrada, nome e bairro); restaurantes também entram na seleção.
- [ ] Barra de baixo: capa ao vivo (1ª foto; grade a partir de 4 posts; sua foto se escolheu), "N selecionados" e a dica ("Capa: o primeiro post", "grade com os 4 primeiros posts", "sua foto", "o primeiro restaurante"; sem nada: "Dá para adicionar depois").
- [ ] "Criar lista" cria e abre a lista nova com os itens na ordem escolhida; voltando, ela está no topo de Listas com a capa certa.
- [ ] Voltar do Android no "Escolher posts" volta para o formulário (com o que foi digitado); o X fecha tudo.
- [ ] Arrastar a alça/título para baixo fecha a janela; soltar antes volta com mola. Tocar no fundo escuro fecha.
- [ ] **Capa na Eatlist:** listas com menos de 4 posts mostram uma foto só (não mais grade de 2–3); "Pra levar visita" (3 posts) mostra a 1ª foto.
- [ ] Na tela de uma lista **minha**: **+** no topo → "Adicionar à lista", subtítulo "Pra levar visita · 5 itens", capa da lista na barra.
- [ ] O que já está na lista aparece apagado com ✓ e não dá para escolher; "Adicionar" fica apagado sem nada escolhido; a dica diz "Entra/Entram no fim da lista".
- [ ] "Adicionar" fecha a janela e os itens aparecem no fim da lista. Lista vazia minha mostra o botão "Adicionar posts".
- [ ] Lista de outra pessoa (ex.: salva "Burgers"): sem **+** e sem botão no estado vazio.
- [ ] Leitor de tela: item escolhido é anunciado como "…, escolhido 2º"; já na lista, "…, já está na lista".

**Sabido e não feito:** adicionar a uma lista direto do post ou do restaurante (falta o menu, sem desenho); reordenar e remover itens de uma lista; editar nome/capa depois de criada; a foto de capa fica só no aparelho (vai subir com a API, P1-1).

### Notificações (sino do feed)
- [ ] O ponto verde do sino e do Início na navbar aparece porque há notificações não lidas (agora vem dos dados).
- [ ] Topo: "‹ Notificações" e "Marcar como lidas" em verde. Seções **Hoje**, **Esta semana** e **Antes**.
- [ ] Hoje: curtida de carmy_thebear (miniatura do post), comentário de davizin_doom com o texto entre aspas, heisenberg_cook "começou a seguir você" com **Seguir de volta**.
- [ ] Esta semana: "carmy_thebear e outras 6 pessoas curtiram sua avaliação de The Smashing Burger Co.", a resposta de chihiro_spirited e mia_wallace com **Seguindo** (já sigo).
- [ ] Nome em negrito, tempo em cinza ("2 min", "1 h", "3 h", "3 d"…). O texto longo quebra em até 3 linhas sem empurrar a miniatura.
- [ ] Ponto verde no avatar só nas não lidas. "Marcar como lidas" apaga os pontos, some do topo e apaga o ponto do sino e da navbar.
- [ ] "Seguir de volta" vira "Seguindo" (e o contrário); o perfil da pessoa mostra o mesmo.
- [ ] Tocar numa curtida/comentário/resposta abre o post ("‹ Notificações" para voltar); num novo seguidor, abre o perfil.
- [ ] Puxar para atualizar funciona.

### Configurações (menu do perfil)
- [ ] "‹ Configurações" e os grupos Conta, Aparência, Notificações, Segurança, Sobre e Sessão em cartões arredondados.
- [ ] Conta, Segurança, Termos/Política e Sair/Excluir conta aparecem apagados, não respondem ao toque e o rodapé explica ("Disponível quando o login chegar.").
- [ ] **Tema**: abre a folha com Sistema · Escuro · Claro (✓ no atual). Trocar muda o app inteiro na hora, incluindo a navbar e o vidro.
- [ ] **Fechar o app de vez e abrir de novo**: o tema escolhido e as chaves de notificação continuam como deixou.
- [ ] As 3 chaves ligam/desligam com a animação do Toggle; no tema claro o trilho desligado aparece.
- [ ] "Versão" mostra a versão do app (1.0.0).
- [ ] Leitor de tela: as linhas apagadas são anunciadas como indisponíveis; as opções de tema como botões de opção, com a marcada.

**Sabido e não feito:** push de verdade (precisa da API e da dev build); as chaves ainda não filtram a lista de notificações; telas de editar perfil, e-mail, senha, sessões, contas bloqueadas, termos e política.
