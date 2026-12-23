import type { Clausula } from '../tipos'
import type { Regra } from './continuacao'
import { OUTROS_APARELHOS, REGISTROS, registrosDoItem } from '../conhecimento/aparelhos'
import { ATRIBUTOS } from '../conhecimento/atributos'
import { MARCAS } from '../conhecimento/marcas'
import { empresasCitadas } from '../leitura/empresas'
import { pedirSetup } from '../leitura/chamadas'
import { assuntoSemDados } from '../leitura/semDados'
import { aparelhosCitados, atributosCitados, categoriasCitadas, citaPC } from '../leitura/setup/citados'
import { tecnologiasCitadas } from '../leitura/tecnologias'
import { clausula, tem } from '../texto/clausulas'
import { contem } from '../texto/normalizar'
import { emPalavras, unicos } from '../texto/listas'
import { resolvida } from './continuacao'
import { emFoco } from './memoria'

/** Marcas que se chutam e que não estão no setup: as que estão vêm de `MARCAS`. */
const OUTRAS_MARCAS = emPalavras(
  'amd intel nvidia samsung apple dell acer hp lenovo logitech razer redragon philips sony jbl xiaomi gigabyte asrock zotac galax evga sandisk toshiba crucial adata microsoft multilaser motorola'
)
/** Qualidades que os dados podem não trazer: o registro sai, com o aviso de que o resto não se sabe. */
const QUALIDADES = emPalavras(
  'curvo curva mecanico mecanica gamer bom boa caro cara novo nova rapido rapida silencioso leve pesado grande pequeno original touch usado usada confortavel ergonomica ergonomico'
)
const PEDE_FICHA =
  /^((qual|quais|que|me (diz|fala)|sabe) )?((e|foi|sao) )?((o|a|os|as) )?(marca|modelo|fabricante|nome|especificacoes|configuracao|detalhes)( (completo|exato|d(el[ea]s?|iss[oa]|ess[ea]|[oa] (primeir|segund|terceir)[oa])))?$/
const AFIRMA = /^(ele |ela |eles |elas |isso |ess[ea] |[oa] (?:primeir|segund|terceir|outr)[oa] )?(nao )?(e|sao|era|tem)( (um|uma|da|de|do|o|a))? (.+)$/

/** O valor dito é de um tipo que se reconhece: marca, número com unidade, outro aparelho. */
function valorConhecido(c: Clausula): boolean {
  return c.palavras.some((p) => p.n in MARCAS || /^\d+([a-z]+)?$|^[a-z]{1,4}\d+$/.test(p.n)) || tem(c, [...OUTRAS_MARCAS, ...OUTROS_APARELHOS])
}

/** "é amd, né?", "são 32gb?", "qual a marca?", logo depois de falar de um item do setup: a resposta é sobre esse item,
 * mesmo que a palavra exista no nome de outra peça. */
export const valor: Regra = ({ c, memoria, texto }) => {
  const lembrada = emFoco(memoria, 'setup')
  if (!lembrada || empresasCitadas(c).length || tecnologiasCitadas(c).length || citaPC(c) || assuntoSemDados(c)) return null
  // em "é da samsung?" a marca é um palpite sobre o item, e não o nome de outro aparelho
  const dito = c.frase.match(AFIRMA)
  const semMarca = dito ? clausula(c.palavras.filter((p) => !OUTRAS_MARCAS.includes(p.n))) : c
  if (categoriasCitadas(semMarca).length || aparelhosCitados(semMarca).some((r) => !lembrada.entidades.includes(r.nome))) return null
  const registros = REGISTROS.filter((r) => lembrada.entidades.includes(r.nome))
  const [item, ...demais] = unicos(registros.map((r) => r.item))
  if (!item || demais.length) return null
  const nomeados = item === 'outros' || registros.length < registrosDoItem(item).length ? registros : []
  const dono = item === 'outros' ? `o ${registros[0].nome}` : ATRIBUTOS[item]?.[0]
  if (PEDE_FICHA.test(c.frase) && !atributosCitados(c).length)
    return resolvida(`${texto.replace(/[\s?.!]+$/, '')} d${dono}?`, pedirSetup([item], nomeados, []))
  if (!dito || c.palavras.length > 7) return null
  const conhecido = valorConhecido(c) || atributosCitados(c).length > 0
  if (dito[3] !== 'tem' && !conhecido && !tem(c, QUALIDADES)) return null
  // "tem rgb?" só fica no item se o nome dele diz; "tem ipad?" é outra pergunta
  const verbo = dito[3] === 'tem' ? 'tem' : 'é'
  const emGigas = /(^| )\d+ ?gb( |$)/.test(c.frase)
  if (verbo === 'tem' && !emGigas && !registros.some((r) => r.chaves.some((k) => contem(c.frase, k)))) return null
  // em disco, "500gb" é o tamanho dele, e não a memória
  const atributos = !conhecido ? ['outro'] : emGigas && item === 'armazenamento' ? [] : atributosCitados(c)
  const pergunta = `${dono} dele ${dito[2] ? 'não ' : ''}${verbo} ${dito.at(-1)}${verbo === 'tem' && emGigas && !contem(c.frase, 'ram') ? ' de ram' : ''}?`
  return resolvida(pergunta, pedirSetup([item], nomeados, atributos))
}
