import type { ServerResponse } from 'node:http'
import type { AvisosAoVivo } from '../src/tipos/arquivos'
import type { Guarda } from './guarda'
import { Recusa } from './recusa'

/** Bem menos que os 30 s do nginx e os 100 s do Cloudflare: conexão calada seria cortada. */
const PULSO = 15_000
const MAXIMO_DE_CONEXOES = 300
const MAXIMO_POR_VISITANTE = 20
/** Quem lê devagar demais não pode encher a memória: cai, e o navegador conecta de novo sozinho. */
const MAXIMO_NA_FILA = 1_000_000
const CODIGO = /^[a-z0-9]{16,64}$/

/**
 * Um canal aberto com cada VSCode (Server-Sent Events), que conta as mudanças dos arquivos na hora. Vai só a ficha:
 * quem está com o arquivo aberto busca o texto, e os outros não recebem o que não pediram.
 */
export function criarAoVivo(guarda: Guarda, relogio: () => number = Date.now) {
  const conexoes = new Map<ServerResponse, string>()
  const canais = new Set<string>()
  let pulso: ReturnType<typeof setInterval> | undefined

  function escrever(resposta: ServerResponse, texto: string): void {
    if (resposta.destroyed) return
    if (resposta.writableLength > MAXIMO_NA_FILA) resposta.destroy()
    else resposta.write(texto)
  }
  const evento = <T extends keyof AvisosAoVivo>(nome: T, dados: AvisosAoVivo[T]) => `event: ${nome}\ndata: ${JSON.stringify(dados)}\n\n`
  const paraTodos = (texto: string) => conexoes.forEach((_, resposta) => escrever(resposta, texto))

  guarda.ouvir(({ tipo, ...dados }) => paraTodos(evento(tipo, { ...dados, agora: relogio() } as never)))

  const { presenca } = guarda
  /** Alguém abriu ou fechou um arquivo: todos veem o número novo, e os prazos que dependem disso são conferidos. */
  function contarPessoas(): void {
    paraTodos(evento('vendo', { pessoas: presenca.contar() }))
    guarda.conferir().catch((erro) => console.error('servidor', erro))
  }

  /** Listar também percebe o que venceu e o que foi apagado do disco, e isso vira aviso. */
  function pulsar(): void {
    paraTodos(': pulso\n\n')
    guarda.listar().catch((erro) => console.error('servidor', erro))
  }

  /** `canal` e `pessoa` são códigos sorteados no navegador. Sem eles a conexão só ouve. */
  async function conectar(resposta: ServerResponse, quem: string, canal = '', pessoa = ''): Promise<void> {
    const doVisitante = [...conexoes.values()].filter((outro) => outro === quem).length
    if (conexoes.size >= MAXIMO_DE_CONEXOES || doVisitante >= MAXIMO_POR_VISITANTE) throw new Recusa(503, 'Muitas conexões abertas agora.')
    // Entra antes de ler a lista: mudança feita no meio chega como aviso, em vez de se perder.
    conexoes.set(resposta, quem)
    const identificada = CODIGO.test(canal) && CODIGO.test(pessoa) && !canais.has(canal)
    if (identificada) {
      canais.add(canal)
      presenca.entrar(canal, pessoa)
    }
    pulso ??= setInterval(pulsar, PULSO)
    resposta.on('error', () => resposta.destroy()).on('close', () => {
      conexoes.delete(resposta)
      if (identificada) {
        canais.delete(canal)
        presenca.sair(canal)
        contarPessoas()
      }
      if (conexoes.size) return
      clearInterval(pulso)
      pulso = undefined
    })
    // `no-transform` e `X-Accel-Buffering`: nenhum servidor no caminho pode juntar os avisos para mandar depois.
    resposta.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no', 'X-Content-Type-Options': 'nosniff'
    })
    escrever(resposta, 'retry: 2000\n\n')
    escrever(resposta, evento('lista', { arquivos: await guarda.listar(), agora: relogio() }))
    escrever(resposta, evento('vendo', { pessoas: presenca.contar() }))
  }

  /** Os arquivos que a página do `canal` tem abertos agora. */
  function abrir(canal: unknown, nomes: unknown): void {
    if (!presenca.abrir(canal, nomes)) throw new Recusa(404, 'Esta conexão já caiu.')
    contarPessoas()
  }

  return { conectar, abrir }
}
