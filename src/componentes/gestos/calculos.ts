/** Contas do arraste: só números, sem DOM. Posições em px, no sistema de coordenadas do começo do arraste. */
import { limitar } from '@/utilitarios/numero'

export type Orientacao = 'horizontal' | 'vertical' | 'grade'
export interface Ponto { x: number; y: number }
export interface Retangulo extends Ponto { largura: number; altura: number }

const PARADO: Ponto = { x: 0, y: 0 }
const centro = (r: Retangulo): Ponto => ({ x: r.x + r.largura / 2, y: r.y + r.altura / 2 })

/** O retângulo visto só no sentido da lista. */
function faixa(r: Retangulo, orientacao: Orientacao) {
  const [inicio, tamanho] = orientacao === 'horizontal' ? [r.x, r.largura] : [r.y, r.altura]
  return { inicio, tamanho, fim: inicio + tamanho, meio: inicio + tamanho / 2 }
}

/**
 * Posição em que o item cairia. Na lista, avança quando a borda da frente passa do meio do vizinho: serve
 * para larguras diferentes e não depende de onde a pessoa pegou o item. Na grade, vale o centro mais próximo.
 */
export function calcularDestino(vagas: Retangulo[], origem: number, item: Retangulo, orientacao: Orientacao): number {
  let destino = origem
  if (orientacao === 'grade') {
    const alvo = centro(item)
    const distancias = vagas.map((vaga) => Math.hypot(centro(vaga).x - alvo.x, centro(vaga).y - alvo.y))
    distancias.forEach((distancia, i) => { if (distancia < distancias[destino]) destino = i })
    return destino
  }
  const { inicio, fim } = faixa(item, orientacao)
  const meio = (i: number) => faixa(vagas[i], orientacao).meio
  while (destino + 1 < vagas.length && fim > meio(destino + 1)) destino++
  if (destino > origem) return destino
  while (destino > 0 && inicio < meio(destino - 1)) destino--
  return destino
}

/** Quanto cada vizinho anda para abrir espaço. O do item arrastado sai zerado: ele segue o ponteiro. */
export function calcularDeslocamentos(vagas: Retangulo[], origem: number, destino: number, orientacao: Orientacao): Ponto[] {
  const sentido = destino > origem ? -1 : 1
  const [de, ate] = destino > origem ? [origem + 1, destino] : [destino, origem - 1]
  const passo = orientacao === 'grade' || de > ate ? 0 : sentido * espacoDoItem(vagas, origem, sentido, orientacao)
  return vagas.map((vaga, i) => {
    if (i < de || i > ate) return PARADO
    if (orientacao === 'horizontal') return { x: passo, y: 0 }
    if (orientacao === 'vertical') return { x: 0, y: passo }
    const nova = vagas[i + sentido]
    return { x: nova.x - vaga.x, y: nova.y - vaga.y }
  })
}

/** Tamanho do item mais o vão até o vizinho do lado para onde ele vai. */
function espacoDoItem(vagas: Retangulo[], origem: number, sentido: number, orientacao: Orientacao): number {
  const item = faixa(vagas[origem], orientacao)
  const vizinho = faixa(vagas[origem - sentido], orientacao)
  return item.tamanho + (sentido < 0 ? vizinho.inicio - item.fim : item.inicio - vizinho.fim)
}

/** Na lista o item corre só no trilho dela, sem passar das pontas; na grade é livre, salvo se `preso`. */
export function conter(item: Retangulo, vagas: Retangulo[], origem: number, orientacao: Orientacao, preso: boolean): Retangulo {
  const entre = (eixo: 'x' | 'y', lado: 'largura' | 'altura') => {
    const fim = Math.max(...vagas.map((vaga) => vaga[eixo] + vaga[lado]))
    return limitar(item[eixo], Math.min(...vagas.map((vaga) => vaga[eixo])), fim - item[lado])
  }
  if (orientacao === 'horizontal') return { ...item, x: entre('x', 'largura'), y: vagas[origem].y }
  if (orientacao === 'vertical') return { ...item, x: vagas[origem].x, y: entre('y', 'altura') }
  return preso ? { ...item, x: entre('x', 'largura'), y: entre('y', 'altura') } : item
}

/** Posição seguinte pela seta. Na grade, a seta que cruza as fileiras vai à célula mais próxima da fileira ao lado. */
export function calcularVizinho(vagas: Retangulo[], origem: number, tecla: string, orientacao: Orientacao): number {
  const noX = tecla === 'ArrowLeft' || tecla === 'ArrowRight'
  const passo = tecla === 'ArrowRight' || tecla === 'ArrowDown' ? 1 : -1
  const emColunas = vagas.length > 1 && Math.abs(vagas[1].y - vagas[0].y) >= vagas[0].altura / 2
  const seguida = orientacao === 'horizontal' || (orientacao === 'grade' && !emColunas)
  if (noX === seguida) return limitar(origem + passo, 0, vagas.length - 1)
  if (orientacao !== 'grade') return origem

  const [eixo, outro, lado] = noX ? (['x', 'y', 'largura'] as const) : (['y', 'x', 'altura'] as const)
  const daqui = centro(vagas[origem])
  let melhor = { indice: origem, frente: Infinity, desvio: Infinity }
  vagas.forEach((vaga, indice) => {
    const la = centro(vaga)
    const frente = (la[eixo] - daqui[eixo]) * passo
    const desvio = Math.abs(la[outro] - daqui[outro])
    if (frente < vagas[origem][lado] / 2) return
    if (frente < melhor.frente - 1 || (frente <= melhor.frente + 1 && desvio < melhor.desvio)) melhor = { indice, frente, desvio }
  })
  return melhor.indice
}

/** Distância do ponto ao retângulo; zero dentro dele. */
export function distanciaAte(ponto: Ponto, r: Retangulo): number {
  return Math.hypot(ponto.x - limitar(ponto.x, r.x, r.x + r.largura), ponto.y - limitar(ponto.y, r.y, r.y + r.altura))
}

const FAIXA_DA_BORDA = 40
const ROLAGEM_MAXIMA = 0.8

/** Px por milissegundo a rolar, com sinal: zero no meio, crescendo até a borda. */
export function velocidadeNaBorda(posicao: number, inicio: number, fim: number): number {
  const borda = Math.min(FAIXA_DA_BORDA, (fim - inicio) / 4)
  const forca = (dentro: number) => limitar(1 - dentro / borda, 0, 1)
  return (forca(fim - posicao) - forca(posicao - inicio)) * ROLAGEM_MAXIMA
}
