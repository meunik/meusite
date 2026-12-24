import type { Album, Foto } from '@/tipos/arquivos'

/** As fotos, pelo servidor do site: o endereço delas não deixa que apareçam em outra página (`servidor/fotos.ts`). */
const BASE = '/api/fotos'
const ESPERA = 30_000

const ehFoto = (valor: unknown): valor is Foto => {
  const foto = valor as Partial<Foto> | null
  return typeof foto?.id === 'string' && Number.isFinite(foto.proporcao) && foto.proporcao! > 0
    && (foto.ano === undefined || Number.isInteger(foto.ano))
}

export async function pedirAlbum(): Promise<Album> {
  const resposta = await fetch(BASE, { signal: AbortSignal.timeout(ESPERA) })
  if (!resposta.ok) throw new Error('O servidor de fotos não respondeu.')
  const album = await resposta.json() as Album
  if (!Array.isArray(album?.fotos) || !album.fotos.every(ehFoto)) throw new Error('A resposta do servidor de fotos não veio como devia.')
  return album
}

export const enderecoDaFoto = (id: string, tamanho: 'miniatura' | 'previa'): string => `${BASE}/${encodeURIComponent(id)}/${tamanho}`
