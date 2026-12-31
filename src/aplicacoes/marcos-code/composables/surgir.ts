const MS_POR_LETRA = 6
/** O texto nunca pisca nem faz esperar demais. */
const DURACAO_MINIMA = 240
const DURACAO_MAXIMA = 1300

interface Trecho { no: Text; texto: string; inicio: number }

export interface TextoSurgindo {
  pronto: Promise<void>
  terminar: () => void
}

/**
 * Faz o texto já desenhado aparecer aos poucos. O conteúdo não é remontado: some e volta letra por letra,
 * nos mesmos nós que o Vue criou, e termina igual ao que ele desenhou.
 */
export function surgir(fala: HTMLElement, aoAndar: () => void): TextoSurgindo {
  const trechos: Trecho[] = []
  let total = 0
  const andador = document.createTreeWalker(fala, NodeFilter.SHOW_TEXT)
  while (andador.nextNode()) {
    const no = andador.currentNode as Text
    trechos.push({ no, texto: no.data, inicio: total })
    total += no.data.length
  }
  const itens = [...fala.querySelectorAll<HTMLElement>('h3, p, li, dt, dd, figure')]
  itens.forEach((item) => { item.hidden = true })
  trechos.forEach(({ no }) => { no.data = '' })

  let proximo = 0
  function mostrar(ate: number): void {
    while (proximo < trechos.length && trechos[proximo].inicio <= ate) {
      const { no, texto, inicio } = trechos[proximo]
      const item = no.parentElement?.closest<HTMLElement>('[hidden]')
      if (item && fala.contains(item)) item.hidden = false
      const parte = texto.slice(0, ate - inicio)
      // meio emoji viraria um quadradinho
      no.data = parte.replace(/[\uD800-\uDBFF]$/, '')
      if (parte.length < texto.length) break
      proximo += 1
    }
    aoAndar()
  }

  let terminar = () => {}
  const pronto = new Promise<void>((resolver) => {
    const duracao = Math.min(Math.max(total * MS_POR_LETRA, DURACAO_MINIMA), DURACAO_MAXIMA)
    const comeco = performance.now()
    const relogio = setInterval(() => {
      const parte = (performance.now() - comeco) / duracao
      if (parte >= 1 || document.hidden) terminar()
      else mostrar(Math.floor(parte * total))
    }, 16)
    terminar = () => {
      clearInterval(relogio)
      itens.forEach((item) => { item.hidden = false })
      mostrar(total)
      resolver()
    }
  })
  return { pronto, terminar }
}
