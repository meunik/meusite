import { onBeforeUnmount, onMounted } from 'vue'
import { useBloqueioStore } from '@/stores/bloqueio'
import { useJanelasStore } from '@/stores/janelas'

const IMPRESSAO = 'impressao'

type Tecla = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>

/** `Ctrl` ou, no Mac, `Cmd` com uma letra, sem mais nenhum modificador. */
export const ehAtalho = (evento: Tecla, letra: string): boolean =>
  (evento.ctrlKey || evento.metaKey) && !evento.altKey && !evento.shiftKey && evento.key.toLowerCase() === letra

/** Trava a tela e, ao entrar de novo, devolve o foco à janela que estava na frente. */
function bloquear(): void {
  const bloqueio = useBloqueioStore()
  if (bloqueio.estado !== 'livre') return
  bloqueio.bloquear()
  bloqueio.aoDestravar(() => {
    const janelas = useJanelasStore()
    if (janelas.ativa) janelas.focar(janelas.ativa.id)
  })
}

/** Com a impressão já na frente, o Ctrl+P é o do navegador, que imprime a folha. Devolve se o atalho foi atendido. */
function abrirImpressao(): boolean {
  const janelas = useJanelasStore()
  if (useBloqueioStore().estado !== 'livre') return true
  if (janelas.ativa?.app === IMPRESSAO) return false
  janelas.abrir(IMPRESSAO)
  return true
}

/** Atalhos que valem na página toda. Com o foco dentro de um site embutido, a tecla é dele e não chega aqui. */
export function useAtalhos(): void {
  function aoTeclar(evento: KeyboardEvent) {
    if (ehAtalho(evento, 'l')) {
      evento.preventDefault()
      if (!evento.repeat) bloquear()
    } else if (ehAtalho(evento, 'p') && abrirImpressao()) evento.preventDefault()
  }
  onMounted(() => window.addEventListener('keydown', aoTeclar))
  onBeforeUnmount(() => window.removeEventListener('keydown', aoTeclar))
}
