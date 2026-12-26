import type { ArquivoLido, AvisosAoVivo, FichaDeArquivo, RespostaDaLista, RespostaDeExcluir, RespostaDeSalvar, RespostaDoArquivo } from '@/tipos/arquivos'
import { tamanhoEmBytes } from '@/utilitarios/arquivoSalvo'

/** Os arquivos de 24 horas, no servidor do site (`servidor/`). Quem guarda o estado é a store do VSCode. */

const BASE = '/api'
const ESPERA = 12_000
/** O navegador só deixa terminar depois de a página fechar um envio menor que 64 KB. */
const MAXIMO_PARA_FECHAR = 60_000
const ESPERA_PARA_RELIGAR = 10_000
const SEM_RESPOSTA = 'O servidor de arquivos não respondeu. Tente de novo daqui a pouco.'

/** `status` 0: não houve resposta. `message` é texto pronto para mostrar. */
export class ErroDosArquivos extends Error {
  constructor(readonly status: number, mensagem: string) {
    super(mensagem)
  }
}

const ehFicha = (valor: unknown): valor is FichaDeArquivo => {
  const ficha = valor as Partial<FichaDeArquivo> | null
  return typeof ficha?.nome === 'string' && typeof ficha.pasta === 'string' &&
    [ficha.criadoEm, ficha.expiraEm, ficha.versao].every(Number.isFinite)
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
const doArquivo = (nome: string) => `/arquivos/${encodeURIComponent(nome)}`
const daPasta = (pasta: string) => `/pastas/${pasta.split('/').map(encodeURIComponent).join('/')}`

export const pedirLista = () =>
  pedir<RespostaDaLista>('/arquivos', ({ arquivos }) => Array.isArray(arquivos) && arquivos.every(ehFicha))

export const pedirArquivo = (nome: string) =>
  pedir<RespostaDoArquivo>(doArquivo(nome), ({ arquivo }) => ehFicha(arquivo) && typeof (arquivo as ArquivoLido).conteudo === 'string')

export const criarArquivo = (nome: string, pasta: string, conteudo: string) =>
  pedir<RespostaDeSalvar>('/arquivos', ({ arquivo }) => ehFicha(arquivo), enviar('POST', { nome, pasta, conteudo }))

/** `versao`: a do texto de onde a edição partiu. Recusa com 409 se o arquivo já tem outra. */
export const salvarArquivo = (nome: string, conteudo: string, versao: number) =>
  pedir<RespostaDeSalvar>(doArquivo(nome), ({ arquivo }) => ehFicha(arquivo), {
    ...enviar('PUT', { conteudo, versao }), keepalive: tamanhoEmBytes(conteudo) < MAXIMO_PARA_FECHAR
  })

export const renomearArquivo = (nome: string, novo: string) =>
  pedir<RespostaDeSalvar>(doArquivo(nome), ({ arquivo }) => ehFicha(arquivo), enviar('PATCH', { nome: novo }))
export const excluirArquivo = (nome: string) => pedir<RespostaDeExcluir>(doArquivo(nome), () => true, enviar('DELETE', {}))

/** `nova`: o caminho inteiro. Vale para as pastas de dentro também. */
export const renomearPasta = (pasta: string, nova: string) =>
  pedir<RespostaDaLista>(daPasta(pasta), ({ arquivos }) => Array.isArray(arquivos) && arquivos.every(ehFicha), enviar('PATCH', { pasta: nova }))
export const excluirPasta = (pasta: string) => pedir<RespostaDeExcluir>(daPasta(pasta), () => true, enviar('DELETE', {}))

/** Conta ao servidor quais arquivos esta página tem abertos. `canal`: o mesmo de `ouvirArquivos`. */
export const avisarAbertos = (canal: string, arquivos: string[]) => pedir('/vendo', () => true, enviar('POST', { canal, arquivos }))

type Ouvintes = { [T in keyof AvisosAoVivo]: (dados: AvisosAoVivo[T]) => void }

/** Fica ouvindo as mudanças dos arquivos. `canal` e `pessoa`: códigos de `sortearCodigo`, um da página e outro do navegador. Caiu, liga de novo sozinho, e a lista inteira volta a chegar. Devolve como parar. */
export function ouvirArquivos(canalDaPagina: string, pessoa: string, ouvintes: Ouvintes): () => void {
  let canal: EventSource | undefined
  let religar: ReturnType<typeof setTimeout> | undefined

  function ligar() {
    canal = new EventSource(`/api/ao-vivo?${new URLSearchParams({ canal: canalDaPagina, pessoa })}`)
    const escutar = <T extends keyof AvisosAoVivo>(nome: T) =>
      canal!.addEventListener(nome, ({ data }: MessageEvent<string>) => ouvintes[nome](JSON.parse(data)))
    escutar('lista')
    escutar('mudou')
    escutar('renomeou')
    escutar('vendo')
    escutar('saiu')
    // Queda de rede o navegador resolve; recusa do servidor ele trata como fim.
    canal.onerror = () => {
      if (canal?.readyState !== EventSource.CLOSED) return
      clearTimeout(religar)
      religar = setTimeout(ligar, ESPERA_PARA_RELIGAR)
    }
  }

  ligar()
  return () => {
    clearTimeout(religar)
    canal?.close()
  }
}
