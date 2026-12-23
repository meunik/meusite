import { velocidadeNaBorda } from './calculos'
import type { Orientacao, Ponto, Retangulo } from './calculos'

export function retanguloDe(elemento: Element): Retangulo {
  const { left, top, width, height } = elemento.getBoundingClientRect()
  return { x: left, y: top, largura: width, altura: height }
}

/** Onde o elemento está sem contar o `transform` em andamento. */
export function retanguloParado(elemento: Element): Retangulo {
  const visto = retanguloDe(elemento)
  const { m41, m42 } = new DOMMatrixReadOnly(getComputedStyle(elemento).transform)
  return { ...visto, x: visto.x - m41, y: visto.y - m42 }
}

function acharRolavel(elemento: HTMLElement, noX: boolean): HTMLElement | null {
  for (let atual: HTMLElement | null = elemento; atual && atual !== document.body; atual = atual.parentElement) {
    const estilo = getComputedStyle(atual)
    const rola = /auto|scroll/.test(noX ? estilo.overflowX : estilo.overflowY)
    if (rola && (noX ? atual.scrollWidth - atual.clientWidth : atual.scrollHeight - atual.clientHeight) > 1) return atual
  }
  return null
}

/** A rolagem em volta da lista: quanto andou desde o começo do arraste e como andar mais. */
export function acompanharRolagem(recipiente: HTMLElement, orientacao: Orientacao) {
  const noX = orientacao === 'horizontal'
  const alvo = acharRolavel(recipiente, noX)
  const inicial = { x: alvo?.scrollLeft ?? 0, y: alvo?.scrollTop ?? 0 }
  let sobra = 0

  function rolar(quanto: number) {
    // O navegador arredonda a rolagem: a fração fica para o próximo quadro.
    sobra += quanto
    const inteiro = Math.trunc(sobra)
    sobra -= inteiro
    if (inteiro) alvo?.scrollBy({ [noX ? 'left' : 'top']: inteiro, behavior: 'instant' })
  }

  return {
    existe: alvo !== null,
    andou: (): Ponto => ({ x: (alvo?.scrollLeft ?? 0) - inicial.x, y: (alvo?.scrollTop ?? 0) - inicial.y }),
    rolarNaBorda(ponto: Ponto, milissegundos: number) {
      if (!alvo) return
      const area = retanguloDe(alvo)
      const velocidade = noX
        ? velocidadeNaBorda(ponto.x, area.x, area.x + area.largura)
        : velocidadeNaBorda(ponto.y, area.y, area.y + area.altura)
      if (velocidade) rolar(velocidade * milissegundos)
      else sobra = 0
    },
    /** Só o bastante para o elemento aparecer inteiro, sem mexer na rolagem de fora. */
    mostrar(elemento: Element) {
      if (!alvo) return
      const area = retanguloDe(alvo)
      const item = retanguloParado(elemento)
      const [antes, depois] = noX
        ? [item.x - area.x, item.x + item.largura - area.x - area.largura]
        : [item.y - area.y, item.y + item.altura - area.y - area.altura]
      if (antes < 0) rolar(Math.floor(antes))
      else if (depois > 0) rolar(Math.ceil(depois))
    }
  }
}
