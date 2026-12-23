import { useBloqueioStore } from '@/stores/bloqueio'
import { useConversaStore } from '@/stores/conversa'
import { useJanelasStore } from '@/stores/janelas'
import { usePreferenciasStore } from '@/stores/preferencias'

declare global {
  interface Window { __desktop?: Record<string, unknown> }
}

/** `?teste=1`, só em desenvolvimento: o `--avaliar` da ferramenta de captura lê as stores por aqui. */
export function expor(): void {
  window.__desktop = {
    janelas: useJanelasStore(),
    preferencias: usePreferenciasStore(),
    bloqueio: useBloqueioStore(),
    conversa: useConversaStore()
  }
}
