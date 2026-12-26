import type { Acao, Bloco, Chamada, ContextoDoChat, Memoria, Resposta } from '@/tipos/cerebro'
import type { ResultadoDeAcao } from '@/tipos/sistema'
import { comListaDeArquivos, comTextosDosArquivos } from './arquivos'
import { CV } from './conhecimento/dados'
import { lembrar, memoriaVazia } from './conversa/lembrar'
import { resolver } from './conversa/resolver'
import { executar } from './executar'
import { mostrar } from './executores/arquivos'
import { texto, titulo } from './fala/blocos'
import { interpretar } from './interpretar'
import { lerPedidoDeArquivo } from './leitura/arquivos'
import { esperarRepositorios } from './repositorios'
import { completarContexto } from './validacao/contexto'

/**
 * O assistente do Marcos Code. `interpretar` só escolhe ferramentas do catálogo; `executar` monta toda a fala
 * lendo DADOS e decide, com a pergunta original, se cabe um "Sim" ou um "Não". Nenhum fato sobre o Marcos é
 * escrito nesta pasta, e nada aqui importa Vue, Pinia ou DOM.
 */
export { comandos } from './comandos'
export { falaEmTexto } from './fala/blocos'
export { executar, interpretar }

const NAO_ENTENDI: Chamada = { ferramenta: 'nao_entendi', parametros: {} }

/** A pergunta por extenso e as chamadas dela, depois de ver se a mensagem depende da anterior. */
function escolher(mensagem: string, contexto: ContextoDoChat): { pergunta: string; chamadas: Chamada[] } {
  const comando = mensagem.trim().startsWith('/')
  // O nome do arquivo é de um visitante: não pode ser lido como pergunta sobre o Marcos, nem agora nem na conferência.
  const salvos = contexto.arquivos?.itens ?? []
  const deArquivo = comando ? null : lerPedidoDeArquivo(mensagem, salvos.map(({ nome }) => nome), salvos.map(({ pasta }) => pasta))
  if (deArquivo) return { pergunta: '', chamadas: deArquivo }
  const continuacao = comando ? null : resolver(mensagem, contexto.memoria ?? memoriaVazia(), contexto)
  if (continuacao?.tipo === 'sem-antecedente') {
    const { sobre, topico } = continuacao
    return { pergunta: mensagem, chamadas: [{ ferramenta: 'pedir_esclarecimento', parametros: topico ? { sobre, topico } : { sobre } }] }
  }
  if (continuacao?.tipo === 'resolvida') {
    const { pergunta } = continuacao
    return { pergunta, chamadas: continuacao.chamadas?.map((ch) => ({ ...ch, parametros: { ...ch.parametros } })) ?? interpretar(pergunta, contexto) }
  }
  return { pergunta: mensagem, chamadas: interpretar(mensagem, contexto) }
}

/** Nunca rejeita. Um erro interno não apaga a conversa: a memória volta como entrou. */
export async function responder(textoVisitante: unknown, contextoDoChat?: ContextoDoChat | null): Promise<Resposta> {
  try {
    const mensagem = String(textoVisitante ?? '')
    const contexto = await comListaDeArquivos(mensagem, { ...contextoDoChat })
    const { pergunta, chamadas } = escolher(mensagem, contexto)
    const completo = await comTextosDosArquivos(chamadas, await esperarRepositorios(chamadas, contexto))
    const resposta = executar(chamadas, { ...completo, pergunta })
    const { tema, fundo } = completarContexto(contexto)
    const feito = { resposta, tema, fundo }
    return { ...resposta, memoria: lembrar(resposta.memoria, resposta.chamadas, contexto.agora ?? Date.now(), feito) }
  } catch (erro) {
    console.error('cerebro.responder', erro)
    return { ...executar([NAO_ENTENDI], null), memoria: contextoDoChat?.memoria ?? memoriaVazia() }
  }
}

export function boasVindas(): Resposta {
  const { nome, cargo } = CV.informacoesPessoais
  return {
    fala: [
      titulo('Bem-vindo ao Marcos Code'),
      texto(`Esta é a página do **${nome}**, ${cargo}.`),
      texto('Pergunte sobre ele, peça para abrir um app ou digite `/ajuda` para ver os comandos.')
    ],
    acoes: [],
    sugestoes: ['Quem é o Marcos?', 'Mostra o currículo', 'Quais tecnologias ele usa?', 'Me mostra o setup dele', 'Abre o VSCode'],
    chamadas: [],
    memoria: memoriaVazia()
  }
}

/** O texto de um arquivo que veio pronto do VSCode. Não muda o assunto da conversa. */
export const mostrarAnexo = ({ nome, texto: conteudo }: { nome: string; texto: string }, memoria: Memoria = memoriaVazia()): Resposta =>
  ({ fala: mostrar(nome, conteudo, ''), acoes: [], sugestoes: ['Quais arquivos existem?'], chamadas: [], memoria })

/** O que dizer quando `executarAcao` devolveu `ok: false`. */
export function falaDeFalha(_acao: Acao, resultado: ResultadoDeAcao): Bloco[] {
  const detalhe = resultado?.detalhe ? String(resultado.detalhe).replace(/\.$/, '') : 'algo deu errado ao executar o pedido'
  return [texto(`Não consegui fazer isso: ${detalhe}.`)]
}
