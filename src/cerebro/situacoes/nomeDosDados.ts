import type { ChamadaInterna, Clausula } from '../tipos'
import type { Nome } from '../texto/presenca'
import { REGISTROS, registrosDoItem } from '../conhecimento/aparelhos'
import { CV } from '../conhecimento/dados'
import { nomeCurto } from '../conhecimento/empresas'
import { NOMES_DE_CARGOS, NOMES_DE_EMPRESAS, NOMES_DE_FORMACAO, NOMES_DE_IDIOMAS, NOMES_DE_PECAS, NOMES_DE_TECNOLOGIAS } from '../conhecimento/nomes'
import { chamada, curriculo, pedirSetup, verificar } from '../leitura/chamadas'
import { separarClausulas } from '../leitura/mensagem'
import { fraseDe, tirar } from '../texto/clausulas'
import { emPalavras, unicos } from '../texto/listas'
import { ausente, casaTudo, palavrasDe } from '../texto/presenca'
import { trechosCom, trechosSobre } from '../fala/trechos'
import { empresasCitadas } from '../leitura/empresas'
import { ABERTA, NEGACAO } from '../vocabulario/ligacao'

/** A moldura de quem pergunta por um nome: "ele tem X?", "X, certo?", "é X, né?". */
const MOLDURA = emPalavras(
  'ele dele marcos paulo tem usa usou usava era foi e fez faz estudou cursou fala sabe conhece trabalhou trabalhava ja o a os as um uma de do da no na em com la ne certo correto mesmo entao'
)

const SEM_RESPOSTA = ['nao_entendi', 'sem_informacao']

/** Os nomes do conjunto que casam com todas as palavras ditas. Com uma palavra de fora, a pergunta é outra. */
const casados = (dito: string, nomes: Nome[]) => nomes.filter((n) => casaTudo(dito, n)).map((n) => n.nome)

/** O item inteiro quando todos os registros dele casaram; senão, só os que casaram. */
function pedirPecas(nomes: string[]): ChamadaInterna[] {
  const registros = REGISTROS.filter((r) => nomes.includes(r.nome))
  return unicos(registros.map((r) => r.item)).map((item) => {
    const meus = registros.filter((r) => r.item === item)
    return pedirSetup([item], item === 'outros' || meus.length < registrosDoItem(item).length ? meus : [], [])
  })
}

const CONJUNTOS: [Nome[], (nomes: string[], dito: string) => ChamadaInterna[]][] = [
  [NOMES_DE_TECNOLOGIAS, (_, dito) => verificar([dito])],
  [NOMES_DE_CARGOS, (nomes) => [chamada('consultar_curriculo', { topico: 'cargo', empresas: CV.experiencia.filter((e) => nomes.includes(e.cargo)).map(nomeCurto) })]],
  [NOMES_DE_FORMACAO, () => [curriculo('formacao')]],
  [NOMES_DE_IDIOMAS, () => [curriculo('idiomas')]],
  [NOMES_DE_PECAS, pedirPecas],
  [NOMES_DE_EMPRESAS, (_, dito) => [chamada('consultar_curriculo', { topico: 'experiencia', empresa: dito })]]
]

function lerNome(c: Clausula): ChamadaInterna[] | null {
  const dito = fraseDe(tirar(c.palavras, MOLDURA))
  if (!palavrasDe(dito).length) return null
  for (const [nomes, chamadas] of CONJUNTOS) {
    const achados = casados(dito, nomes)
    if (achados.length) return chamadas(achados, dito)
  }
  return null
}

/** O que se pergunta de trabalho sem ser o assunto: "ele define X?", "ele já trabalhou com X?". */
const MOLDURA_DO_TEXTO = [
  ...MOLDURA,
  ...NEGACAO,
  ...emPalavras('fazia tinha teve define definia definiu trabalha atua atuou atuava cuidou cuidava mexeu mexia lida lidava participou ajudou ajudava entende sabia experiencia possui consegue alguma algum algo coisa')
]

/** O que sobra da pergunta para procurar no texto, só quando alguma frase do currículo traz tudo: "o que ele coordenou?",
 * "quantos sistemas?", "ele já fez migração de sistemas?". Vale também para a pergunta negada, porque a fala só mostra o
 * trecho. "Quando", "como", "quem" e "por que" pedem outra coisa. */
export function buscaNoTexto(c: Clausula, empresas: string[] = []): ChamadaInterna | null {
  const contando = /^(e )?quant[oa]s /.test(c.frase)
  const abre = contando ? ['quantos', 'quantas'] : /^(e )?(o )?que /.test(c.frase) ? ['que'] : []
  const daEmpresa = empresasCitadas(c).flatMap((e) => [...e.chaves, e.compacto]).sort((a, b) => b.length - a.length)
  const resto = tirar(tirar(c.palavras, daEmpresa), [...MOLDURA_DO_TEXTO, ...abre])
  if (resto.some((p) => ABERTA.includes(p.n) || p.n === 'por')) return null
  const procurado = fraseDe(resto)
  const exps = empresas.length ? CV.experiencia.filter((e) => empresas.includes(nomeCurto(e))) : undefined
  // uma palavra em comum não basta: "aceita trabalho remoto?" não é assunto do currículo
  if (!trechosSobre(procurado, exps, contando).inteiro) return null
  if (!contando && !abre.length && !empresas.length) return verificar([procurado])[0]
  return chamada('buscar_no_texto', { procurado, ...(empresas.length && { empresas }), ...(contando && { contando }) })
}

/** "ele usa <marca do mouse>?": quem usa uma peça não a "sabe". A pergunta é do setup, e não das tecnologias. */
function lerPecaUsada(c: Clausula, [ch, ...outras]: ChamadaInterna[]): ChamadaInterna[] | null {
  const termo = ch?.ferramenta === 'verificar_habilidade' && !outras.length && !empresasCitadas(c).length ? ch.parametros.termo : ''
  if (!termo || !/(^| )(usa|usava|usou|tem)( |$)/.test(c.frase) || !ausente(termo, NOMES_DE_TECNOLOGIAS) || trechosCom(termo).length) return null
  const pecas = casados(termo, NOMES_DE_PECAS)
  return pecas.length ? pedirPecas(pecas) : null
}

/** Última conferência antes de "não achei" e "não entendi": se tudo o que se perguntou é um nome que
 * está nos dados, ou é assunto do texto do currículo, a resposta é o que consta sobre ele. */
export function reconhecerNome(texto: string, chamadas: ChamadaInterna[]): ChamadaInterna[] {
  const semResposta = chamadas.every((ch) => SEM_RESPOSTA.includes(ch.ferramenta) && (ch.parametros.assunto ?? 'outro') === 'outro')
  const clausulas = separarClausulas(texto).filter((c) => tirar(c.palavras, MOLDURA).length)
  if (clausulas.length !== 1) return chamadas
  const [c] = clausulas
  if (!semResposta) return lerPecaUsada(c, chamadas) ?? chamadas
  const busca = buscaNoTexto(c)
  return lerNome(c) ?? (busca ? [busca] : chamadas)
}
