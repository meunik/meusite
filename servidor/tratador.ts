import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { MAXIMO_DO_CONTEUDO } from '../src/utilitarios/arquivoSalvo'
import { criarAoVivo } from './aoVivo'
import { criarFotos, type Fotos } from './fotos'
import { criarGuarda, type Guarda } from './guarda'
import { Recusa } from './recusa'
import { criarRitmo } from './ritmo'

const UM_MINUTO = 60 * 1000
const UMA_HORA = 60 * UM_MINUTO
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
  // O VSCode salva sozinho umas duas vezes por segundo enquanto se escreve, e uma casa inteira pode ter o mesmo endereço.
  const podeSalvar = criarRitmo(600, UM_MINUTO, relogio)
  const podeMexer = criarRitmo(60, UM_MINUTO, relogio)
  const podeAvisar = criarRitmo(300, UM_MINUTO, relogio)
  const aoVivo = criarAoVivo(guarda, relogio)

  function conferirRitmo(passar: ReturnType<typeof criarRitmo>, pedido: IncomingMessage): void {
    conferirOrigem(pedido)
    if (!passar(quemPede(pedido))) throw new Recusa(429, 'Muitos pedidos em pouco tempo. Tente daqui a pouco.')
  }

  /** Trocar o nome e excluir, de um arquivo ou de uma pasta inteira. */
  async function mexer(pedido: IncomingMessage, resposta: ServerResponse, assunto: string, qual: string): Promise<void> {
    conferirRitmo(podeMexer, pedido)
    const ehPasta = assunto === 'pastas'
    if (pedido.method === 'DELETE') {
      const quantos = ehPasta ? await guarda.excluirPasta(qual) : (await guarda.excluir(qual), 1)
      return responder(resposta, 200, { quantos, agora: relogio() })
    }
    const corpo = await lerCorpo(pedido)
    if (ehPasta) return responder(resposta, 200, { arquivos: await guarda.renomearPasta(qual, corpo.pasta), agora: relogio() })
    responder(resposta, 200, { arquivo: await guarda.renomear(qual, corpo.nome), agora: relogio() })
  }

  async function arquivos(pedido: IncomingMessage, resposta: ServerResponse, nome: string | undefined): Promise<void> {
    const metodo = pedido.method
    if (metodo === 'GET') {
      if (nome === undefined) return responder(resposta, 200, { arquivos: await guarda.listar(), agora: relogio() })
      return responder(resposta, 200, { arquivo: await guarda.ler(nome), agora: relogio() })
    }
    const criando = metodo === 'POST' && nome === undefined
    if (!criando && !(metodo === 'PUT' && nome !== undefined)) throw new Recusa(405, 'Pedido não atendido.')
    conferirRitmo(criando ? podeCriar : podeSalvar, pedido)
    const corpo = await lerCorpo(pedido)
    if (criando) return responder(resposta, 201, { arquivo: await guarda.criar(corpo.nome, corpo.conteudo, corpo.pasta), agora: relogio() })
    responder(resposta, 200, { arquivo: await guarda.salvar(nome!, corpo.conteudo, corpo.versao), agora: relogio() })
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
    const { pathname, searchParams } = new URL(pedido.url ?? '/', 'http://site')
    if (!pathname.startsWith('/api/')) return false
    try {
      const [assunto, ...resto] = pathname.slice('/api/'.length).split('/').filter(Boolean).map(decodeURIComponent)
      const mexendo = resto.length > 0 && (pedido.method === 'DELETE' || pedido.method === 'PATCH')
      if (mexendo && (assunto === 'pastas' || (assunto === 'arquivos' && resto.length === 1))) await mexer(pedido, resposta, assunto, resto.join('/'))
      else if (assunto === 'arquivos' && resto.length < 2) await arquivos(pedido, resposta, resto[0])
      else if (assunto === 'ao-vivo' && !resto.length) {
        if (pedido.method !== 'GET') throw new Recusa(405, 'Pedido não atendido.')
        await aoVivo.conectar(resposta, quemPede(pedido), searchParams.get('canal') ?? '', searchParams.get('pessoa') ?? '')
      } else if (assunto === 'vendo' && !resto.length && pedido.method === 'POST') {
        conferirRitmo(podeAvisar, pedido)
        const { canal, arquivos: abertos } = await lerCorpo(pedido)
        aoVivo.abrir(canal, abertos)
        responder(resposta, 200, { agora: relogio() })
      } else if (assunto === 'fotos') await imagens(pedido, resposta, resto)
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
