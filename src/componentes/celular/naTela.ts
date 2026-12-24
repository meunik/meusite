import { DADOS } from '@/dados'
import { daBarra, emOrdem } from '@/componentes/sistema/listas'
import { aplicacoes } from '@/sistema/registro'
import type { DefinicaoApp } from '@/tipos/aplicacoes'
import { enderecoSeguro } from '@/utilitarios/endereco'

/** Quantos fixos cabem na dock; os outros ficam na grade. */
export const NA_DOCK = 4

/** Um ícone da tela: aplicação do registro ou, com `endereco`, um site que abre fora daqui. */
export type ItemDaTela = Pick<DefinicaoApp, 'id' | 'titulo' | 'icone' | 'imagem' | 'dentroDe' | 'fixoNaBarra'> & { endereco?: string }

interface Guardado { ordemDaBarra: string[]; ordemDosIcones: string[]; fixacaoTrocada: string[] }

/** Onde o título do link é o usuário ou o endereço. */
const NOMES_DAS_REDES: Record<string, string> = { email: 'E-mail', instagram: 'Instagram' }

/** As redes do currículo viram ícones, como os aplicativos delas no celular. */
const redes: readonly ItemDaTela[] = DADOS.curriculo.links.flatMap(({ tipo, titulo, url, icone }) => {
  const endereco = enderecoSeguro(url)
  return endereco ? [{ id: `rede-${tipo}`, titulo: NOMES_DAS_REDES[tipo] ?? titulo, icone, endereco }] : []
})

/** Tudo o que tem ícone no celular. */
export const itensDaTela: readonly ItemDaTela[] = [...aplicacoes.filter((app) => app.noMenu !== false), ...redes]

/** Os fixos que cabem vão para a dock; todo o resto fica na grade. Nenhum aparece duas vezes. */
export function separar(itens: readonly ItemDaTela[], guardado: Guardado): { dock: ItemDaTela[]; grade: ItemDaTela[] } {
  const dock = emOrdem(guardado.ordemDaBarra, daBarra(itens, [], guardado.fixacaoTrocada)).slice(0, NA_DOCK)
  return { dock, grade: emOrdem(guardado.ordemDosIcones, itens.filter((item) => !dock.includes(item))) }
}
