import { describe, expect, it } from 'vitest'
import { contatosDe } from '@/aplicacoes/impressao/folha/contatos'
import Folha from '@/aplicacoes/impressao/folha/Folha.vue'
import { DADOS } from '@/dados'
import { nomeDaTecnologia } from '@/dados/tecnologias'
import { desenhar, elementos } from '../conteudo/apoio'

const { curriculo, layoutsImpressao, secoesCurriculo } = DADOS
const pessoa = curriculo.informacoesPessoais
const semMarcacao = (texto: string) => texto.replaceAll('**', '')

/** O que cada seção tem de mostrar, tirado dos dados. */
const FATOS: Record<string, string[]> = {
  resumo: [semMarcacao(pessoa.resumo)],
  habilidades: curriculo.habilidades.flatMap(({ categoria, itens }) => [categoria, itens.map((item) => item.nome).join(', ')]),
  experiencia: curriculo.experiencia.flatMap((item) => [
    item.cargo, item.empresa, item.periodo, semMarcacao(item.descricao), ...item.realizacoes.map(semMarcacao), item.stacks.map(nomeDaTecnologia).join(', ')
  ]),
  formacao: curriculo.formacao.flatMap((item) => [item.curso, item.instituicao, item.periodo]),
  projetos: curriculo.projetos.flatMap((item) => [item.nome, item.descricao, item.tecnologias.map(nomeDaTecnologia).join(', ')]),
  idiomas: curriculo.idiomas.flatMap((item) => [item.idioma, item.nivel])
}
const CABECALHO = [`${pessoa.nome} ${pessoa.sobreNome}`, pessoa.cargo, ...contatosDe(curriculo).map((contato) => contato.rotulo)]

/** Texto da folha, com os separadores de lista de todos os modelos igualados. */
async function textoDaFolha(layout: string, ocultar: string[] = []) {
  const html = await desenhar(Folha, { layout, ocultar })
  return html
    .replace(/<\/?(?:strong|em|a|span)\b[^>]*>/g, '').replace(/<[^>]*>/g, '\n')
    .replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&amp;', '&').replaceAll(' · ', ', ')
}

it('há fatos escritos para todas as seções dos dados', () => {
  expect(Object.keys(FATOS).sort()).toEqual(secoesCurriculo.map((secao) => secao.id).sort())
})

describe.each(layoutsImpressao.map((layout) => layout.id))('modelo %s', (layout) => {
  it('mostra tudo o que está nos dados', async () => {
    const texto = await textoDaFolha(layout)
    for (const fato of [...CABECALHO, ...Object.values(FATOS).flat()]) expect(texto).toContain(fato)
  })

  it.each(secoesCurriculo.map((secao) => secao.id))('desliga %s, e só ela', async (id) => {
    const texto = await textoDaFolha(layout, [id])
    const outros = Object.entries(FATOS).filter(([secao]) => secao !== id).flatMap(([, fatos]) => fatos)
    for (const fato of [...CABECALHO, ...outros]) expect(texto).toContain(fato)
    const soDela = FATOS[id].filter((fato) => ![...CABECALHO, ...outros].some((outro) => outro.includes(fato)))
    expect(soDela.length).toBeGreaterThan(0)
    for (const fato of soDela) expect(texto).not.toContain(fato)
  })

  it('com tudo desligado sobram nome, cargo e contato', async () => {
    const texto = await textoDaFolha(layout, secoesCurriculo.map((secao) => secao.id))
    for (const fato of CABECALHO) expect(texto).toContain(fato)
    expect((await desenhar(Folha, { layout, ocultar: secoesCurriculo.map((secao) => secao.id) })).match(/<h2/g)?.length ?? 0)
      .toBe(layout === 'duas-colunas' ? 1 : 0)
  })

  it('links só com endereço, sem ícone nem imagem', async () => {
    const html = await desenhar(Folha, { layout, ocultar: [] })
    const enderecos = [...html.matchAll(/href="([^"]*)"/g)].map(([, endereco]) => endereco)
    const esperados = [...contatosDe(curriculo).map((contato) => contato.endereco), ...curriculo.projetos.map((projeto) => projeto.url)]
    expect(enderecos.sort()).toEqual(esperados.filter(Boolean).sort())
    const { marcas } = elementos(html)
    for (const marca of ['svg', 'img', 'button', 'input']) expect(marcas.has(marca)).toBe(false)
  })
})

describe('contatosDe', () => {
  it('cidade, e-mail e páginas, nesta ordem, sem repetir o e-mail nem mostrar telefone', () => {
    const link = (tipo: string, titulo: string, url: string | null) => ({ tipo, titulo, url, icone: '' })
    const contatos = contatosDe({
      ...curriculo,
      informacoesPessoais: { ...pessoa, email: 'a@b.c' },
      links: [link('site', 'Site', 'https://a.dev'), link('email', 'E', 'MAILTO:a@b.c'), link('fone', 'F', 'tel:1'), link('cidade', 'Rio', null), link('x', '', 'https://sem.titulo')]
    })
    expect(contatos).toEqual([
      { rotulo: 'Rio', endereco: '' },
      { rotulo: 'a@b.c', endereco: 'mailto:a@b.c' },
      { rotulo: 'Site', endereco: 'https://a.dev' },
      { rotulo: 'https://sem.titulo', endereco: 'https://sem.titulo' }
    ])
  })
})
