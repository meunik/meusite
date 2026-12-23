import type { Clausula } from '../tipos'
import type { Continuacao, Regra } from './continuacao'
import type { MemoriaInterna } from './memoria'
import type { Familia } from '@/tipos/cerebro'
import { REGISTROS, registrosDoItem } from '../conhecimento/aparelhos'
import { nomeNaTela, nomesDaFamilia } from '../conhecimento/familias'
import { chamada, curriculo } from '../leitura/chamadas'
import { atributosCitados } from '../leitura/setup/citados'
import { tirar } from '../texto/clausulas'
import { emPalavras, unicos } from '../texto/listas'
import { falarDoItem } from './aparelho'
import { aspectoDaChamada, aspectoDe } from './aspecto'
import { resolvida, semAntecedente, temAssunto } from './continuacao'
import { falarDeEmprego } from './emprego'

const ORDINAIS = ['primeir', 'segund', 'terceir', 'quart', 'quint']
const LIGA = emPalavras(
  'me fala fale falar mais detalha conta conte sobre de do da no na o a e abre abrir abra mostra mostrar ver quero saber qual quais foi como esse essa item opcao emprego trabalho projeto aplicacao monitor da lista dessa desta desse deste nesse neste que ele era eu'
)
const ABRIR = /(^| )(abre|abrir|abra)( |$)/
const FALAVEIS: Familia[] = ['emprego', 'projeto', 'aplicacao', 'setup', 'formacao', 'idioma']

const seLista = (familia: Familia, lista: string[]) => (lista.length > 1 ? { familia, lista } : null)

/** A lista de que se fala: a que o esclarecimento ofereceu ou a última que apareceu na tela. */
function listaAberta({ foco, opcoes, porFamilia }: MemoriaInterna) {
  if (opcoes && FALAVEIS.includes(opcoes) && opcoes !== 'setup') return seLista(opcoes, nomesDaFamilia(opcoes))
  if (foco === 'janela') return porFamilia.aplicacao ? seLista('aplicacao', porFamilia.aplicacao.mostrado) : null
  return foco && FALAVEIS.includes(foco) ? seLista(foco, porFamilia[foco]?.mostrado ?? []) : null
}

function falarDe(familia: Familia, nome: string, abrir: boolean, topico: string | null, atributos: string[] = []): Continuacao {
  const naTela = nomeNaTela(familia, nome)
  switch (familia) {
    case 'emprego':
      return falarDeEmprego([nome], topico)
    case 'projeto':
      return resolvida(`Me fala do projeto ${naTela}`, chamada('consultar_projeto', abrir ? { projetos: [nome], pediu_link: true } : { projetos: [nome] }))
    case 'aplicacao':
      return abrir ? resolvida(`Abre o ${naTela}`) : resolvida(`Me fala do ${naTela}`, chamada('listar_aplicacoes', { aplicacao: nome }))
    case 'setup':
      return falarDoItem(nome, atributos)
    default:
      return resolvida(familia === 'idioma' ? 'Quais idiomas ele fala?' : 'Qual a formação dele?', curriculo(familia === 'idioma' ? 'idiomas' : 'formacao'))
  }
}

function sobra(c: Clausula, posicao: RegExp): boolean {
  return !!tirar(c.palavras, LIGA).filter((p) => !posicao.test(p.n)).length
}

const naPosicao: Regra = ({ c, memoria }) => {
  const dita = c.palavras.find((p) => /^(primeir|segund|terceir|quart|quint|ultim)[oa]$/.test(p.n))
  if (!dita || temAssunto(c)) return null
  const pedido = memoria.opcoes === 'emprego' ? aspectoDaChamada(memoria.ultima?.parametros) : null
  const topico = memoria.foco === 'emprego' || memoria.opcoes === 'emprego' ? (aspectoDe(c) ?? pedido) : null
  const doProjeto = memoria.foco === 'projeto' && aspectoDe(c) === 'tecnologias_do_emprego'
  const atributos = memoria.foco === 'setup' ? atributosCitados(c) : []
  if (!doProjeto && !atributos.length && (!topico || topico === pedido) && sobra(c, new RegExp(`^${dita.n}$`))) return null
  // o chat acabou de mostrar as opções: "o primeiro" é o do alto delas
  const daLista = /(^| )lista( |$)/.test(c.frase) || memoria.opcoes === 'emprego'
  const ponta = /^(primeir|ultim)/.test(dita.n)
  // "o primeiro emprego" é o mais antigo, e não o primeiro da lista
  if (ponta && /(^| )(emprego|trabalho)( |$)/.test(c.frase) && !daLista) return null
  const aberta = listaAberta(memoria)
  if (!aberta) return semAntecedente('geral')
  const { familia, lista } = aberta
  // na lista de empregos, "o primeiro" pode ser o do alto ou o mais antigo
  if (ponta && familia === 'emprego' && !daLista) return semAntecedente('emprego', topico)
  const em = /^ultim/.test(dita.n) ? lista.length - 1 : ORDINAIS.findIndex((o) => dita.n.startsWith(o))
  return lista[em] ? falarDe(familia, lista[em], ABRIR.test(c.frase), topico, atributos) : semAntecedente(familia, topico)
}

/** "e a outra?": a que sobrou. Quando as duas já saíram, elas saem de novo, com o nome de cada uma. */
const aOutra: Regra = ({ c, memoria }) => {
  if (!/(^| )outr[oa]$/.test(c.frase) || sobra(c, /^outr[oa]$/)) return null
  const { foco } = memoria
  if (!foco || !FALAVEIS.includes(foco)) return semAntecedente('geral')
  const { entidades = [], mostrado = [], chamada: anterior } = memoria.porFamilia[foco] ?? {}
  if (foco === 'formacao' || foco === 'idioma') return falarDe(foco, '', false, null)
  const doMesmoTipo = foco === 'setup' ? REGISTROS.filter((r) => entidades.includes(r.nome)).flatMap((r) => registrosDoItem(r.item).map((x) => x.nome)) : []
  const lista = mostrado.length > 1 ? mostrado : unicos(foco === 'projeto' ? nomesDaFamilia('projeto') : doMesmoTipo)
  const restantes = lista.filter((nome) => !entidades.includes(nome))
  const atributos = anterior?.parametros.atributos
  return restantes.length === 1
    ? falarDe(foco, restantes[0], ABRIR.test(c.frase), null, Array.isArray(atributos) ? atributos : [])
    : semAntecedente(foco)
}

const COMPARA = /^(e )?(qual )?(deles |delas |dos dois |dos 2 )?(e )?(o |a )?(maior|menor)( deles| delas| dos dois| de todos)?$/

/** "qual é o maior?": só há medida para comparar nos monitores e nos discos. */
const oMaior: Regra = ({ c, memoria }) => {
  const criterio = c.frase.match(COMPARA)?.[6]
  if (!criterio || memoria.foco !== 'setup') return null
  const itens = unicos(REGISTROS.filter((r) => memoria.porFamilia.setup?.mostrado.includes(r.nome)).map((r) => r.item))
  const categoria = itens.length === 1 ? itens[0] : ''
  if (categoria !== 'monitores' && categoria !== 'armazenamento') return null
  const nome = categoria === 'monitores' ? 'monitor' : 'disco'
  return resolvida(`Qual é o ${criterio} ${nome} dele?`, chamada('comparar_setup', { categoria, criterio: criterio === 'menor' ? 'menor' : 'maior' }))
}

export const posicao: Regra = (f) => naPosicao(f) ?? aOutra(f) ?? oMaior(f)
