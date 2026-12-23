import type { DefinicaoApp } from '@/tipos/aplicacoes'
import type { Janela } from '@/tipos/sistema'
import { conciliarOrdem } from '@/utilitarios/ordem'

/** Os aplicativos na ordem guardada; id que não existe some e aplicativo novo entra no fim. */
export function emOrdem(guardada: string[], apps: readonly DefinicaoApp[]): DefinicaoApp[] {
  const porId = new Map(apps.map((app) => [app.id, app]))
  return conciliarOrdem(guardada, [...porId.keys()]).flatMap((id) => porId.get(id) ?? [])
}

/** Na barra: os fixos, abertos ou não, e depois os abertos que não são fixos, pela ordem de abertura. */
export function daBarra(apps: readonly DefinicaoApp[], janelas: readonly Janela[]): DefinicaoApp[] {
  const abertos = janelas.filter((janela) => janela.fase !== 'fechando').map((janela) => janela.app)
  const extras = abertos.flatMap((id) => apps.find((app) => app.id === id && !app.fixoNaBarra) ?? [])
  return [...apps.filter((app) => app.fixoNaBarra), ...new Set(extras)]
}
