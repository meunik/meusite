import assert from 'node:assert/strict'
import { afterEach, it, vi } from 'vitest'
import { executar, falaDeFalha, responder } from '@/cerebro'
import { memoriaVazia } from '@/cerebro/conversa/lembrar'
import type { ListaDeRepositorios, Repo } from '@/tipos/github'
import { Cerebro, dizer, hab } from './apoio'

/* O que é do porte, e não do esboço: fora da conta dos 812 casos. */

const FRASE = 'quais repositórios ele tem?'
const REPO: Repo = {
  nome: 'portifolio2',
  url: 'https://github.com/meunik/portifolio2',
  linguagem: 'Vue',
  descricao: '',
  atualizadoEm: null,
  extensao: 'vue',
  nomeArquivo: 'portifolio2.vue',
  estrelas: 0,
  forks: 0,
  arquivado: false,
  fork: false
}
const LISTA: ListaDeRepositorios = {
  estado: 'ok',
  erro: null,
  itens: [REPO]
}
const falarDosRepositorios = async (carregarRepositorios: () => Promise<ListaDeRepositorios>) =>
  Cerebro.falaEmTexto((await responder(FRASE, { carregarRepositorios })).fala)

afterEach(() => vi.useRealTimers())

it('C-16: a lista do GitHub que ainda não veio é esperada, e só por quem precisa dela', async () => {
  const carregar = vi.fn(async () => LISTA)
  assert.match(await falarDosRepositorios(carregar), /portifolio2 \(https/)
  await responder('ele sabe php?', { carregarRepositorios: carregar })
  await responder(FRASE, { carregarRepositorios: carregar, repositorios: LISTA })
  assert.equal(carregar.mock.calls.length, 1)
})

it('C-16: busca que rejeita, que lança ou que não volta em 6 s cai na fala sem a lista', async () => {
  const semLista = /^Não tenho a lista de repositórios agora/
  assert.match(await falarDosRepositorios(() => Promise.reject(new Error('sem rede'))), semLista)
  const queLanca = () => {
    throw new Error('quebrou')
  }
  assert.match(await falarDosRepositorios(queLanca), semLista)
  vi.useFakeTimers()
  const pendente = falarDosRepositorios(() => new Promise(() => {}))
  await vi.advanceTimersByTimeAsync(6000)
  assert.match(await pendente, semLista)
  assert.equal(vi.getTimerCount(), 0)
})

it('a memória que entra não é alterada: a resposta traz outra, com um turno a mais', async () => {
  const memoria = { ...memoriaVazia(), turno: 3, em: 10 }
  const depois = (await responder('ele sabe php?', { memoria, agora: 20 })).memoria
  assert.deepEqual(memoria, { ...memoriaVazia(), turno: 3, em: 10 })
  assert.deepEqual([depois.turno, depois.em, depois.foco, depois.porFamilia.tecnologia?.entidades], [4, 20, 'tecnologia', ['php']])
})

it('a lista de chamadas da resposta lembra a pergunta, mesmo depois de responder', async () => {
  const resposta = await responder('ele sabe php?')
  assert.match(Cerebro.falaEmTexto(executar(resposta.chamadas, null).fala), /^Sim, PHP/)
  assert.match(dizer([...resposta.chamadas]), /^Nos dados dele consta: PHP/)
  assert.match(dizer([hab('php')]), /^Nos dados dele consta: PHP/)
})

it('falaDeFalha diz o motivo que o sistema deu', () => {
  const acao = { tipo: 'limpar', rotulo: 'Limpar conversa' } as const
  assert.equal(
    Cerebro.falaEmTexto(falaDeFalha(acao, { ok: false, detalhe: 'O app não abriu.' })),
    'Não consegui fazer isso: O app não abriu.'
  )
  assert.match(Cerebro.falaEmTexto(falaDeFalha(acao, { ok: false, detalhe: '' })), /algo deu errado/)
})

it('nada em src/cerebro depende de Vue, Pinia, DOM ou janela, e nenhum arquivo passa de 200 linhas', () => {
  const fontes = import.meta.glob<string>('../../src/cerebro/**/*.ts', { query: '?raw', import: 'default', eager: true })
  for (const [arquivo, codigo] of Object.entries(fontes)) {
    // `arquivoSalvo` são só as regras do nome de um arquivo, em funções puras
    const importados = [...codigo.matchAll(/from '([^']+)'/g)].map((m) => m[1])
    for (const de of importados) assert.match(de, /^(\.|@\/(dados|tipos)(\/|$)|@\/utilitarios\/arquivoSalvo$)/, `${arquivo} importa ${de}`)
    assert.doesNotMatch(codigo, /\b(window|document|localStorage|navigator|globalThis)\./, arquivo)
    assert.doesNotMatch(codigo, /\bany\b|@ts-|console\.log/, arquivo)
    assert.ok(codigo.split('\n').length <= 201, `${arquivo} é longo demais`)
  }
})
