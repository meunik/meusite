/** O que o navegador e o `servidor/` trocam sobre os arquivos que duram 24 horas. As horas são sempre do servidor, em milissegundos. */

/**
 * `pasta`: onde o arquivo mora na árvore do VSCode. O nome não se repete nem em pastas diferentes: é ele o endereço.
 * `versao`: só cresce, a cada salvamento. Começa em `criadoEm`, então um arquivo novo com o nome de um que venceu tem versão maior.
 */
export interface FichaDeArquivo { nome: string; pasta: string; criadoEm: number; expiraEm: number; versao: number }
export interface ArquivoLido extends FichaDeArquivo { conteudo: string }

/** `agora`: a hora do servidor, para a contagem não depender do relógio do visitante. */
export interface RespostaDaLista { agora: number; arquivos: FichaDeArquivo[] }
export interface RespostaDoArquivo { agora: number; arquivo: ArquivoLido }
export interface RespostaDeSalvar { agora: number; arquivo: FichaDeArquivo }
export interface RespostaDeExcluir { agora: number; quantos: number }

/** O que chega pelo canal ao vivo, com o nome do evento. `lista` vem a cada conexão; os outros, na hora em que acontecem. */
export interface AvisosAoVivo {
  lista: RespostaDaLista
  mudou: RespostaDeSalvar
  /** Trocou de nome ou de pasta. `de`: o nome que tinha. */
  renomeou: RespostaDeSalvar & { de: string }
  saiu: { agora: number; nome: string }
  /** Quantas pessoas estão com cada arquivo aberto, por `chaveDoNome`. Vem inteiro; quem falta não tem ninguém. */
  vendo: { pessoas: [string, number][] }
}

/** Um álbum público, com o que a galeria precisa. `proporcao`: largura dividida pela altura. */
export interface Foto { id: string; proporcao: number; ano?: number }
export interface Album { titulo: string; descricao: string; fotos: Foto[] }
