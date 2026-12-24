import { onBeforeUnmount, onMounted } from 'vue'
import { useBloqueioStore } from '@/stores/bloqueio'
import { destrava, estaEmLink } from './destrava'

/** O gesto que destrava morre aqui: não vira letra no chat nem aciona nada na área de trabalho. */
function engolir(evento: Event) {
  evento.preventDefault()
  evento.stopImmediatePropagation()
}

/** Tecla ainda segurada quando a tela some continuaria repetindo dentro do chat: engole até ela subir. */
function engolirRepeticoes() {
  const aoApertar = (evento: KeyboardEvent) => (evento.repeat ? engolir(evento) : parar())
  const parar = () => {
    window.removeEventListener('keydown', aoApertar, true)
    window.removeEventListener('keyup', parar, true)
  }
  window.addEventListener('keydown', aoApertar, true)
  window.addEventListener('keyup', parar, true)
}

/** Liga o teclado enquanto a tela de bloqueio existe e devolve o que fazer com o clique. */
export function useDestravar(): { aoClicar: (evento: MouseEvent) => void } {
  const bloqueio = useBloqueioStore()
  let segurada = false

  function aoApertar(evento: KeyboardEvent) {
    if (!destrava(evento)) return
    // O L do Ctrl+L, ainda segurado depois de soltar o Ctrl, não pode desfazer o bloqueio.
    if (evento.repeat) return engolir(evento)
    segurada = true
    engolir(evento)
    bloqueio.destravar()
  }
  const aoSoltar = () => { segurada = false }

  onMounted(() => {
    window.addEventListener('keydown', aoApertar, true)
    window.addEventListener('keyup', aoSoltar, true)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('keydown', aoApertar, true)
    window.removeEventListener('keyup', aoSoltar, true)
    if (segurada) engolirRepeticoes()
  })

  return {
    aoClicar(evento) {
      if (estaEmLink(evento.target)) return
      engolir(evento)
      bloqueio.destravar()
    }
  }
}
