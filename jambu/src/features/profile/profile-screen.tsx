import { router } from "expo-router";
import { ActivityIndicator, Pressable, Share, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToggleFollow } from "@/data/meal-queries";
import { useProfile, type Profile } from "@/data/profile-queries";
import { useJambuTheme } from "@/design/theme";
import { formatCount, postsLabel } from "@/domain/meals";
import { StateMessage } from "@/features/feed/feed-states";
import { MealGrid } from "@/features/meal-grid/meal-grid";
import { AppText } from "@/ui/app-text";
import { Avatar } from "@/ui/avatar";
import { Button } from "@/ui/button";
import { Enter } from "@/ui/enter";
import { Icon } from "@/ui/icon";
import { useNavBarInset } from "@/ui/nav-bar";
import { pushOnce } from "@/ui/navigate";
import { usePullRefresh } from "@/ui/pull-refresh";

// Figma "Perfil · iOS · meu perfil" / "outra pessoa": conteúdo com margens de 16 e blocos a 14,
// avatar de 84, números em três colunas, botões de 40, aba com o ícone de grade e a grade.

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${formatCount(value)} ${label}`}>
      <AppText variant="profileStat">{formatCount(value)}</AppText>
      <AppText variant="profileStatLabel" tone="muted">
        {label}
      </AppText>
    </View>
  );
}

function ProfileHeader({ profile }: { profile: Profile }) {
  const { colors } = useJambuTheme();
  const follow = useToggleFollow();
  const { person, mine } = profile;
  const share = () =>
    void Share.share({ message: `${person.name} (${person.username}) avalia pratos no Jambu.` }).catch(() => {});
  return (
    <View style={styles.header}>
      <Enter index={1} style={styles.identity}>
        <Avatar uri={person.avatarUrl || null} size={84} />
        <View style={styles.stats}>
          <Stat value={profile.postsCount} label={postsLabel(profile.postsCount)} />
          <Stat value={profile.followers} label="seguidores" />
          <Stat value={profile.followingCount} label="seguindo" />
        </View>
      </Enter>
      <Enter index={2} style={styles.bio}>
        <AppText variant="profileName">{person.name}</AppText>
        {person.bio ? <AppText variant="feedBody">{person.bio}</AppText> : null}
      </Enter>
      <Enter index={3} style={styles.actions}>
        {mine ? (
          // "Editar perfil" ainda não tem tela no Figma: visível e desabilitado (o motivo fica no rótulo do leitor).
          <Button
            label="Editar perfil"
            variant="outline"
            size="small"
            disabled
            onPress={() => {}}
            accessibilityHint="Em breve"
            style={styles.flex}
          />
        ) : (
          <Button
            label={profile.following ? "Seguindo" : "Seguir"}
            variant={profile.following ? "outline" : "primary"}
            size="small"
            onPress={() => follow.mutate(person.id)}
            style={styles.flex}
          />
        )}
        <Button label="Compartilhar perfil" variant="outline" size="small" onPress={share} style={styles.flex} />
      </Enter>
      <Enter index={4} style={styles.tab}>
        <Icon name="grid" size={24} color={colors.ink} />
        <View style={[styles.tabLine, { backgroundColor: colors.line }]} />
      </Enter>
    </View>
  );
}

/** Perfil (aba Perfil com "me", ou de outra pessoa pelo id). */
export function ProfileScreen({ userId }: { userId: string | "me" }) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const navInset = useNavBarInset();
  const query = useProfile(userId);
  const profile = query.data;
  const refresh = usePullRefresh(query.refetch);
  const mine = userId === "me";

  const top = (
    <Enter index={0} style={[styles.top, { paddingTop: insets.top + 4 }]}>
      {mine ? null : (
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Voltar" style={styles.iconButton}>
          <Icon name="back" size={24} color={colors.ink} />
        </Pressable>
      )}
      <AppText variant="profileHandle" numberOfLines={1} accessibilityRole="header" style={styles.handle}>
        {profile?.person.username ?? " "}
      </AppText>
      {mine ? (
        <Pressable onPress={() => pushOnce("/settings")} accessibilityRole="button" accessibilityLabel="Configurações" style={styles.iconButton}>
          <Icon name="menu" size={24} color={colors.ink} />
        </Pressable>
      ) : (
        // Menu da pessoa (denunciar, bloquear…) ainda sem desenho: visível e desabilitado.
        <View accessible accessibilityRole="button" accessibilityLabel="Mais opções" accessibilityState={{ disabled: true }} style={styles.iconButton}>
          <Icon name="more-horizontal" size={24} color={colors.muted} />
        </View>
      )}
    </Enter>
  );

  if (query.isPending) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {top}
        <ActivityIndicator color={colors.muted} style={styles.loading} />
      </View>
    );
  }
  if (query.isError || !profile) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]}>
        {top}
        <StateMessage
          icon="user"
          title={query.isError ? "Não foi possível abrir o perfil" : "Perfil não encontrado"}
          description={query.isError ? "Confira a conexão e tente de novo." : "Essa pessoa pode ter saído do Jambu."}
        />
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {top}
      <MealGrid
        meals={profile.meals}
        caption="restaurant"
        backLabel={mine ? "Perfil" : profile.person.username}
        bottomInset={(mine ? navInset : insets.bottom) + 24}
        header={<ProfileHeader profile={profile} />}
        refreshControl={refresh}
        onEndReached={query.fetchNextPage}
        empty={
          <StateMessage
            icon="cloche"
            title={mine ? "Seu primeiro post aparece aqui" : "Ainda sem posts"}
            description={
              mine
                ? "Toque em Avaliar na barra de baixo para contar o que você comeu."
                : `Quando ${profile.person.name} avaliar um prato, ele aparece aqui.`
            }
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 16, paddingBottom: 4 },
  handle: { flex: 1 },
  iconButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  header: { gap: 14, paddingTop: 4, paddingBottom: 14 },
  identity: { flexDirection: "row", alignItems: "center", gap: 24 },
  stats: { flex: 1, flexDirection: "row" },
  stat: { flex: 1, alignItems: "center" },
  bio: { gap: 2 },
  actions: { flexDirection: "row", gap: 8 },
  flex: { flex: 1 },
  tab: { alignItems: "center", gap: 8, paddingTop: 4 },
  tabLine: { alignSelf: "stretch", height: StyleSheet.hairlineWidth * 2 },
  loading: { marginTop: 80 },
});
