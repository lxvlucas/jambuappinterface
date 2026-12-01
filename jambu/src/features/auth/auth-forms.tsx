import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { useJambuTheme } from "@/design/theme";
import { isEmail, loginForm, passwordMinLength, recoverForm, signupForm, usernameError } from "@/domain/auth-form";
import { AppText } from "@/ui/app-text";
import { Button } from "@/ui/button";
import { CloseButton } from "@/ui/close-button";
import { Icon } from "@/ui/icon";
import { TextField } from "@/ui/text-field";

// Conteúdos do sheet de login (Figma "Login · 02–06"). Só a interface: quem entra de verdade
// (token, API) é o item P0-8 do backlog — por isso cada envio recebe a ação de fora.

type Header = { title?: string; onClose: () => void; onBack?: () => void };

function SheetHeader({ title, onClose, onBack }: Header) {
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Voltar">
          <Icon name="chevron-left" size={24} />
        </Pressable>
      ) : null}
      {title ? (
        <AppText variant="postSection" accessibilityRole="header" style={styles.title}>
          {title}
        </AppText>
      ) : (
        <View style={styles.title} />
      )}
      <CloseButton onPress={onClose} />
    </View>
  );
}

/** "Não tem conta? Criar conta" — o link é a parte verde; a linha inteira tem 44 de altura. */
function SwitchLine({ text, action, onPress }: { text: string; action: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${text} ${action}`} style={styles.switch}>
      <AppText variant="postControl" tone="muted">
        {text} <AppText variant="reviewAction" tone="action">{action}</AppText>
      </AppText>
    </Pressable>
  );
}

function TextLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={12} accessibilityRole="button" style={styles.link}>
      <AppText variant="reviewAction" tone="action">
        {label}
      </AppText>
    </Pressable>
  );
}

type Submit<T> = (values: T) => Promise<"ok" | "invalid">;

export function LoginForm({
  onClose,
  onSubmit,
  onSignup,
  onForgot,
}: {
  onClose: () => void;
  onSubmit: Submit<{ email: string; password: string }>;
  onSignup: () => void;
  onForgot: (email: string) => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const check = loginForm({ email, password });

  const submit = async () => {
    if (!check.canSubmit || sending) return;
    setSending(true);
    const result = await onSubmit({ email: email.trim(), password });
    setSending(false);
    // Figma "Login · 03": a senha fica marcada e a mensagem não diz qual dos dois errou.
    setInvalid(result === "invalid");
  };

  return (
    <View style={styles.body}>
      <View style={styles.form}>
        <SheetHeader title="Entrar" onClose={onClose} />
        <View style={styles.fields}>
          <TextField
            label="E-mail"
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              setInvalid(false);
            }}
            placeholder="seu@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="username"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />
          <TextField
            label="Senha"
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              setInvalid(false);
            }}
            placeholder="Sua senha"
            secret
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={() => void submit()}
            inputRef={passwordRef}
            error={invalid ? "E-mail ou senha incorretos. Tente de novo." : null}
          />
        </View>
        <TextLink label="Esqueci minha senha" onPress={() => onForgot(email.trim())} />
      </View>
      <View style={styles.actionsTight}>
        <Button label="Entrar" onPress={() => void submit()} disabled={!check.canSubmit} loading={sending} />
        <SwitchLine text="Não tem conta?" action="Criar conta" onPress={onSignup} />
      </View>
    </View>
  );
}

export function SignupForm({
  onClose,
  onSubmit,
}: {
  onClose: () => void;
  onSubmit: Submit<{ name: string; username: string; email: string; password: string }>;
}) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);
  const check = signupForm({ name, username, email, password });
  const started = Boolean(name || username || email || password);
  const usernameRef = useRef<ComponentRef<typeof TextInput>>(null);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const submit = async () => {
    if (!check.canSubmit || sending) return;
    setSending(true);
    await onSubmit({ name: name.trim(), username, email: email.trim(), password });
    setSending(false);
  };

  // O "@" aparece sozinho: o campo mostra "@lucas" e o domínio tira o "@" antes de validar.
  const typeUsername = (value: string) => setUsername(value && !value.startsWith("@") ? `@${value}` : value === "@" ? "" : value);

  return (
    <View style={styles.body}>
      <View style={styles.form}>
        <SheetHeader title="Criar conta" onClose={onClose} />
        <View style={styles.fields}>
          <TextField
            label="Nome"
            value={name}
            onChangeText={setName}
            placeholder="Seu nome"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            onSubmitEditing={() => usernameRef.current?.focus()}
          />
          <TextField
            label="Nome de usuário"
            value={username}
            onChangeText={typeUsername}
            placeholder="@usuario"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username-new"
            textContentType="username"
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
            inputRef={usernameRef}
            help="É assim que te encontram no Jambu."
            error={usernameError(username)}
          />
          <TextField
            label="E-mail"
            value={email}
            onChangeText={setEmail}
            placeholder="seu@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            inputRef={emailRef}
          />
          <TextField
            label="Senha"
            value={password}
            onChangeText={setPassword}
            placeholder="Crie uma senha"
            secret
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={() => void submit()}
            inputRef={passwordRef}
            help={`Mínimo de ${passwordMinLength} caracteres.`}
          />
        </View>
      </View>
      <View style={styles.actions}>
        {/* Figma "Jambu / Botão": desabilitado sempre explica o porquê, perto do botão. */}
        {started && check.reason ? (
          <AppText variant="fieldHelp" tone="muted" style={styles.center} accessibilityLiveRegion="polite">
            {check.reason}
          </AppText>
        ) : null}
        <Button label="Criar conta" onPress={() => void submit()} disabled={!check.canSubmit} loading={sending} />
        <AppText variant="fieldHelp" tone="muted" style={styles.center}>
          Ao criar a conta, você aceita os Termos de uso e a Política de privacidade.
        </AppText>
      </View>
    </View>
  );
}

export function RecoverForm({
  initialEmail,
  onClose,
  onBack,
  onSubmit,
}: {
  initialEmail: string;
  onClose: () => void;
  onBack: () => void;
  onSubmit: (email: string) => Promise<void>;
}) {
  const [email, setEmail] = useState(isEmail(initialEmail) ? initialEmail : "");
  const [sending, setSending] = useState(false);
  const check = recoverForm(email);

  const submit = async () => {
    if (!check.canSubmit || sending) return;
    setSending(true);
    await onSubmit(email.trim());
    setSending(false);
  };

  return (
    <View style={styles.body}>
      <View style={styles.form}>
        <SheetHeader title="Recuperar senha" onBack={onBack} onClose={onClose} />
        <AppText variant="postReview" tone="muted">
          Digite o e-mail da sua conta. Vamos enviar um link para você criar uma senha nova.
        </AppText>
        <TextField
          label="E-mail"
          value={email}
          onChangeText={setEmail}
          placeholder="seu@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="send"
          autoFocus
          onSubmitEditing={() => void submit()}
        />
      </View>
      <Button label="Enviar link" onPress={() => void submit()} disabled={!check.canSubmit} loading={sending} />
    </View>
  );
}

/** Tempo até poder pedir outro link (Figma "Reenviar link em 0:42"). */
const resendSeconds = 60;
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function LinkSent({
  email,
  onClose,
  onBackToLogin,
  onResend,
}: {
  email: string;
  onClose: () => void;
  onBackToLogin: () => void;
  onResend: () => void;
}) {
  const { colors } = useJambuTheme();
  const [left, setLeft] = useState(resendSeconds);

  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  const resend = () => {
    onResend();
    setLeft(resendSeconds);
  };

  return (
    <View style={styles.body}>
      <View style={styles.sent}>
        <SheetHeader onClose={onClose} />
        <View style={[styles.sentIcon, { backgroundColor: colors.surface }]}>
          <Icon name="check" size={20} color={colors.ink} />
        </View>
        <View style={styles.sentText}>
          <AppText variant="postSection" accessibilityRole="header" style={styles.center}>
            Confira seu e-mail
          </AppText>
          <AppText variant="postControl" tone="muted" style={styles.center}>
            Enviamos um link para {email}. Ele vale por 30 minutos.
          </AppText>
        </View>
      </View>
      <View style={styles.actionsTight}>
        <Button label="Voltar para entrar" variant="outline" onPress={onBackToLogin} />
        {left > 0 ? (
          <View style={styles.switch}>
            <AppText variant="postControl" tone="muted" accessibilityLabel={`Reenviar link em ${left} segundos`}>
              Reenviar link em {clock(left)}
            </AppText>
          </View>
        ) : (
          <Pressable onPress={resend} accessibilityRole="button" style={styles.switch}>
            <AppText variant="reviewAction" tone="action">
              Reenviar link
            </AppText>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: 32 },
  form: { gap: 24 },
  fields: { gap: 16 },
  header: { height: 44, alignSelf: "stretch", flexDirection: "row", alignItems: "center", gap: 12 },
  title: { flex: 1 },
  link: { alignSelf: "flex-start", minHeight: 24, justifyContent: "center" },
  actions: { gap: 12 },
  actionsTight: { gap: 4 },
  switch: { minHeight: 44, alignItems: "center", justifyContent: "center" },
  center: { textAlign: "center" },
  sent: { gap: 24, alignItems: "center" },
  sentIcon: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", marginTop: 8 },
  sentText: { gap: 8, alignSelf: "stretch" },
});
