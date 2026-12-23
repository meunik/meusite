import type { ContextoCompleto, EstadoDaExecucao, Parametros, RespostaDaFerramenta } from '../tipos'
import { DADOS } from '@/dados'
import { idDaAplicacao } from '../conhecimento/aplicacoes'
import { abrir } from './janelas'
import { SUGESTOES, link, semProtocolo, texto } from '../fala/blocos'
import { mostrarTermo } from '../fala/trechos'
import { temaDoContexto } from '../leitura/tema'
import { juntarLista } from '../texto/listas'
import { normalizar } from '../texto/normalizar'
import { ausente } from '../texto/presenca'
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

export function trocarTema(p: Parametros, contexto: ContextoCompleto): RespostaDaFerramenta {
  const temas = contexto.temas
  const nomes = juntarLista(temas.map((t) => `**${t.nome}**`))
  const sugestoes = temas.slice(0, 4).map((t) => `Muda pro tema ${t.nome}`)
  const tema = p.tema ?? ''
  const pedido = normalizar(tema)
  if (!pedido) return { fala: [texto(`Os temas disponíveis são ${nomes}.`)], sugestoes }

  const atual = temas.find((t) => t.id === contexto.tema)
  let escolhido = temaDoContexto(contexto, tema)
  if (!escolhido && (pedido === 'claro' || pedido === 'escuro')) {
    escolhido = atual && atual.tipo === pedido ? atual : (temas.find((t) => t.tipo === pedido) ?? null)
  }
  if (!escolhido) {
    const semEle = ausente(tema, temas) ? `Não tenho o tema **${mostrarTermo(tema)}**. Os que` : 'Os temas que'
    return { fala: [texto(`${semEle} existem são ${nomes}.`)], sugestoes }
  }
  if (atual && escolhido.id === atual.id) return { fala: [texto(`O tema **${atual.nome}** já está em uso.`)], sugestoes }
  return {
    fala: [texto(`Troquei para o tema **${escolhido.nome}**.`)],
    acoes: [{ tipo: 'tema', id: escolhido.id, rotulo: `Trocar tema para ${escolhido.nome}` }],
    sugestoes: sugestoes.filter((s) => s !== `Muda pro tema ${escolhido.nome}`)
  }
}
