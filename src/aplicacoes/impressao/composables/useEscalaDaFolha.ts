import { computed, onBeforeUnmount, onMounted, ref, watch, type Ref } from 'vue'

/** A folha A4 na tela, a 96 pontos por polegada. */
export const LARGURA_DA_FOLHA = (210 / 25.4) * 96
export const ALTURA_DA_FOLHA = (297 / 25.4) * 96

/** Sem `altura` (janela estreita ou "Ampliar") a folha ocupa a largura toda e rola. Nunca passa do tamanho real. */
export function calcularEscala(largura: number, altura?: number): number {
  const escala = Math.min(1, largura / LARGURA_DA_FOLHA, altura === undefined ? 1 : altura / ALTURA_DA_FOLHA)
  return Math.max(0.1, escala)
}

/** A folha tem sempre 210 mm de largura; o que muda com a janela é a escala com que aparece no palco. */
export function useEscalaDaFolha(palco: Readonly<Ref<HTMLElement | null>>, ampliada: Readonly<Ref<boolean>>) {
  const escala = ref(0.1)

  function medir() {
    if (!palco.value) return
    const { clientWidth, clientHeight } = palco.value
    const estilo = getComputedStyle(palco.value)
    // Na janela estreita quem rola é a tela toda, e o palco não tem altura própria.
    const semAltura = ampliada.value || estilo.overflowY === 'visible'
    const altura = clientHeight - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom)
    escala.value = calcularEscala(
      clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight),
      semAltura ? undefined : altura
    )
  }

  // Mudar a escala mostra ou esconde a barra de rolagem, o que muda o palco de novo: medir dentro do próprio
  // aviso do observador daria "ResizeObserver loop". Por isso fica para o quadro seguinte.
  let quadro = 0
  let observador: ResizeObserver | undefined
  onMounted(() => {
    medir()
    observador = new ResizeObserver(() => {
      cancelAnimationFrame(quadro)
      quadro = requestAnimationFrame(medir)
    })
    if (palco.value) observador.observe(palco.value)
  })
  onBeforeUnmount(() => {
    observador?.disconnect()
    cancelAnimationFrame(quadro)
  })
  watch(ampliada, medir, { flush: 'post' })

  const tamanho = computed(() => ({
    width: `${LARGURA_DA_FOLHA * escala.value}px`,
    height: `${ALTURA_DA_FOLHA * escala.value}px`
  }))
  return { escala, tamanho }
}
