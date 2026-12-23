import { abrirSecao } from './registro'

const grupo = abrirSecao('fundos')

export const VIDRO = grupo('vidro|translucido|translucida|transparente|transparentes|transparencia')
export const CHEIO = grupo('solido|solida|opaco|opaca')
export const TIRAR_FUNDO = grupo('tira|tirar|tire|remove|remover|desliga|desligar|desativa|desativar|sem')
/** "Vidro" e "sólido" servem para muita coisa: só valem com uma destas por perto. */
export const DO_FUNDO = grupo('fundo|fundos|tema|janela|janelas|efeito')
