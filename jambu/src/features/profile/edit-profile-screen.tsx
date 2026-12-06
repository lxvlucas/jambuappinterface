import * as Haptics from "expo-haptics";
import { launchImageLibraryAsync } from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BIO_MAX, NOME_MAX, validarPerfil, type FormPerfil } from "@/data/api/editar-perfil";
import type { ContaDto } from "@/data/api/schemas";
import { useConta, useDadosDaConta, useEnviarFotoPerfil, useSalvarPerfil } from "@/data/conta-queries";
import { useJambuTheme } from "@/design/theme";
import { CropEditor } from "@/features/review/crop/crop-editor";
import { explicacaoDaApi, motivoErroPublicar } from "@/features/review/publish-error";
import { AppText } from "@/ui/app-text";
import { Avatar } from "@/ui/avatar";
import { Button } from "@/ui/button";
import { Icon } from "@/ui/icon";
import { TextField } from "@/ui/text-field";
import { showToast } from "@/ui/toast";

/** Foto de perfil quadrada (a API guarda 1:1), recortada vendo o círculo em que ela aparece no app. */
const QUADRADA = 1;
const AVATAR = 96;

/** Editar perfil (Figma "09 · Editar perfil"): foto, nome e bio. Username e e-mail não mudam aqui. */
export function EditProfileScreen() {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const conta = useDadosDaConta();

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <View style={[styles.top, { paddingTop: insets.top + 4 }]}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Voltar" style={styles.back}>
          <Icon name="back" size={24} color={colors.ink} />
        </Pressable>
        <AppText variant="reviewHeader" accessibilityRole="header">
          Editar perfil
        </AppText>
      </View>
      {conta.data ? (
        <Formulario conta={conta.data} />
      ) : conta.isError ? (
        <View style={styles.center}>
          <AppText variant="feedBody" tone="muted">
            Não deu para carregar seu perfil.
          </AppText>
          <Button label="Tentar de novo" variant="outline" size="small" onPress={() => void conta.refetch()} />
        </View>
      ) : (
        <View style={styles.center}>
          <ActivityIndicator color={colors.ink} accessibilityLabel="Carregando" />
        </View>
      )}
    </View>
  );
}

function Formulario({ conta }: { conta: ContaDto }) {
  const { colors } = useJambuTheme();
  const insets = useSafeAreaInsets();
  const eu = useConta();
  const salvar = useSalvarPerfil();
  const enviarFoto = useEnviarFotoPerfil();
  const [form, setForm] = useState<FormPerfil>({ nome: conta.nome, bio: conta.bio });
  const [tocado, setTocado] = useState(false);
  /** Foto escolhida e recortada, ainda não enviada. */
  const [foto, setFoto] = useState<string | null>(null);
  const [recortando, setRecortando] = useState<string | null>(null);
  const [erro, setErro] = useState<unknown>(null);

  const erros = validarPerfil(form);
  const valido = Object.keys(erros).length === 0;
  const mudouTexto = form.nome.trim() !== conta.nome || form.bio.trim() !== conta.bio;
  const enviando = salvar.isPending || enviarFoto.isPending;
  const avatar = foto ?? eu.data?.avatarUrl ?? null;

  const escolherFoto = async () => {
    const resultado = await launchImageLibraryAsync({ mediaTypes: ["images"] });
    const uri = resultado.canceled ? undefined : resultado.assets[0]?.uri;
    if (uri) setRecortando(uri);
  };

  const concluir = async () => {
    setTocado(true);
    if (!valido || enviando) return;
    setErro(null);
    try {
      if (foto) {
        await enviarFoto.mutateAsync(foto);
        setFoto(null);
      }
      if (mudouTexto) await salvar.mutateAsync({ conta, form });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast({ message: "Perfil atualizado!", tone: "success" });
      router.back();
    } catch (falha) {
      setErro(falha);
    }
  };

  return (
    <>
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      >
        <View style={styles.photo}>
          <Pressable
            onPress={() => void escolherFoto()}
            disabled={enviando}
            accessibilityRole="button"
            accessibilityLabel="Trocar foto de perfil"
            style={styles.photoButton}
          >
            <Avatar uri={avatar} size={AVATAR} />
            <AppText variant="reviewAction" tone="action">
              Trocar foto
            </AppText>
          </Pressable>
        </View>

        <TextField
          label="Nome"
          value={form.nome}
          onChangeText={(nome) => setForm((atual) => ({ ...atual, nome }))}
          onBlur={() => setTocado(true)}
          error={tocado ? erros.nome : null}
          maxLength={NOME_MAX + 10}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
        />
        <TextField
          label="Bio"
          value={form.bio}
          onChangeText={(bio) => setForm((atual) => ({ ...atual, bio }))}
          error={erros.bio}
          help={`${form.bio.trim().length}/${BIO_MAX}`}
          multiline
          maxLength={BIO_MAX + 20}
          placeholder="Conte um pouco sobre você"
        />

        {erro ? (
          <View style={[styles.error, { backgroundColor: colors.surface }]} accessibilityLiveRegion="polite">
            <Icon name="no-network" size={20} color={colors.ink} />
            <View style={styles.errorText}>
              <AppText variant="feedBody">{explicacaoDaApi(erro) ?? "Não deu para salvar. Tente de novo."}</AppText>
              <AppText variant="fieldHelp" tone="muted">
                {motivoErroPublicar(erro)}
              </AppText>
            </View>
          </View>
        ) : null}

        <View style={styles.spacer} />
        <Button
          label="Salvar"
          onPress={() => void concluir()}
          loading={enviando}
          disabled={!valido || (!mudouTexto && !foto)}
        />
      </KeyboardAwareScrollView>

      <CropEditor
        uri={recortando}
        lockedAspect={QUADRADA}
        mask="circle"
        onCancel={() => setRecortando(null)}
        onDone={(editada) => {
          setRecortando(null);
          setFoto(editada.uri);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  top: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingBottom: 8 },
  back: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 24 },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 16, gap: 20 },
  photo: { alignItems: "center" },
  photoButton: { alignItems: "center", gap: 10, padding: 4 },
  error: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 16 },
  errorText: { flex: 1, gap: 2 },
  spacer: { flex: 1 },
});
