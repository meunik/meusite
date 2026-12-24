/** O que o navegador e o `servidor/` trocam sobre os arquivos que duram 24 horas. As horas são sempre do servidor, em milissegundos. */

export interface FichaDeArquivo { nome: string; criadoEm: number; expiraEm: number }
export interface ArquivoLido extends FichaDeArquivo { conteudo: string }

/** `agora`: a hora do servidor, para a contagem não depender do relógio do visitante. */
export interface RespostaDaLista { agora: number; arquivos: FichaDeArquivo[] }
export interface RespostaDoArquivo { agora: number; arquivo: ArquivoLido }
/** `chave` só vem na criação: quem a tem é o dono, e só ele pode salvar por cima. */
export interface RespostaDaCriacao { agora: number; arquivo: FichaDeArquivo; chave: string }
export interface RespostaDeSalvar { agora: number; arquivo: FichaDeArquivo }

/** Um álbum público, com o que a galeria precisa. `proporcao`: largura dividida pela altura. */
export interface Foto { id: string; proporcao: number; ano?: number }
export interface Album { titulo: string; descricao: string; fotos: Foto[] }
