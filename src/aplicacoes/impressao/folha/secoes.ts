import type { ComputedRef, InjectionKey } from 'vue'

/** Ids das seções desligadas. `Folha` fornece e `SecaoDaFolha` lê: nenhum layout precisa perguntar o que mostrar. */
export const CHAVE_DAS_OCULTAS: InjectionKey<ComputedRef<readonly string[]>> = Symbol('seções ocultas')

/** Como a linha de tecnologias se escreve em cada modelo. */
export interface EstiloDeStack { rotulo?: string; separador?: string }
