import { FOTOS } from '../src/dados/fotos'
import type { Album, Foto } from '../src/tipos/arquivos'
import { Recusa } from './recusa'

/**
 * As fotos moram num Immich que não deixa a página dele abrir dentro de outra (`X-Frame-Options`) nem as imagens
 * dele aparecerem em outro endereço (`Cross-Origin-Resource-Policy`). O servidor do site busca só o que o link público
 * já mostra a qualquer um, a lista e as imagens reduzidas, e entrega daqui. Nunca o arquivo original.
 */
const { origin: ORIGEM, pathname } = new URL(FOTOS.url)
const APELIDO = pathname.split('/').filter(Boolean).at(-1) ?? ''
const VALIDADE_DA_LISTA = 10 * 60 * 1000
const ESPERA = 15_000
const TAMANHOS = new Map([['miniatura', 'thumbnail'], ['previa', 'preview']])

interface Balde { id: string[]; ratio: number[]; isImage: boolean[]; isTrashed: boolean[] }

export function criarFotos(buscar: typeof fetch = fetch, relogio: () => number = Date.now) {
  let guardado: { em: number; album: Album } | null = null
  let emAndamento: Promise<Album> | null = null

  async function pedir(caminho: string, parametros: Record<string, string> = {}): Promise<Response> {
    const endereco = `${ORIGEM}/api/${caminho}?${new URLSearchParams({ ...parametros, slug: APELIDO })}`
    const resposta = await buscar(endereco, { signal: AbortSignal.timeout(ESPERA) }).catch(() => null)
    if (!resposta?.ok) throw new Recusa(502, 'O servidor de fotos não respondeu.')
    return resposta
  }

  async function montar(): Promise<Album> {
    const { album } = await (await pedir('shared-links/me')).json() as { album: { id: string; albumName: string; description: string } }
    const meses = await (await pedir('timeline/buckets', { albumId: album.id })).json() as { timeBucket: string }[]
    const baldes = await Promise.all(meses.map(async ({ timeBucket }) => ({
      ano: Number(timeBucket.slice(0, 4)) || undefined,
      ...await (await pedir('timeline/bucket', { albumId: album.id, timeBucket })).json() as Balde
    })))
    const fotos = baldes.flatMap(({ ano, id, ratio, isImage, isTrashed }) =>
      id.flatMap((item, i): Foto[] => (isImage[i] && !isTrashed[i] ? [{ id: item, proporcao: ratio[i] || 1, ano }] : [])))
    return { titulo: album.albumName, descricao: album.description.trim(), fotos }
  }

  /** Guardada por dez minutos. Se a busca nova falhar, vale a antiga. */
  async function lista(): Promise<Album> {
    if (guardado && relogio() - guardado.em < VALIDADE_DA_LISTA) return guardado.album
    emAndamento ??= montar().finally(() => { emAndamento = null })
    try {
      guardado = { em: relogio(), album: await emAndamento }
    } catch (erro) {
      if (!guardado) throw erro
    }
    return guardado.album
  }

  /** Só imagem que está no álbum: daqui não se chega a mais nada do servidor de fotos. */
  async function imagem(id: string, tamanho: string): Promise<Response> {
    const size = TAMANHOS.get(tamanho)
    if (!size || !(await lista()).fotos.some((foto) => foto.id === id)) throw new Recusa(404, 'Esta foto não está no álbum.')
    const resposta = await pedir(`assets/${id}/thumbnail`, { size })
    if (!resposta.headers.get('content-type')?.startsWith('image/')) throw new Recusa(502, 'O servidor de fotos não respondeu.')
    return resposta
  }

  return { lista, imagem }
}

export type Fotos = ReturnType<typeof criarFotos>
