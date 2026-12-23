import { DADOS } from '@/dados'
import type { DefinicaoApp } from '@/tipos/aplicacoes'
import { paginaExterna } from './paginaExterna'

export interface Publicada { app: DefinicaoApp; endereco: string }

const imagens = import.meta.glob<string>('@/recursos/aplicacoes/*', { eager: true, query: '?url', import: 'default' })
/** Map, e não objeto: o nome do arquivo vem dos dados. */
const imagemPorArquivo = new Map(Object.entries(imagens).map(([caminho, url]) => [caminho.split('/').pop() ?? '', url]))

const APELIDOS = new Map([['fileshare', ['fs']], ['yd', ['youtube']], ['qr', ['qrcode']]])

/** As aplicações públicas do Marcos, na ordem dos dados. Aplicação nova sem imagem no projeto usa o ícone neutro. */
export const publicadas: readonly Publicada[] = [...DADOS.aplicacoes]
  .sort((a, b) => a.posicao - b.posicao)
  .map(({ hostname, nome, url, icone }, indice) => {
    const id = hostname.split('.')[0]
    const imagem = imagemPorArquivo.get(icone ?? '')
    const app = paginaExterna({
      id, titulo: nome, endereco: url,
      icone: imagem ?? 'app:aplicacao', imagem: Boolean(imagem),
      apelidos: APELIDOS.get(id), ordem: 71 + indice, naArea: false
    })
    return { app, endereco: url }
  })
