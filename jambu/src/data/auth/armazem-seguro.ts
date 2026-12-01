// Armazem do Android/iOS: expo-secure-store (Keystore no Android, Keychain no iOS). No Android o próprio
// plugin tira esses dados do Auto Backup. Chaves só com letras, números, ".", "-" e "_" (doc do SDK 58).
// Acessibilidade padrão (WHEN_UNLOCKED): o app não renova sessão em segundo plano, então o refresh só
// precisa ser legível com o aparelho desbloqueado.
import * as SecureStore from "expo-secure-store";
import type { Armazem } from "./armazem";

export const armazemSeguro: Armazem = {
  ler: (chave) => SecureStore.getItemAsync(chave),
  gravar: (chave, valor) => SecureStore.setItemAsync(chave, valor),
  apagar: (chave) => SecureStore.deleteItemAsync(chave),
};
