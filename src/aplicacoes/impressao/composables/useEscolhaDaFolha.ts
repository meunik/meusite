import { reactive, watch } from 'vue'
import { DADOS } from '@/dados'
import type { ArgsApp } from '@/tipos/sistema'
import { layoutValido, lerOcultar, type Escolha } from '../escolha'

/** A escolha em uso. Abrir de novo só troca o que veio nos argumentos: o resto fica como o visitante deixou. */
export function useEscolhaDaFolha(args: () => ArgsApp) {
  const escolha = reactive<Escolha>({ layout: DADOS.layoutPadrao, ocultar: [] })

  function alternarSecao(id: string, mostrar: boolean) {
    escolha.ocultar = lerOcultar(mostrar ? escolha.ocultar.filter((item) => item !== id) : [...escolha.ocultar, id])
  }

  watch(args, ({ layout, ocultar }) => {
    if (layoutValido(layout)) escolha.layout = layout
    if (ocultar !== undefined) escolha.ocultar = lerOcultar(ocultar)
  }, { immediate: true })

  return { escolha, alternarSecao }
}
