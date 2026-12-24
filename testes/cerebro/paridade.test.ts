import assert from 'node:assert/strict'
import { beforeAll, it } from 'vitest'
import { FERRAMENTAS } from '@/cerebro/catalogo'
import { listarVocabulario } from '@/cerebro/vocabulario/registro'
import { parametrosExtras, topicosExtras } from '@/cerebro/catalogo/conversa'
import '@/cerebro/vocabulario'
import { Cerebro } from './apoio'
import { APARELHOS, EM_PARTES, PREMISSAS, ROTEIRO, VARIACOES, VISITANTES } from './frases'
import { emJson, gravarTesteDoEsboco, lerEsboco, type Gravacao } from './esboco'
import { MUDANCAS as MUDANCAS_ANTERIORES } from './mudancas'
import { comNovaRedacao, comTelaDeProjetos } from './redacao'
import { MUDANCAS_DA_PRESENCA } from './mudancasDaPresenca'

/** A mesma entrada no esboço e no porte tem de dar a mesma fala, as mesmas ações, sugestões e chamadas. */

const esboco = lerEsboco()
const MUDANCAS = [...MUDANCAS_ANTERIORES, ...MUDANCAS_DA_PRESENCA]
const daMudanca = new Set(MUDANCAS.map((m) => m.frase))
let gravadas: Gravacao[] = []

/** A pergunta de cada gravação: o texto do visitante, ou a `pergunta` do contexto em `executar`. */
function fraseDe({ funcao, argumentos }: Gravacao): unknown {
  if (funcao !== 'executar') return argumentos[0]
  const contexto = argumentos[1]
  // sem a pergunta, quem identifica a gravação são as próprias chamadas
  return contexto instanceof Object && 'pergunta' in contexto ? contexto.pergunta : JSON.stringify(argumentos[0])
}

/** As listas de chamadas que o porte devolveu, para reusar a própria lista onde o esboço reusou a dele. */
const listasDoPorte = new Map<Gravacao, unknown[]>()

/** As chamadas escritas à mão no teste do esboço usam o id antigo da tela. As outras voltam como vieram, a mesma lista. */
function comIdNovo(chamadas: unknown[]): unknown[] {
  const antes = JSON.stringify(chamadas)
  const depois = antes && comTelaDeProjetos(antes)
  return depois === antes ? chamadas : JSON.parse(depois)
}

async function doPorte(gravada: Gravacao): Promise<string> {
  const { funcao, origem } = gravada
  const [entrada, contexto] = gravada.argumentos
  if (funcao === 'interpretar') return emJson(Cerebro.interpretar(entrada, contexto))
  const lista = origem ? listasDoPorte.get(origem) : undefined
  const resposta =
    funcao === 'executar' ? Cerebro.executar(lista ?? comIdNovo(entrada as unknown[]), contexto) : await Cerebro.responder(entrada, contexto)
  listasDoPorte.set(gravada, resposta.chamadas)
  return emJson(resposta)
}

type Mudanca = 'escolha' | 'acao' | 'fala'

/** O que mudou em uma resposta: a escolha (ferramenta ou parâmetro), a ação ou só o que é dito. null: nada. */
function oQueMudou({ funcao, resposta: gravada }: Gravacao, doPorte: string): Mudanca | null {
  const resposta = comNovaRedacao(gravada, doPorte)
  if (doPorte === resposta) return null
  if (funcao === 'interpretar') return 'escolha'
  const [antes, agora] = [JSON.parse(resposta), JSON.parse(doPorte)]
  if (JSON.stringify(antes.chamadas) !== JSON.stringify(agora.chamadas)) return 'escolha'
  return JSON.stringify(antes.acoes) !== JSON.stringify(agora.acoes) ? 'acao' : 'fala'
}

/** As entradas de mudancas.ts pela mudança mais funda de cada uma, para a revisão do CTO. */
function relatarMudancas(mudaram: Map<string, Set<Mudanca>>) {
  const listas: Record<Mudanca, string[]> = { escolha: [], acao: [], fala: [] }
  for (const [frase, tipos] of mudaram) listas[tipos.has('escolha') ? 'escolha' : tipos.has('acao') ? 'acao' : 'fala'].push(frase)
  const titulos = {
    escolha: 'mudam a escolha de ferramenta ou parâmetro',
    acao: 'mudam a ação, com a mesma escolha',
    fala: 'mudam só a fala'
  }
  for (const tipo of ['escolha', 'acao', 'fala'] as const) {
    console.log([`  (mudancas.ts: ${listas[tipo].length} ${titulos[tipo]})`, ...listas[tipo].map((f) => `    ${f}`)].join('\n'))
  }
}

function semDiferenca(diferencas: string[], total: number, oQue: string) {
  console.log(`  (${total} ${oQue})`)
  assert.equal(diferencas.length, 0, `${diferencas.length} diferenças\n${diferencas.slice(0, 20).join('\n')}`)
}

beforeAll(async () => {
  gravadas = await gravarTesteDoEsboco()
}, 120_000)

