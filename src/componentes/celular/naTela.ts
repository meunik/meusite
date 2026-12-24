import { daBarra, emOrdem } from '@/componentes/sistema/listas'
import type { DefinicaoApp } from '@/tipos/aplicacoes'

interface Guardado { ordemDaBarra: string[]; ordemDosIcones: string[]; fixacaoTrocada: string[] }

/** Os fixos que cabem vão para a dock; todo o resto da área de trabalho fica na grade. Nenhum aparece duas vezes. */
export function separar(apps: readonly DefinicaoApp[], guardado: Guardado, naDock: number): { dock: DefinicaoApp[]; grade: DefinicaoApp[] } {
  const dock = emOrdem(guardado.ordemDaBarra, daBarra(apps, [], guardado.fixacaoTrocada)).slice(0, naDock)
  const grade = apps.filter((app) => app.naArea !== false && !dock.includes(app))
  return { dock, grade: emOrdem(guardado.ordemDosIcones, grade) }
}
