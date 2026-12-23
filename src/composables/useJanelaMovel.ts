import { ref } from 'vue'
import type { Ref } from 'vue'
import { useAmbiente } from './useAmbiente'
import { usePonteiro } from './usePonteiro'
import { redimensionar } from '@/sistema/geometria'
import { useJanelasStore } from '@/stores/janelas'
import type { Direcao, Geometria, Janela } from '@/tipos/sistema'

export type MovimentoDaJanela = 'arrastar' | 'redimensionar'

const PASSO_DO_TECLADO = 16
const SETAS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]
}

/** Arrastar pela barra de título, puxar pelas alças e o teclado na barra de título. */
export function useJanelaMovel(janela: () => Janela): {
  movendo: Readonly<Ref<MovimentoDaJanela | null>>
  iniciarArraste: (evento: PointerEvent) => void
  iniciarRedimensionamento: (direcao: Direcao, evento: PointerEvent) => void
  aoTeclar: (evento: KeyboardEvent) => void
} {
  const store = useJanelasStore()
  const { ehCelular } = useAmbiente()
  const movendo = ref<MovimentoDaJanela | null>(null)
  let origem: Geometria = { x: 0, y: 0, largura: 0, altura: 0 }
  let estavaMaximizada = false
  let direcao: Direcao = 'se'

  function comecar(tipo: MovimentoDaJanela) {
    movendo.value = tipo
    origem = store.naTela(janela())
  }

  function terminar(cancelado: boolean) {
    movendo.value = null
    if (!cancelado) return
    store.definirGeometria(janela().id, origem)
    if (estavaMaximizada) store.maximizar(janela().id)
  }

  const arraste = usePonteiro({
    aoIniciar() {
      comecar('arrastar')
      estavaMaximizada = janela().maximizada
    },
    aoMover({ dx, dy, evento }) {
      let base = origem
      if (estavaMaximizada) {
        // Puxar uma maximizada a solta debaixo do ponteiro, na mesma fração da barra de título.
        if (janela().maximizada) store.restaurar(janela().id)
        base = { ...origem, x: soltaSobOPonteiro(evento.clientX - dx), y: 0 }
      }
      store.definirGeometria(janela().id, { ...base, x: base.x + dx, y: base.y + dy })
    },
    aoTerminar: terminar
  })

  let inicioNaArea = 0
  function soltaSobOPonteiro(xDoPonteiro: number) {
    const x = xDoPonteiro - inicioNaArea
    return Math.round(x - origem.largura * (x / Math.max(1, store.area.largura)))
  }

  const alca = usePonteiro({
    limiar: 0,
    aoIniciar() {
      comecar('redimensionar')
      estavaMaximizada = false
    },
    aoMover: ({ dx, dy }) => redimensionarPara(dx, dy),
    aoTerminar: terminar
  })

  function redimensionarPara(dx: number, dy: number) {
    const minimo = store.minimoDaJanela(janela())
    store.definirGeometria(janela().id, redimensionar(origem, direcao, dx, dy, store.area, minimo))
  }

  function iniciarArraste(evento: PointerEvent) {
    if (ehCelular.value) return
    inicioNaArea = (evento.currentTarget as Element).closest('main')?.getBoundingClientRect().left ?? 0
    arraste.iniciar(evento)
  }

  function iniciarRedimensionamento(nova: Direcao, evento: PointerEvent) {
    if (alca.ativo.value) return
    direcao = nova
    alca.iniciar(evento)
  }

  function aoTeclar(evento: KeyboardEvent) {
    if (evento.target !== evento.currentTarget || evento.ctrlKey || evento.altKey || evento.metaKey) return
    const seta = SETAS[evento.key]
    if (evento.key === 'Enter') store.alternarMaximizada(janela().id)
    else if (!seta) return
    evento.preventDefault()
    if (!seta || store.ehMaximizada(janela())) return
    const [dx, dy] = [seta[0] * PASSO_DO_TECLADO, seta[1] * PASSO_DO_TECLADO]
    origem = store.naTela(janela())
    if (evento.shiftKey) {
      direcao = 'se'
      redimensionarPara(dx, dy)
    } else store.definirGeometria(janela().id, { ...origem, x: origem.x + dx, y: origem.y + dy })
  }

  return { movendo, iniciarArraste, iniciarRedimensionamento, aoTeclar }
}
