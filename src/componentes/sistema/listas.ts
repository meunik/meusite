import type { DefinicaoApp } from '@/tipos/aplicacoes'
import type { Janela } from '@/tipos/sistema'
import { conciliarOrdem } from '@/utilitarios/ordem'

/** O que estas listas leem de um aplicativo; o celular também passa por aqui ícones que não são aplicações. */
type Item = Pick<DefinicaoApp, 'id' | 'dentroDe' | 'fixoNaBarra'>

/** Os aplicativos na ordem guardada; id que não existe some e aplicativo novo entra no fim. */
export function emOrdem<T extends Item>(guardada: string[], apps: readonly T[]): T[] {
  const porId = new Map(apps.map((app) => [app.id, app]))
  return conciliarOrdem(guardada, [...porId.keys()]).flatMap((id) => porId.get(id) ?? [])
}

/** `trocada`: os que o visitante fixou ou desafixou, ao contrário do que diz o registro. */
export function estaFixo(app: Item, trocada: readonly string[]): boolean {
  return Boolean(app.fixoNaBarra) !== trocada.includes(app.id)
}

/** Na barra, só quem tem janela própria: os fixos, abertos ou não, e depois os abertos que não são fixos, pela ordem de abertura. */
export function daBarra<T extends Item>(apps: readonly T[], janelas: readonly Janela[], trocada: readonly string[] = []): T[] {
  const comJanela = apps.filter((app) => !app.dentroDe)
  const abertos = janelas.filter((janela) => janela.fase !== 'fechando').map((janela) => janela.app)
  const extras = abertos.flatMap((id) => comJanela.find((app) => app.id === id && !estaFixo(app, trocada)) ?? [])
  return [...comJanela.filter((app) => estaFixo(app, trocada)), ...new Set(extras)]
}
