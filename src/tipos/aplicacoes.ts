import type { Component } from 'vue'

export interface DefinicaoApp {
  /** [a-z0-9-]+ */
  id: string
  titulo: string
  /** Nome para `<Icone>` ou, com `imagem: true`, caminho de imagem. */
  icone: string
  imagem?: boolean
  /** Sempre `import()`: cada aplicação é um pedaço do build. */
  componente: () => Promise<{ default: Component }>
  largura: number
  altura: number
  larguraMinima: number
  alturaMinima: number
  apelidos?: string[]
  ordem: number
  /** Padrão true. */
  naArea?: boolean
  /** Padrão true. */
  noMenu?: boolean
  /** Padrão false. */
  fixoNaBarra?: boolean
}
