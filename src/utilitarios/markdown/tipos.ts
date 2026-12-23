/** Árvore do markdown. Não há HTML em texto: quem desenha são os componentes de `componentes/conteudo/`. */

export type NoEmLinha =
  | { tipo: 'texto'; texto: string }
  | { tipo: 'codigo'; texto: string }
  | { tipo: 'quebra' }
  | { tipo: 'forte' | 'enfase' | 'riscado'; filhos: NoEmLinha[] }
  /** `endereco` já passou por `enderecoSeguro`. */
  | { tipo: 'link'; endereco: string; filhos: NoEmLinha[] }

export interface ItemDaLista {
  /** null quando não é item de tarefa. */
  feito: boolean | null
  filhos: NoDeBloco[]
}

export type Alinhamento = 'esquerda' | 'centro' | 'direita'

export interface Lista { tipo: 'lista'; ordenada: boolean; inicio: number; itens: ItemDaLista[] }
export interface Tabela { tipo: 'tabela'; alinhamentos: Alinhamento[]; cabecalho: NoEmLinha[][]; linhas: NoEmLinha[][][] }

export type NoDeBloco =
  | { tipo: 'titulo'; nivel: number; filhos: NoEmLinha[] }
  | { tipo: 'paragrafo'; filhos: NoEmLinha[] }
  | { tipo: 'citacao'; filhos: NoDeBloco[] }
  | { tipo: 'codigo'; linguagem: string; texto: string }
  | { tipo: 'regua' }
  | Lista
  | Tabela

/** Quebra de linha obrigatória (`<br>`, dois espaços no fim). Este sinal é retirado do texto que chega. */
export const QUEBRA = '\u0001'

/** O que os leitores de bloco recebem de quem os chama. */
export interface Contexto {
  profundidade: number
  /** Há um parágrafo aberto logo acima: nem toda lista pode interrompê-lo. */
  emParagrafo: boolean
  blocos(linhas: string[]): NoDeBloco[]
  emLinha(texto: string): NoEmLinha[]
}

/** Devolve o bloco que começa na linha `i` e a linha seguinte a ele, ou null se ali não começa um. */
export type LeitorDeBloco = (linhas: string[], i: number, contexto: Contexto) => { no: NoDeBloco | null; fim: number } | null

/** Citação ou lista mais funda que isto vira texto: a árvore é desenhada por recursão. */
export const PROFUNDIDADE_MAXIMA = 8
