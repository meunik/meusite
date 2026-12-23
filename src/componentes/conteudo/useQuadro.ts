import { onScopeDispose, ref, watch } from 'vue'
import { enderecoSeguro } from '@/utilitarios/endereco'

export type EstadoDoQuadro = 'carregando' | 'carregada' | 'demorando' | 'duvida' | 'invalido'

const ESPERA_MAXIMA = 12_000 // sem o load até aqui, avisa da demora

/** Textos do aviso que cobre a página; null quando ela está à vista. */
export function avisoDoQuadro(estado: EstadoDoQuadro, titulo: string): { titulo: string; texto: string } | null {
  if (estado === 'demorando') return { titulo: `${titulo} está demorando para responder.`, texto: 'A página ainda pode aparecer aqui. Se preferir, abra em outra aba.' }
  if (estado === 'duvida') return { titulo: `${titulo} pode não ter carregado.`, texto: 'O site pode não permitir ser aberto dentro de outra página, ou estar fora do ar. Se preferir, abra em outra aba.' }
  return null
}

/**
 * O navegador não conta à página se o site recusou o iframe. Medido no Chrome em 22/12/2026 com um servidor de prova:
 * aceito e recusado dão o mesmo `load`, o mesmo erro ao ler a janela de dentro e os mesmos tempos zerados.
 * Por isso não há lista de sites: todo endereço é tentado, e quem passar a permitir aparece sem mexer aqui.
 * O único sinal é um pedido simples ao mesmo endereço, que falha com o site fora do ar ou com
 * `Cross-Origin-Resource-Policy: same-origin`. É sinal, não certeza: o aviso diz "pode" e deixa mostrar a página.
 * Recusa que o pedido não pega cai no recado do rodapé, sempre à vista.
 */
export function useQuadro(endereco: () => string) {
  const estado = ref<EstadoDoQuadro>('carregando')
  const tentativa = ref(0) // chave do iframe: cada uma recria a página e descarta a resposta da anterior
  let aguardando = false
  let espera: ReturnType<typeof setTimeout> | undefined

  function parar() {
    clearTimeout(espera)
    aguardando = false
  }

  function carregar() {
    parar()
    tentativa.value++
    aguardando = true
    estado.value = 'carregando'
    espera = setTimeout(() => { estado.value = 'demorando' }, ESPERA_MAXIMA)
  }

  function iniciar() {
    parar()
    if (enderecoSeguro(endereco(), ['https:'])) carregar()
    else estado.value = 'invalido'
  }

  /** A página só se descobre depois da conferência; o relógio continua valendo até lá. */
  async function aoCarregar() {
    if (!aguardando) return
    aguardando = false
    const esta = tentativa.value
    const respondeu = await fetch(endereco(), { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer' }).then(() => true, () => false)
    if (esta !== tentativa.value) return
    clearTimeout(espera)
    estado.value = respondeu ? 'carregada' : 'duvida'
  }

  watch(endereco, iniciar, { immediate: true })
  onScopeDispose(parar) // aqui não se mexe em `tentativa`: ela seria rastreada pelo componente de fora, que está se redesenhando

  return { estado, tentativa, carregar, aoCarregar, mostrar: () => { estado.value = 'carregada' } }
}
