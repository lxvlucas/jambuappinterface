import { useState } from "react";
import { RefreshControl } from "react-native";
import { useJambuTheme } from "@/design/theme";

/**
 * "Puxar para atualizar" de uma lista. O spinner só aparece quando a pessoa puxa:
 * `isRefetching` do TanStack também fica true nas invalidações em segundo plano
 * (curtir, salvar), e aí o spinner piscaria sozinho no topo.
 */
export function usePullRefresh(refetch: () => Promise<unknown>) {
  const { colors } = useJambuTheme();
  const [pulling, setPulling] = useState(false);
  const onRefresh = async () => {
    setPulling(true);
    try {
      await refetch();
    } finally {
      setPulling(false);
    }
  };
  return <RefreshControl refreshing={pulling} onRefresh={() => void onRefresh()} tintColor={colors.muted} colors={[colors.muted]} />;
}
