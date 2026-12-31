import type { ChamadaInterna, Clausula, Resultado } from '../tipos'
import { pedeOrdem, semInfo } from './chamadas'
import { empresasCitadas } from './empresas'
import { ressalvaDe, ressalvarTodas } from './ressalva'
import { tecnologiasCitadas } from './tecnologias'
import { semE, tem, tirar } from '../texto/clausulas'
import { CONHECER } from '../vocabulario/frases'
import { ABERTA, CONVERSA, LIGACAO } from '../vocabulario/ligacao'
import { CORTESIA, CUMPRIMENTO } from '../vocabulario/pedidos'
import { emPalavras } from '../texto/listas'

/** "trabalhou lá", "criou a ferramenta", "10 anos nisso", "foi ele quem criou": fala da tecnologia dita na outra frase. */
const RETOMA = [
  'nisso',
  'nele',
  'nela',
  'disso',
  'isso',
  'com ele',
  'la',
  'a ferramenta',
  'o framework',
  'a linguagem',
  'a biblioteca',
  'a tecnologia',
  'o banco'
]

const AUTORIA = emPalavras('criou inventou fez fundou escreveu desenvolveu')

function retomaVizinha(c: Clausula, r: ChamadaInterna[]): boolean {
  if (tecnologiasCitadas(c).length || empresasCitadas(c).length) return false
  const soQuem = r.every((ch) => ch.ferramenta === 'consultar_curriculo' && ch.parametros.topico === 'quem')
  if (soQuem && tem(c, AUTORIA) && !tem(c, ['site', 'pagina', 'portfolio'])) return true
  return !perguntaAberta(c) && tem(c, RETOMA)
}

export function soConversa(c: Clausula): boolean {
  const resto = tirar(c.palavras, CORTESIA.concat(CUMPRIMENTO, CONVERSA))
  if (!semE(resto).length) return true
  return !resto.some((p) => p.bruta === 'é') && !tirar(resto, LIGACAO.concat(CONHECER)).length
}

export function perguntaAberta(c: Clausula): boolean {
  return (
    c.palavras.slice(0, 2).some((p) => ABERTA.includes(p.n)) &&
    !tem(c, ['ne', 'certo', 'confirma', 'confirme', 'correto', 'verdade', 'foi ele', 'e ele', 'foi o marcos'])
  )
}

const SEM_RESPOSTA = ['nao_entendi', 'sem_informacao']

const RESPONDE_SOBRE_ELE = ['consultar_curriculo', 'verificar_habilidade', 'consultar_setup', 'listar_aplicacoes', 'listar_repositorios']

/** A mensagem inteira: uma frase que os dados não sustentam tira o "Sim" das outras, venha antes ou depois,
 * e o que ela pediu é dito como não sabido, em vez de sumir. */
export function juntarPremissas(clausulas: Clausula[], resultados: Resultado[]): Resultado[] {
  if (resultados.length < 2) return resultados
  const saida = resultados.slice()
  function vizinhas(i: number): ChamadaInterna[] {
    return saida.flatMap((r, k) => (k !== i && Array.isArray(r) ? r : []))
  }
  clausulas.forEach((c, i) => {
    const r = resultados[i]
    if (!Array.isArray(r) || !r.length) return
    const outras = vizinhas(i)
    const semResposta = r.every((ch) => SEM_RESPOSTA.includes(ch.ferramenta) && (ch.parametros.assunto || 'outro') === 'outro')
    if (semResposta && soConversa(c)) {
      if (outras.length) saida[i] = null
      return
    }
    const temVerificar = outras.some((ch) => ch.ferramenta === 'verificar_habilidade')
    const retoma = temVerificar && retomaVizinha(c, r)
    if (semResposta || retoma) {
      const tipo = retoma && tem(c, ['anos', 'tempo', 'desde']) ? 'tempo' : ressalvaDe(c.palavras, [], []) || 'neutra'
      if (temVerificar && ressalvarTodas(outras, tipo)) saida[i] = null
      else if (outras.some((ch) => RESPONDE_SOBRE_ELE.includes(ch.ferramenta))) saida[i] = r.every((ch) => ch.parametros.assunto) ? semInfo('outro') : semInfo()
      return
    }
    const afirma = r.some(
      (ch) =>
        ch.ferramenta === 'sem_informacao' ||
        ch.ferramenta === 'consultar_pessoal' ||
        ch.ferramenta === 'sobre_assistente' ||
        ch.ferramenta === 'consultar_curriculo' ||
        ch.ferramenta === 'consultar_setup' ||
        ch.ferramenta === 'listar_aplicacoes'
    )
    const soHabilidade = r.some((ch) => ch.ferramenta === 'verificar_habilidade') && !r.some(pedeOrdem)
    if (afirma && !perguntaAberta(c) && !soHabilidade) ressalvarTodas(outras, 'neutra')
  })
  return saida
}
