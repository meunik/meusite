export const MAXIMO_DO_NOME = 60

/** Por que este nome não serve, ou `null` se serve. */
export function recusaDoNome(nome: string, irmaos: readonly string[]): string | null {
  const limpo = nome.trim()
  if (!limpo) return 'Escreva um nome.'
  if (limpo.length > MAXIMO_DO_NOME) return `O nome pode ter até ${MAXIMO_DO_NOME} letras.`
  if (/[/\\]/.test(limpo)) return 'O nome não pode ter barra.'
  // `extensao:<id>` e `boas-vindas` identificam as abas que não são arquivos.
  if (/[:\u0000-\u001f]/.test(limpo) || /^(\.+|boas-vindas)$/i.test(limpo)) return 'Este nome não é permitido.'
  if (irmaos.some((irmao) => irmao.toLowerCase() === limpo.toLowerCase())) return `Já existe “${limpo}” nesta pasta.`
  return null
}
