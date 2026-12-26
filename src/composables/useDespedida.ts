import { onBeforeUnmount } from 'vue'
import type { Ref } from 'vue'
import { useAmbiente } from './useAmbiente'

const QUASE_INVISIVEL = 0.05
/** As animações de CSS que correm dentro do elemento, sem a de entrada dele. */
const animacoesDe = (elemento: HTMLElement) =>
  elemento.getAnimations({ subtree: true }).filter(({ effect }) => effect instanceof KeyframeEffect && effect.target !== elemento)

/**
 * Some aos poucos em vez de sumir de uma vez: ao desmontar, deixa no lugar uma cópia que se apaga sozinha por cima do
 * conteúdo que acabou de chegar. Assim quem usa o componente segue com um `v-if` comum.
 */
export function useDespedida(elemento: Ref<HTMLElement | null>, token: string): void {
  const { duracao } = useAmbiente()

  onBeforeUnmount(() => {
    const original = elemento.value
    const pai = original?.offsetParent
    const tempo = duracao(token)
    if (!original || !pai || !tempo) return
    const { opacity } = getComputedStyle(original)
    if (Number(opacity) < QUASE_INVISIVEL) return

    const copia = original.cloneNode(true) as HTMLElement
    copia.removeAttribute('role')
    copia.setAttribute('aria-hidden', 'true')
    Object.assign(copia.style, {
      position: 'absolute', inset: 'auto', margin: '0', zIndex: '1', animation: 'none', pointerEvents: 'none',
      left: `${original.offsetLeft}px`, top: `${original.offsetTop}px`, width: `${original.offsetWidth}px`, height: `${original.offsetHeight}px`
    })
    pai.append(copia)
    // A cópia continua do mesmo ponto do laço, sem pular para o começo.
    const antigas = animacoesDe(original)
    animacoesDe(copia).forEach((nova, indice) => { nova.currentTime = antigas[indice]?.currentTime ?? 0 })
    const tirar = () => copia.remove()
    copia.animate([{ opacity }, { opacity: 0 }], { duration: tempo, easing: 'ease-in-out', fill: 'forwards' }).finished.then(tirar, tirar)
  })
}
