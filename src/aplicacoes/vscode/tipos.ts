/** Contrato entre a moldura e o editor (T-211) e os painéis e arquivos (T-212). */

export type TipoDeEditor = 'markdown' | 'codigo' | 'texto' | 'quadro' | 'boas-vindas'

export type IdPainel = 'explorador' | 'pesquisa' | 'git' | 'extensoes'

export interface ItemDaArvore {
  /** Identidade do item e da aba dele: 'Profissional/Curriculo.md'. */
  caminho: string
  nome: string
  tipo: 'pasta' | 'arquivo'
  filhos?: ItemDaArvore[]
  /** Sem isto, o editor é escolhido pela extensão do nome (`abaDoArquivo`, em `editor/abas.ts`). */
  editor?: TipoDeEditor
  editavel?: boolean
  /** Nome do repositório no GitHub (`Repo.nome`); o conteúdo é o README dele. */
  repo?: string
  /** Não volta quando a página recarrega. */
  criadoPeloVisitante?: boolean
}

export interface Aba {
  /** Caminho na árvore, `extensao:<id>` ou 'boas-vindas'. */
  caminho: string
  titulo: string
  /** Nome para `<Icone>` ou, com `imagem: true`, endereço da imagem. */
  icone: string
  imagem?: boolean
  editor: TipoDeEditor
  /** Só nas abas de editor 'quadro'. */
  endereco?: string
}

/** Pasta cujos arquivos só existem depois que a lista do GitHub chega. */
export const PASTA_DO_GITHUB = 'Profissional/GitHub'

/**
 * O que o editor espera de `useArquivosStore`, além das assinaturas da arquitetura (8.2):
 * - `conteudo(caminho)` rejeita quando não deu para carregar; chamar de novo tenta de novo.
 * - `paineis/index.ts` exporta `paineis: Record<IdPainel, Component>`; cada painel ocupa a altura toda
 *   (`flex min-h-0 flex-1 flex-col`) e rola por dentro. O título é do `PainelLateral`.
 */
