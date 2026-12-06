/**
 * Web: pinta a página (html, body e a barra do navegador via theme-color) com o fundo do tema
 * escolhido no app. O public/index.html já começa com a cor do sistema; isto cobre quem escolheu
 * outro tema nas Configurações. Fora do navegador não faz nada.
 */
export function setWebPageColor(color: string) {
  if (typeof document === "undefined") return;
  document.documentElement.style.backgroundColor = color;
  document.body.style.backgroundColor = color;
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute("content", color));
}
