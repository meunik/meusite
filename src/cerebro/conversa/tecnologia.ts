import type { Ressalva } from '../tipos'
import type { Continuacao, Regra } from './continuacao'
import { nomeNaTela } from '../conhecimento/familias'
import { LIMITE_CHAMADAS, chamada } from '../leitura/chamadas'
import { assuntoSemDados } from '../leitura/semDados'
import { juntarLista } from '../texto/listas'
import { empresasCitadas } from '../leitura/empresas'
import { tecnologiasCitadas } from '../leitura/tecnologias'
import { citaSetup, resolvida, semAntecedente } from './continuacao'

/** O que a pergunta quer da tecnologia lembrada, além de "ele conhece?". Nada disto pode virar "Sim". */
const PEDIDOS: [Ressalva, RegExp][] = [
  ['tempo', /^((ele )?(usa|sabe|trabalha|mexe) (com )?(isso )?)?(ha |faz |por )?(quanto tempo|quantos anos|desde quando)(?!.* tem$)/],
  ['onde', /^(e )?(onde|em (qual|que|quais)( (emprego|empresa|trabalho|lugar|experiencia|empregos|empresas|trabalhos|lugares))?)( (foi que )?(ele )?(usou|usa|usava|trabalhou|aplicou|mexeu|aprendeu a usar)( com)?( isso| nisso| ele| ela)?)?$/],
  ['nivel', /(^| )(nivel|especialista|experiente|expert)( |$)|^(ele )?(e |manda )?(bom|fera|bem|craque)( nisso| com isso| nele| nela)?$/]
]
const PRONOME = /(^| )(isso|nisso|disso|com ele|com ela|nele|nela|essa tecnologia|essa linguagem|essa ferramenta|esse framework|esse banco)( |$)/
const USO = /(^| )(usou|usa|usava|aprendeu|trabalhou com|trabalha com|mexe|mexeu|programa|sabe)( |$)/
/** "é isso", "só isso", "o que é isso?": o pronome não está no lugar de uma tecnologia. */
const PRONOME_SOLTO = /^(e|so|por|que e|o que e|e so)? ?(isso|nisso)( (ai|mesmo|tudo))?$/

const PERGUNTA: Partial<Record<Ressalva, (nomes: string) => string>> = {
  tempo: (nomes) => `Há quanto tempo ele usa ${nomes}?`,
  onde: (nomes) => `Em quais empregos ele usou ${nomes}?`,
  nivel: (nomes) => `Qual o nível dele em ${nomes}?`
}

/** A tecnologia com o que a pergunta tem a mais: a ressalva garante a resposta neutra. */
export function falarDeTecnologia(termos: string[], ressalva: Ressalva): Continuacao {
  const nomes = juntarLista(termos.map((t) => nomeNaTela('tecnologia', t)))
  const pergunta = PERGUNTA[ressalva]?.(nomes) ?? `E ${nomes}?`
  return resolvida(pergunta, ...termos.slice(0, LIMITE_CHAMADAS).map((termo) => chamada('verificar_habilidade', { termo, ressalva })))
}

/** "onde ele usou isso?", "há quanto tempo?": a tecnologia de que se acabou de falar. */
export const tecnologia: Regra = ({ c, memoria, texto }) => {
  if (tecnologiasCitadas(c).length || citaSetup(c)) return null
  const pedido = PEDIDOS.find(([, padrao]) => padrao.test(c.frase))?.[0]
  // "quem trabalha com ele?" é sobre o Marcos
  const pronome = PRONOME.test(c.frase) && !/^quem /.test(c.frase) && !PRONOME_SOLTO.test(c.frase)
  if (memoria.foco !== 'tecnologia') {
    const semNada = !memoria.foco && pronome && USO.test(c.frase)
    return semNada ? semAntecedente('tecnologia') : null
  }
  const termos = memoria.porFamilia.tecnologia?.entidades ?? []
  if (!termos.length) return pedido || (pronome && USO.test(c.frase)) ? semAntecedente('tecnologia') : null
  if (pedido && !empresasCitadas(c).length) return falarDeTecnologia(termos, pedido)
  if (!pronome || assuntoSemDados(c)) return null
  const nomes = juntarLista(termos.map((t) => nomeNaTela('tecnologia', t)))
  const porExtenso = texto.replace(
    /(^|[^\p{L}])(com |n|d)?(isso|el[ea]|ess[ae] (?:tecnologia|linguagem|ferramenta|framework|banco))(?![\p{L}])/giu,
    (tudo, antes: string, liga: string | undefined, dito: string) => {
      if (/^el[ea]$/i.test(dito) && !liga) return tudo
      if (/^com /i.test(liga ?? '')) return `${antes}com ${nomes}`
      return antes + (liga ? `${/^d/i.test(liga) ? 'de' : 'em'} ` : '') + nomes
    }
  )
  return porExtenso === texto ? null : resolvida(porExtenso)
}
