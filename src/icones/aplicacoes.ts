import type { AplicacaoPublicada } from '@/tipos/dominio'

const imagens = import.meta.glob<string>('@/recursos/aplicacoes/*', { eager: true, query: '?url', import: 'default' })
/** Map, e não objeto: o nome do arquivo vem dos dados. */
const imagemPorArquivo = new Map(Object.entries(imagens).map(([caminho, url]) => [caminho.split('/').pop() ?? '', url]))

/** A imagem do QR Code era um traço preto, que some nos temas escuros: no lugar dela vai um desenho igual, na cor do tema. */
const DESENHOS = new Map([['1765055036423.png', 'lucide:scan-qr-code']])

/** O ícone de uma aplicação publicada. `imagem`: `icone` é o endereço de uma imagem. Aplicação nova sem imagem no projeto usa o neutro. */
export function iconeDaAplicacao({ icone }: Pick<AplicacaoPublicada, 'icone'>): { icone: string; imagem: boolean } {
  const imagem = imagemPorArquivo.get(icone ?? '')
  return { icone: imagem ?? DESENHOS.get(icone ?? '') ?? 'app:aplicacao', imagem: Boolean(imagem) }
}