it('tudo o que o teste do esboço pergunta sai igual no porte', async () => {
  const diferencas: string[] = []
  const mudaram = new Map<string, Set<Mudanca>>()
  for (const gravada of gravadas) {
    const frase = fraseDe(gravada)
    const resposta = await doPorte(gravada)
    if (typeof frase === 'string' && daMudanca.has(frase)) {
      // a escolha das ferramentas pode ser a mesma e só a fala mudar: basta uma das funções responder diferente
      const mudou = oQueMudou(gravada, resposta)
      if (mudou) mudaram.set(frase, (mudaram.get(frase) ?? new Set<Mudanca>()).add(mudou))
    } else if (resposta !== comNovaRedacao(gravada.resposta, resposta)) {
      diferencas.push(`${gravada.funcao} ${JSON.stringify(gravada.argumentos)}\n  esboço: ${gravada.resposta}\n  porte:  ${resposta}`)
    }
  }
  assert.ok(gravadas.length > 5000, 'a gravação do teste do esboço veio incompleta')
  semDiferenca(diferencas, gravadas.length, 'chamadas gravadas do teste do esboço')
  relatarMudancas(mudaram)
  for (const { frase } of MUDANCAS) assert.ok(mudaram.has(frase), `está em mudancas.ts, mas não mudou: ${frase}`)
})

it('mudancas.ts: toda entrada tem justificativa escrita e aparece uma vez só', () => {
  assert.equal(daMudanca.size, MUDANCAS.length, 'há frase repetida em mudancas.ts')
  for (const { frase, motivo } of MUDANCAS) assert.ok(motivo.trim().length >= 20, `sem justificativa: ${frase}`)
})

const CONTEXTO = {
  tema: 'dracula',
  temas: [
    { id: 'seilaColor', nome: 'SeilaColor', tipo: 'escuro' },
    { id: 'light', nome: 'Light', tipo: 'claro' },
    { id: 'dracula', nome: 'Dracula', tipo: 'escuro' }
  ],
  janelas: ['marcos-code', 'curriculo', 'fotos', 'vscode'].map((app, i) => ({
    id: `j${i}`,
    app,
    titulo: app,
    estado: (['normal', 'normal', 'minimizada', 'maximizada'] as const)[i],
    ativa: i === 3
  })),
  repositorios: {
    estado: 'ok',
    erro: null,
    itens: [{ nome: 'portifolio2', url: 'https://github.com/meunik/portifolio2', linguagem: 'Vue', descricao: '', atualizadoEm: '' }]
  }
}

it('as mesmas frases, com janelas abertas, outros temas, repositórios carregados e poucos apps', async () => {
  const frases = [...new Set(gravadas.filter((g) => g.funcao === 'responder').map((g) => g.argumentos[0]))]
  const diferencas: string[] = []
  const poucosApps = { ...CONTEXTO, apps: ['vscode', 'curriculo'], tema: 'light' }
  const dasTabelas = new Set<unknown>([
    ...ROTEIRO.map((l) => l[1]),
    ...[...VARIACOES, ...VISITANTES, ...PREMISSAS, ...APARELHOS, ...EM_PARTES].map((l) => l[0])
  ])
  let total = 0
  for (const frase of frases) {
    if (typeof frase === 'string' && daMudanca.has(frase)) continue
    for (const contexto of dasTabelas.has(frase) ? [CONTEXTO, poucosApps] : [CONTEXTO]) {
      total++
      const resposta = emJson(await Cerebro.responder(frase, structuredClone(contexto)))
      const certa = comNovaRedacao(emJson(await esboco.Cerebro.responder(frase, structuredClone(contexto))), resposta)
      if (certa !== resposta) diferencas.push(`${JSON.stringify(frase)}\n  esboço: ${certa}\n  porte:  ${resposta}`)
    }
  }
  semDiferenca(diferencas, total, 'perguntas com contexto')
})

it('catálogo, comandos, boas-vindas e fala de falha são os mesmos', () => {
  // ferramenta nova (T-216, T-217) entra no fim da lista, e tópico e parâmetro novos entram por topicosExtras e parametrosExtras
  const semExtras = (chave: string, valor: unknown) => {
    if (Object.hasOwn(parametrosExtras, chave)) return undefined
    return Array.isArray(valor) ? valor.filter((v) => !topicosExtras.includes(v)) : valor
  }
  const doPorte = JSON.stringify(FERRAMENTAS.slice(0, esboco.FERRAMENTAS.length), semExtras)
  assert.deepEqual(JSON.parse(doPorte), JSON.parse(comTelaDeProjetos(JSON.stringify(esboco.FERRAMENTAS))))
  assert.equal(emJson(Cerebro.comandos()), comTelaDeProjetos(emJson(esboco.Cerebro.comandos())))
  assert.equal(emJson(Cerebro.boasVindas()), emJson(esboco.Cerebro.boasVindas()))
})

it('o vocabulário tem as mesmas palavras, na mesma ordem: a correção de digitação depende dela', () => {
  // palavra nova só pode entrar depois das do esboço
  assert.deepEqual(listarVocabulario().slice(0, esboco.PALAVRAS.length), [...esboco.PALAVRAS])
})
