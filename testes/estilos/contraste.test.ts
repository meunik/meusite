import { describe, expect, it } from 'vitest'
import { temas } from '@/sistema/temas'
import { fundos } from '@/sistema/fundos'
import { combinacoes, empilhar, lerCor, lerEstilo, lerFundo, lerTokens, piorContraste } from './cores'

/**
 * Pares da ARQUITETURA 3.3. Fundo com mais de um nome é pilha: o último é o de cima.
 * Fora da lista de propósito: `--texto-secundario` sobre `--bg-menu` + `--bg-hover` dá 4,28 no SeilaColor.
 * As cores são as aprovadas; a saída é não pôr texto secundário em item de menu que acende com o ponteiro.
 */
type Par = [textos: string[], fundos: string[][]]

const SUPERFICIES = [
  ['--bg-principal'], ['--bg-secundario'], ['--bg-terciario'], ['--bg-navbar'], ['--bg-input'], ['--bg-header'], ['--bg-footer'],
  ['--bg-cartao'], ['--bg-campo'], ['--bg-barra'], ['--bg-menu'], ['--janela-bg'], ['--janela-barra-bg'], ['--janela-barra-bg-inativa']
]
const COM_ESTADO = ['--bg-principal', '--bg-cartao', '--bg-menu', '--janela-bg', '--bg-barra']
  .flatMap((fundo) => [[fundo, '--bg-hover'], [fundo, '--bg-ativo']])

const TEXTO: Par[] = [
  [['--texto-principal', '--texto-titulo'], [...SUPERFICIES, ...COM_ESTADO]],
  [['--texto-secundario'], SUPERFICIES],
  [['--texto-secundario'], [['--janela-bg', '--bg-ativo'], ['--bg-menu', '--bg-ativo'], ['--janela-bg', '--bg-hover']]],
  [['--texto-destaque'], [['--bg-principal'], ['--janela-bg'], ['--term-bg']]],
  [['--botao-primario-texto'], [['--botao-primario-bg'], ['--botao-primario-bg-hover']]],
  [['--term-texto', '--term-suave'], [['--term-bg']]],
  [['--cod-chave', '--cod-texto', '--cod-numero', '--cod-pontuacao', '--cod-comentario'], [['--bg-principal'], ['--term-bg']]],
  [['--aba-texto'], [['--aba-bg']]],
  [['--aba-texto-ativo'], [['--aba-bg-ativa']]],
  [['--erro', '--aviso', '--info', '--sucesso'], [['--bg-principal'], ['--janela-bg'], ['--bg-cartao'], ['--bg-menu'], ['--term-bg']]]
]

/** Sinais que não são texto: 3:1 basta. */
const SINAIS: Par[] = [
  [['--foco'], [...SUPERFICIES, ['--term-bg']]],
  [['--icone-normal', '--icone-ativo'], [['--janela-bg'], ['--bg-cartao'], ['--bg-menu'], ['--bg-barra']]]
]

function reprovados(tokens: ReturnType<typeof lerTokens>, pares: Par[], minimo: number): string[] {
  return pares.flatMap(([textos, fundos]) => textos.flatMap((texto) => fundos.flatMap((fundo) => {
    const valor = piorContraste(lerCor(`var(${texto})`, tokens), empilhar(tokens, fundo))
    return valor < minimo ? [`${texto} sobre ${fundo.join(' + ')}: ${valor.toFixed(2)}`] : []
  })))
}

describe.each(combinacoes)('$nome', ({ tema, tipo, fundo }) => {
  const tokens = lerTokens(tema, fundo)

  it('texto tem 4,5:1 em todos os pares usados', () => {
    expect(reprovados(tokens, TEXTO, 4.5)).toEqual([])
  })

  it('foco e ícones têm 3:1', () => {
    expect(reprovados(tokens, SINAIS, 3)).toEqual([])
  })

  it('rosa sobre cartão e secundário: a versão clara no escuro', () => {
    const rosa = tipo === 'escuro' ? '--destaque-claro' : '--texto-destaque'
    expect(reprovados(tokens, [[[rosa], [['--bg-cartao'], ['--bg-secundario']]]], 4.5)).toEqual([])
  })
})

describe.each(temas)('tema $nome', ({ id }) => {
  const tokens = lerTokens(id)

  it('define as mesmas variáveis do tema padrão', () => {
    expect([...tokens.keys()].sort()).toEqual([...lerTokens('seilaColor').keys()].sort())
  })

  it('está importado em principal.css', () => {
    expect(lerEstilo('principal.css')).toContain(`./temas/${id}.css`)
  })
})

describe.each(fundos)('fundo $nome', ({ id }) => {
  const material = [...lerFundo('solido', 'escuro').keys()]

  it.each(['escuro', 'claro'] as const)('no tema %s, define o material e só troca o que os temas já definem', (tipo) => {
    const tokens = lerFundo(id, tipo)
    expect(material.filter((nome) => !tokens.has(nome))).toEqual([])
    const doTema = lerTokens('seilaColor')
    expect([...tokens.keys()].filter((nome) => !doTema.has(nome))).toEqual([])
  })

  it('não mexe no destaque nem no papel de parede, e nenhuma variável depende dela mesma', () => {
    const tokens = [...lerFundo(id, 'escuro'), ...lerFundo(id, 'claro')]
    expect(tokens.filter(([nome]) => /^--(destaque|papel|botao)/.test(nome))).toEqual([])
    expect(tokens.filter(([nome, valor]) => valor.includes(`var(${nome})`))).toEqual([])
  })

  it('está importado em principal.css, depois dos temas', () => {
    const css = lerEstilo('principal.css')
    expect(css.indexOf(`./fundos/${id}.css`)).toBeGreaterThan(css.lastIndexOf('./temas/'))
  })
})
