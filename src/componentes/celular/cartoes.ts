import type { DefinicaoDeCelular } from '@/tipos/sistema'

type Forma = DefinicaoDeCelular['abertos']

/** O que o dedo já fez. `parte`: 0 com o aplicativo em tela cheia, 1 em cartão. */
export interface Cena {
  /** Que cartão está no meio; quebrado enquanto a fila anda. */
  posicao: number
  parte: number
  dx: number
  dy: number
  /** Saiu da tela inicial: em vez de encolher, os cartões sobem do pé da tela. */
  daCasa: boolean
}
export interface Tela { largura: number; altura: number }
export interface Lugar { x: number; y: number; escala: number; visivel: boolean }

export const EM_REPOUSO: Cena = { posicao: 0, parte: 1, dx: 0, dy: 0, daCasa: false }

const ESCALA: Record<Forma, number> = { 'lado-a-lado': 0.68, empilhados: 0.72 }
/** Parte da tela que o dedo sobe até o aplicativo virar cartão. */
const CAMINHO = 0.45
const VAO = 20
const SOBE = 0.6
/** Quanto de cada cartão empilhado aparece ao lado do seguinte, em telas. */
const FATIA = 0.27
/** Os mais longe que isto não são desenhados. */
const ALCANCE = 3

export const parteDoGesto = (dy: number, { altura }: Tela) => Math.min(1, Math.max(0, -dy / (altura * CAMINHO)))

/** Quanto a fila anda para trocar o cartão do meio. */
export const passoDaFila = (forma: Forma, { largura }: Tela) =>
  forma === 'empilhados' ? largura * 0.5 : largura * ESCALA[forma] + VAO

/** Onde fica o cartão de número `indice`, a partir do meio da tela. O 0 é o mais recente; os antigos vão para a esquerda. */
export function lugarDoCartao(indice: number, { posicao, parte, dx, dy, daCasa }: Cena, forma: Forma, { largura, altura }: Tela): Lugar {
  const encolhida = 1 - parte * (1 - ESCALA[forma])
  const escala = daCasa ? ESCALA[forma] : encolhida
  const distancia = posicao - indice
  const cheio = largura * escala + VAO
  // Empilhados: os da esquerda se escondem um atrás do outro, tanto mais quanto mais perto de virar cartão.
  const passo = forma === 'empilhados' && distancia < 0 ? cheio + ((daCasa ? 1 : parte) * (largura * FATIA - cheio)) : cheio
  const recuo = forma === 'empilhados' ? 1 + Math.max(-ALCANCE, Math.min(0, distancia)) * 0.04 * parte : 1
  return {
    x: distancia * passo + dx,
    // Sobe menos que o dedo: o alto do aplicativo continua na tela enquanto ele encolhe.
    y: daCasa ? altura * (1 - parte) : (dy ? (1 - escala) * altura / 2 + dy * SOBE : 0),
    escala: escala * recuo,
    visivel: Math.abs(distancia) < ALCANCE
  }
}
