import { Icon } from "./icon";

/**
 * Selo do User's Choice: o troféu "Award" do Figma (verde e dourado, cores do próprio SVG), ao lado
 * do nome do prato que a pessoa escolheu como o principal da refeição. Decorativo: quem descreve é
 * o rótulo do prato (", User's Choice").
 */
export function ChoiceSeal({ size }: { size: number }) {
  return <Icon name="award" size={size} />;
}

/** Sufixo para o rótulo de acessibilidade do prato escolhido. */
export const choiceLabel = (isChoice: boolean) => (isChoice ? ", User's Choice" : "");
