import { onMounted, onScopeDispose, ref, watch } from 'vue'
import type { Ref } from 'vue'
import { useAmbiente } from '@/composables/useAmbiente'
import { distanciaEntreCentros } from '@/sistema/geometria'
import { useJanelasStore } from '@/stores/janelas'
import type { Geometria, Janela } from '@/tipos/sistema'

/** Depois da duração da saída, quanto esperar pelo `transitionend` antes de tirar a janela assim mesmo. */
const FOLGA = 100

function retangulo(elemento: Element): Geometria {
  const { left, top, width, height } = elemento.getBoundingClientRect()
  return { x: left, y: top, largura: width, altura: height }
}

/** Sem o item na barra (ou com ele escondido), o destino é o meio do pé da tela. */
function destinoNaBarra(app: string): Geometria {
  const item = document.querySelector(`[data-barra-app="${app}"]`)
  if (item?.getClientRects().length) return retangulo(item)
  return { x: window.innerWidth / 2, y: window.innerHeight, largura: 0, altura: 0 }
}

/**
 * Leva a janela de uma fase a outra; quem anima é a transição de `janela.css`, guiada pelos atributos.
 * `ida`: distância até o item da barra. `jaMinimizou`: a volta de lá tem outra duração que a da abertura.
 */
export function useAnimacaoDaJanela(janela: () => Janela, elemento: Readonly<Ref<HTMLElement | null>>) {
  const store = useJanelasStore()
  const { duracao, movimento } = useAmbiente()
  const ida = ref({ x: 0, y: 0 })
  const jaMinimizou = ref(false)
  let relogio: ReturnType<typeof setTimeout> | undefined

  const concluir = () => store.concluirFase(janela().id)

  /** A partir da medida final, não da que está na tela: no meio de uma animação ela ainda está mudando. */
  function medirIda() {
    const camada = elemento.value?.parentElement
    if (!camada || movimento.value !== 'normal') return { x: 0, y: 0 }
    const area = retangulo(camada)
    const aqui = store.naTela(janela())
    const final = store.ehMaximizada(janela()) ? area : { ...aqui, x: area.x + aqui.x, y: area.y + aqui.y }
    return distanciaEntreCentros(final, destinoNaBarra(janela().app))
  }

  /** O item pode ter mudado de lugar enquanto a janela estava escondida: ela volta de onde ele está agora. */
  function partirDoItem() {
    const el = elemento.value
    if (!el || getComputedStyle(el).visibility !== 'hidden') return
    ida.value = medirIda()
    el.style.transition = 'none'
    el.style.setProperty('--ida-x', `${ida.value.x}px`)
    el.style.setProperty('--ida-y', `${ida.value.y}px`)
    void el.offsetWidth
    el.style.transition = ''
  }

  watch(() => janela().minimizada, (minimizada) => {
    if (!minimizada) return partirDoItem()
    ida.value = medirIda()
    jaMinimizou.value = true
  })

  watch(() => janela().fase, (fase) => {
    clearTimeout(relogio)
    if (fase !== 'fechando') return
    ida.value = medirIda()
    const espera = duracao('--duracao-fechar')
    if (espera) relogio = setTimeout(concluir, espera + FOLGA)
    else concluir()
  })

  function aoTerminarTransicao(evento: TransitionEvent) {
    if (evento.target !== elemento.value || evento.propertyName !== 'opacity') return
    if (janela().fase === 'fechando') concluir()
  }

  // Dois quadros: o primeiro desenha a janela no ponto de partida, o segundo solta a transição.
  onMounted(() => {
    ida.value = medirIda()
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (janela().fase === 'abrindo') concluir()
    }))
  })
  onScopeDispose(() => clearTimeout(relogio))

  return { ida, jaMinimizou, movimento, aoTerminarTransicao }
}
