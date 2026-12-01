import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { easeOut } from "@/design/easing";
import { motion } from "@/design/motion";
import { useJambuTheme } from "@/design/theme";
import { Icon } from "@/ui/icon";
import { burstParticles, heartDuration, heartFillAt, heartScaleAt, particleAt, type Particle } from "./burst";

/**
 * Só anima quando o MESMO item muda de estado (o toque da pessoa). Em lista reciclada a célula
 * troca de post: aí o estado novo entra parado. Devolve "liga" | "desliga" | null.
 */
function useToggleEdge(itemId: string, active: boolean, onEdge: (edge: "on" | "off" | "reset") => void) {
  const previous = useRef({ itemId, active });
  useEffect(() => {
    const before = previous.current;
    previous.current = { itemId, active };
    if (before.itemId !== itemId) onEdge("reset");
    else if (before.active !== active) onEdge(active ? "on" : "off");
    // onEdge só escreve shared values; não precisa entrar nas dependências.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemId, active]);
}

const dipHalf = { duration: motion.fast / 2, easing: easeOut };

function BurstParticle({ particle, t, color }: { particle: Particle; t: SharedValue<number>; color: string }) {
  const style = useAnimatedStyle(() => {
    const state = particleAt(particle, t.get());
    return { transform: [{ translateX: state.x }, { translateY: state.y }, { scale: state.scale }] };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.particle,
        { width: particle.size, height: particle.size, borderRadius: particle.size / 2, marginLeft: -particle.size / 2, marginTop: -particle.size / 2, backgroundColor: color },
        style,
      ]}
    />
  );
}

type Props = { active: boolean; itemId: string; size: number };

/**
 * Coração do curtir (motion.md "Curtir", Figma "Post / Curtir · 12 → 13"): 1 → 0,4 → 1,55 →
 * 0,85 → 1 em 600 ms, o verde preenche nos primeiros 38 ms e 8 partículas saem do centro.
 * Um relógio só (`t`, 0 → 603 ms, linear) e o resto é derivado dele na UI thread.
 * Descurtir: o verde sai em 200 ms com um leve 1 → 0,85 → 1. Movimento reduzido: só a cor.
 */
export function HeartIcon({ active, itemId, size }: Props) {
  const { colors } = useJambuTheme();
  const reduced = useReducedMotion();
  const t = useSharedValue(heartDuration);
  const fill = useSharedValue(active ? 1 : 0);
  const dip = useSharedValue(1);
  const particles = burstParticles(size);

  useToggleEdge(itemId, active, (edge) => {
    if (edge === "reset") {
      t.set(heartDuration);
      fill.set(active ? 1 : 0);
      return;
    }
    if (reduced) {
      fill.set(withTiming(edge === "on" ? 1 : 0, { duration: motion.fast }));
      return;
    }
    if (edge === "on") {
      fill.set(1);
      t.set(0);
      t.set(withTiming(heartDuration, { duration: heartDuration, easing: Easing.linear }));
    } else {
      t.set(heartDuration);
      fill.set(withTiming(0, { duration: motion.fast }));
      dip.set(withSequence(withTiming(0.85, dipHalf), withTiming(1, dipHalf)));
    }
  });

  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: heartScaleAt(t.get()) * dip.get() }],
  }));
  // Ao curtir, o preenchimento acompanha o relógio (entra em 38 ms); fora disso, `fill`.
  const fillStyle = useAnimatedStyle(() => ({
    opacity: t.get() < heartDuration ? heartFillAt(t.get()) * fill.get() : fill.get(),
  }));

  return (
    <View style={{ width: size, height: size }}>
      {reduced
        ? null
        : particles.map((particle, index) => (
            <BurstParticle key={index} particle={particle} t={t} color={colors.action} />
          ))}
      <Animated.View style={[StyleSheet.absoluteFill, scaleStyle]}>
        <Icon name="heart" size={size} color={colors.muted} />
        <Animated.View style={[StyleSheet.absoluteFill, fillStyle]}>
          <Icon name="heart-fill" size={size} color={colors.action} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/**
 * Salvar (motion.md "Salvar"): o ícone faz 1 → 0,85 → 1 em 200 ms e, no fundo do aperto,
 * passa de contorno a preenchido verde (ou volta). Movimento reduzido: só a cor.
 */
export function BookmarkIcon({ active, itemId, size }: Props) {
  const { colors } = useJambuTheme();
  const reduced = useReducedMotion();
  const fill = useSharedValue(active ? 1 : 0);
  const scale = useSharedValue(1);

  useToggleEdge(itemId, active, (edge) => {
    const target = active ? 1 : 0;
    if (edge === "reset") {
      fill.set(target);
      return;
    }
    fill.set(withTiming(target, { duration: reduced ? motion.fast : motion.fast / 2, easing: easeOut }));
    if (!reduced) scale.set(withSequence(withTiming(0.85, dipHalf), withTiming(1, dipHalf)));
  });

  const scaleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const fillStyle = useAnimatedStyle(() => ({ opacity: fill.get() }));

  return (
    <Animated.View style={[{ width: size, height: size }, scaleStyle]}>
      <Icon name="bookmark" size={size} color={colors.muted} />
      <Animated.View style={[StyleSheet.absoluteFill, fillStyle]}>
        <Icon name="bookmark-fill" size={size} color={colors.action} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  particle: { position: "absolute", left: "50%", top: "50%" },
});
