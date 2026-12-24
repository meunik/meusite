import { computed, ref, watchEffect } from 'vue'
import { defineStore } from 'pinia'
import { definirPeleDeCelular } from '@/composables/useAmbiente'
import { ehFundo, materialGeral } from '@/sistema/fundos'
import { ehPapel, PAPEL_PADRAO } from '@/sistema/papeis'
import { detectarPele, ehPele, lerSinaisDoNavegador, peles } from '@/sistema/peles'
import { ehTema, TEMA_PADRAO, temas } from '@/sistema/temas'
import { gravar, ler } from '@/utilitarios/armazenar'
import type { IdFundo, IdMaterial, IdPapel, IdTema, ParametrosDaPagina, Pele, PreferenciaDeFundo, PreferenciaDePele } from '@/tipos/sistema'

const ehPreferenciaDePele = (valor: unknown): valor is PreferenciaDePele => valor === 'auto' || ehPele(valor)
const ehPreferenciaDeFundo = (valor: unknown): valor is PreferenciaDeFundo => valor === 'auto' || ehFundo(valor)

/** Id que não existe mais passa: quem desenha a lista usa `conciliarOrdem`. */
const ehOrdem = (valor: unknown): valor is string[] => Array.isArray(valor) && valor.every((id) => typeof id === 'string')

/** Tema, fundo, papel de parede, pele, ordens e o que está fixado na barra. Nasce com o que está guardado; `definir...` troca e guarda. */
export const usePreferenciasStore = defineStore('preferencias', () => {
  const tema = ref<IdTema>(ler('tema', ehTema, TEMA_PADRAO))
  const preferenciaDeFundo = ref<PreferenciaDeFundo>(ler('fundo', ehPreferenciaDeFundo, 'auto'))
  const papel = ref<IdPapel>(ler('papel', ehPapel, PAPEL_PADRAO))
  const preferenciaDePele = ref<PreferenciaDePele>(ler('pele', ehPreferenciaDePele, 'auto'))
  const ordemDaBarra = ref<string[]>(ler('ordem.barra', ehOrdem, []))
  const ordemDosIcones = ref<string[]>(ler('ordem.icones', ehOrdem, []))
  /** Aplicativos que o visitante fixou ou desafixou: os que estão ao contrário do registro. */
  const fixacaoTrocada = ref<string[]>(ler('barra.fixacao', ehOrdem, []))

  const tipoDoTema = computed(() => temas.find((item) => item.id === tema.value)?.tipo ?? 'escuro')

  const peleDoVisitante = detectarPele(lerSinaisDoNavegador())
  const pele = computed<Pele>(() => (preferenciaDePele.value === 'auto' ? peleDoVisitante : preferenciaDePele.value))
  const fundo = computed<IdFundo>(() => (preferenciaDeFundo.value === 'auto' ? peles[pele.value].fundo : preferenciaDeFundo.value))

  function definirTema(id: string): boolean {
    if (!ehTema(id)) return false
    tema.value = id
    gravar('tema', id)
    return true
  }

  function definirFundo(id: string): boolean {
    if (!ehPreferenciaDeFundo(id)) return false
    preferenciaDeFundo.value = id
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

  /**
   * Os atributos de um pedaço da tela feito de outro material. O tema vai junto porque o material troca as cores dele:
   * sem repetir o tema, ficariam as que o material da página já trocou. Igual ao da página, não precisa de nada.
   */
  function vestir(material: IdMaterial) {
    if (material === materialGeral(fundo.value)) return {}
    return { 'data-tema': tema.value, 'data-tema-tipo': tipoDoTema.value, 'data-material': material }
  }

  /** A URL ganha do guardado, mas só nesta visita: por isso não grava. */
  function iniciar(parametros: ParametrosDaPagina): void {
    if (ehTema(parametros.tema)) tema.value = parametros.tema
    if (ehFundo(parametros.fundo)) preferenciaDeFundo.value = parametros.fundo
    if (ehPapel(parametros.papel)) papel.value = parametros.papel
    if (ehPele(parametros.so)) preferenciaDePele.value = parametros.so
  }

  // Na hora (sync): quem mede a página logo depois já encontra as medidas da pele certa.
  watchEffect(() => {
    definirPeleDeCelular(peles[pele.value].celular !== null)
    if (typeof document === 'undefined') return
    Object.assign(document.documentElement.dataset, {
      tema: tema.value,
      temaTipo: tipoDoTema.value,
      fundo: fundo.value,
      material: materialGeral(fundo.value),
      papel: papel.value,
      so: pele.value
    })
  }, { flush: 'sync' })

  return {
    tema, preferenciaDeFundo, fundo, papel, preferenciaDePele, pele, ordemDaBarra, ordemDosIcones, fixacaoTrocada,
    definirTema, definirFundo, definirPapel, definirPele, definirOrdemDaBarra, definirOrdemDosIcones, alternarFixacao, vestir, iniciar
  }
})
