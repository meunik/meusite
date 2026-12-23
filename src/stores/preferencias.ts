import { computed, ref, watchEffect } from 'vue'
import { defineStore } from 'pinia'
import { ehFundo, FUNDO_PADRAO } from '@/sistema/fundos'
import { ehPapel, PAPEL_PADRAO } from '@/sistema/papeis'
import { detectarPele, ehPele, lerSinaisDoNavegador } from '@/sistema/peles'
import { ehTema, TEMA_PADRAO, temas } from '@/sistema/temas'
import { gravar, ler } from '@/utilitarios/armazenar'
import type { IdFundo, IdPapel, IdTema, ParametrosDaPagina, Pele, PreferenciaDePele } from '@/tipos/sistema'

const ehPreferenciaDePele = (valor: unknown): valor is PreferenciaDePele => valor === 'auto' || ehPele(valor)

/** Id que não existe mais passa: quem desenha a lista usa `conciliarOrdem`. */
const ehOrdem = (valor: unknown): valor is string[] => Array.isArray(valor) && valor.every((id) => typeof id === 'string')

/** Tema, fundo, papel de parede, pele, ordens e o que está fixado na barra. Nasce com o que está guardado; `definir...` troca e guarda. */
export const usePreferenciasStore = defineStore('preferencias', () => {
  const tema = ref<IdTema>(ler('tema', ehTema, TEMA_PADRAO))
  const fundo = ref<IdFundo>(ler('fundo', ehFundo, FUNDO_PADRAO))
  const papel = ref<IdPapel>(ler('papel', ehPapel, PAPEL_PADRAO))
  const preferenciaDePele = ref<PreferenciaDePele>(ler('pele', ehPreferenciaDePele, 'auto'))
  const ordemDaBarra = ref<string[]>(ler('ordem.barra', ehOrdem, []))
  const ordemDosIcones = ref<string[]>(ler('ordem.icones', ehOrdem, []))
  /** Aplicativos que o visitante fixou ou desafixou: os que estão ao contrário do registro. */
  const fixacaoTrocada = ref<string[]>(ler('barra.fixacao', ehOrdem, []))

  const peleDoVisitante = detectarPele(lerSinaisDoNavegador())
  const pele = computed<Pele>(() => (preferenciaDePele.value === 'auto' ? peleDoVisitante : preferenciaDePele.value))

  function definirTema(id: string): boolean {
    if (!ehTema(id)) return false
    tema.value = id
    gravar('tema', id)
    return true
  }

  function definirFundo(id: string): boolean {
    if (!ehFundo(id)) return false
    fundo.value = id
    gravar('fundo', id)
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

  function alternarFixacao(id: string): void {
    const trocada = fixacaoTrocada.value
    fixacaoTrocada.value = trocada.includes(id) ? trocada.filter((outro) => outro !== id) : [...trocada, id]
    gravar('barra.fixacao', fixacaoTrocada.value)
  }

  /** A URL ganha do guardado, mas só nesta visita: por isso não grava. */
  function iniciar(parametros: ParametrosDaPagina): void {
    if (ehTema(parametros.tema)) tema.value = parametros.tema
    if (ehFundo(parametros.fundo)) fundo.value = parametros.fundo
    if (ehPapel(parametros.papel)) papel.value = parametros.papel
    if (ehPele(parametros.so)) preferenciaDePele.value = parametros.so
  }

  // Na hora (sync): quem mede a página logo depois já encontra as medidas da pele certa.
  watchEffect(() => {
    if (typeof document === 'undefined') return
    Object.assign(document.documentElement.dataset, {
      tema: tema.value,
      temaTipo: temas.find((item) => item.id === tema.value)?.tipo ?? 'escuro',
      fundo: fundo.value,
      papel: papel.value,
      so: pele.value
    })
  }, { flush: 'sync' })

  return {
    tema, fundo, papel, preferenciaDePele, pele, ordemDaBarra, ordemDosIcones, fixacaoTrocada,
    definirTema, definirFundo, definirPapel, definirPele, definirOrdemDaBarra, definirOrdemDosIcones, alternarFixacao, iniciar
  }
})
