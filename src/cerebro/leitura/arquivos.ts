import type { ChamadaInterna } from '../tipos'
import { chaveDoNome, recusaDoNomeSalvo } from '@/utilitarios/arquivoSalvo'
import { emPalavras } from '../texto/listas'
import { semAcento } from '../texto/normalizar'
import { quaseIgual } from '../texto/quaseIgual'
import { LIMITE_CHAMADAS, chamada } from './chamadas'

/**
 * Pedidos sobre os arquivos dos visitantes. Os nomes são deles, e podem ser qualquer coisa: por isso só se lê aqui
 * quem disse "arquivo", ou o nome inteiro, com extensão, de um que existe. Um arquivo chamado "currículo" não pode
 * tomar o lugar do currículo em "abre o currículo".
 */
const COM_EXTENSAO = /\.\w{1,8}\b/

const ARQUIVO = new Set(emPalavras('arquivo arquivos'))
/** Só valem como "arquivo" junto de algo que mostre que é dos salvos: "nota" também é da faculdade. */
const PARECIDAS = new Set(emPalavras('documento documentos doc docs nota notas anotacao anotacoes notacao notacoes texto textos txt txts rascunho rascunhos file files'))
const DOS_SALVOS = /^(vscode|visitantes?|usuarios?|servidor|aqui|exist\w+|salv\w+|cri(ad|ei|ou|ar)\w*|guard\w+|escrit[oa]s?|escrev\w+)$/
const SALVOU = /^(salv\w+|cri(ad|ei|ou|ar)\w*|guard\w+|escrit[oa]s?|escrev\w+|deix\w+|fiz|fizeram|feit[oa]s?)$/

/**
 * Um pedido da lista só tem estas palavras, na ordem que for. "Ele já trabalhou com arquivos XML?" tem outras, e não é daqui.
 * Palavra nova que as pessoas usem para pedir a lista entra aqui.
 */
const DA_LISTA = new Set([...ARQUIVO, ...PARECIDAS, ...emPalavras(
  'a o os as um uns uma umas me nos e ou de do da dos das no na nas em por pra pro para com mim eu se ja so mais outro outra outros outras ' +
  'favor pfv porfavor obrigado ola oi opa ei eai hey bom boa dia tarde noite entao ' +
  'que quais qual quantos quantas quanto quem onde cade como quando ' +
  'todos todas todo toda tudo algum alguns alguma algumas nenhum qualquer algo coisa coisas alguem pessoa pessoas gente mundo lista listas listagem relacao nome nomes ' +
  'liste listar listando lista mostra mostre mostrar mostrando ver veja vejo exibe exiba exibir ve abre abrir abra manda mande mandar passa passe passar traz traga trazer ' +
  'da de dar diz diga dizer fala fale falar conta conte informa informe informar busca buscar procura procurar encontra encontrar acha achar ' +
  'quero queria gostaria preciso consigo consegue conseguiria pode poderia posso sabe saber saberia tenta voce vc voces te isso esse esses essa essas este estes esta estas aquele aqueles ' +
  'tem tinha ter tenho temos ha havia existe existem existia existentes existente esta estao estava estavam ta tao e sao era eram foi foram fica ficam ficou ficaram ' +
  'ai aqui la agora hoje ontem ainda atual atuais atualmente momento recente recentes recentemente ultimo ultimos ultima ultimas novo novos nova novas ' +
  'salvo salvos salva salvas salvei salvou salvaram salvar salvamos criado criados criada criadas criei criou criaram criar criamos feito feitos feita feitas fiz fizeram ' +
  'escrito escritos escrita escritas escrevi escreveu escreveram guardado guardados guardada guardadas guardei guardou guardaram deixei deixou deixaram deixado deixados ' +
  'meu meus minha minhas nosso nossos aberto abertos aberta abertas disponivel disponiveis publico publicos compartilhado compartilhados online ' +
  'vscode editor diretorio explorador pasta pastas site pagina chat servidor nuvem visitante visitantes usuario usuarios pc pcs computador computadores notebook celular maquina'
)])
/** As que um erro de digitação pode ter estragado: "aquivos", "arquvos". */
const CORRIGIVEIS = [...DA_LISTA].filter((palavra) => palavra.length > 4)

/** Estas mudam o assunto, mesmo com "arquivo" na frase. */
const DE_OUTRO_ASSUNTO = /^(ele|dele|nele|marcos|paulo|curriculo|cv|pdf|setup|projetos?|empresas?|empregos?|experiencias?|trabalh\w*|repositorios?|github|fotos?)$/

function emTokens(bruto: string): string[] {
  const frase = semAcento(bruto.toLowerCase()).replace(/\b(vs[ -]code|visual studio( code)?)\b/g, 'vscode')
  return frase.split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((palavra) =>
    (palavra.length < 5 || DA_LISTA.has(palavra) ? palavra : CORRIGIVEIS.find((certa) => quaseIgual(palavra, certa)) ?? palavra))
}

