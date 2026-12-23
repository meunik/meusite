import type { Continuacao, Regra } from './continuacao'
import { nomeNaTela, nomesDaFamilia } from '../conhecimento/familias'
import { chamada } from '../leitura/chamadas'
import { tirar } from '../texto/clausulas'
import { emPalavras } from '../texto/listas'
import { resolvida, semAntecedente } from './continuacao'
import { emFoco } from './memoria'

const LINK = /(^| )(links?|url|urls|site|sites|endereco|enderecos|pagina|repositorio|repo)( |$)/
/** Sem dizer de qual, "tem site?" e "tem repositório?" podem ser do Marcos. "Link" é do que se acabou de mostrar. */
const SO_LINK = /(^| )(links?|url|urls)( |$)/
const MOLDURA = emPalavras(
  'link links url urls site sites endereco enderecos pagina repositorio repo tem qual quais cade o a os as e do da de dos das desse dessa deste desta desses dessas deles delas nele nela dele dela me passa manda mostra ve ver quero queria pra por favor projeto projetos app apps aplicacao aplicacoes todos todas cada um uma ele isso ai mim onde fica'
)
const ORDINAL = /^(primeir|segund|terceir|quart|quint|ultim)[oa]$/
const ORDINAIS = ['primeir', 'segund', 'terceir', 'quart', 'quint']

function linksDe(familia: 'projeto' | 'aplicacao', nomes: string[]): Continuacao {
  if (familia === 'projeto') {
    const pergunta = nomes.length === 1 ? `Qual o link do projeto ${nomes[0]}?` : 'Quais os links dos projetos dele?'
    return resolvida(pergunta, chamada('consultar_projeto', { projetos: nomes, pediu_link: true }))
  }
  return nomes.length === 1
    ? resolvida(`Qual o link do ${nomeNaTela('aplicacao', nomes[0])}?`, chamada('listar_aplicacoes', { aplicacao: nomes[0] }))
    : resolvida('Quais os links das aplicações dele?', chamada('listar_aplicacoes'))
}

/** "tem link?", "qual o link do segundo?", depois de projetos ou aplicações: o endereço é um atributo do item. */
export const link: Regra = ({ c, memoria }) => {
  const familia = (['projeto', 'aplicacao'] as const).find((f) => emFoco(memoria, f))
  if (!familia || !LINK.test(c.frase)) return null
  const dita = c.palavras.find((p) => ORDINAL.test(p.n))
  const outro = /(^| )outr[oa]( |$)/.test(c.frase)
  if (tirar(c.palavras, [...MOLDURA, dita?.n ?? '', 'outro', 'outra']).length) return null
  if (!dita && !outro && !SO_LINK.test(c.frase)) return null
  const { entidades = [], mostrado = [] } = memoria.porFamilia[familia] ?? {}
  const lista = mostrado.length > 1 ? mostrado : nomesDaFamilia(familia)
  if (dita) {
    const nome = lista[/^ultim/.test(dita.n) ? lista.length - 1 : ORDINAIS.findIndex((o) => dita.n.startsWith(o))]
    return nome ? linksDe(familia, [nome]) : semAntecedente(familia)
  }
  if (outro) {
    const restantes = lista.filter((nome) => !entidades.includes(nome))
    return restantes.length === 1 ? linksDe(familia, restantes) : semAntecedente(familia)
  }
  const plural = /(^| )(links|urls|todos|todas|cada|deles|delas)( |$)/.test(c.frase)
  return linksDe(familia, plural ? lista : entidades)
}
