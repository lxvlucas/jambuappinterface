import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from "react";
import { PublicadorProvider } from "@/data/publicador-provider";
import type { ReviewDraft } from "@/domain/jambu";
import { draftReducer, emptyDraft, type DraftAction } from "./draft";

type ReviewDraftValue = { draft: ReviewDraft; dispatch: Dispatch<DraftAction> };

const ReviewDraftContext = createContext<ReviewDraftValue | null>(null);

/**
 * Rascunho da avaliação, vivo enquanto o fluxo (modal review/) está aberto: cada passo é uma
 * tela da pilha e todas leem/escrevem aqui. Fechar o modal desmonta o provider e descarta tudo.
 * Estado local de UI, não do servidor — por isso useReducer, e não TanStack Query.
 */
export function ReviewDraftProvider({ children }: { children: ReactNode }) {
  const [draft, dispatch] = useReducer(draftReducer, emptyDraft);
  return (
    <ReviewDraftContext.Provider value={{ draft, dispatch }}>
      <PublicadorProvider>{children}</PublicadorProvider>
    </ReviewDraftContext.Provider>
  );
}

export function useReviewDraft(): ReviewDraftValue {
  const value = useContext(ReviewDraftContext);
  if (!value) throw new Error("useReviewDraft precisa estar dentro do fluxo review/ (ReviewDraftProvider).");
  return value;
}
