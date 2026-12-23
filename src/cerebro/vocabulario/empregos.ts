import type { Palavra } from '../tipos'
import { abrirSecao } from './registro'

const grupo = abrirSecao('empregos')

/** Ordem dos empregos: "antes de <empresa>", "emprego seguinte", "primeiro emprego". */
export const MARCA_ANTES = grupo('antes|anteriormente|anterior|anteriores')

export const MARCA_DEPOIS = grupo('depois|apos|posterior|posteriores|seguinte|posteriormente')

export const EMPREGO = grupo(
  'emprego|empregos|trabalho|trabalhos|trabalhar|trabalhava|trabalhou|trabalhando|trabalha|empresa|empresas|cargo|experiencia|carreira|fazia|fez|atuava|atuou|estagiou|estagio'
)

grupo('primeiro|primeira|ultimo|ultima|ultimos|ultimas|penultimo|penultima|recente|recentes|antiga|antigas')

/** "Personalizado" é um pedido de escolher modelo e seções, não o nome de um modelo. */
export const PERSONALIZADO = grupo(
  'personalizado|personalizada|personalizados|personalizar|personaliza|personalize|personalizo|customizado|customizada|customizar|customiza|customize|custom|sob medida|meu jeito|meu gosto|jeito que eu quero|jeito que eu quiser|outro formato|mudar o formato|trocar o formato|escolher o formato|escolher o modelo|escolher as secoes'
)

export const FOCADO = grupo('focado|focada|voltado|voltada|direcionado|direcionada|adaptado|adaptada|especifico para')

export const TEMPO = grupo('anos de experiencia|tempo de experiencia|quanto tempo|quantos anos|desde quando|tempo de carreira')

export const TRABALHO = grupo(
  'experiencia|carreira|mercado|profissao|trabalha|trabalhou|trabalhando|programa|programando|programar|atua|atuando|desenvolve|desenvolvendo|mexe|area|codar|coda|dev|ficou|usa|sabe'
)

export function ehMarca(p: Palavra): boolean {
  return MARCA_ANTES.includes(p.n) || MARCA_DEPOIS.includes(p.n)
}
