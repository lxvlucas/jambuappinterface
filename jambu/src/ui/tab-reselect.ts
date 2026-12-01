import { useEffect, useRef } from "react";

// "Aba tocada de novo": a navbar avisa, a tela daquela aba decide o que fazer
// (o feed rola ao topo e recarrega). Mantém navbar e telas sem se conhecerem.
type TabName = "index" | "explore" | "eatlist" | "profile";

const listeners = new Map<TabName, Set<() => void>>();

export function emitTabReselect(tab: TabName) {
  listeners.get(tab)?.forEach((listener) => listener());
}

export function useTabReselect(tab: TabName, onReselect: () => void) {
  // Ref para sempre chamar a versão mais nova do handler sem reassinar a cada render.
  const handler = useRef(onReselect);
  useEffect(() => {
    handler.current = onReselect;
  });
  useEffect(() => {
    const listener = () => handler.current();
    const set = listeners.get(tab) ?? new Set();
    set.add(listener);
    listeners.set(tab, set);
    return () => {
      set.delete(listener);
    };
  }, [tab]);
}
