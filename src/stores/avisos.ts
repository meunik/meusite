import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { AvisoNaTela, TipoDeAviso } from '@/tipos/sistema'

const MAXIMO_NA_TELA = 4

export const useAvisosStore = defineStore('avisos', () => {
  const avisos = ref<AvisoNaTela[]>([])
  let ultimoId = 0

  function dispensar(id: number) {
    avisos.value = avisos.value.filter((aviso) => aviso.id !== id)
  }

  /** Some sozinho depois de `ms`; com 0, fica até ser dispensado. */
  function avisar(texto: string, tipo: TipoDeAviso = 'info', ms = 4000) {
    const id = ++ultimoId
    avisos.value = [...avisos.value, { id, texto, tipo }].slice(-MAXIMO_NA_TELA)
    if (ms > 0) setTimeout(() => dispensar(id), ms)
  }

  return { avisos, avisar, dispensar }
})
