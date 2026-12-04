// Completa o app.json com o que não pode ficar no repositório (o repo é público).
// GOOGLE_MAPS_API_KEY vem das variáveis do EAS (perfil preview, visibilidade "sensitive") no build.
// Ela vai em android.config.googleMaps: o Expo grava no AndroidManifest e a tira da config pública do JS.
// A chave do Android é restrita no Google Cloud ao pacote com.lxvlucas.jambu + SHA-1 e só ao Maps SDK for Android.
import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  const chaveMapa = process.env.GOOGLE_MAPS_API_KEY;
  // No build do EAS, sem a chave o mapa abriria cinza: melhor falhar o build com o motivo.
  if (process.env.EAS_BUILD === "true" && process.env.EAS_BUILD_PLATFORM === "android" && !chaveMapa) {
    throw new Error("Defina GOOGLE_MAPS_API_KEY nas variáveis do EAS (npx eas-cli env:create).");
  }
  return {
    ...config,
    name: config.name ?? "Jambu",
    slug: config.slug ?? "jambu",
    android: {
      ...config.android,
      config: { ...config.android?.config, googleMaps: { apiKey: chaveMapa } },
    },
  };
};
