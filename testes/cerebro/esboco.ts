import assertSolto from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import type { Bloco, Chamada } from '@/tipos/cerebro'

/** O cérebro do esboço, rodando do próprio arquivo dele. É só leitura: serve de referência para o porte. */
interface CerebroDoEsboco {
  responder(texto: unknown, contexto?: unknown): Promise<{ fala: Bloco[]; acoes: object[]; sugestoes: string[]; chamadas: Chamada[] }>
  executar(chamadas: unknown, contexto?: unknown): object
  interpretar(texto: unknown, contexto?: unknown): object
  comandos(): object[]
  boasVindas(): object
  falaDeFalha(acao: object, resultado: object): Bloco[]
}
interface Janela {
  Cerebro: CerebroDoEsboco
  DADOS: object
  FERRAMENTAS: object[]
  PALAVRAS: string[]
}

const PASTA = path.resolve(import.meta.dirname, '../../esboco')

/** Troca de dentro para fora: expõe o vocabulário, que o esboço guarda em uma variável local. */
const comVocabulario = (codigo: string) => codigo.replace('raiz.Cerebro = {', 'raiz.PALAVRAS = Object.keys(VOCABULARIO); raiz.Cerebro = {')

export function lerEsboco(): Janela {
  const janela: Record<string, unknown> = { console, setTimeout, clearTimeout }
  janela.window = janela
  vm.createContext(janela)
  for (const nome of ['dados', 'ferramentas', 'cerebro']) {
    const codigo = fs.readFileSync(path.join(PASTA, `js/${nome}.js`), 'utf8')
    vm.runInContext(comVocabulario(codigo), janela, { filename: `${nome}.js` })
  }
  return janela as unknown as Janela
}

export type Funcao = 'responder' | 'executar' | 'interpretar'
export interface Gravacao {
  funcao: Funcao
  argumentos: unknown[]
  /** Quando `executar` recebeu a própria lista que uma resposta anterior devolveu: ela lembra de qual pergunta saiu. */
  origem?: Gravacao
  /** A resposta do esboço, em JSON. */
  resposta: string
}

const comoTexto = (valor: unknown) => JSON.stringify(valor) ?? 'undefined'
/** `memoria` é campo novo do porte: fica fora da comparação. */
export function emJson(resposta: unknown): string {
  return JSON.stringify(resposta, (chave, valor) => (chave === 'memoria' ? undefined : valor))
}

/** Roda o teste do esboço inteiro e grava cada chamada que ele faz ao cérebro: nenhuma frase das varreduras fica de fora. */
export async function gravarTesteDoEsboco(): Promise<Gravacao[]> {
  const { Cerebro, ...janela } = lerEsboco()
  const gravadas = new Map<string, Gravacao>()
  const deQuemE = new Map<unknown, Gravacao>()
  const gravar = (funcao: Funcao, argumentos: unknown[], resposta: object) => {
    const origem = deQuemE.get(argumentos[0])
    const chave = [funcao, ...argumentos.map(comoTexto), origem ? comoTexto(origem.argumentos) : ''].join('|')
    const gravada = gravadas.get(chave) ?? { funcao, argumentos: structuredClone(argumentos), origem, resposta: emJson(resposta) }
    gravadas.set(chave, gravada)
    if ('chamadas' in resposta) deQuemE.set(resposta.chamadas, gravada)
  }
  const espiao = new Proxy(Cerebro, {
    get(alvo, nome: keyof CerebroDoEsboco) {
      if (nome !== 'responder' && nome !== 'executar' && nome !== 'interpretar') return alvo[nome]
      return (...argumentos: unknown[]) => {
        const saida: object = Reflect.apply(alvo[nome], alvo, argumentos)
        if (nome !== 'responder') {
          gravar(nome, argumentos, saida)
          return saida
        }
        return Promise.resolve(saida).then((resposta: object) => {
          gravar(nome, argumentos, resposta)
          return resposta
        })
      }
    }
  })

  const codigo = fs.readFileSync(path.join(PASTA, 'testes/cerebro.test.mjs'), 'utf8')
  const semCabecalho = codigo.slice(codigo.indexOf('let falhas = 0'))
  const nomes = ['DADOS', 'FERRAMENTAS', 'Cerebro', 'fs', 'path', 'vm', 'assert', 'aqui', 'console', 'process']
  const calado = { log: () => {} }
  const processo = { exitCode: 0 }
  const rodar = new Function(...nomes, `return (async () => { ${semCabecalho} })()`)
  await rodar(janela.DADOS, janela.FERRAMENTAS, espiao, fs, path, vm, assertSolto, path.join(PASTA, 'testes'), calado, processo)
  return [...gravadas.values()]
}
