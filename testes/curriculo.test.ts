import { describe, expect, it } from 'vitest'
import { colunas, itensDa } from '@/aplicacoes/curriculo/secoes'
import { PRINCIPAIS, contagem, empresas, projetosDoEmprego } from '@/aplicacoes/curriculo/trabalhos'
import { DADOS } from '@/dados'

const { trabalhos, curriculo } = DADOS

describe('os projetos no currículo', () => {
  it('ficam na coluna da direita, por último', () => {
    const [esquerda, direita] = colunas.map((secoes) => secoes.map(({ id }) => id))
    expect(esquerda).toEqual(['resumo', 'experiencia'])
    expect(direita?.at(-1)).toBe('projetos')
  })

  it('todo emprego aponta para uma empresa da tela de Projetos, e toda empresa de lá tem um emprego', () => {
    const achados = itensDa('experiencia').map(({ projetos }) => projetos)
    expect(achados.every(Boolean)).toBe(true)
    expect(new Set(achados.map((achado) => achado?.empresa))).toEqual(new Set(trabalhos.map(({ empresa }) => empresa)))
    for (const achado of achados) expect(achado?.quantos).toBe(trabalhos.find(({ empresa }) => empresa === achado?.empresa)?.projetos.length)
  })

  it('dois empregos no mesmo lugar avisam que o número é dos dois; os outros, não', () => {
    const [spdm, vivaRio, ...outros] = curriculo.experiencia.map(({ empresa }) => projetosDoEmprego(empresa)?.somados)
    expect(spdm).toEqual(['SPDM', 'Viva Rio'])
    expect(vivaRio).toEqual(spdm)
    expect(outros.every((somados) => somados?.length === 0)).toBe(true)
    expect(projetosDoEmprego('Outra empresa')).toBeUndefined()
  })

  it('de cada empresa saem os principais, e o que falta fecha a conta', () => {
    for (const { quantos, principais, restantes } of empresas) {
      expect(principais.length).toBeLessThanOrEqual(PRINCIPAIS)
      expect(principais.length + restantes).toBe(quantos)
    }
  })

  it('o total conta cada projeto uma vez só', () => {
    const nomes = [...curriculo.projetos, ...trabalhos.flatMap(({ projetos }) => projetos)].map(({ nome }) => nome)
    expect(contagem.total).toBe(new Set(nomes).size)
    expect(contagem.total).toBe(contagem.pessoais + empresas.reduce((soma, { quantos }) => soma + quantos, 0))
  })
})
