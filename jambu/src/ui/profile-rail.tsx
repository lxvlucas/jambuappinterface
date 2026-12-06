import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { useConta } from "@/data/conta-queries";
import { useJambuTheme } from "@/design/theme";
import { minTarget, radius, space } from "@/design/tokens";
import { AppText } from "./app-text";
import { Avatar } from "./avatar";
import { Icon } from "./icon";
import { pushOnce } from "./navigate";

const maxWidth = 300;

/** Coluna da direita do site no PC: quem está logado, com atalhos para o perfil e as configurações. */
export function ProfileRail() {
  const { colors } = useJambuTheme();
  const conta = useConta();
  const eu = conta.data;
  return (
    <View style={styles.rail}>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={eu ? `Ver seu perfil, ${eu.nome}` : "Ver seu perfil"}
          onPress={() => router.navigate("/profile")}
          style={({ pressed }) => [styles.person, pressed && { backgroundColor: colors.raised }]}
        >
          <Avatar uri={eu?.avatarUrl ?? null} size={48} />
          <View style={styles.names}>
            {conta.isError ? (
              <AppText variant="feedBody" tone="muted">
                Não deu para carregar sua conta.
              </AppText>
            ) : (
              <>
                <AppText variant="profileName" numberOfLines={1}>
                  {eu?.nome ?? " "}
                </AppText>
                <AppText variant="feedMeta" tone="muted" numberOfLines={1}>
                  {eu ? `@${eu.username}` : " "}
                </AppText>
              </>
            )}
          </View>
          <Icon name="chevron-right" size={20} color={colors.muted} />
        </Pressable>
        <View style={[styles.divider, { backgroundColor: colors.line }]} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Configurações"
          onPress={() => pushOnce("/settings")}
          style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.raised }]}
        >
          <Icon name="menu" size={22} color={colors.ink} />
          <AppText variant="feedAction">Configurações</AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rail: { width: "100%", maxWidth, paddingTop: space[24], paddingHorizontal: space[16] },
  card: { borderRadius: radius[16], padding: space[8] },
  person: {
    minHeight: minTarget + space[16],
    flexDirection: "row",
    alignItems: "center",
    gap: space[12],
    paddingHorizontal: space[8],
    borderRadius: radius[12],
  },
  names: { flex: 1, gap: 2 },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: space[8], marginHorizontal: space[8] },
  row: {
    minHeight: minTarget,
    flexDirection: "row",
    alignItems: "center",
    gap: space[12],
    paddingHorizontal: space[8],
    borderRadius: radius[12],
  },
});
