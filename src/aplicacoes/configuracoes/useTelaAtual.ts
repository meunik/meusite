import { computed } from 'vue'
import { usePele } from '@/composables/usePele'
import { usePreferenciasStore } from '@/stores/preferencias'

/** A tela como está agora: cada prévia muda só o que a página dela escolhe. */
export function useTelaAtual() {
  const preferencias = usePreferenciasStore()
  const pele = usePele()
  return computed(() => ({ tema: preferencias.tema, fundo: preferencias.fundo, papel: preferencias.papel, pele: pele.value }))
}
