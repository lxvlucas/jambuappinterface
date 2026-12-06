// Editar perfil: nome, bio e foto. Sem React, para os testes rodarem sem tela; os hooks ficam em
// src/data/conta-queries.ts. O PUT de /api/usuarios/me exige username e e-mail: vão os atuais, sem mudança.
import type { ClienteApi } from "./cliente";
import { contaSchema, fotoEnviadaSchema, type ContaDto, type FotoEnviadaDto } from "./schemas";

/** Os mesmos limites de AtualizarContaRequest. */
export const NOME_MAX = 60;
export const BIO_MAX = 160;

export type FormPerfil = { nome: string; bio: string };
export type ErrosPerfil = Partial<Record<keyof FormPerfil, string>>;

export function validarPerfil({ nome, bio }: FormPerfil): ErrosPerfil {
  const erros: ErrosPerfil = {};
  const n = nome.trim();
  if (n.length === 0) erros.nome = "Escreva seu nome.";
  else if (n.length > NOME_MAX) erros.nome = `O nome tem no máximo ${NOME_MAX} letras.`;
  if (bio.trim().length > BIO_MAX) erros.bio = `A bio tem no máximo ${BIO_MAX} letras.`;
  return erros;
}

export const carregarConta = (cliente: ClienteApi): Promise<ContaDto> => cliente.ler("/api/usuarios/me", contaSchema);

export async function salvarPerfil(cliente: ClienteApi, conta: ContaDto, form: FormPerfil): Promise<ContaDto> {
  if (Object.keys(validarPerfil(form)).length > 0) throw new Error("Perfil inválido.");
  const corpo = { username: conta.username, email: conta.email, nome: form.nome.trim(), bio: form.bio.trim() };
  return cliente.escrever("/api/usuarios/me", { metodo: "PUT", corpo }, contaSchema);
}

/** A foto já recortada em 1:1 e no tamanho exato (a API guarda o perfil quadrado). */
export const enviarFotoPerfil = (cliente: ClienteApi, uri: string): Promise<FotoEnviadaDto> =>
  cliente.enviarArquivo("/api/usuarios/me/foto", { uri, nome: "perfil.jpg", tipo: "image/jpeg" }, fotoEnviadaSchema);
