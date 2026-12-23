import type { ChamadaInterna, Clausula, ContextoCompleto, Resultado } from '../tipos'
import { appsCitados, chamadasDeApps } from './apps'
import { chamada } from './chamadas'
import { lerClausula } from './clausula'
import { juntarImpressoes, soDescreveFolha } from './folha'
import { lerImpressao } from './impressao'
import { mesclar, unirVerificacoes } from './juntar'
import { juntarPremissas } from './premissas'
import { marcarRessalvas } from './ressalva'
import { semVazias, tem, tirar } from '../texto/clausulas'
import { PEDIDO } from '../vocabulario/pedidos'
import { dividir } from '../texto/dividir'
import { herdarEmpresa } from './herancaDeEmprego'
import { herdarDono } from './setup/heranca'

/** "abre e maximiza o vscode": o verbo sem alvo usa o app do pedido vizinho. */
function resolverPendentes(lista: Resultado[]): Resultado[] {
  function alvoDe(resultado: Resultado | undefined): string | null {
    if (!Array.isArray(resultado) || !resultado.length) return null
    const ch = resultado[0]
    if (ch.ferramenta === 'mostrar_curriculo') return 'curriculo'
    if (ch.ferramenta === 'mostrar_setup') return 'setup'
    return ch.parametros.app || ch.parametros.alvo || null
  }
  return lista.map((resultado, i) => {
    if (!resultado || !('pendente' in resultado)) return resultado
    const alvo = alvoDe(lista[i - 1]) || alvoDe(lista[i + 1])
    return [chamada('controlar_janela', { operacao: resultado.pendente, alvo: alvo || 'ativa' })]
  })
}

/** "abre e maximiza o vscode": o "abre" sozinho também é pendente. */
function marcarAbrirVazio(c: Clausula, resultado: Resultado): Resultado {
  const soAbrir = tem(c, PEDIDO.abrir) && !semVazias(tirar(c.palavras, PEDIDO.abrir)).length
  return soAbrir ? { abrirVazio: true } : resultado
}

/** A mensagem em cláusulas, cada uma já com o dono e a empresa que herda das vizinhas. */
export function separarClausulas(texto: string): Clausula[] {
  return herdarEmpresa(herdarDono(dividir(texto)))
}

/** Todas as chamadas que a mensagem inteira pede, sem o limite por resposta. */
export function lerMensagem(clausulas: Clausula[], contexto: ContextoCompleto): ChamadaInterna[] {
  let resultados = clausulas.map((c) => marcarAbrirVazio(c, marcarRessalvas(lerClausula(c, contexto), c)))
  resultados = resultados.map((r, i) => {
    if (!r || !('abrirVazio' in r)) return r
    const seguinte = clausulas[i + 1] ? appsCitados(clausulas[i + 1]) : []
    return seguinte.length ? chamadasDeApps(clausulas[i + 1], seguinte) : [chamada('nao_entendi')]
  })
  // "moderno sem projetos, imprime o currículo": a frase que só descreve a folha faz parte do pedido de imprimir
  const imprime = resultados.some((r) => Array.isArray(r) && r.some((ch) => ch.ferramenta === 'imprimir_curriculo'))
  if (imprime) {
    resultados = resultados.map((r, i) => (soDescreveFolha(clausulas[i]) ? [chamada('imprimir_curriculo', lerImpressao(clausulas[i]))] : r))
  }
  resultados = juntarPremissas(clausulas, resultados)
  let chamadas = unirVerificacoes(mesclar(resolverPendentes(resultados).flatMap((r) => (Array.isArray(r) ? r : []))))
  chamadas = juntarImpressoes(chamadas)

  // o que não foi entendido e o cumprimento só aparecem quando não há outra resposta
  const uteis = chamadas.filter((ch) => ch.ferramenta !== 'nao_entendi' && ch.ferramenta !== 'saudar')
  if (uteis.length) return uteis
  if (chamadas.some((ch) => ch.ferramenta === 'saudar')) return [chamada('saudar')]
  return [chamada('nao_entendi')]
}
