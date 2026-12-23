import type { ContextoCompleto, EstadoDaExecucao, JanelaLida, Operacao, Parametros, RespostaDaFerramenta } from '../tipos'
import type { Acao } from '@/tipos/cerebro'
import type { ArgsApp, EstadoDaJanela } from '@/tipos/sistema'
import { texto } from '../fala/blocos'
import { naoEntendi } from './conversa'
import { unicos } from '../texto/listas'
import { TITULOS } from '../vocabulario/aplicacoes'

/** Cada uma devolve { fala, acoes?, sugestoes? }. "estado" acompanha as janelas ao longo das chamadas. */
export function abrir(
  app: string,
  args: ArgsApp | null,
  rotulo: string,
  contexto: ContextoCompleto,
  estado: EstadoDaExecucao
): Acao | null {
  if (!contexto.apps.includes(app)) return null
  if (!estado.janelas.some((j) => j.app === app)) estado.janelas.push({ app, titulo: TITULOS[app], estado: 'normal', ativa: false })
  return args ? { tipo: 'abrir', app, rotulo, args } : { tipo: 'abrir', app, rotulo }
}

/** "essa janela", dita de dentro do chat: a ativa, ou a da frente quando a ativa é o próprio chat.
 * contexto.janelas vem de trás para a frente. */
export function janelaDaFrente(janelas: JanelaLida[], operacao: Operacao): JanelaLida | undefined {
  const outras = janelas.filter((j) => j.app !== 'marcos-code').reverse()
  const minimizada = (j: JanelaLida) => j.estado === 'minimizada'
  if (operacao === 'restaurar') return outras.find(minimizada) || outras[0]
  return outras.find((j) => j.ativa) || outras.find((j) => !minimizada(j)) || outras[0]
}

const VERBOS_DE_JANELA: Record<Operacao, { rotulo: string; feito: string; estado: EstadoDaJanela | null; jaEsta?: string }> = {
  fechar: { rotulo: 'Fechar', feito: 'Fechei', estado: null },
  minimizar: { rotulo: 'Minimizar', feito: 'Minimizei', estado: 'minimizada', jaEsta: 'já está com a janela minimizada' },
  maximizar: { rotulo: 'Maximizar', feito: 'Maximizei', estado: 'maximizada', jaEsta: 'já está com a janela maximizada' },
  restaurar: { rotulo: 'Restaurar', feito: 'Restaurei', estado: 'normal', jaEsta: 'já está no tamanho normal' }
}

export function controlarJanela(p: Parametros, _contexto: ContextoCompleto, estado: EstadoDaExecucao): RespostaDaFerramenta {
  const { operacao, alvo: pedido } = p
  if (!operacao || !pedido) return naoEntendi()
  const verbo = VERBOS_DE_JANELA[operacao]
  const sugestoes = ['Abre o VSCode', 'Mostra o currículo', 'Quem é o Marcos?']

  let alvo = pedido
  if (alvo === 'ativa') {
    const daFrente = janelaDaFrente(estado.janelas, operacao)
    if (!daFrente) return { fala: [texto(`Não há outra janela aberta para ${operacao}.`)], sugestoes }
    alvo = daFrente.app
  }

  if (alvo === 'todas') {
    const outras = estado.janelas.filter((j) => j.app !== 'marcos-code')
    if (!outras.length) return { fala: [texto('Não há outra janela aberta.')], sugestoes }
    const emGrupo = operacao === 'fechar' || operacao === 'minimizar'
    // o executor só aceita "todas" para fechar e minimizar; nas outras vai uma ação por janela
    const acoes: Acao[] = emGrupo
      ? [{ tipo: operacao, alvo: 'todas', exceto: 'marcos-code', rotulo: `${verbo.rotulo} as outras janelas` }]
      : unicos(outras.filter((j: JanelaLida) => j.estado !== verbo.estado).map((j) => j.app)).map((app) => ({
          tipo: operacao,
          alvo: app,
          rotulo: `${verbo.rotulo} ${TITULOS[app] || app}`
        }))
    if (!acoes.length) return { fala: [texto('Nenhuma janela precisou mudar.')], sugestoes }
    if (operacao === 'fechar') estado.janelas = estado.janelas.filter((j) => j.app === 'marcos-code')
    return { fala: [texto(`${verbo.feito} as outras janelas.`)], acoes, sugestoes }
  }

  const nome = TITULOS[alvo] || alvo
  const janela = estado.janelas.filter((j) => j.app === alvo).pop()
  if (!janela) return { fala: [texto(`**${nome}** não está aberto.`)], sugestoes: ['Mostra o currículo', 'Quem é o Marcos?'] }
  if (janela.estado === verbo.estado) {
    return { fala: [texto(`**${nome}** ${verbo.jaEsta}.`)], sugestoes }
  }
  if (operacao === 'fechar') estado.janelas = estado.janelas.filter((j) => j !== janela)
  else if (verbo.estado) janela.estado = verbo.estado
  return {
    fala: [texto(`${verbo.feito} **${nome}**.`)],
    acoes: [{ tipo: operacao, alvo, rotulo: `${verbo.rotulo} ${nome}` }],
    sugestoes
  }
}
