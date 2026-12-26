import { DADOS } from '@/dados'
import { iconeDaAplicacao } from '@/icones/aplicacoes'
import type { DefinicaoApp } from '@/tipos/aplicacoes'
import { paginaExterna } from './paginaExterna'

export interface Publicada { app: DefinicaoApp; endereco: string }

const APELIDOS = new Map([['fileshare', ['fs']], ['yd', ['youtube']], ['qr', ['qrcode']]])

/** As aplicações públicas do Marcos, na ordem dos dados. */
export const publicadas: readonly Publicada[] = [...DADOS.aplicacoes]
  .sort((a, b) => a.posicao - b.posicao)
  .map(({ hostname, nome, url, icone }, indice) => {
    const id = hostname.split('.')[0]
    const app = paginaExterna({
      id, titulo: nome, endereco: url,
      ...iconeDaAplicacao({ icone }),
      apelidos: APELIDOS.get(id), ordem: 71 + indice, naArea: false
    })
    return { app, endereco: url }
  })
