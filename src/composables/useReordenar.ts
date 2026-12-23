import { readonly, ref, watch } from 'vue'
import type { CSSProperties, Ref } from 'vue'
import { calcularDeslocamentos, calcularDestino, calcularVizinho, conter, distanciaAte } from '@/componentes/gestos/calculos'
import type { Orientacao, Ponto, Retangulo } from '@/componentes/gestos/calculos'
import { acompanharRolagem, retanguloDe, retanguloParado } from '@/componentes/gestos/rolagem'
import { useDeslocamentos } from '@/componentes/gestos/useDeslocamentos'
import { mover } from '@/utilitarios/ordem'
import { usePonteiro } from './usePonteiro'

const LIMIAR = 5
const ESPERA_NO_TOQUE = 280
/** Solto a mais que isto da lista, o item volta. */
const LONGE = 120
const DE_DIGITAR = 'input, textarea, select, [contenteditable]'
const LADOS = 'Shift+ArrowLeft Shift+ArrowRight'
const ALTURAS = 'Shift+ArrowUp Shift+ArrowDown'
const ATALHOS: Record<Orientacao, string> = { horizontal: LADOS, vertical: ALTURAS, grade: `${LADOS} ${ALTURAS}` }

interface Arraste {
  chaves: string[]
  origem: number
  destino: number
  vagas: Retangulo[]
  recipiente: HTMLElement
  rolagem: ReturnType<typeof acompanharRolagem>
  inicio: Ponto
  ponteiro: Ponto
  quadro: number
}

