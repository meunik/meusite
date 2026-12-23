import { describe, expect, it } from 'vitest'
import { papeis } from '@/sistema/papeis'
import { temas } from '@/sistema/temas'
import { contraste, lerCor, lerEstilo, lerTokens, sobrepor } from './cores'
import type { Cor, Tokens } from './cores'

/** Uma pintura (cor ou gradiente) de um papel: as cores que ela pode ter em algum ponto. */
interface Camada { cores: string[]; opacidade: number }

const CORES = /color-mix\((?:[^()]|\([^()]*\))*\)|var\(--(?:papel|destaque)[\w-]*\)|\btransparent\b/g
const css = lerEstilo('papeis.css').replace(/url\("[^"]*"\)/g, 'url()')

function separarPorVirgula(texto: string): string[] {
  let nivel = 0
  return [...texto].reduce<string[]>((partes, letra) => {
    if (letra === '(') nivel++
    if (letra === ')') nivel--
    if (letra === ',' && !nivel) partes.push('')
    else partes[partes.length - 1] += letra
    return partes
  }, [''])
}

function camadasDe(seletor: string): Camada[] {
  for (const [, seletores, corpo] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const fundo = /(?:^|[;\s])background:\s*([^;]+);/.exec(corpo)
    if (seletores.trim() !== seletor || !fundo) continue
    const opacidade = Number(/opacity:\s*([\d.]+)/.exec(corpo)?.[1] ?? 1)
    // A primeira da lista é a de cima: inverte para empilhar de baixo para cima.
    return separarPorVirgula(fundo[1]).reverse().map((parte) => ({ cores: parte.match(CORES) ?? [], opacidade }))
  }
  return []
}

const canais = ['r', 'g', 'b'] as const

/**
 * Extremos possíveis de cada canal. Máscara só apaga, então cada camada vai de "ausente" a "na cor mais forte".
 * É mais severo que a tela: supõe que tudo se sobrepõe no mesmo ponto.
 */
function extremos(id: string, tokens: Tokens): { menor: Cor; maior: Cor } {
  const seletor = `.papel[data-papel="${id}"]`
  const base = [...camadasDe(seletor), ...(id === 'liso' ? camadasDe('.papel') : [])].flatMap((camada) => camada.cores)
  if (!base.length) throw new Error(`Papel sem fundo em papeis.css: ${id}`)
  const fundos = base.map((cor) => lerCor(cor, tokens))
  const limites = { menor: { ...fundos[0] }, maior: { ...fundos[0] } }
  const juntar = (cores: Cor[]) => canais.forEach((canal) => {
    limites.menor[canal] = Math.min(limites.menor[canal], ...cores.map((cor) => cor[canal]))
    limites.maior[canal] = Math.max(limites.maior[canal], ...cores.map((cor) => cor[canal]))
  })
  juntar(fundos)
  for (const camada of [...camadasDe(`${seletor}::before`), ...camadasDe(`${seletor}::after`)]) {
    const cores = camada.cores.map((cor) => lerCor(cor, tokens)).map((cor) => ({ ...cor, a: cor.a * camada.opacidade }))
    juntar(cores.flatMap((cor) => [sobrepor(cor, limites.menor), sobrepor(cor, limites.maior)]))
  }
  return limites
}

describe('papéis de parede', () => {
  it('são os três do esboço e pelo menos cinco novos, sem repetir', () => {
    expect(papeis.slice(0, 3).map((papel) => papel.id)).toEqual(['grade', 'ondas', 'liso'])
    expect(papeis.length).toBeGreaterThanOrEqual(8)
    expect(new Set(papeis.map((papel) => papel.nome)).size).toBe(papeis.length)
  })

  it('não buscam nada na rede', () => {
    const enderecos = [...lerEstilo('papeis.css').matchAll(/url\("([^"]*)"\)/g)].map(([, endereco]) => endereco)
    expect(enderecos.length).toBeGreaterThan(0)
    expect(enderecos.filter((endereco) => !endereco.startsWith('data:image/svg+xml,'))).toEqual([])
  })

  it('todo papel novo tem desenho próprio', () => {
    const semDesenho = papeis.filter(({ id }) => id !== 'liso' && !camadasDe(`.papel[data-papel="${id}"]::before`).length)
    expect(semDesenho).toEqual([])
  })

  describe.each(temas)('no tema $nome', (tema) => {
    const tokens = lerTokens(tema.id)
    it.each(papeis)('$nome: o nome dos ícones tem 4,5:1 no pior ponto', ({ id }) => {
      const texto = lerCor('var(--texto-sobre-papel)', tokens)
      const { menor, maior } = extremos(id, tokens)
      expect(Math.min(contraste(texto, menor), contraste(texto, maior))).toBeGreaterThanOrEqual(4.5)
    })
  })
})
