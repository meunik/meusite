import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Ref } from 'vue'
import { ler } from '@/utilitarios/armazenar'
import { limitar } from '@/utilitarios/numero'
import { useEditorStore } from '../stores/editor'
import type { IdPainel } from '../tipos'

export const LARGURA_MINIMA = 180
export const LARGURA_PADRAO = 250
export const CHAVE_DA_LARGURA = 'vscode.largura'
const LARGURA_MAXIMA = 600
const EDITOR_MINIMO = 200
const BARRA_DE_ATIVIDADES = 48
/** Janela mais estreita que isto: o painel vira gaveta por cima do editor. */
const ESTREITA = 640

const ehNumero = (valor: unknown): valor is number => typeof valor === 'number' && Number.isFinite(valor)

/** Até onde o painel pode ir sem deixar o editor com menos de 200 px. */
export function maximoDoPainel(larguraDaJanela: number): number {
  return limitar(larguraDaJanela - BARRA_DE_ATIVIDADES - EDITOR_MINIMO, LARGURA_MINIMA, LARGURA_MAXIMA)
}

/** Largura do painel e modo gaveta, medidos pela janela (não pela tela). `aoAbrirNaGaveta`: um arquivo aberto a fechou. */
export function usePainel(raiz: Ref<HTMLElement | null>, aoAbrirNaGaveta: () => void) {
  const editor = useEditorStore()
  const larguraDaJanela = ref(0)
  const escolhida = ref(ler(CHAVE_DA_LARGURA, ehNumero, LARGURA_PADRAO))

  const gaveta = computed(() => larguraDaJanela.value > 0 && larguraDaJanela.value < ESTREITA)
  const maximo = computed(() => (larguraDaJanela.value ? maximoDoPainel(larguraDaJanela.value) : LARGURA_MAXIMA))
  /** A escolhida não se perde quando a janela encolhe: só o desenho se limita. */
  const largura = computed({
    get: () => Math.round(limitar(escolhida.value, LARGURA_MINIMA, maximo.value)),
    set: (valor) => { escolhida.value = valor }
  })

  function recolher() {
    editor.painel = null
  }

  let aoAlargar: IdPainel | null = null
  watch(gaveta, (estreita) => {
    if (estreita) {
      aoAlargar = editor.painel
      recolher()
    } else {
      editor.painel ??= aoAlargar
    }
  }, { flush: 'sync' })

  const desligar = editor.$onAction(({ name, after }) => {
    if (name !== 'abrir' && name !== 'ativar') return
    after(() => {
      if (!gaveta.value || editor.painel === null) return
      recolher()
      aoAbrirNaGaveta()
    })
  })

  const medir = () => {
    // Zero é janela minimizada: não muda nada.
    larguraDaJanela.value = raiz.value?.clientWidth || larguraDaJanela.value
  }
  const observador = new ResizeObserver(medir)
  onMounted(() => {
    medir()
    if (raiz.value) observador.observe(raiz.value)
  })
  onBeforeUnmount(() => {
    observador.disconnect()
    desligar()
    // A janela que reabrir larga encontra o painel que estava aberto.
    if (gaveta.value) editor.painel = aoAlargar
  })

  return { gaveta, largura, maximo, recolher }
}
