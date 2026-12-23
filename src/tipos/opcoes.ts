/** Um cartão de escolha em `SecaoDeOpcoes`. */
export interface Opcao<Id extends string = string> { id: Id; titulo: string; descricao?: string }
