import type { ChamadaInterna, Clausula, Empresa, Palavra, Ressalva, Resultado } from '../tipos'
import { TECNOLOGIAS, podeConfirmar } from '../conhecimento/habilidades'
import { empresasCitadas } from './empresas'
import { SISTEMAS, USO_DE_SISTEMA } from './lugares'
import { soConversa } from './premissas'
import { tecnologiasCitadas } from './tecnologias'
import { clausula, partirEm, semE, tem, tirar } from '../texto/clausulas'
import { contem, normalizar } from '../texto/normalizar'
import { CONHECER } from '../vocabulario/frases'
import { LIGACAO, NEGACAO } from '../vocabulario/ligacao'
import { emPalavras } from '../texto/listas'

const EM_LUGAR = emPalavras('na no nas nos pela pelo la quando estava usava trabalhava mexia programava')

const MARCA_TEMPO = emPalavras(
  'ha faz fazem desde anos ano meses mes decada decadas tempo mais menos quase uns umas tem que quando quanto quantos'
)

const MARCA_NIVEL = emPalavras(
  'bom boa bem muito muita mestre expert especialista avancado avancada senior pleno junior domina dominar fera craque ninja profissional basico iniciante intermediario excelente otimo profundo nivel tem um uma quanto pouco qual'
)

const ONDE = ['onde', 'empresa', 'empresas', 'emprego', 'empregos', 'lugar', 'lugares', 'experiencia', 'experiencias']

/** Devolve '' quando a frase é só "ele conhece X?" (e X na empresa citada); senão, o tipo de ressalva. */
export function ressalvaDe(lista: Palavra[], empresas: Empresa[], termos: string[]): Ressalva | '' {
  const temVerbo = tem(clausula(lista), CONHECER)
  let resto = tirar(tirar(lista, ['diga que', 'e verdade que']), TECNOLOGIAS.concat(termos))
  if (empresas.length) {
    const doNome = empresas.flatMap((e) => e.chaves.join(' ').split(' '))
    resto = resto.filter((p) => !doNome.includes(p.n) && !empresas.some((e) => p.n.length > 1 && e.compacto.includes(p.n)))
    resto = tirar(resto, EM_LUGAR)
  }
  resto = tirar(resto, CONHECER)
  const foraE = resto.some((p) => p.bruta === 'é')
  resto = tirar(resto, LIGACAO)
  if (!resto.length && !foraE) return temVerbo ? '' : 'neutra'
  let sobra = semE(resto)
  if (sobra.length && !tirar(sobra, NEGACAO).length) return foraE ? 'outro' : 'neutra'
  sobra = tirar(sobra, NEGACAO)
  if (tem(clausula(sobra), ONDE) && !tirar(sobra, ONDE.concat(['que', 'qual', 'quais', 'foi', 'foram', 'na', 'no', 'nas', 'nos'])).length)
    return 'onde'
  const semTempo = tirar(sobra, MARCA_TEMPO).filter((p) => !/^\d+$/.test(p.n))
  if (sobra.length && !semTempo.length && sobra.some((p) => /^(19|20)\d\d$/.test(p.n))) return 'tempo'
  if (sobra.length && !semTempo.length && tem(clausula(sobra), ['tempo', 'ano', 'anos', 'desde', 'mes', 'meses', 'ha', 'faz']))
    return 'tempo'
  if (sobra.length && !tirar(sobra, MARCA_NIVEL).some((p) => !/^\d+$/.test(p.n))) return 'nivel'
  return 'outro'
}

/** Trecho novo começa com sujeito ou verbo próprio ("... e é o criador do vue"); o resto continua o anterior. */
function trechosDaFrase(c: Clausula): Palavra[][] {
  const trechos: Palavra[][] = []
  partirEm(c.palavras, ['e', 'ou'])
    .filter((l) => l.length)
    .forEach((lista) => {
      const novo = lista[0].bruta === 'é' || ['ele', 'voce'].includes(lista[0].n) || CONHECER.includes(lista[0].n)
      if (trechos.length && !novo) trechos[trechos.length - 1] = trechos[trechos.length - 1].concat(lista)
      else trechos.push(lista)
    })
  return trechos
}

export function marcarRessalvas(chamadas: Resultado, c: Clausula): Resultado {
  if (!Array.isArray(chamadas)) return chamadas
  const empresas = empresasCitadas(c)
  const termos = chamadas.map((ch) => normalizar(ch.parametros.termo || '')).filter(Boolean)
  const noutraParte = chamadas.some((ch) => ch.ferramenta === 'consultar_curriculo' && !ch.parametros.empresa)
  chamadas.forEach((ch) => {
    const termo = ch.parametros.termo ?? ''
    if (ch.ferramenta !== 'verificar_habilidade' || !(empresas.length || podeConfirmar(termo))) return
    const trecho = trechosDaFrase(c).find((l) => tecnologiasCitadas(clausula(l)).includes(termo)) || c.palavras
    let ressalva = ressalvaDe(trecho, empresas, termos)
    if (noutraParte && !empresas.length) {
      // "sabe php e mora no rio": a outra metade tem resposta própria
      const parte = partirEm(c.palavras, ['e']).find((l) => tecnologiasCitadas(clausula(l)).includes(termo))
      if (parte) ressalva = ressalvaDe(parte, [], termos) || 'neutra'
    }
    if (SISTEMAS.includes(termo) && tem(clausula(trecho), USO_DE_SISTEMA)) ressalva = 'sistema'
    if (ressalva) ch.parametros.ressalva = ressalva
  })
  // "... e é o criador dele", "... e inventou": trecho sem tecnologia nem empresa também conta
  trechosDaFrase(c).forEach((lista) => {
    const trecho = clausula(lista)
    if (tecnologiasCitadas(trecho).length || empresasCitadas(trecho).length || lista.length === c.palavras.length || soConversa(trecho))
      return
    const outraResposta = chamadas.some((ch) => ch.ferramenta !== 'verificar_habilidade')
    if (!termos.some((t) => contem(trecho.frase, t)))
      ressalvarTodas(chamadas, outraResposta ? 'neutra' : ressalvaDe(lista, [], []) || 'neutra')
  })
  return chamadas
}

/** Põe a ressalva em toda verificar_habilidade que ainda não tem uma própria. Diz se alguma recebeu. */
export function ressalvarTodas(chamadas: ChamadaInterna[], tipo: Ressalva): boolean {
  const semRessalva = chamadas.filter((ch) => ch.ferramenta === 'verificar_habilidade' && (ch.parametros.ressalva || 'neutra') === 'neutra')
  semRessalva.forEach((ch) => {
    ch.parametros.ressalva = tipo
  })
  return semRessalva.length > 0
}
