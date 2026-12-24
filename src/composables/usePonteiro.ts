import { getCurrentScope, onScopeDispose, readonly, ref } from 'vue'
import type { Ref } from 'vue'
import { criarVelocimetro } from '@/componentes/gestos/velocidade'
import type { Velocidade } from '@/componentes/gestos/velocidade'

/** Enquanto espera o toque virar arraste, andar mais que isto é rolagem. */
const TOLERANCIA_NO_TOQUE = 8
/** O clique que sobra de um arraste chega logo depois de soltar; passado isto, clique é clique. */
const PRAZO_DO_CLIQUE = 60

interface OpcoesDoPonteiro {
  /** Distância em px para virar arraste. Padrão 5; 0 começa já no apertar. */
  limiar?: number
  /** Milissegundos com o dedo parado para virar arraste. Sem isto o toque segue o `limiar`. */
  esperaNoToque?: number
  /** Recebe o evento de apertar e quanto já andou. Devolver `false` desiste do gesto. */
  aoIniciar?(evento: PointerEvent, distancia: { dx: number; dy: number }): boolean | void
  /** Distância desde o ponto em que apertou. */
  aoMover(distancia: { dx: number; dy: number; evento: PointerEvent }): void
  /** Só é chamada se o arraste chegou a começar. */
  aoTerminar?(cancelado: boolean, velocidade: Velocidade): void
}

interface Gesto {
  inicio: PointerEvent
  alvo: Element | null
  /** Passou do limiar: o clique que vier ao soltar será engolido. */
  andou: boolean
  espera?: ReturnType<typeof setTimeout>
}

/** Base de todo arraste da página: reordenar, redimensionar painel e mover janela. */
export function usePonteiro(opcoes: OpcoesDoPonteiro): {
  iniciar: (evento: PointerEvent) => void
  /** Desiste do arraste em andamento, como o Esc. */
  cancelar: () => void
  ativo: Readonly<Ref<boolean>>
} {
  const limiar = opcoes.limiar ?? 5
  const ativo = ref(false)
  const velocimetro = criarVelocimetro()
  let gesto: Gesto | null = null
  let desarmarClique = () => {}

  const ouvintes: [string, (evento: Event) => void][] = [
    ['pointermove', (evento) => aoMoverPonteiro(evento as PointerEvent)],
    ['pointerup', (evento) => aoSoltar(evento as PointerEvent)],
    ['pointercancel', (evento) => { if (ehDoGesto(evento as PointerEvent)) encerrar(true, false) }],
    ['keydown', (evento) => aoTeclar(evento as KeyboardEvent)],
    // O toque longo abre o menu do navegador, que tomaria o gesto.
    ['contextmenu', (evento) => { if (ativo.value) evento.preventDefault() }]
  ]
  const ehDoGesto = (evento: PointerEvent) => evento.pointerId === gesto?.inicio.pointerId

  function iniciar(evento: PointerEvent) {
    if (gesto || evento.button !== 0 || !evento.isPrimary) return
    desarmarClique()
    velocimetro.zerar()
    gesto = { inicio: evento, alvo: evento.currentTarget as Element | null, andou: false }
    for (const [tipo, ouvinte] of ouvintes) window.addEventListener(tipo, ouvinte, true)
    if (evento.pointerType === 'touch' && opcoes.esperaNoToque) gesto.espera = setTimeout(() => ativar(0, 0), opcoes.esperaNoToque)
    else if (limiar === 0) ativar(0, 0)
  }

  function ativar(dx: number, dy: number) {
    if (!gesto) return
    gesto.espera = undefined
    if (opcoes.aoIniciar?.(gesto.inicio, { dx, dy }) === false) return largar()
    ativo.value = true
    document.documentElement.dataset.arrastando = ''
    try {
      gesto.alvo?.setPointerCapture(gesto.inicio.pointerId)
    } catch { /* o ponteiro já saiu: os ouvintes da janela bastam */ }
  }

  function aoMoverPonteiro(evento: PointerEvent) {
    if (!gesto || !ehDoGesto(evento)) return
    // O botão foi solto onde a página não viu (fora da tela, numa caixa do sistema).
    if (evento.pointerType === 'mouse' && evento.buttons === 0) return encerrar(true, false)
    acompanhar(gesto, evento)
  }

  function acompanhar(gesto: Gesto, evento: PointerEvent) {
    const dx = evento.clientX - gesto.inicio.clientX
    const dy = evento.clientY - gesto.inicio.clientY
    const distancia = Math.hypot(dx, dy)
    if (gesto.espera !== undefined) {
      if (distancia > TOLERANCIA_NO_TOQUE) largar()
      return
    }
    if (distancia > 0 && distancia >= limiar) gesto.andou = true
    velocimetro.anotar(dx, dy, evento.timeStamp)
    if (!ativo.value && gesto.andou) ativar(dx, dy)
    if (ativo.value) opcoes.aoMover({ dx, dy, evento })
  }

  function aoSoltar(evento: PointerEvent) {
    if (!ehDoGesto(evento)) return
    if (gesto && ativo.value) acompanhar(gesto, evento)
    encerrar(false, false)
  }

  function aoTeclar(evento: KeyboardEvent) {
    if (evento.key !== 'Escape' || !ativo.value) return
    evento.preventDefault()
    evento.stopPropagation()
    encerrar(true, true)
  }

  /** Tira os ouvintes e esquece o gesto. */
  function largar() {
    clearTimeout(gesto?.espera)
    for (const [tipo, ouvinte] of ouvintes) window.removeEventListener(tipo, ouvinte, true)
    gesto = null
  }

  function encerrar(cancelado: boolean, apertado: boolean) {
    if (!gesto) return
    const { alvo, inicio, andou } = gesto
    largar()
    if (!ativo.value) return
    ativo.value = false
    delete document.documentElement.dataset.arrastando
    if (alvo?.hasPointerCapture?.(inicio.pointerId)) alvo.releasePointerCapture(inicio.pointerId)
    if (andou) desarmarClique = engolirClique(apertado)
    opcoes.aoTerminar?.(cancelado, velocimetro.ler())
  }

  const cancelar = () => encerrar(true, true)
  if (getCurrentScope()) {
    onScopeDispose(() => {
      cancelar()
      desarmarClique()
    })
  }
  return { iniciar, cancelar, ativo: readonly(ativo) }
}

/** Soltar não clica. `apertado`: o arraste acabou (Esc), mas o botão continua embaixo. */
function engolirClique(apertado: boolean): () => void {
  let prazo: ReturnType<typeof setTimeout> | undefined
  const contar = () => { prazo = setTimeout(desarmar, PRAZO_DO_CLIQUE) }
  const engolir = (evento: Event) => {
    evento.preventDefault()
    evento.stopImmediatePropagation()
    desarmar()
  }
  function desarmar() {
    clearTimeout(prazo)
    window.removeEventListener('click', engolir, true)
    window.removeEventListener('pointerdown', desarmar, true)
    window.removeEventListener('pointerup', contar, true)
    window.removeEventListener('pointercancel', contar, true)
  }
  window.addEventListener('click', engolir, true)
  window.addEventListener('pointerdown', desarmar, true)
  if (apertado) {
    window.addEventListener('pointerup', contar, true)
    window.addEventListener('pointercancel', contar, true)
  } else contar()
  return desarmar
}
