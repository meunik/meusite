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
  /** Nasce quase da altura da área, em vez de deixar a folga das outras. Padrão false. */
  ampla?: boolean
  /** Pode nascer com até 90% da largura da área, sem cobrir os ícones, em vez dos 78% das outras. Padrão false. */
  larga?: boolean
  /** `sobreposto`: a aplicação vai até o alto da janela e a barra de título fica por cima dela, sem fundo. */
  cabecalho?: 'sobreposto'
  /** Precisa de toda a altura (conversa, editor, site): no celular o título é sempre o pequeno. */
  tituloPequeno?: boolean
  /**
   * Id da aplicação em que esta aparece como página. Continua com ícone, link e nome no chat, mas não tem janela nem
   * lugar na barra: abrir leva à janela da outra, com `args.aba` igual ao id desta. As medidas acima não contam.
   */
  dentroDe?: string
  apelidos?: string[]
  ordem: number
  /** Padrão true. */
  naArea?: boolean
  /** Padrão true. */
  noMenu?: boolean
  /** Padrão false. */
  fixoNaBarra?: boolean
}
