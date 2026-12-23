import type { Monitor } from '@/tipos/dominio'

/** Medidas do desenho de um monitor, todas relativas ao mais largo e ao mais alto da lista. */
export interface Tela {
  /** Largura em relação ao monitor mais largo, em %. */
  largura: number
  /** Proporção da resolução: '2560 / 1080'. */
  proporcao: string
  /** Proporção da caixa em que qualquer um deles cabe: alinha as bases. */
  caixa: string
}

/** Largura e altura físicas, em polegadas, tiradas da diagonal e da resolução. */
function medir({ tamanho, resolucao }: Monitor) {
  const pixels = /(\d+)x(\d+)/.exec(resolucao ?? '')
  const diagonal = Number.parseFloat(tamanho ?? '')
  if (!pixels || !diagonal) return null
  const [largura, altura] = [Number(pixels[1]), Number(pixels[2])]
  const escala = diagonal / Math.hypot(largura, altura)
  return { largura: largura * escala, altura: altura * escala, proporcao: `${largura} / ${altura}` }
}

/** Uma medida por monitor, na mesma escala. Texto sem os números: aquele fica sem desenho. */
export function medirTelas(monitores: Monitor[]): (Tela | undefined)[] {
  const medidas = monitores.map(medir)
  const maior = (lado: 'largura' | 'altura') => Math.max(0, ...medidas.map((medida) => medida?.[lado] ?? 0))
  const caixa = `${maior('largura')} / ${maior('altura')}`
  return medidas.map((medida) => medida
    ? { largura: (100 * medida.largura) / maior('largura'), proporcao: medida.proporcao, caixa }
    : undefined)
}
