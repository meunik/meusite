import { DADOS } from '@/dados'
import { iconeDaAplicacao } from '@/icones/aplicacoes'
import type { Aba } from '../tipos'

/** As aplicações publicadas do Marcos, que no VSCode aparecem como extensões. */
export interface Extensao { id: string; nome: string; hostname: string; endereco: string; icone: string; imagem: boolean }

export const EXTENSOES: readonly Extensao[] = DADOS.aplicacoes.map((a) => ({
  id: a.hostname.split('.')[0] ?? a.id,
  nome: a.nome,
  hostname: a.hostname,
  endereco: a.url,
  ...iconeDaAplicacao(a)
}))

export function abaDaExtensao({ id, nome, endereco, icone, imagem }: Extensao): Aba {
  return { caminho: `extensao:${id}`, titulo: nome, icone, imagem, editor: 'quadro', endereco }
}
