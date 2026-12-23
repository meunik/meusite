import { computed, ref, watchEffect } from 'vue'
import { defineStore } from 'pinia'
import { ehPapel, PAPEL_PADRAO } from '@/sistema/papeis'
import { detectarPele, ehPele, lerSinaisDoNavegador } from '@/sistema/peles'
import { ehTema, TEMA_PADRAO, temas } from '@/sistema/temas'
import { gravar, ler } from '@/utilitarios/armazenar'
import type { IdPapel, IdTema, ParametrosDaPagina, Pele, PreferenciaDePele } from '@/tipos/sistema'

const ehPreferenciaDePele = (valor: unknown): valor is PreferenciaDePele => valor === 'auto' || ehPele(valor)

/** Id que não existe mais passa: quem desenha a lista usa `conciliarOrdem`. */
const ehOrdem = (valor: unknown): valor is string[] => Array.isArray(valor) && valor.every((id) => typeof id === 'string')

/** Tema, papel de parede, pele e ordens. Nasce com o que está guardado; `definir...` troca e guarda. */
export const usePreferenciasStore = defineStore('preferencias', () => {
  const tema = ref<IdTema>(ler('tema', ehTema, TEMA_PADRAO))
  const papel = ref<IdPapel>(ler('papel', ehPapel, PAPEL_PADRAO))
  const preferenciaDePele = ref<PreferenciaDePele>(ler('pele', ehPreferenciaDePele, 'auto'))
  const ordemDaBarra = ref<string[]>(ler('ordem.barra', ehOrdem, []))
  const ordemDosIcones = ref<string[]>(ler('ordem.icones', ehOrdem, []))

  const peleDoVisitante = detectarPele(lerSinaisDoNavegador())
  const pele = computed<Pele>(() => (preferenciaDePele.value === 'auto' ? peleDoVisitante : preferenciaDePele.value))

  function definirTema(id: string): boolean {
    if (!ehTema(id)) return false
    tema.value = id
    gravar('tema', id)
    return true
  }

  function definirPapel(id: string): boolean {
    if (!ehPapel(id)) return false
    papel.value = id
    gravar('papel', id)
    return true
  }

  function definirPele(preferencia: string): boolean {
    if (!ehPreferenciaDePele(preferencia)) return false
    preferenciaDePele.value = preferencia
    gravar('pele', preferencia)
    return true
  }

  function definirOrdemDaBarra(ids: string[]): void {
    ordemDaBarra.value = [...ids]
    gravar('ordem.barra', ids)
  }

  function definirOrdemDosIcones(ids: string[]): void {
    ordemDosIcones.value = [...ids]
    gravar('ordem.icones', ids)
  }

  /** A URL ganha do guardado, mas só nesta visita: por isso não grava. */
  function iniciar(parametros: ParametrosDaPagina): void {
    if (ehTema(parametros.tema)) tema.value = parametros.tema
    if (ehPapel(parametros.papel)) papel.value = parametros.papel
    if (ehPele(parametros.so)) preferenciaDePele.value = parametros.so
  }

  // Na hora (sync): quem mede a página logo depois já encontra as medidas da pele certa.
  watchEffect(() => {
    if (typeof document === 'undefined') return
    Object.assign(document.documentElement.dataset, {
      tema: tema.value,
      temaTipo: temas.find((item) => item.id === tema.value)?.tipo ?? 'escuro',
      papel: papel.value,
      so: pele.value
    })
  }, { flush: 'sync' })

  return {
    tema, papel, preferenciaDePele, pele, ordemDaBarra, ordemDosIcones,
    definirTema, definirPapel, definirPele, definirOrdemDaBarra, definirOrdemDosIcones, iniciar
  }
})
