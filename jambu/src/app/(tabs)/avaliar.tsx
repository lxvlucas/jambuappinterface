// Só existe porque toda aba da NativeTabs (iOS) precisa de uma rota. A aba Avaliar é `disabled`:
// o sistema não a seleciona e o toque abre o modal /review. Tela vazia, sem Redirect: a NativeTabs
// pode montar as abas antes de serem abertas, e um Redirect aqui tiraria o usuário da aba atual.
export default function AvaliarTab() {
  return null;
}
