import type { Jogo } from './jogo'

/** Meia largura do desenho, e a folga entre a borda da tela e o personagem quando a cena se abre. */
const MEIO = 18
const FOLGA = 8
const CAMERA_MAXIMA = 40
/** O desenho do chão se repete a cada tanto. */
const REPETE = 18
const PASSOS_POR_QUADRADINHO = 1 / 8

const deslocar = (x: number, y = 0) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`

/** O `personagem.svg` nas mãos do jogo: lê onde o laço parou e passa a mover cada parte. */
export function criarCena(cena: HTMLElement) {
  const svg = cena.querySelector<SVGSVGElement>('.pb')!
  const parte = (classe: string) => svg.querySelector<SVGGraphicsElement>(`.pb-${classe}`)!
  const [pulo, corre, ar, a, b, corpo, chao, molde] = ['pulo', 'corre', 'ar', 'a', 'b', 'corpo', 'chao', 'bug'].map(parte) as [
    SVGGraphicsElement, SVGGraphicsElement, SVGGraphicsElement, SVGGraphicsElement, SVGGraphicsElement, SVGGraphicsElement, SVGGraphicsElement, SVGGraphicsElement
  ]
  const bugs = [molde]
  let borda = MEIO * 2

  const transformacao = (elemento: Element) => new DOMMatrixReadOnly(getComputedStyle(elemento).transform)

  /** A câmera recua até deixar o personagem perto da borda esquerda, com espaço para ver o que vem. */
  function medir(): void {
    const quadradinho = svg.getBoundingClientRect().width / (MEIO * 2)
    const metade = cena.clientWidth / quadradinho / 2
    const camera = Math.round(Math.min(CAMERA_MAXIMA, Math.max(0, metade - MEIO - FOLGA)))
    cena.style.setProperty('--ab-camera', String(camera))
    borda = metade + MEIO + camera
  }

  return {
    borda: () => borda,
    medir,
    /** Congela o laço de CSS e diz onde cada um estava. */
    assumir(): { altura: number; bug: number } {
      const achado = { altura: -transformacao(pulo).m42, bug: transformacao(molde).m41 }
      medir()
      svg.classList.add('pb-jogo')
      return achado
    },
    desenhar(jogo: Jogo): void {
      const noAr = jogo.altura > 0
      const troca = Math.floor(jogo.distancia * PASSOS_POR_QUADRADINHO) % 2 === 1
      pulo.style.transform = deslocar(0, -jogo.altura)
      corre.style.opacity = noAr ? '0' : '1'
      ar.style.opacity = noAr ? '1' : '0'
      a.style.opacity = troca ? '0' : '1'
      b.style.opacity = troca ? '1' : '0'
      corpo.style.transform = deslocar(0, !noAr && troca ? 1 : 0)
      chao.style.transform = deslocar(-(jogo.distancia % REPETE))
      while (bugs.length < jogo.bugs.length) {
        const novo = molde.cloneNode(true) as SVGGraphicsElement
        molde.after(novo)
        bugs.push(novo)
      }
      bugs.forEach((elemento, indice) => {
        const bug = jogo.bugs[indice]
        elemento.style.opacity = bug ? '1' : '0'
        if (bug) elemento.style.transform = deslocar(bug.x)
      })
    }
  }
}
