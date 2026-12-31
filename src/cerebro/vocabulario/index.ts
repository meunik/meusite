import './pedidos'
import './semDados'
import './empregos'
import './perguntas'
import './assuntos'
import './setup'
import './aplicacoes'
import './tecnologias'
import '../conhecimento/habilidades'
import '../conhecimento/empresas'
import '../conhecimento/formacao'
import '../conhecimento/marcas'
import '../conhecimento/aparelhos'
import '../conhecimento/atributos'
import './comuns'
import './frases'
import './pessoal'
import { listarVocabulario } from './registro'

/** Quem corrige digitação importa daqui: é o que garante que todas as seções já foram lidas. */
export { noVocabulario } from './registro'

let corrigiveis: string[] | null = null

/** Palavras que servem de correção (6 letras ou mais). Calculada na primeira consulta, não na carga. */
export function palavrasCorrigiveis(): string[] {
  corrigiveis ??= listarVocabulario().filter((palavra) => palavra.length >= 6)
  return corrigiveis
}
