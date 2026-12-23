import { computed, ref } from 'vue'
import type { Comando } from '@/tipos/cerebro'

/** O que se digita no campo do chat: lista de comandos com `/` e as mensagens já enviadas com a seta. */
export function useCampo(opcoes: { comandos: Comando[]; enviadas: () => string[]; enviar: (texto: string) => void }) {
  const texto = ref('')
  const listando = ref(false)
  const escolhido = ref(0)
  /** Índice em `enviadas`; null fora da navegação. */
  const posicao = ref<number | null>(null)

  const filtrados = computed(() => {
    const digitado = texto.value.toLowerCase()
    if (!listando.value || !/^\/\S*$/.test(digitado)) return []
    return opcoes.comandos.filter(({ comando }) => comando.startsWith(digitado))
  })

  function fecharLista(): void {
    listando.value = false
  }

  function aoDigitar(): void {
    posicao.value = null
    listando.value = true
    escolhido.value = 0
  }

  function enviar(mensagem = texto.value): void {
    if (!mensagem.trim()) return
    texto.value = ''
    posicao.value = null
    fecharLista()
    opcoes.enviar(mensagem)
  }

  function percorrerEnviadas(passo: 1 | -1): void {
    const enviadas = opcoes.enviadas()
    const alvo = (posicao.value ?? enviadas.length) + passo
    if (alvo < 0 || !enviadas.length) return
    posicao.value = alvo >= enviadas.length ? null : alvo
    texto.value = posicao.value === null ? '' : enviadas[posicao.value]
  }

  function marcar(indice: number): void {
    escolhido.value = (indice + filtrados.value.length) % filtrados.value.length
  }

  function completar(): void {
    texto.value = `${filtrados.value[escolhido.value].comando} `
    fecharLista()
  }

  const NA_LISTA: Record<string, () => void> = {
    ArrowDown: () => marcar(escolhido.value + 1),
    ArrowUp: () => marcar(escolhido.value - 1),
    Enter: () => enviar(filtrados.value[escolhido.value].comando),
    Tab: completar,
    Escape: fecharLista
  }

  function acaoDaTecla({ key, shiftKey }: KeyboardEvent): (() => void) | undefined {
    if (filtrados.value.length && Object.hasOwn(NA_LISTA, key) && !(key === 'Tab' && shiftKey)) return NA_LISTA[key]
    if (key === 'Enter') return () => enviar()
    if (key === 'ArrowUp' && (!texto.value || posicao.value !== null)) return () => percorrerEnviadas(-1)
    if (key === 'ArrowDown' && posicao.value !== null) return () => percorrerEnviadas(1)
    return undefined
  }

  function aoTeclar(evento: KeyboardEvent): void {
    const acao = evento.isComposing ? undefined : acaoDaTecla(evento)
    if (!acao) return
    evento.preventDefault()
    acao()
  }

  return { texto, filtrados, escolhido, aoDigitar, aoTeclar, enviar, fecharLista }
}
