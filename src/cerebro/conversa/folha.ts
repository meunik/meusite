import type { Parametros } from '../tipos'
import type { Regra } from './continuacao'
import { DADOS } from '@/dados'
import { chamada } from '../leitura/chamadas'
import { soDescreveFolha } from '../leitura/folha'
import { SINONIMOS_SECAO, lerImpressao } from '../leitura/impressao'
import { clausula, tem, tirar } from '../texto/clausulas'
import { emPalavras, juntarLista } from '../texto/listas'
import { normalizar } from '../texto/normalizar'
import { PEDIDO } from '../vocabulario/pedidos'
import { resolvida, semAntecedente } from './continuacao'
import { emFoco } from './memoria'

const PRONOMES = emPalavras('isso ele ela esse essa este esta aqui pra mim agora o a de novo tudo quero pode')
const VOLTA = /(^| )(com|coloca|coloque|bota|poe|inclui|inclua|adiciona|mostra|deixa|volta)( |$)/
/** O que a impressão abre é o currículo: dele, dos assuntos dele e da própria tela de impressão. */
const DO_CURRICULO = ['emprego', 'tecnologia', 'formacao', 'idioma', 'projeto', 'impressao']

const nomeDe = (id: string) => DADOS.secoesCurriculo.find((s) => s.id === id)?.nome ?? id

function pedirFolha({ layout, ocultar = [], ...resto }: Parametros) {
  const parametros: Parametros = { ...resto }
  if (layout) parametros.layout = layout
  if (ocultar.length) parametros.ocultar = ocultar
  const modelo = DADOS.layoutsImpressao.find((l) => l.id === layout)?.nome
  const pergunta = `Imprime o currículo${modelo ? ` no modelo ${modelo}` : ''}${ocultar.length ? ` sem ${juntarLista(ocultar.map(nomeDe))}` : ''}`
  return resolvida(pergunta, chamada('imprimir_curriculo', parametros))
}

/** "imprime isso": só o currículo se imprime; de outra coisa, o chat diz isso e oferece a impressão dele. */
const imprimirIsso: Regra = ({ c, memoria }) => {
  if (!tem(c, PEDIDO.imprimir) || tirar(c.palavras, PEDIDO.imprimir.concat(PRONOMES)).length) return null
  if (!memoria.foco) return null
  const janela = emFoco(memoria, 'janela')?.entidades[0]
  if (janela ? ['curriculo', 'impressao'].includes(janela) : DO_CURRICULO.includes(memoria.foco)) {
    const { layout, ocultar } = (emFoco(memoria, 'impressao')?.chamada.parametros ?? {}) as Parametros
    return pedirFolha({ layout, ocultar })
  }
  return semAntecedente('impressao')
}

/** "sim", depois de "quer abrir a impressão dele?". */
export const aceitarImpressao: Regra = ({ texto, memoria }) => {
  if (memoria.opcoes !== 'impressao') return null
  return /^\s*(sim|quero|pode( ser)?|claro|isso|ok|bora|por favor|sim,? (por favor|quero|pode))\s*[.!]*\s*$/i.test(texto) ? pedirFolha({}) : null
}

function secoesDitas(frase: string): string[] {
  return DADOS.secoesCurriculo
    .filter((s) => tem({ frase }, [normalizar(s.nome)].concat((SINONIMOS_SECAO[s.id] || '').split('|').filter(Boolean))))
    .map((s) => s.id)
}

/** "no moderno", "tira os projetos", "volta os idiomas": muda a folha que já está aberta e guarda o resto. */
const mudarFolha: Regra = ({ c, memoria }) => {
  const anterior = memoria.foco === 'impressao' ? (memoria.porFamilia.impressao?.chamada.parametros as Parametros | undefined) : null
  if (!anterior || tem(c, PEDIDO.imprimir)) return null
  const { layout = anterior.layout, ocultar: antes = [] } = anterior
  const pedido = lerImpressao(c)
  const secoes = secoesDitas(c.frase)
  if (VOLTA.test(c.frase) && secoes.length && !pedido.ocultar) {
    const demais = tirar(c.palavras, emPalavras('com coloca coloque bota poe inclui inclua adiciona mostra deixa volta voltar de novo tambem'))
    if (demais.length > secoes.length * 2) return null
    return pedirFolha({ layout, ocultar: antes.filter((id) => !secoes.includes(id)) })
  }
  const descreve = soDescreveFolha(c) || soDescreveFolha(clausula(tirar(c.palavras, emPalavras('muda mude troca troque pro pra para coloca bota faz deixa'))))
  if (!descreve) return null
  const somente = tem(c, ['so', 'apenas', 'somente'])
  const ids = DADOS.secoesCurriculo.map((s) => s.id as string)
  const ocultar = somente && pedido.ocultar ? pedido.ocultar : ids.filter((id) => antes.includes(id) || pedido.ocultar?.includes(id))
  return pedirFolha({ ...pedido, layout: pedido.layout ?? layout, ocultar })
}

export const folha: Regra = (f) => imprimirIsso(f) ?? mudarFolha(f)
