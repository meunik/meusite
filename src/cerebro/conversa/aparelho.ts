import type { ChamadaInterna, Clausula, Parametros, Registro } from '../tipos'
import type { Continuacao, Regra } from './continuacao'
import type { Lembrada } from './memoria'
import { PECAS_DO_PC, REGISTROS, registrosDoItem } from '../conhecimento/aparelhos'
import { PALAVRAS_ATRIBUTO } from '../conhecimento/atributos'
import { empresasCitadas } from '../leitura/empresas'
import { tecnologiasCitadas } from '../leitura/tecnologias'
import { chamada, pedirSetup } from '../leitura/chamadas'
import { assuntoSemDados } from '../leitura/semDados'
import { aparelhosCitados, atributosCitados, categoriasCitadas, citaPC, registrosCitados } from '../leitura/setup/citados'
import { clausula, semVazias, tem } from '../texto/clausulas'
import { juntarLista, unicos } from '../texto/listas'
import { SETUP_ITENS } from '../vocabulario/setup'
import { resolvida } from './continuacao'
import { emFoco } from './memoria'

const registrosDe = (nomes: string[]): Registro[] => REGISTROS.filter((r, i) => nomes.includes(r.nome) && REGISTROS.findIndex((x) => x.nome === r.nome) === i)
/** Peça que é única não precisa do nome: o item já diz qual é. */
const comNome = (registros: Registro[]) => registros.filter((r) => r.item === 'outros' || registrosDoItem(r.item).length > 1)
const palavraDe = (pedido: string) => SETUP_ITENS[pedido]?.[0] ?? PALAVRAS_ATRIBUTO[pedido]?.[0] ?? pedido

/** Um item do setup pelo nome, e o que se quer dele. */
export function falarDoItem(nome: string, atributos: string[], pergunta?: string): Continuacao {
  const [registro] = registrosDe([nome])
  const porExtenso = pergunta ?? (atributos.length ? `Qual ${juntarLista(atributos.map(palavraDe))} do ${nome}?` : `Me fala do ${nome}`)
  return resolvida(porExtenso, pedirSetup([registro.item], comNome([registro]), atributos))
}

/** O que a última pergunta quis saber do aparelho: "quanto de ram?" vale para "e no <notebook>?". */
function pedidoAnterior({ itens = [], aparelhos = [], atributos = [] }: Parametros): string[] {
  if (atributos.length) return atributos.filter((a) => a !== 'outro' && a !== 'tempo')
  return aparelhos.length || itens.length !== 1 ? [] : itens.filter((i) => PECAS_DO_PC.includes(i))
}

function soNomeiaAparelho(c: Clausula): boolean {
  return !categoriasCitadas(c).length && !atributosCitados(c).length && c.palavras.length <= 6 && !tem(c, ['qual', 'quais', 'fala', 'que'])
}

function noutroAparelho(c: Clausula, lembrada: Lembrada): Continuacao | null {
  if (!soNomeiaAparelho(c)) return null
  const pedido = pedidoAnterior(lembrada.chamada.parametros)
  const aparelhos = aparelhosCitados(c)
  if (!pedido.length) return null
  if (aparelhos.length === 1) return falarDoItem(aparelhos[0].nome, pedido)
  const pecas = pedido.filter((p) => PECAS_DO_PC.includes(p))
  return citaPC(c) && pecas.length ? resolvida(`Qual ${juntarLista(pecas.map(palavraDe))} do PC?`, chamada('consultar_setup', { itens: pecas })) : null
}

function noMesmoItem(lembrada: Lembrada, atributos: string[], texto: string): Continuacao | null {
  const registros = registrosDe(lembrada.entidades)
  const itens = unicos(registros.map((r) => r.item))
  if (itens.length !== 1 || !atributos.length) return null
  const doItem: ChamadaInterna = pedirSetup(itens, registros.length === 1 ? comNome(registros) : [], atributos)
  const dono = registros.length === 1 ? registros[0].nome : palavraDe(itens[0])
  return resolvida(`${texto.replace(/[\s?.!]+$/, '')} do ${dono}?`, doItem)
}

/** "e no <notebook>?", "e a placa de vídeo?", "tem wifi?", "qual a cor dele?", logo depois de falar do setup. */
export const aparelho: Regra = ({ c, memoria, texto }) => {
  const lembrada = emFoco(memoria, 'setup')
  if (!lembrada || empresasCitadas(c).length) return null
  if (tecnologiasCitadas(c).some((t) => t !== 'macos' || !aparelhosCitados(c).length)) return null
  if (aparelhosCitados(c).length || citaPC(c)) return noutroAparelho(c, lembrada)
  if (assuntoSemDados(c)) return null
  const categorias = categoriasCitadas(c)
  const [unico, ...outros] = registrosDe(lembrada.entidades)
  const doAparelho = unico && !outros.length && unico.item === 'outros'
  if (categorias.length) {
    // "quanto de memória tem?", depois da placa de vídeo: é a dela, e não a do PC
    if (unico?.item === 'gpu' && !outros.length && categorias.join() === 'memoria' && !tem(c, ['ram']))
      return noMesmoItem(lembrada, ['memoria'], texto)
    // depois do <notebook>, "e a memória?" é a dele; "e o teclado?" é o do PC. O tamanho dito não escolhe a peça: pode ser premissa falsa
    const semNumeros = clausula(c.palavras.filter((p) => !/\d/.test(p.n)))
    const daPeca = doAparelho && !registrosCitados(semNumeros, []).length && categorias.every((i) => PECAS_DO_PC.includes(i)) && !tem(c, ['monitor', 'monitores'])
    return daPeca ? noMesmoItem(lembrada, unicos(categorias.concat(atributosCitados(c))), texto) : null
  }
  // "tem wifi?": a palavra também está no nome da peça de que se fala
  if (registrosCitados(c, []).some((r) => !lembrada.entidades.includes(r.nome))) return null
  return semVazias(c.palavras).length <= 5 ? noMesmoItem(lembrada, atributosCitados(c), texto) : null
}
