import { describe, expect, it } from 'vitest'
import { CENARIO } from '@/aplicacoes/vscode/arquivos/cenario'
import { gerarCurriculo } from '@/aplicacoes/vscode/arquivos/curriculo'
import { EXTENSOES } from '@/aplicacoes/vscode/arquivos/extensoes'
import { ITENS_FIXOS, TEXTOS_FIXOS } from '@/aplicacoes/vscode/arquivos/fixos'
import { pesquisarArquivos, pesquisarExtensoes, simplificar } from '@/aplicacoes/vscode/arquivos/pesquisar'
import { gerarReadme } from '@/aplicacoes/vscode/arquivos/readme'
import { gerarSetup } from '@/aplicacoes/vscode/arquivos/setup'
import { DADOS } from '@/dados'
import { nomeDaTecnologia } from '@/dados/tecnologias'

/** Todos os textos do currículo que são fato: sem banco, configuração, ícone (vira nome), foto e tipo de link. */
function fatosDoCurriculo(): string[] {
  const { informacoesPessoais: p, links, habilidades, experiencia, formacao, projetos, idiomas } = DADOS.curriculo
  return [
    p.nome, p.sobreNome ?? '', p.cargo, p.email, p.resumo,
    ...links.flatMap((l) => [l.titulo, l.url ?? '']),
    ...habilidades.flatMap((h) => [h.categoria, ...h.itens.map((i) => i.nome)]),
    ...experiencia.flatMap((e) => [e.cargo, e.empresa, e.periodo, e.descricao, ...e.realizacoes, ...e.stacks.map(nomeDaTecnologia)]),
    ...formacao.flatMap((f) => [f.curso, f.instituicao, f.periodo, f.status]),
    ...projetos.flatMap((p) => [p.nome, p.descricao, p.url, ...p.tecnologias.map(nomeDaTecnologia)]),
    ...idiomas.flatMap((i) => [i.idioma, i.nivel])
  ].filter(Boolean)
}

describe('Curriculo.md', () => {
  const texto = gerarCurriculo(DADOS.curriculo)

  it('tem todos os dados', () => {
    for (const fato of fatosDoCurriculo()) expect(texto).toContain(fato)
  })

  it('não tem nenhum a mais: tirando os dados, sobram só títulos e rótulos', () => {
    const resto = fatosDoCurriculo().sort((a, b) => b.length - a.length).reduce((t, fato) => t.replaceAll(fato, ' '), texto)
    const palavras = new Set(resto.match(/\p{L}+/gu))
    expect([...palavras].sort()).toEqual([
      'Cidade', 'Contato', 'E', 'Experiência', 'Formação', 'Habilidades', 'Idiomas', 'Instagram', 'Projetos', 'Resumo', 'Tecnologias', 'mail'
    ])
  })
})

describe('os outros arquivos', () => {
  it('Setup.json é o dado sem os campos do banco', () => {
    const { _id, __v, createdAt, updatedAt, ...resto } = DADOS.setup
    expect([_id, __v, createdAt, updatedAt].every((campo) => campo !== undefined)).toBe(true)
    expect(JSON.parse(gerarSetup(DADOS.setup))).toEqual(resto)
  })

  it('README usa o nome, o cargo e a nota dos dados', () => {
    const { nome, cargo } = DADOS.curriculo.informacoesPessoais
    for (const parte of [`# ${nome}`, cargo, DADOS.notas.comoTrabalha, DADOS.github.perfil]) expect(gerarReadme()).toContain(parte)
  })

  it('o cenário não fala do Marcos', () => {
    const tudo = simplificar(Object.values(CENARIO).join('\n'))
    const { nome, sobreNome, arroba, email } = DADOS.curriculo.informacoesPessoais
    for (const proibido of [nome, sobreNome, arroba, email, 'marcos', 'chagas', ...DADOS.curriculo.experiencia.map((e) => e.empresa)]) {
      expect(tudo).not.toContain(simplificar(proibido ?? 'marcos'))
    }
  })
})

describe('pesquisa', () => {
  const pesquisar = (termo: string) => pesquisarArquivos(termo, ITENS_FIXOS, (item) => TEXTOS_FIXOS.get(item.caminho)?.() ?? null)

  it('não liga para acento nem maiúscula, no nome e no caminho', () => {
    expect(pesquisar('CURRÍCULO.md')[0]?.item.caminho).toBe('Profissional/Curriculo.md')
    const [primeiro, segundo] = pesquisar('layout/') // quem acerta no caminho vem antes de quem só acerta no texto
    expect([primeiro?.item.nome, segundo?.item.nome].sort()).toEqual(['Footer.vue', 'Header.vue'])
  })

  it('acha no conteúdo e mostra a linha com o texto original', () => {
    const [achado] = pesquisar('ryzen').concat(pesquisar('i7-13700f'))
    expect(achado?.item.nome).toBe('Setup.json')
    expect(achado?.trechos[0]?.achado).toBe('i7-13700F')
    const formacao = pesquisar('formacao').find(({ item }) => item.nome === 'Curriculo.md')
    expect(formacao?.trechos[0]?.achado).toBe('Formação')
  })

  it('mostra 5 linhas por arquivo e conta as outras', () => {
    const [achado] = pesquisarArquivos('x', [{ caminho: 'a', nome: 'a', tipo: 'arquivo' }], () => 'x\n'.repeat(8))
    expect(achado?.trechos).toHaveLength(5)
    expect(achado?.outros).toBe(3)
  })

  it('termo vazio ou sem resultado dá lista vazia', () => {
    expect(pesquisar('  ')).toEqual([])
    expect(pesquisar('zzzzqqq')).toEqual([])
  })

  it('a posição achada vale no texto original, letra por letra', () => {
    for (const texto of ['İstanbul ação', 'ß é É', '😀 maçã']) expect(simplificar(texto)).toHaveLength(texto.length)
  })

  it('aplicações: por nome e endereço, e todas sem termo', () => {
    expect(EXTENSOES.map(({ id }) => id)).toEqual(['salemdeck', 'fileshare', 'yd', 'qr'])
    expect(EXTENSOES.map(({ icone }) => icone)).not.toContain('app:aplicacao')
    expect(pesquisarExtensoes('youtube', EXTENSOES).map(({ id }) => id)).toEqual(['yd'])
    expect(pesquisarExtensoes('qr.marcos', EXTENSOES).map(({ id }) => id)).toEqual(['qr'])
    expect(pesquisarExtensoes('', EXTENSOES)).toHaveLength(EXTENSOES.length)
  })
})
