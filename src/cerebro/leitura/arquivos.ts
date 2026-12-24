import type { ChamadaInterna } from '../tipos'
import { chaveDoNome, recusaDoNomeSalvo } from '@/utilitarios/arquivoSalvo'
import { emPalavras } from '../texto/listas'
import { semAcento } from '../texto/normalizar'
import { LIMITE_CHAMADAS, chamada } from './chamadas'

/**
 * Pedidos sobre os arquivos dos visitantes. Os nomes são deles, e podem ser qualquer coisa: por isso só se lê aqui
 * quem disse "arquivo", ou o nome inteiro, com extensão, de um que existe. Um arquivo chamado "currículo" não pode
 * tomar o lugar do currículo em "abre o currículo".
 */
const FALA_DE_ARQUIVO = /\barquivos?\b|\.\w{1,8}\b/i
export const falaDeArquivo = (texto: string): boolean => FALA_DE_ARQUIVO.test(texto)

/** Uma pergunta pela lista só tem estas palavras. "Ele já trabalhou com arquivos XML?" tem outras, e não é daqui. */
const DA_LISTA = new Set(emPalavras(
  'a o os as um me e de do da dos das no na nos nas em por pra para mim favor que quais qual quantos quanto todos lista liste listar mostra mostre mostrar ver veja abre abrir ' +
  'tem ha existe existem existentes esta estao sao foi foram ai aqui agora hoje ja salvo salvos criado criados aberto abertos disponiveis publicos ' +
  'arquivo arquivos vscode site pagina chat servidor visitantes voce consegue pode sabe nome nomes'
))

const ABRIR = /\b(abre|abra|abrir|abrindo|vscode|editor)\b/
const NO_CHAT = /\b(chat|conteudo)\b/
const LER = /\b(le|leia|ler|lendo|conteudo|escrito|diz|mostra|mostre|mostrar|exibe|exiba|ver|veja|tem|ha)\b/

/** Já é da árvore do VSCode, com leitura própria. */
const DA_ARVORE = /^(profissional\/)?curriculo(\.md)?$/

const escapar = (texto: string) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const DEPOIS_DE_ARQUIVO = '\\barquivos?\\s+(?:chamad[oa]s?\\s+|de nome\\s+|com (?:o )?nome\\s+|que se chama\\s+)?(?:.+(?:,| e)\\s+)?["\u201c\'`]?'

/** Com extensão, vale em qualquer lugar da frase. Sem ela, só logo depois de "arquivo": "ele" pode ser o nome de um. */
function cita(texto: string, nome: string): boolean {
  const antes = /\.[^.\s]+$/.test(nome) ? '(?<![\\p{L}\\p{N}_-])' : DEPOIS_DE_ARQUIVO
  return new RegExp(`${antes}${escapar(chaveDoNome(nome))}(?![\\p{L}\\p{N}_-]|\\.[\\p{L}\\p{N}])`, 'u').test(texto)
}

/** Os que existem e foram citados, do nome mais comprido para o mais curto: "minhas notas" não conta também como "minhas". */
function citados(bruto: string, existentes: readonly string[]): string[] {
  let texto = chaveDoNome(bruto)
  const achados = [...existentes].sort((a, b) => b.length - a.length).filter((nome) => {
    if (!cita(texto, nome)) return false
    texto = texto.replaceAll(chaveDoNome(nome), ',')
    return true
  })
  const onde = (nome: string) => chaveDoNome(bruto).indexOf(chaveDoNome(nome))
  return achados.sort((a, b) => onde(a) - onde(b))
}

/** "o arquivo X no vscode": o nome de um que não existe, para a resposta dizer qual é. */
function nomeDito(bruto: string): string | null {
  const resto = /\barquivos?\s+(?:chamad[oa]s?\s+|de nome\s+|com (?:o )?nome\s+|que se chama\s+)?(.+)$/i.exec(bruto)?.[1] ?? ''
  const nome = /["“'`]([^"”'`]+)["”'`]/.exec(bruto)?.[1] ??
    resto.replace(/[\s?!.,;]+$/, '').replace(/\s+(no|na|pelo|aqui|pra|para|por|e|em)\s.*$|\s+aqui$/i, '').replace(/[,;:].*$/, '')
  if (!nome || recusaDoNomeSalvo(nome) || DA_ARVORE.test(semAcento(nome.toLowerCase())) || /^(d[aeo]s?|que|com|em|para)\s/i.test(nome)) return null
  return nome.trim()
}

export function lerPedidoDeArquivo(bruto: string, existentes: readonly string[]): ChamadaInterna[] | null {
  if (!falaDeArquivo(bruto)) return null
  const frase = semAcento(bruto.toLowerCase())
  const nomes = citados(bruto, existentes)
  if (!nomes.length) {
    const palavras = frase.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
    if (/\barquivos?\b/.test(frase) && palavras.every((palavra) => DA_LISTA.has(palavra))) return [chamada('listar_arquivos')]
    const dito = /\barquivo\b/.test(frase) && (ABRIR.test(frase) || LER.test(frase)) ? nomeDito(bruto) : null
    if (!dito) return null
    nomes.push(dito)
  }
  const querAbrir = ABRIR.test(frase) && !NO_CHAT.test(frase)
  if (!querAbrir && !LER.test(frase) && !/\barquivos?\b/.test(frase)) return null
  return [chamada(querAbrir ? 'abrir_arquivos' : 'ler_arquivos', { nomes: nomes.slice(0, LIMITE_CHAMADAS) })]
}
