import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";
import { pictures } from "@/data/fixtures/pictures";
import { useJambuTheme } from "@/design/theme";
import type { ListCover } from "@/domain/lists";
import { Icon } from "@/ui/icon";

const source = (url: string) => pictures[url] ?? { uri: url };

/** Capa da lista (Figma "Capa / mosaico"): uma foto inteira ou a grade 2 × 2 com 1 px entre as fotos. */
export function ListCoverView({ cover, size, radius }: { cover: ListCover; size: number; radius: number }) {
  const { colors } = useJambuTheme();
  const cell = (size - 1) / 2;
  return (
    <View style={[styles.box, { width: size, height: size, borderRadius: radius, backgroundColor: colors.surface }]}>
      {cover.kind === "empty" ? (
        <Icon name="cloche" size={size * 0.375} color={colors.muted} />
      ) : cover.kind === "photo" ? (
        <Image source={source(cover.url)} contentFit="cover" style={StyleSheet.absoluteFill} accessible={false} />
      ) : (
        <View style={[styles.grid, { width: size, height: size }]}>
          {cover.urls.map((url, index) => (
            <Image key={`${url}-${index}`} source={source(url)} contentFit="cover" style={{ width: cell, height: cell }} accessible={false} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: "hidden", alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 1 },
});
