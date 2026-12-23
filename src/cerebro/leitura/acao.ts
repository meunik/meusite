import type { ChamadaInterna, Clausula, ContextoCompleto, Operacao, Pendente } from '../tipos'
import { appsCitados, chamadasDeApps } from './apps'
import { chamada } from './chamadas'
import { lerImpressao, lerModeloPedido } from './impressao'
import { aparelhosCitados, itensDoSetup } from './setup/citados'
import { lerSetup } from './setup/setup'
import { ehTema, lerTema } from './tema'
import { semVazias, tem, tirar } from '../texto/clausulas'
import { VERBOS } from '../texto/dividir'
import { contem, semAcento } from '../texto/normalizar'
import { APELIDOS } from '../vocabulario/aplicacoes'
import { MEXER_NO_PC } from '../vocabulario/comuns'
import { PEDIDO, PERGUNTA } from '../vocabulario/pedidos'
import { noVocabulario } from '../vocabulario'
import { SETUP_GERAL } from '../vocabulario/setup'

export function pedidoNegado(c: Clausula): boolean {
  // "não abre nada" não pode abrir; "não consigo abrir" é pedido de ajuda para abrir
  const negado = c.frase.match(/(?:^| )nao (?!consigo|achei|encontro|encontrei|sei)(.*)/)
  return (
    !!negado &&
    negado[1]
      .split(' ')
      .slice(0, 3)
      .some((n) => VERBOS.includes(n))
  )
}

const OPERACOES: Operacao[] = ['maximizar', 'minimizar', 'fechar', 'restaurar']

/** Pedido de ação. Devolve lista de chamadas, { pendente: operação } sem alvo, ou null. */
export function lerAcao(c: Clausula, contexto: ContextoCompleto): ChamadaInterna[] | Pendente | null {
  if (pedidoNegado(c)) return []
  const apps = appsCitados(c)

  if (tem(c, MEXER_NO_PC) && (tem(c, SETUP_GERAL) || aparelhosCitados(c).length)) return []
  if (apps.includes('curriculo') && tem(c, PEDIDO.abrir) && /(^| )(por|pro|pra|para|no|ao) (o )?(meu )?email( |$)/.test(c.frase)) {
    return [chamada('mostrar_curriculo', { pediu_envio: true })]
  }

  if (
    tem(c, PEDIDO.limpar) &&
    (tem(c, ['conversa', 'chat', 'tela', 'historico', 'mensagens', 'tudo', 'terminal']) || c.palavras.length === 1)
  ) {
    return [chamada('limpar_conversa')]
  }

  const operacao = OPERACOES.find((o) => tem(c, PEDIDO[o]))
  if (operacao && !(operacao === 'restaurar' && ehTema(c, contexto))) {
    const todas = tem(c, ['tudo', 'todas', 'todos', 'janelas'])
    if (todas) return [chamada('controlar_janela', { operacao, alvo: 'todas' })]
    if (apps.length) return apps.map((id) => chamada('controlar_janela', { operacao, alvo: id }))
    if (semVazias(tirar(c.palavras, PEDIDO[operacao].concat(['janela', 'tela', 'aba', 'deixa', 'deixar', 'ele', 'ela']))).length === 0)
      return { pendente: operacao }
  }

  if (contem(c.frase, 'papel de parede') || tem(c, ['wallpaper', 'plano de fundo'])) return [chamada('abrir_app', { app: 'configuracoes' })]
  if (ehTema(c, contexto)) return [chamada('trocar_tema', lerTema(c, contexto))]

  const querCurriculo = apps.includes('curriculo')
  const querPapel = tem(c, PEDIDO.imprimir) || (querCurriculo && tem(c, ['baixa', 'baixar', 'salvar', 'salva']))
  const temLayout = !!lerImpressao(c).layout
  if (querPapel && (querCurriculo || temLayout || !apps.length || (apps.length === 1 && apps[0] === 'impressao'))) {
    const sobra = semVazias(tirar(c.palavras, PEDIDO.imprimir.concat(PEDIDO.abrir, PERGUNTA, ['salvar', 'salva', 'tem'])))
    if (querCurriculo || temLayout || apps.length || !sobra.length || lerImpressao(c).ocultar)
      return [chamada('imprimir_curriculo', lerImpressao(c))]
  }
  if (querPapel) return [] // imprimir outra coisa não existe
  if (querCurriculo && temLayout && tem(c, PEDIDO.abrir)) return [chamada('imprimir_curriculo', lerImpressao(c))]
  const modelo = lerModeloPedido(c)
  const pedeModelo = temLayout || (modelo && !noVocabulario(semAcento(modelo)) && (querCurriculo || tem(c, PEDIDO.mudar)))
  if (pedeModelo && contem(c.frase, 'modelo') && !tem(c, PERGUNTA)) return [chamada('imprimir_curriculo', lerImpressao(c))]
  if (tem(c, ['modelos'])) return null

  if (tem(c, PEDIDO.abrir)) {
    const pecas = itensDoSetup(c)
    // "mostra o processador do pc" pede a peça, não a janela
    if (apps.length === 1 && apps[0] === 'setup' && pecas.length) return lerSetup(c) || [chamada('consultar_setup', { itens: pecas })]
    if (apps.length) return chamadasDeApps(c, apps)
    return null
  }
  // só o nome do app ("fotos", "o currículo") é pedido; com palavra de pergunta, não
  if (
    apps.length &&
    !tem(
      c,
      PERGUNTA.filter((p) => p !== 'cade' && p !== 'onde')
    )
  ) {
    const resto = semVazias(tirar(c.palavras, ['cade', 'onde', 'link', ...apps.flatMap((id) => APELIDOS[id])]))
    if (!resto.length) return chamadasDeApps(c, apps)
  }
  return null
}
