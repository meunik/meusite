import { computed, ref, shallowRef, watch } from 'vue'
import { defineStore } from 'pinia'
import { EM_REPOUSO } from '@/componentes/celular/cartoes'
import type { Cena } from '@/componentes/celular/cartoes'
import { useAmbiente } from '@/composables/useAmbiente'
import { useJanelasStore } from './janelas'

/** Trocas seguidas dentro deste tempo andam pela mesma fila, em vez de ir e voltar entre os dois últimos. */
const MESMA_FILA = 4000

/**
 * Os aplicativos abertos em cartões, nas peles de celular. Os cartões são as próprias janelas, menores: `useCartao.ts`
 * lê daqui onde cada uma fica. `dedo`: alguém arrasta a barrinha. `saindo`: a escolhida cresce e as outras somem.
 */
export const useAbertosStore = defineStore('abertos', () => {
  const janelas = useJanelasStore()
  const { duracao } = useAmbiente()
  const fase = ref<'fora' | 'dedo' | 'aberta' | 'saindo'>('fora')
  /** Do mais recente para o mais antigo. */
  const fila = ref<string[]>([])
  const cena = shallowRef<Cena>(EM_REPOUSO)
  const escolhida = ref<string | null>(null)
  /** Com o dedo na tela, nada tem transição. */
  const naMao = ref(false)
  /** O cartão que o dedo leva para cima. */
  const erguido = shallowRef<{ id: string; dy: number } | null>(null)
  const jogados = ref(new Set<string>())
  /** Muda quando alguém pede a primeira tela já estando na tela inicial. */
  const pedidoDeInicio = ref(0)
  let trocouEm = 0
  let saida: ReturnType<typeof setTimeout> | undefined

  const emUso = computed(() => fase.value === 'dedo' || fase.value === 'aberta')
  const aberta = computed(() => fase.value === 'aberta')
  const existe = (id: string) => janelas.emCena.some((janela) => janela.id === id)

  function comecar(): void {
    clearTimeout(saida)
    jogados.value = new Set()
    const abertas = janelas.emCena.map(({ id }) => id).reverse()
    const mesmaFila = Date.now() - trocouEm < MESMA_FILA && fila.value.length === abertas.length && fila.value.every(existe)
    if (!mesmaFila) fila.value = abertas
    const atual = janelas.ativa ? fila.value.indexOf(janelas.ativa.id) : 0
    fase.value = 'dedo'
    naMao.value = true
    cena.value = { ...EM_REPOUSO, posicao: Math.max(0, atual), parte: 0, daCasa: !janelas.ativa }
  }

  function mover(mudanca: Partial<Cena>): void {
    cena.value = { ...cena.value, ...mudanca }
  }

  function abrir(): void {
    if (fase.value !== 'dedo') comecar()
    fase.value = 'aberta'
    naMao.value = false
    cena.value = { ...EM_REPOUSO, posicao: cena.value.posicao }
  }

  /** `id`: o aplicativo que cresce de volta; nulo vai para a tela inicial. */
  function sair(id: string | null): void {
    if (!emUso.value) return
    const doDedo = fase.value === 'dedo'
    // Direto da barrinha, o aplicativo voa sozinho para o ícone; dos cartões, somem todos.
    escolhida.value = id ?? (doDedo ? janelas.ativa?.id ?? null : null)
    fase.value = 'saindo'
    naMao.value = false
    erguido.value = null
    if (id) {
      // Só a barrinha percorre a fila; quem foi escolhido nos cartões passa a ser o mais recente.
      if (!doDedo) trocouEm = 0
      else if (id !== janelas.ativa?.id) trocouEm = Date.now()
      janelas.focar(id)
    } else janelas.irParaInicio()
    saida = setTimeout(() => { fase.value = 'fora' }, duracao('--duracao-abrir'))
  }

  function fechar(id: string): void {
    jogados.value.add(id)
    erguido.value = null
    janelas.fechar(id)
  }

  /** Dos de trás para o da frente, para nenhum ganhar o foco no caminho. */
  function fecharTodos(): void {
    ;[...fila.value].reverse().forEach(fechar)
  }

  function irParaPrimeiraTela(): void {
    pedidoDeInicio.value++
  }

  // Fechou um cartão, por aqui ou pelo chat: a fila se junta. Sem nenhum, volta à tela inicial.
  watch(() => janelas.emCena.length, () => {
    if (fase.value !== 'aberta') return
    fila.value = fila.value.filter(existe)
    mover({ posicao: Math.min(cena.value.posicao, Math.max(0, fila.value.length - 1)) })
    if (!fila.value.length) sair(null)
  })

  return {
    fase, fila, cena, escolhida, naMao, erguido, jogados, pedidoDeInicio, emUso, aberta,
    comecar, mover, abrir, sair, fechar, fecharTodos, irParaPrimeiraTela
  }
})
