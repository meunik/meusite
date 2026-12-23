import type { ContextoCompleto, EstadoDaExecucao, Parametros, RespostaDaFerramenta } from '../tipos'
import { DADOS } from '@/dados'
import { idDaAplicacao } from '../conhecimento/aplicacoes'
import { abrir } from './janelas'
import { SUGESTOES, link, semProtocolo, texto } from '../fala/blocos'
import { TITULOS } from '../vocabulario/aplicacoes'

export function abrirApp(p: Parametros, contexto: ContextoCompleto, estado: EstadoDaExecucao): RespostaDaFerramenta {
  const app = p.app ?? ''
  const nome = TITULOS[app]
  const args = app === 'vscode' && p.arquivo ? { arquivo: p.arquivo } : null
  const acao = abrir(app, args, `Abrir ${nome}${args ? ` (${p.arquivo})` : ''}`, contexto, estado)
  if (!acao) return { fala: [texto(`O app **${nome}** não está disponível agora.`)], sugestoes: SUGESTOES }
  const aplicacao = DADOS.aplicacoes.find((item) => idDaAplicacao(item) === app)
  const url = aplicacao ? aplicacao.url : app === 'fotos' ? DADOS.fotos.url : ''
  const noArquivo = args ? ' em `' + args.arquivo + '`' : ''
  const noutraAba = url ? ` Também dá para ver em outra aba: ${link(semProtocolo(url), url)}.` : ''
  return {
    fala: [texto(`Abri **${nome}**${noArquivo}.${noutraAba}`)],
    acoes: [acao],
    sugestoes: ['Quem é o Marcos?', 'Mostra o currículo', 'Quais aplicações ele tem no ar?']
  }
}
