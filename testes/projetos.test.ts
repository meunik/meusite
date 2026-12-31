import { describe, expect, it } from 'vitest'
import { projetos, semProjeto } from '@/aplicacoes/projetos/lista'
import { DADOS } from '@/dados'
import { acharApp } from '@/sistema/registro'
import { conversar } from './cerebro/conversar'

const acoesDe = async (...frases: string[]) =>
  (await conversar(frases)).ultimo.acoes.map((acao) => [acao.tipo, 'app' in acao ? acao.app : 'alvo' in acao ? acao.alvo : ''])
const falaDe = async (...frases: string[]) => (await conversar(frases)).ultimo.texto

describe('tela de Projetos', () => {
  it('traz todos os projetos e todas as aplicações, sem repetir nenhum', () => {
    const nomes = [...projetos.map(({ nome }) => nome), ...semProjeto.map(({ app }) => app.titulo)]
    expect(new Set(nomes).size).toBe(nomes.length)
    expect(new Set(nomes)).toEqual(new Set([...DADOS.curriculo.projetos, ...DADOS.aplicacoes].map(({ nome }) => nome)))
  })

  it('o Salem é projeto, abre a página dele aqui dentro e aponta para a loja', () => {
    const salem = projetos.find(({ nome }) => nome === 'Salem')
    expect(salem?.aplicacao?.app.id).toBe('salemdeck')
    expect(salem?.aplicacao?.endereco).toBe(salem?.url)
    expect(salem?.publicacao?.url).toMatch(/^https:\/\/apps\.microsoft\.com\//)
  })

  it('o link com o nome antigo da tela continua valendo', () => {
    expect(acharApp('aplicacoes')?.id).toBe('projetos')
  })
})

describe('o chat e os projetos de trabalho', () => {
  const trabalhos = DADOS.trabalhos.flatMap(({ empresa, projetos }) => projetos.map((projeto) => ({ ...projeto, empresa })))

  it.each(trabalhos)('conhece $nome, sem negar e sem link', async ({ nome, empresa, atuacao }) => {
    const simples = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    for (const frase of [`me fala do ${nome}`, `o que é o ${simples}?`, `ele trabalhou no ${nome}?`, `qual o link do ${nome}?`]) {
      const fala = await falaDe(frase)
      for (const parte of [nome, empresa, atuacao]) expect(fala, frase).toContain(parte)
      expect(fala, frase).not.toMatch(/https?:/)
    }
  })

  it('aceita o singular e acha o assunto dentro dos textos', async () => {
    expect(await falaDe('me fala do sistema de ambulancia')).toContain('Sistema de Ambulâncias')
    expect(await falaDe('ele trabalhou com ambulancias?')).toContain('Agendamento de Ambulância')
    expect(await falaDe('quais projetos ele fez no trabalho?')).toContain('Documentos Jurídicos')
  })

  it('"projetos de trabalho" lista todos, e a lista de projetos avisa que eles existem', async () => {
    const fala = await falaDe('quais os projetos de trabalho dele?')
    for (const { nome } of trabalhos) expect(fala).toContain(nome)
    expect(await falaDe('que projetos ele tem?')).toContain(`${trabalhos.length} sistemas`)
  })
})

describe('o chat e os projetos', () => {
  it.each(['abre os projetos', 'abre a tela de projetos', 'abre as aplicações', '/projetos', '/aplicacoes'])('%s abre a tela', async (frase) => {
    expect(await acoesDe(frase)).toEqual([['abrir', 'projetos']])
  })

  it('"fecha os projetos" fecha a tela, e perguntar por eles só responde', async () => {
    expect(await acoesDe('abre os projetos', 'fecha os projetos')).toEqual([['fechar', 'projetos']])
    for (const frase of ['que projetos ele tem?', 'mostra os projetos']) expect(await acoesDe(frase)).toEqual([])
  })

  it('"abre os projetos dele no github" continua sendo sobre os repositórios', async () => {
    expect(await falaDe('abre os projetos dele no github')).toContain('github.com/meunik')
  })

  it('Salem é o projeto; "quem é o Salem?" é o gato', async () => {
    for (const frase of ['o que é o salem?', 'abre o salem', 'me fala do salem']) expect(await falaDe(frase), frase).not.toContain('gato')
    for (const frase of ['quem é o Salem?', 'quantos anos tem o Salem?']) expect(await falaDe(frase), frase).toContain(DADOS.pessoal.pets)
  })

  it.each(['me fala do salem', 'qual o link do salem?', 'em que o salem foi feito?'])('%s fala só do Salem', async (frase) => {
    const fala = await falaDe(frase)
    for (const parte of ['Go, C#', 'salemdeck.com', 'Microsoft Store']) expect(fala).toContain(parte)
    expect(fala).not.toContain('SeilaColor')
  })

  it.each(['me fala do mptools', 'o que é o MP Tools?'])('%s diz que está em desenvolvimento', async (frase) => {
    const fala = await falaDe(frase)
    for (const parte of ['MpTools (em desenvolvimento)', 'mptools.marcospaulo.dev']) expect(fala).toContain(parte)
  })

  it('o projeto sozinho também diz a situação', async () => {
    const fala = await falaDe('que projetos ele tem?', 'me fala do segundo')
    for (const parte of ['Em desenvolvimento.', 'Electron', 'mptools.marcospaulo.dev']) expect(fala).toContain(parte)
    expect(fala).not.toContain('SeilaColor')
  })

  it('tecnologia e loja que só aparecem em projeto contam como dado', async () => {
    for (const frase of ['ele sabe c#?', 'ele usa go?', 'ele usa sqlite?', 'ele tem algo na microsoft store?']) expect(await falaDe(frase), frase).toContain('Salem')
    expect(await falaDe('ele usa c++?')).toContain('Não encontrei')
  })
})
