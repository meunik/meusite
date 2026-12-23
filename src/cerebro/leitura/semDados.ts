import type { Clausula } from '../tipos'
import { aparelhosCitados, atributosCitados, categoriasCitadas } from './setup/citados'
import { tem } from '../texto/clausulas'
import { contem } from '../texto/normalizar'
import { APELIDOS } from '../vocabulario/aplicacoes'
import { TRABALHO } from '../vocabulario/empregos'
import { SEM_DADOS } from '../vocabulario/semDados'

export function assuntoSemDados(c: Clausula): string | null {
  if (contem(c.frase, 'sistema operacional') && aparelhosCitados(c).length) return null
  if (tem(c, ['celular']) && tem(c, ['app', 'apps', 'aplicativo', 'aplicativos', 'programa', 'desenvolve', 'desenvolveu'])) return null
  if (tem(c, ['celular']) && categoriasCitadas(c).length + atributosCitados(c).length) return 'outro'
  if (tem(c, ['celular']) && tem(c, ['usa', 'modelo', 'marca'])) return 'outro'
  if (tem(c, APELIDOS.curriculo) && tem(c, ['em ingles', 'em espanhol', 'traduzido'])) return 'outro'
  if (contem(c.frase, 'onde') && tem(c, ['nasceu', 'nascido'])) return 'outro'
  if (contem(c.frase, 'mora') && tem(c, ['quem', 'sozinho', 'pais', 'familia'])) return 'outro'
  if (tem(c, ['quantos anos']) && !tem(c, TRABALHO)) return 'idade'
  if (/anos ele tem$|anos voce tem$/.test(c.frase) && !contem(c.frase, 'experiencia')) return 'idade'
  if (contem(c.frase, 'endereco') && tem(c, ['email', 'site', 'linkedin', 'github', 'eletronico'])) return null
  if (tem(c, ['por que', 'porque', 'motivo']) && !tem(c, ['contratar', 'contrato', 'contrataria'])) return 'outro'
  return Object.keys(SEM_DADOS).find((assunto) => tem(c, SEM_DADOS[assunto])) || null
}