/** Fala de um arquivo salvo, com ou sem a palavra: "o que tem salvo no vscode?", "o que os visitantes escreveram?". */
function falaDosSalvos(tokens: readonly string[]): boolean {
  const tem = (qual: RegExp) => tokens.some((palavra) => qual.test(palavra))
  if (tokens.some((palavra) => ARQUIVO.has(palavra))) return true
  if (tokens.some((palavra) => PARECIDAS.has(palavra)) && tem(DOS_SALVOS)) return true
  if (tem(/^visitantes?$/)) return tem(SALVOU)
  return tem(/^(vscode|pasta)$/) && tem(/^(que|algo|coisas?|tudo)$/) && (tem(SALVOU) || tem(/^(tem|ha|existe|existem)$/))
}

export const falaDeArquivo = (texto: string): boolean => {
  if (COM_EXTENSAO.test(texto)) return true
  const tokens = emTokens(texto)
  return tokens.includes('pasta') || falaDosSalvos(tokens)
}

/** A pasta citada, entre as que têm arquivo. O nome dela sai da frase: pode ter qualquer palavra. */
function lerPasta(bruto: string, pastas: readonly string[]): { pasta?: string; resto: string } {
  const frase = semAcento(chaveDoNome(bruto))
  for (const pasta of [...pastas].sort((a, b) => b.length - a.length)) {
    for (const nome of [pasta, pasta.slice(pasta.lastIndexOf('/') + 1)]) {
      const cita = new RegExp(`\\b(pasta|diretorio)\\s+(?:chamada\\s+|de nome\\s+)?["'\`\u201c]?${escapar(semAcento(chaveDoNome(nome)))}(?![\\p{L}\\p{N}_-])`, 'u')
      if (cita.test(frase)) return { pasta, resto: frase.replace(cita, '$1') }
    }
  }
  return { resto: bruto }
}

/** O pedido da lista inteira ou de uma pasta, ou `null`. */
function lerPedidoDaLista(bruto: string, pastas: readonly string[]): ChamadaInterna | null {
  const { pasta, resto } = lerPasta(bruto, pastas)
  const tokens = emTokens(resto)
  const daLista = tokens.every((palavra) => DA_LISTA.has(palavra)) && (Boolean(pasta) || falaDosSalvos(tokens))
  return daLista ? chamada('listar_arquivos', pasta ? { pasta } : {}) : null
}

/**
 * Para quando nada mais entendeu a mensagem: fala de arquivos, no plural ou perguntando se há, e não é sobre o Marcos.
 * "Tem algum arquivo de receita?" não acha a receita, mas mostrar o que há responde.
 */
export function pareceDaLista(bruto: string): boolean {
  const tokens = emTokens(bruto)
  return tokens.some((palavra) => ARQUIVO.has(palavra)) && !tokens.some((palavra) => DE_OUTRO_ASSUNTO.test(palavra)) &&
    tokens.some((palavra) => /^(arquivos|quais|qual|quant[oa]s|list\w+|mostr\w+|ver|veja|tem|ha|existe\w*|algum|cade|onde)$/.test(palavra))
}

const ABRIR = /\b(abre|abra|abrir|abrindo|vscode|editor)\b/
const NO_CHAT = /\b(chat|conteudo)\b/
const LER = /\b(le|leia|ler|lendo|conteudo|escrito|diz|mostra|mostre|mostrar|exibe|exiba|ver|veja|tem|ha)\b/

/** Já é da árvore do VSCode, com leitura própria. */
const DA_ARVORE = /^(profissional\/)?curriculo(\.md)?$/

/** "Tem em arquivo PDF?": é o formato, e não o nome. */
const SO_O_TIPO = /^(pdf|txt|docx?|xml|json|csv|zip|md)$/i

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
  if (!nome || recusaDoNomeSalvo(nome) || SO_O_TIPO.test(nome) || DA_ARVORE.test(semAcento(nome.toLowerCase())) || /^(d[aeo]s?|que|com|em|para)\s/i.test(nome)) return null
  return nome.trim()
}

/** `pastas`: as que têm arquivo salvo. */
export function lerPedidoDeArquivo(bruto: string, existentes: readonly string[], pastas: readonly string[] = []): ChamadaInterna[] | null {
  if (!falaDeArquivo(bruto)) return null
  const frase = semAcento(bruto.toLowerCase())
  const nomes = citados(bruto, existentes)
  const daLista = /["\u201c`]/.test(bruto) && !/\bpasta\b/.test(frase) ? null : lerPedidoDaLista(bruto, pastas)
  // No plural é a lista, mesmo que um arquivo se chame "salvos"; no singular, "lê o arquivo novo" pode ser o nome.
  if (daLista && (!nomes.length || /\barquivos\b/.test(frase))) return [daLista]
  if (!nomes.length) {
    const dito = /\barquivo\b/.test(frase) && (ABRIR.test(frase) || LER.test(frase)) ? nomeDito(bruto) : null
    if (!dito) return null
    nomes.push(dito)
  }
  const querAbrir = ABRIR.test(frase) && !NO_CHAT.test(frase)
  if (!querAbrir && !LER.test(frase) && !/\barquivos?\b/.test(frase)) return null
  return [chamada(querAbrir ? 'abrir_arquivos' : 'ler_arquivos', { nomes: nomes.slice(0, LIMITE_CHAMADAS) })]
}
