import type { ChamadaInterna, Clausula, ContextoCompleto, Resultado } from '../tipos'
import { lerAcao } from './acao'
import { chamada, semInfo } from './chamadas'
import { empresasCitadas } from './empresas'
import { herdarEmprego, herdarEmpresa } from './herancaDeEmprego'
import { mesclar } from './juntar'
import { ehIntervalo, referenciaDuvidosa } from './ordem'
import { lerPergunta } from './pergunta'
import { lerPersonalizacao } from './personalizacao'
import { assuntoSemDados } from './semDados'
import { aparelhosCitados, atributosCitados, categoriasCitadas, citaPC } from './setup/citados'
import { herdarDono } from './setup/heranca'
import { ehTema } from './tema'
import { clausula, partirEm, semVazias, tem, tirar } from '../texto/clausulas'
import { CORTESIA, CUMPRIMENTO, PEDIDO, PERGUNTA, SOBRE_ELE } from '../vocabulario/pedidos'

/** "qual o e-mail e a formação dele?": se cada metade se resolve sozinha, responde as duas. */
function lerPorPartes(c: Clausula): ChamadaInterna[] | null {
  const partes = partirEm(c.palavras, ['e'])
  if (partes.length < 2) return null
  // "o pc e o macbook têm quanta ram?": o dado é pedido para os dois
  const donos = aparelhosCitados(c).length + (citaPC(c) ? 1 : 0)
  if (donos > 1 && categoriasCitadas(c).length + atributosCitados(c).length) return null
  if (partes.some((lista) => !lista.length)) return null
  if (referenciaDuvidosa(c)) return null
  if (ehIntervalo(c, empresasCitadas(c))) return null // "entre a <empresa> e a <outra>" é uma referência só
  const respostas = herdarEmpresa(herdarEmprego(herdarDono(partes.map(clausula)))).map(lerPergunta)
  const lidas = respostas.filter((r) => r !== null)
  if (lidas.length < respostas.length || lidas.some((r) => r[0].ferramenta === 'nao_entendi')) return null
  return mesclar(lidas.flat())
}

export function lerClausula(c: Clausula, contexto: ContextoCompleto): Resultado {
  let util = clausula(tirar(c.palavras, CORTESIA))
  // o cumprimento só responde sozinho: "oi, quem é o marcos?" é a pergunta
  const semOi = tirar(util.palavras, CUMPRIMENTO)
  if (!semOi.length) return util.palavras.length ? [chamada('saudar')] : null
  if (semVazias(semOi).length || tem(clausula(semOi), PERGUNTA)) util = clausula(semOi)

  if (tem(util, ['quantos', 'quantas']) && tem(util, PEDIDO.imprimir)) return semInfo('outro') // "quantos downloads"

  const impressao = lerPersonalizacao(util)
  if (impressao) return [impressao]

  // dado pessoal tem prioridade sobre ação: "me passa o telefone", "mostra a senha dele"
  if (!tem(util, PEDIDO.imprimir) && !ehTema(util, contexto) && assuntoSemDados(util)) return lerPorPartes(util) || lerPergunta(util)

  const acao = lerAcao(util, contexto)
  if (acao) return Array.isArray(acao) && !acao.length ? [chamada('nao_entendi')] : acao

  const resposta = lerPorPartes(util) || lerPergunta(util)
  if (resposta) return resposta
  const pedidoSemAlvo = tem(util, PEDIDO.abrir.concat(PEDIDO.fechar, PEDIDO.minimizar))
  return !pedidoSemAlvo && tem(util, SOBRE_ELE) ? semInfo() : [chamada('nao_entendi')]
}
