import { DADOS } from '@/dados'
import type { Aba } from '../tipos'

/** As aplicações publicadas do Marcos, que no VSCode aparecem como extensões. */
export interface Extensao { id: string; nome: string; hostname: string; endereco: string; imagem?: string }

const IMAGENS = import.meta.glob<string>('@/recursos/aplicacoes/*', { eager: true, query: '?url', import: 'default' })
const imagemDe = (arquivo?: string | null) => Object.entries(IMAGENS).find(([caminho]) => arquivo && caminho.endsWith(`/${arquivo}`))?.[1]

export const EXTENSOES: readonly Extensao[] = DADOS.aplicacoes.map((a) => ({
  id: a.hostname.split('.')[0] ?? a.id,
  nome: a.nome,
  hostname: a.hostname,
  endereco: a.url,
  imagem: imagemDe(a.icone)
}))

export function abaDaExtensao({ id, nome, endereco, imagem }: Extensao): Aba {
  return { caminho: `extensao:${id}`, titulo: nome, icone: imagem ?? 'app:aplicacao', imagem: Boolean(imagem), editor: 'quadro', endereco }
}
