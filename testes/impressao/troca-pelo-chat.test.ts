import { describe, expect, it } from 'vitest'
import { quantoRolar } from '@/aplicacoes/impressao/rolagem'
import { alvoDaVolta } from '@/componentes/janelas/useFocoDaJanela'

/** Só o que `alvoDaVolta` consulta: aqui não há DOM. A troca inteira, na tela, é o roteiro `impressao.mjs`. */
function grupoDeRadio(nomes: string[]) {
  let marcado: string | null = null
  const cartoes = new Map(nomes.map((nome) => [nome, {
    getAttribute: (atributo: string) => (atributo === 'role' ? 'radio' : null),
    closest: () => ({ querySelector: () => (marcado === null ? null : cartoes.get(marcado)) })
  } as unknown as Element]))
  return { cartao: (nome: string) => cartoes.get(nome)!, marcar: (nome: string | null) => { marcado = nome } }
}

describe('o modelo trocou pelo chat com a janela aberta', () => {
  it('o foco volta para o cartão escolhido, nos dois sentidos', () => {
    const { cartao, marcar } = grupoDeRadio(['moderno', 'compacto'])
    marcar('compacto')
    expect(alvoDaVolta(cartao('moderno'))).toBe(cartao('compacto'))
    marcar('moderno')
    expect(alvoDaVolta(cartao('compacto'))).toBe(cartao('moderno'))
  })

  it('sem nada marcado, ou fora de um grupo de rádio, volta para onde estava', () => {
    const { cartao } = grupoDeRadio(['moderno'])
    expect(alvoDaVolta(cartao('moderno'))).toBe(cartao('moderno'))
    const campo = { getAttribute: () => null } as unknown as Element
    expect(alvoDaVolta(campo)).toBe(campo)
    expect(alvoDaVolta(null)).toBeNull()
  })
})

describe('rolagem até o cartão', () => {
  const faixa = (top: number, bottom: number) => ({ top, bottom, height: bottom - top })
  const painel = faixa(100, 500)

  it('à vista não rola; fora, rola o que falta e uma folga', () => {
    expect(quantoRolar(faixa(120, 300), painel, 400)).toBe(0)
    expect(quantoRolar(faixa(50, 230), painel, 400)).toBe(-66)
    expect(quantoRolar(faixa(420, 600), painel, 400)).toBe(116)
  })

  it('com a janela ainda crescendo, desconta a escala', () => {
    expect(quantoRolar(faixa(420, 550), painel, 800)).toBe(116)
  })
})
