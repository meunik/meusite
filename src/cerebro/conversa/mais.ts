import type { Continuacao, Regra } from './continuacao'
import type { MemoriaInterna, Nivel } from './memoria'
import type { Familia } from '@/tipos/cerebro'
import { CV } from '../conhecimento/dados'
import { nomeCurto } from '../conhecimento/empresas'
import { nomeNaTela } from '../conhecimento/familias'
import { chamada, curriculo } from '../leitura/chamadas'
import { resolvida, semAntecedente } from './continuacao'
import { falarDeEmprego } from './emprego'
import { falarDeTecnologia } from './tecnologia'

const SOBRE = '( (dele|dela|disso|desse|dessa|ele|ela|isso|sobre isso|sobre ele|sobre ela|sobre|la|ai|eles|elas|deles|delas|cada um|cada uma))*'
const MAIS = new RegExp(
  `^((me )?(fala|fale|falar|conta|conte|diz|diga|explica|explique|mostra|quero saber|quero|tem|pode falar|sabe) )?(um pouco |algo |alguma coisa |o que )?(mais)( (detalhes|coisa|coisas|informacoes|alguma coisa|algo|um pouco|nada))?${SOBRE}$`
)
const OUTRAS =
  /^((me )?(da |de |quero |tem )?(pode |poderia |consegue )?(mais )?detalh(a|ar|e|es)( mais| melhor)?( isso| isso ai| melhor| eles| elas| todos| (sobre |de )?cada (um|uma|emprego|empresa|trabalho))?|continua|continue|prossiga|(o )?que mais( ele (fez|fazia|faz|tem|sabe))?|(me )?(explica|explique|fala) melhor( isso)?|aprofunda)$/
const DO_MARCOS = /(^| )(dele|sobre ele|do marcos|sobre o marcos)$/

const TOPICO_DO_NIVEL: Record<Nivel, string> = {
  descricao: 'atividades',
  resultados: 'resultados',
  tecnologias: 'tecnologias_do_emprego'
}

function nada(memoria: MemoriaInterna, familia: Familia): Continuacao {
  const nomes = (memoria.porFamilia[familia]?.entidades ?? []).map((nome) => nomeNaTela(familia, nome))
  return resolvida('Tem mais detalhes?', chamada('nada_mais', nomes.length && nomes.length <= 4 ? { sobre: familia, nomes } : { sobre: familia }))
}

/** O próximo lado do emprego que ainda não saiu; o que os dados não têm é pulado. */
function maisDoEmprego(memoria: MemoriaInterna): Continuacao {
  const lembrada = memoria.porFamilia.emprego
  if (!lembrada?.entidades.length) return semAntecedente('emprego')
  const exps = CV.experiencia.filter((e) => lembrada.entidades.includes(nomeCurto(e)))
  const tem: Record<Nivel, boolean> = {
    descricao: true,
    resultados: exps.some((e) => e.realizacoes.length),
    tecnologias: exps.some((e) => e.stacks.length)
  }
  const proximo = (['descricao', 'resultados', 'tecnologias'] as const).find((nivel) => tem[nivel] && !lembrada.dito.includes(nivel))
  return proximo ? falarDeEmprego(lembrada.entidades, TOPICO_DO_NIVEL[proximo]) : nada(memoria, 'emprego')
}

function semFoco(memoria: MemoriaInterna, doMarcos: boolean): Continuacao {
  const { ultima } = memoria
  if (ultima?.ferramenta === 'consultar_curriculo') {
    const apresentou = ['quem', 'resumo'].includes(String(ultima.parametros.topico))
    return apresentou
      ? resolvida('Onde ele trabalha hoje?', curriculo('emprego_atual'))
      : resolvida('Tem mais detalhes?', chamada('nada_mais', { sobre: 'geral' }))
  }
  return doMarcos ? resolvida('Quem é o Marcos?', curriculo('quem')) : semAntecedente('geral')
}

/** "me fala mais": o que falta dizer do assunto. Esgotado, diz isso em vez de repetir. */
export const mais: Regra = ({ c, memoria }) => {
  const pedido = MAIS.test(c.frase) || OUTRAS.test(c.frase)
  if (!pedido) return null
  if (memoria.ultima?.ferramenta === 'consultar_pessoal') return resolvida('Tem mais detalhes?', chamada('nada_mais', { sobre: 'geral' }))
  // a última resposta não tinha assunto próprio ("quem é ele?"): é dela que se quer mais
  const daUltima = memoria.foco && memoria.porFamilia[memoria.foco]?.turno === memoria.turno
  const apresentacao = memoria.ultima?.ferramenta === 'consultar_curriculo' && !daUltima && ['quem', 'resumo'].includes(String(memoria.ultima.parametros.topico))
  if (!memoria.foco || apresentacao) return semFoco(memoria, DO_MARCOS.test(c.frase))
  switch (memoria.foco) {
    case 'emprego':
      return maisDoEmprego(memoria)
    case 'tecnologia': {
      const { entidades = [], chamada: anterior } = memoria.porFamilia.tecnologia ?? {}
      const jaDisseOnde = anterior?.parametros.ressalva === 'onde'
      return entidades.length && !jaDisseOnde ? falarDeTecnologia(entidades, 'onde') : nada(memoria, 'tecnologia')
    }
    case 'projeto': {
      const lembrada = memoria.porFamilia.projeto
      if (lembrada?.chamada.ferramenta === 'consultar_projeto') return nada(memoria, 'projeto')
      return resolvida('Quais as tecnologias e os links dos projetos dele?', chamada('consultar_projeto', { projetos: lembrada?.entidades }))
    }
    case 'janela':
    case 'impressao':
    case 'tema':
      return semAntecedente('geral')
    default:
      return nada(memoria, memoria.foco)
  }
}
