import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { pictures } from "@/data/fixtures/pictures";
import { Icon } from "./icon";

type Props = { uri: string | null; size: number };

/** Foto de perfil redonda. Sem foto (ou se falhar), mostra o ícone de pessoa — nunca texto. */
export function Avatar({ uri, size }: Props) {
  const { colors } = useJambuTheme();
  const [failed, setFailed] = useState<string | null>(null);
  const showPhoto = uri !== null && failed !== uri;
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surface },
      ]}
    >
      {showPhoto ? (
        <Image
          source={pictures[uri] ?? { uri }}
          contentFit="cover"
          recyclingKey={uri}
          style={StyleSheet.absoluteFill}
          onError={() => setFailed(uri)}
          accessible={false}
        />
      ) : (
        <Icon name="user" size={size * 0.55} color={colors.muted} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { overflow: "hidden", alignItems: "center", justifyContent: "center" },
});