/** Segurar e arrastar para mudar a ordem, com ponteiro e teclado. O DOM só muda ao soltar. */
export function useReordenar(opcoes: {
  chaves: () => string[]
  orientacao: () => Orientacao
  recipiente: Ref<HTMLElement | null>
  rotulo: (chave: string) => string
  aoReordenar: (chaves: string[]) => void
  desativada?: () => boolean
}): {
  arrastando: Readonly<Ref<string | null>>
  atributos: (chave: string) => Record<string, unknown>
  estilo: (chave: string) => CSSProperties
  anuncio: Readonly<Ref<string>>
} {
  const arrastando = ref<string | null>(null)
  const anuncio = ref('')
  const ponteiro = usePonteiro({
    limiar: LIMIAR, esperaNoToque: ESPERA_NO_TOQUE, aoIniciar: comecar, aoTerminar: soltar,
    aoMover({ evento }) {
      if (!arraste) return
      arraste.ponteiro = { x: evento.clientX, y: evento.clientY }
      desenhar(arraste)
    }
  })
  // Depois do ponteiro: ao desmontar, ele cancela o arraste e só então a acomodação é interrompida.
  const { deslocamentos, erguer, assentar, estilo } = useDeslocamentos(elementos)
  let arraste: Arraste | null = null

  /** Na ordem de `chaves`; o que ainda não foi desenhado fica de fora. */
  function elementos(): Map<string, HTMLElement> {
    const achados = new Map<string, HTMLElement>()
    for (const el of opcoes.recipiente.value?.querySelectorAll<HTMLElement>('[data-chave]') ?? []) {
      const chave = el.dataset.chave ?? ''
      if (!achados.has(chave)) achados.set(chave, el)
    }
    return new Map(opcoes.chaves().filter((chave) => achados.has(chave)).map((chave) => [chave, achados.get(chave)!]))
  }

  function comecar(evento: PointerEvent) {
    const recipiente = opcoes.recipiente.value
    const itens = [...elementos()]
    const origem = itens.findIndex(([, el]) => el.contains(evento.target as Node))
    if (!recipiente || origem < 0 || itens.length !== opcoes.chaves().length) return false
    const inicio = { x: evento.clientX, y: evento.clientY }
    arraste = {
      chaves: itens.map(([chave]) => chave), vagas: itens.map(([, el]) => retanguloParado(el)), origem, destino: origem,
      recipiente, rolagem: acompanharRolagem(recipiente, opcoes.orientacao()), inicio, ponteiro: inicio, quadro: 0
    }
    arrastando.value = arraste.chaves[origem]
    erguer(arrastando.value)
    desenhar(arraste)
    if (arraste.rolagem.existe) rolarSozinho(arraste, performance.now())
  }

  function desenhar(a: Arraste) {
    const orientacao = opcoes.orientacao()
    const rolado = a.rolagem.andou()
    const vaga = a.vagas[a.origem]
    const livre = { ...vaga, x: vaga.x + a.ponteiro.x - a.inicio.x + rolado.x, y: vaga.y + a.ponteiro.y - a.inicio.y + rolado.y }
    const item = conter(livre, a.vagas, a.origem, orientacao, a.rolagem.existe)
    a.destino = estaLonge(a) ? a.origem : calcularDestino(a.vagas, a.origem, item, orientacao)
    const novos = calcularDeslocamentos(a.vagas, a.origem, a.destino, orientacao)
    novos[a.origem] = { x: item.x - vaga.x, y: item.y - vaga.y }
    deslocamentos.value = new Map(a.chaves.map((chave, i) => [chave, novos[i]]))
  }

  const estaLonge = (a: Arraste) => distanciaAte(a.ponteiro, retanguloDe(a.recipiente)) > LONGE

  /** Um passo por quadro enquanto dura o arraste; também alcança a rolagem feita pela roda do mouse. */
  function rolarSozinho(a: Arraste, antes: number) {
    const { x, y } = a.rolagem.andou()
    a.quadro = requestAnimationFrame((agora) => {
      if (arraste !== a) return
      if (!estaLonge(a)) a.rolagem.rolarNaBorda(a.ponteiro, Math.min(agora - antes, 50))
      const rolado = a.rolagem.andou()
      if (rolado.x !== x || rolado.y !== y) desenhar(a)
      rolarSozinho(a, agora)
    })
  }

  function soltar(cancelado: boolean) {
    if (!arraste) return
    const { chaves, origem, destino, quadro } = arraste
    cancelAnimationFrame(quadro)
    arraste = null
    arrastando.value = null
    trocar(chaves, origem, cancelado ? origem : destino)
  }

  function trocar(chaves: string[], origem: number, destino: number, aoTrocar?: () => void) {
    const chave = chaves[origem]
    const mudou = destino !== origem
    const foco = document.activeElement
    const tinhaFoco = foco instanceof HTMLElement && !!opcoes.recipiente.value?.contains(foco)
    void assentar(chave, () => { if (mudou) opcoes.aoReordenar(mover(chaves, origem, destino)) }, () => {
      // Mover o nó no DOM tira o foco dele.
      if (tinhaFoco && foco.isConnected && document.activeElement !== foco) foco.focus({ preventScroll: true })
      if (mudou) anunciar(chave)
      aoTrocar?.()
    })
  }

  function anunciar(chave: string) {
    const chaves = opcoes.chaves()
    anuncio.value = `${opcoes.rotulo(chave)}, posição ${chaves.indexOf(chave) + 1} de ${chaves.length}`
  }

  function aoTeclar(evento: KeyboardEvent, chave: string) {
    const { key, shiftKey, ctrlKey, altKey, metaKey, target } = evento
    const orientacao = opcoes.orientacao()
    if (!shiftKey || ctrlKey || altKey || metaKey || !ATALHOS[orientacao].includes(`Shift+${key}`)) return
    if (arraste || (target as Element).closest(DE_DIGITAR)) return
    evento.preventDefault()
    evento.stopPropagation()
    const itens = elementos()
    const chaves = [...itens.keys()]
    const origem = chaves.indexOf(chave)
    const destino = calcularVizinho([...itens.values()].map(retanguloParado), origem, key, orientacao)
    if (destino === origem) return anunciar(chave)
    trocar(chaves, origem, destino, () => {
      const [recipiente, el] = [opcoes.recipiente.value, elementos().get(chave)]
      if (recipiente && el) acompanharRolagem(recipiente, orientacao).mostrar(el)
    })
  }

  function aoApertar(evento: PointerEvent) {
    const excecao = (evento.target as Element).closest(`[data-sem-arraste], ${DE_DIGITAR}`)
    if (!excecao || !(evento.currentTarget as Element).contains(excecao)) ponteiro.iniciar(evento)
  }

  function atributos(chave: string): Record<string, unknown> {
    if (opcoes.desativada?.()) return { 'data-chave': chave }
    return {
      'data-chave': chave,
      'aria-keyshortcuts': ATALHOS[opcoes.orientacao()],
      onPointerdown: aoApertar,
      // Precisa existir antes do toque: ouvinte posto no meio dele não segura mais a rolagem.
      onTouchmove: (evento: TouchEvent) => { if (ponteiro.ativo.value && evento.cancelable) evento.preventDefault() },
      // Link e imagem têm um arraste do próprio navegador, que tomaria o gesto.
      onDragstart: (evento: DragEvent) => evento.preventDefault(),
      // Na captura, para a navegação por setas de dentro do item não ver o Shift + seta.
      onKeydownCapture: (evento: KeyboardEvent) => aoTeclar(evento, chave)
    }
  }

  // Um item entrou ou saiu no meio do arraste: as medidas não valem mais.
  watch(() => opcoes.chaves().join('\n'), () => { if (arraste) ponteiro.cancelar() })

  return { arrastando: readonly(arrastando), atributos, estilo, anuncio: readonly(anuncio) }
}
