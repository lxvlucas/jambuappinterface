import { StyleSheet, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { AppText } from "@/ui/app-text";
import { Icon, type IconName } from "@/ui/icon";
import { SkeletonPulse } from "@/ui/skeleton";
import { cardPadding } from "./feed-card";

/** Figma "Jambu / Skeleton / Publicação": 3 cards, nunca spinner no meio do feed. */
export function FeedSkeleton({ contentWidth }: { contentWidth: number }) {
  const { colors } = useJambuTheme();
  const bar = (width: number | "100%", height: number) => (
    <View style={{ width, height, borderRadius: height / 2, backgroundColor: colors.surface }} />
  );
  const tile = (contentWidth - 6) / 2;
  return (
    <SkeletonPulse style={styles.skeletonList}>
      {[0, 1, 2].map((key) => (
        <View key={key} style={styles.skeletonCard}>
          <Icon name="skeleton-avatar" size={40} color={colors.surface} />
          <View style={styles.skeletonContent}>
            {bar(120, 10)}
            {bar(190, 18)}
            {bar("100%", 10)}
            {bar(220, 10)}
            <View style={styles.skeletonPhotos}>
              {[0, 1].map((photo) => (
                <View
                  key={photo}
                  style={{ width: tile, height: tile * (4 / 3), borderRadius: 16, backgroundColor: colors.surface }}
                />
              ))}
            </View>
          </View>
        </View>
      ))}
    </SkeletonPulse>
  );
}

type MessageProps = { icon: IconName; title: string; description: string };

/** Figma "Jambu / Mensagem de estado": o que houve + o que fazer. */
export function StateMessage({ icon, title, description }: MessageProps) {
  const { colors } = useJambuTheme();
  return (
    <View style={styles.message}>
      <View style={[styles.messageIcon, { backgroundColor: colors.surface }]}>
        <Icon name={icon} size={24} color={colors.muted} />
      </View>
      <AppText variant="postSection" accessibilityRole="header" style={styles.messageTitle}>
        {title}
      </AppText>
      <AppText variant="feedBody" tone="muted" style={styles.center}>
        {description}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  skeletonList: { gap: 28, overflow: "hidden" },
  skeletonCard: { flexDirection: "row", gap: 12, paddingHorizontal: cardPadding },
  skeletonContent: { flex: 1, gap: 8, overflow: "hidden" },
  skeletonPhotos: { flexDirection: "row", gap: 6 },
  message: {
    marginTop: 120,
    marginHorizontal: 16,
    paddingHorizontal: 32,
    paddingVertical: 24,
    alignItems: "center",
    gap: 12,
  },
  messageIcon: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  messageTitle: { fontSize: 18, lineHeight: 24, textAlign: "center" },
  center: { textAlign: "center" },
});
