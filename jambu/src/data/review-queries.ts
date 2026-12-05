import { keepPreviousData, skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import type { ReviewDraft } from "@/domain/jambu";
import { BuscaAguarde, buscarSugestoesEndereco, localizarEndereco } from "./api/busca-endereco";
import { buscarEnderecoDoPonto, type PontoDoMapa } from "./api/endereco-ponto";
import { useCliente } from "./auth/auth-provider";
import {
  criarCadastrador,
  selecionarSugestaoGoogle,
  type NovoRestaurante,
  type SelecaoGoogle,
} from "./api/cadastro-restaurante";
import { apiUrl } from "./api/config";
import { buscarRestaurantes, carregarRecentes, termoBuscavel } from "./api/publicar";
import { carregarRestaurante, feedKeys, mealKeys, restaurantKeys } from "./api/remoto";
import { contaQuery } from "./conta-queries";
import { usePublicador } from "./publicador-provider";
import { useDebounced } from "./use-debounced";

// Região do catálogo de restaurantes (Grande São Luís). Sem GPS no MVP: é um rótulo fixo.
const catalogArea = "São Luís, MA";
/** Espera depois da última tecla antes de buscar (não chama a API a cada letra). */
const ESPERA_BUSCA_MS = 300;

/** Passo "Onde foi essa experiência?": a região e os restaurantes dos meus últimos posts. */
export function useRestaurantPicker() {
  const cliente = useCliente();
  const client = useQueryClient();
  return useQuery({
    queryKey: ["review", "restaurant-picker"],
    queryFn: async () => ({
      area: catalogArea,
      recent: await carregarRecentes(cliente, { apiUrl: apiUrl() }, await client.ensureQueryData(contaQuery(cliente))),
    }),
    retry: false,
  });
}

/**
 * Busca de restaurante no servidor. `searching`: o termo já dá para buscar (2 letras ou números); antes disso a
 * tela mostra os recentes. Enquanto a busca nova não chega, os resultados anteriores ficam na tela.
 * Primeiro o catálogo do Jambu; o Google vem quando não há nada local ou quando a pessoa pede (`verMais`).
 */
export function useRestaurantSearch(query: string) {
  const cliente = useCliente();
  const [tokenSessao] = useState(randomUUID);
  const termo = useDebounced(query.trim(), ESPERA_BUSCA_MS);
  // "Ver mais no Google Maps" vale para o termo em que foi pedido; termo novo volta a buscar só no Jambu.
  const [ampliadoPara, setAmpliadoPara] = useState<string | null>(null);
  const ampliar = ampliadoPara === termo;
  const busca = useQuery({
    queryKey: ["review", "search", termo, ampliar],
    queryFn: () => buscarRestaurantes(cliente, termo, tokenSessao, ampliar),
    enabled: termoBuscavel(termo),
    placeholderData: keepPreviousData,
    retry: false,
  });
  const searching = termoBuscavel(query);
  const dados = searching ? busca.data : undefined;
  return {
    searching,
    tokenSessao,
    results: dados?.locais ?? [],
    google: dados?.google ?? [],
    atribuicaoGoogle: dados?.atribuicaoGoogle ?? null,
    podeVerMais: !ampliar && (dados?.podeVerMais ?? false),
    verMais: () => setAmpliadoPara(termo),
    ampliando: ampliar && busca.isFetching,
    /** Já há resposta para o termo atual (para dizer "nenhum encontrado" só depois de buscar). */
    settled: searching && termo === query.trim() && busca.isSuccess && !busca.isPlaceholderData,
    isError: searching && busca.isError,
  };
}

/** Tocar numa sugestão do Google: o restaurante do Jambu (pronto) ou "cadastrar" (lugar novo). */
export function useSelecaoGoogle() {
  const cliente = useCliente();
  return useMutation({ mutationFn: (selecao: SelecaoGoogle) => selecionarSugestaoGoogle(cliente, selecao) });
}

/**
 * "Adicionar e continuar" (tela Adicionar restaurante). Um cadastrador por tela: a mesma Idempotency-Key vale para
 * as novas tentativas e para o "criar mesmo assim", e só muda se nome, ponto ou tipo mudarem.
 * Restaurante pronto: a busca volta a consultar o servidor (ele já aparece para a próxima avaliação).
 */
export function useCadastroRestaurante() {
  const cliente = useCliente();
  const client = useQueryClient();
  const [cadastrador] = useState(() => criarCadastrador(cliente, randomUUID));
  return useMutation({
    mutationFn: ({ dados, distintos }: { dados: NovoRestaurante; distintos?: string[] }) =>
      cadastrador.cadastrar(dados, distintos),
    onSuccess: (resultado) => {
      if (resultado.tipo === "pronto") void client.invalidateQueries({ queryKey: ["review", "search"] });
    },
  });
}

/**
 * Endereço do ponto confirmado no mapa (opção "outro endereço" de "Adicionar restaurante"). A chave é o ponto: trocar o
 * ponto busca de novo; voltar ao mesmo ponto em até 30 min não gasta outra chamada ao Google. Falha não tenta de
 * novo (a tela só esconde a linha). O texto vive só no cache em memória: nunca é guardado.
 */
export function useEnderecoDoPonto(ponto: PontoDoMapa | null) {
  const cliente = useCliente();
  return useQuery({
    // Fora de ["review"]: publicar a avaliação invalida ["review"] e isso gastaria outra chamada ao Google.
    queryKey: ["endereco-ponto", ponto?.latitude, ponto?.longitude],
    // skipToken: sem ponto, a query fica parada (não há o que buscar).
    queryFn: ponto ? () => buscarEnderecoDoPonto(cliente, ponto) : skipToken,
    staleTime: Infinity,
    gcTime: 30 * 60 * 1000,
    retry: false,
  });
}

/** A API aceita 1 busca por segundo por pessoa: AGUARDE tenta de novo depois de 1 s (até 3 vezes). */
const tentarDeNovoSeAguarde = (tentativas: number, erro: Error) => erro instanceof BuscaAguarde && tentativas < 3;

/** Espera depois da última tecla na busca de endereço: o Google cobra por pedido sem sessão fechada. */
const ESPERA_ENDERECO_MS = 500;

/**
 * Sugestões do campo "Digite o endereço." do "Onde fica?". A API aceita 1 busca por segundo por pessoa: se a
 * pessoa digita rápido (AGUARDE), tenta de novo depois de 1 s. Enquanto a busca nova não chega, a lista anterior fica.
 */
export function useSugestoesEndereco(texto: string, tokenSessao: string) {
  const cliente = useCliente();
  const termo = useDebounced(texto.trim(), ESPERA_ENDERECO_MS);
  const pronto = termo.length >= 3 && termo.length <= 100;
  return useQuery({
    queryKey: ["endereco-sugestoes", tokenSessao, termo],
    queryFn: pronto ? () => buscarSugestoesEndereco(cliente, termo, tokenSessao) : skipToken,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    retry: tentarDeNovoSeAguarde,
    retryDelay: 1000,
  });
}

/** Ponto do endereço escolhido, só para mover a câmera (fecha a sessão do Places). */
export function useLocalizarEndereco() {
  const cliente = useCliente();
  return useMutation({
    mutationFn: ({ id, tokenSessao }: { id: string; tokenSessao: string }) => localizarEndereco(cliente, id, tokenSessao),
    retry: tentarDeNovoSeAguarde,
    retryDelay: 1000,
  });
}

/** O restaurante escolhido no rascunho (cabeçalho e resumo da avaliação). */
export function useDraftRestaurant(id: string) {
  const cliente = useCliente();
  const query = useQuery({
    queryKey: restaurantKeys.detail(id),
    queryFn: () => carregarRestaurante(cliente, id),
    enabled: id !== "",
    retry: false,
  });
  return query.data?.restaurant;
}

/**
 * Publica a avaliação: as fotos sobem (uma vez cada) e depois o post, com Idempotency-Key (tentar de novo não
 * duplica). O post entra no feed na hora (a moderação acontece depois, sem a pessoa ver). O botão usa isPending
 * para bloquear o envio duplo.
 */
export function usePublishMeal() {
  const client = useQueryClient();
  const publicador = usePublicador();
  return useMutation({
    mutationFn: (draft: ReviewDraft) => publicador.publicar(draft),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: feedKeys.all }),
        client.invalidateQueries({ queryKey: mealKeys.all }),
        // O post novo entra no meu perfil, na página do restaurante e nos recentes do seletor.
        client.invalidateQueries({ queryKey: ["profile"] }),
        client.invalidateQueries({ queryKey: ["restaurant"] }),
        client.invalidateQueries({ queryKey: ["review"] }),
        client.invalidateQueries({ queryKey: ["eatlist"] }),
        client.invalidateQueries({ queryKey: ["explore"] }),
      ]),
  });
}
