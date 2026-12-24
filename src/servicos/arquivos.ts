import type { ArquivoLido, FichaDeArquivo, RespostaDaCriacao, RespostaDaLista, RespostaDeSalvar, RespostaDoArquivo } from '@/tipos/arquivos'

/** Os arquivos de 24 horas, no servidor do site (`servidor/`). Quem guarda o estado é a store do VSCode. */

const BASE = '/api/arquivos'
const ESPERA = 12_000
const SEM_RESPOSTA = 'O servidor de arquivos não respondeu. Tente de novo daqui a pouco.'

/** `status` 0: não houve resposta. `message` é texto pronto para mostrar. */
export class ErroDosArquivos extends Error {
  constructor(readonly status: number, mensagem: string) {
    super(mensagem)
  }
}

const ehFicha = (valor: unknown): valor is FichaDeArquivo => {
  const ficha = valor as Partial<FichaDeArquivo> | null
  return typeof ficha?.nome === 'string' && Number.isFinite(ficha.criadoEm) && Number.isFinite(ficha.expiraEm)
}

async function pedir<T extends { agora: number }>(caminho: string, conferir: (corpo: T) => boolean, opcoes?: RequestInit): Promise<T> {
  let resposta: Response, corpo: T
  try {
    resposta = await fetch(BASE + caminho, { ...opcoes, signal: AbortSignal.timeout(ESPERA) })
    corpo = await resposta.json()
  } catch {
    throw new ErroDosArquivos(0, SEM_RESPOSTA)
  }
  if (!resposta.ok) throw new ErroDosArquivos(resposta.status, String((corpo as { erro?: unknown })?.erro ?? SEM_RESPOSTA))
  if (!Number.isFinite(corpo?.agora) || !conferir(corpo)) throw new ErroDosArquivos(0, SEM_RESPOSTA)
  return corpo
}

const enviar = (method: string, corpo: Record<string, unknown>): RequestInit =>
  ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
const doArquivo = (nome: string) => `/${encodeURIComponent(nome)}`

export const pedirLista = () =>
  pedir<RespostaDaLista>('', ({ arquivos }) => Array.isArray(arquivos) && arquivos.every(ehFicha))

export const pedirArquivo = (nome: string) =>
  pedir<RespostaDoArquivo>(doArquivo(nome), ({ arquivo }) => ehFicha(arquivo) && typeof (arquivo as ArquivoLido).conteudo === 'string')

export const criarArquivo = (nome: string, conteudo: string) =>
  pedir<RespostaDaCriacao>('', ({ arquivo, chave }) => ehFicha(arquivo) && typeof chave === 'string', enviar('POST', { nome, conteudo }))

export const salvarArquivo = (nome: string, conteudo: string, chave: string) =>
  pedir<RespostaDeSalvar>(doArquivo(nome), ({ arquivo }) => ehFicha(arquivo), enviar('PUT', { conteudo, chave }))
