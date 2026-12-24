import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { MAXIMO_DO_CONTEUDO } from '../src/utilitarios/arquivoSalvo'
import { criarFotos, type Fotos } from './fotos'
import { criarGuarda, type Guarda } from './guarda'
import { Recusa } from './recusa'
import { criarRitmo } from './ritmo'

const UMA_HORA = 60 * 60 * 1000
/** O texto em JSON pode crescer até seis vezes (`\u0000`). */
const MAXIMO_DO_CORPO = MAXIMO_DO_CONTEUDO * 6 + 2000

export interface Partes { guarda: Guarda; fotos: Fotos; relogio?: () => number }

/** Pelo Cloudflare, o endereço do visitante vem num cabeçalho que ele mesmo escreve. */
function quemPede({ headers, socket }: IncomingMessage): string {
  return String(headers['cf-connecting-ip'] ?? headers['x-real-ip'] ?? socket.remoteAddress ?? '')
}

function responder(resposta: ServerResponse, status: number, corpo: unknown): void {
  resposta.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'
  })
  resposta.end(JSON.stringify(corpo))
}

async function lerCorpo(pedido: IncomingMessage): Promise<Record<string, unknown>> {
  const partes: Buffer[] = []
  let total = 0
  for await (const parte of pedido) {
    total += (parte as Buffer).length
    if (total > MAXIMO_DO_CORPO) throw new Recusa(413, `O arquivo pode ter até ${MAXIMO_DO_CONTEUDO / 1000} KB.`)
    partes.push(parte as Buffer)
  }
  try {
    const corpo: unknown = JSON.parse(Buffer.concat(partes).toString('utf8'))
    if (corpo && typeof corpo === 'object') return corpo as Record<string, unknown>
  } catch { /* cai na recusa */ }
  throw new Recusa(400, 'O pedido não chegou inteiro.')
}

/** Só a própria página escreve: outro site aberto no navegador do visitante não cria arquivo no nome dele. */
function conferirOrigem({ headers }: IncomingMessage): void {
  const deFora = headers['sec-fetch-site'] !== undefined && headers['sec-fetch-site'] !== 'same-origin'
  if (deFora || !headers['content-type']?.startsWith('application/json')) throw new Recusa(403, 'Pedido recusado.')
}

/** Atende `/api/`. Devolve `false` quando o endereço não é daqui. */
export function criarTratador({ guarda, fotos, relogio = Date.now }: Partes) {
  const podeCriar = criarRitmo(20, UMA_HORA, relogio)
  const podeSalvar = criarRitmo(600, UMA_HORA, relogio)

  async function arquivos(pedido: IncomingMessage, resposta: ServerResponse, nome: string | undefined): Promise<void> {
    const metodo = pedido.method
    if (metodo === 'GET') {
      if (nome === undefined) return responder(resposta, 200, { arquivos: await guarda.listar(), agora: relogio() })
      return responder(resposta, 200, { arquivo: await guarda.ler(nome), agora: relogio() })
    }
    const criando = metodo === 'POST' && nome === undefined
    if (!criando && !(metodo === 'PUT' && nome !== undefined)) throw new Recusa(405, 'Pedido não atendido.')
    conferirOrigem(pedido)
    if (!(criando ? podeCriar : podeSalvar)(quemPede(pedido))) throw new Recusa(429, 'Muitos arquivos em pouco tempo. Tente daqui a pouco.')
    const corpo = await lerCorpo(pedido)
    if (criando) return responder(resposta, 201, { ...await guarda.criar(corpo.nome, corpo.conteudo), agora: relogio() })
    responder(resposta, 200, { arquivo: await guarda.salvar(nome!, corpo.conteudo, corpo.chave), agora: relogio() })
  }

  async function imagens(pedido: IncomingMessage, resposta: ServerResponse, [id, tamanho]: string[]): Promise<void> {
    if (pedido.method !== 'GET') throw new Recusa(405, 'Pedido não atendido.')
    if (id === undefined) return responder(resposta, 200, await fotos.lista())
    const imagem = await fotos.imagem(id, tamanho ?? '')
    resposta.writeHead(200, {
      'Content-Type': imagem.headers.get('content-type')!, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff'
    })
    await pipeline(Readable.fromWeb(imagem.body as never), resposta)
  }

  return async function tratar(pedido: IncomingMessage, resposta: ServerResponse): Promise<boolean> {
    const { pathname } = new URL(pedido.url ?? '/', 'http://site')
    if (!pathname.startsWith('/api/')) return false
    try {
      const [assunto, ...resto] = pathname.slice('/api/'.length).split('/').filter(Boolean).map(decodeURIComponent)
      if (assunto === 'arquivos' && resto.length < 2) await arquivos(pedido, resposta, resto[0])
      else if (assunto === 'fotos') await imagens(pedido, resposta, resto)
      else throw new Recusa(404, 'Endereço desconhecido.')
    } catch (erro) {
      const recusa = erro instanceof Recusa ? erro : erro instanceof URIError ? new Recusa(400, 'Endereço inválido.') : null
      if (!recusa) console.error('servidor', erro)
      if (resposta.headersSent) resposta.destroy()
      else responder(resposta, recusa?.status ?? 500, { erro: recusa?.message ?? 'Algo deu errado no servidor.' })
    }
    return true
  }
}

/** O tratador de verdade, com os arquivos em `PASTA_DE_DADOS` (ou `.dados/`, fora do container). */
export const montarTratador = () => criarTratador({ guarda: criarGuarda(process.env.PASTA_DE_DADOS ?? '.dados'), fotos: criarFotos() })
