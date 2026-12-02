# APK de teste (perfil `preview`)

APK para instalar direto no Android (sem loja), apontando para a API publicada no Render. Os founders geram o
build com a própria conta Expo; nada aqui roda sozinho.

## Antes do primeiro build (uma vez)

1. **Conta Expo:** `npx eas-cli@latest login` (a sua conta, dona do projeto `50b70c80-…` do `app.json`).
2. **URL da API no build.** O `.env` fica só na sua máquina (está no `.gitignore`) e **não vai para o build na
   nuvem**; sem a URL o app fecha ao abrir. Crie a variável no ambiente `preview` do EAS (não é segredo: ela fica
   visível dentro do app):

   ```powershell
   npx eas-cli@latest env:set --name EXPO_PUBLIC_API_URL --value https://jambu-app.onrender.com --environment preview --visibility plaintext
   ```

   Conferir: `npx eas-cli@latest env:list --environment preview`. O perfil `preview` do `eas.json` já usa
   `"environment": "preview"`.
3. **Render (painel, não dá para conferir pelo código):**
   - `JAMBU_FOTOS_STORAGE_TIPO` no Supabase. O disco do Render é apagado a cada deploy: com storage local, as
     fotos publicadas somem no próximo merge da API.
   - A moderação está desligada (P0-4): a foto fica pública na hora. Aceitável para teste entre os founders; para
     abrir a outras pessoas, resolver a P0-4 antes.

## Gerar o APK

A partir de `jambu-interface/jambu/`:

```powershell
npx eas-cli@latest build --platform android --profile preview
```

O build roda na nuvem (alguns minutos) e termina com um link/QR code do `.apk`. No Android: abrir o link,
baixar e permitir "instalar apps desconhecidos" para o navegador quando pedir.

> Build **local** (`npx expo run:android`): existe uma pasta `android/` antiga (gerada em 08/11, quando a câmera
> estava desligada) que tira a permissão de câmera. Antes de um build local, gere de novo:
> `npx expo prebuild --platform android --clean`. O build do EAS não usa essa pasta (está no `.gitignore`).

## Checklist no aparelho

Marque `[x]` e anote o que achar. Na 1ª abertura do dia o Render pode estar dormindo: até ~2 min de
"carregando" é esperado, **sem** tela de erro.

- [ ] Ícone "jambu" (branco no preto) na gaveta de apps; splash com "jambu".
- [ ] Criar conta e entrar; fechar o app e abrir de novo: continua logado.
- [ ] Feed (Para você e Seguindo): rolar até o fim carrega mais posts.
- [ ] Curtir, salvar e seguir mudam na hora; tocar duas vezes rápido em curtir termina no estado certo.
- [ ] Post: comentar; "Responder · em breve" aparece desabilitado.
- [ ] Publicar com 2 pratos: câmera (pede permissão de câmera) e galeria; escolher restaurante pela busca;
      o post aparece no topo do feed. Desligar a internet no meio e "Tentar de novo": **não** duplica.
- [ ] Perfil (meu e de outra pessoa): números de posts, seguidores e seguindo; seguir muda os seguidores.
- [ ] Restaurante: filtros Mais recentes / Mais antigas / Mais curtidas; salvar.
- [ ] Eatlist: posts e restaurantes salvos; criar lista com capa (foto quadrada) e adicionar posts.
- [ ] Explorar: pede a localização **só durante o uso** (texto em pt-BR); com permissão, "Em alta em {bairro} e
      arredores"; negando, continua funcionando. Busca a partir de 2 letras.
- [ ] Notificações: estado vazio, sem ponto verde no sino.
- [ ] Sair: volta para as boas-vindas; entrar com outra conta não mostra nada da anterior.
