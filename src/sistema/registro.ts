import type { DefinicaoApp } from '@/tipos/aplicacoes'

/** Cada pasta de `aplicacoes/` traz o seu `registro.ts`: nenhuma lista compartilhada é editada. */
const modulos = import.meta.glob<{ default: DefinicaoApp | DefinicaoApp[] }>('@/aplicacoes/*/registro.ts', { eager: true })

export const aplicacoes: readonly DefinicaoApp[] = Object.values(modulos)
  .flatMap((modulo) => modulo.default)
  .sort((a, b) => a.ordem - b.ordem)

/** Map, e não objeto: a chave pode vir da URL ou do visitante. O id ganha do apelido. */
const porNome = new Map([
  ...aplicacoes.flatMap((app) => (app.apelidos ?? []).map((apelido) => [apelido, app] as const)),
  ...aplicacoes.map((app) => [app.id, app] as const)
])

export function acharApp(idOuApelido: string): DefinicaoApp | null {
  return porNome.get(idOuApelido) ?? null
}
