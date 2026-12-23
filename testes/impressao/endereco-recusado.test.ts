import { expect, it, vi } from 'vitest'
import type { Dados } from '@/tipos/dominio'
import { desenhar } from '../conteudo/apoio'

vi.mock('@/dados', async (original) => {
  const { DADOS } = await original<{ DADOS: Dados }>()
  const curriculo = structuredClone(DADOS.curriculo)
  curriculo.links.push({ tipo: 'site', titulo: 'Contato ruim', url: 'javascript:alert(1)', icone: '' })
  curriculo.projetos[0] = { ...curriculo.projetos[0], nome: 'Projeto ruim', url: 'data:text/html,x' }
  curriculo.experiencia[0].descricao = '<img src=x onerror=alert(1)> [ruim](javascript:alert(2))'
  return { DADOS: { ...DADOS, curriculo } }
})

it('endereço recusado sai como texto e HTML dos dados não vira elemento', async () => {
  const { default: Folha } = await import('@/aplicacoes/impressao/folha/Folha.vue')
  for (const layout of ['classico', 'duas-colunas']) {
    const html = await desenhar(Folha, { layout, ocultar: [] })
    expect(html).toContain('Contato ruim')
    expect(html).toContain('Projeto ruim')
    expect(html).not.toMatch(/href="(?!https?:|mailto:)/)
    expect(html).not.toContain('<img')
  }
})
