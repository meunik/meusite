import type { ContextoCompleto, Executor, Parametros } from '../tipos'
import type { Bloco } from '@/tipos/cerebro'
import { PASTA_DOS_ARQUIVOS, chaveDoNome } from '@/utilitarios/arquivoSalvo'
import { codigo, lista, texto } from '../fala/blocos'
import { abrir } from './janelas'

const MAXIMO_NA_LISTA = 20
const MAXIMO_DE_LINHAS = 60
const MAXIMO_DE_LETRAS = 3000
const COMO_CRIAR = 'Para criar um, abra o VSCode, dê dois cliques na área livre ao lado das abas e salve com `Ctrl+S`.'
const SEM_SERVIDOR = texto('Não consegui falar com o servidor de arquivos agora. Tente de novo daqui a pouco.')

/** O nome é de um visitante, mas só tem letra, número, espaço e `. _ -`: dentro de crases não vira marcação. */
const emCodigo = (nome: string) => '`' + nome.replaceAll('`', '') + '`'

function falta(ms: number): string {
  const minutos = Math.max(1, Math.round(ms / 60_000))
  const [horas, resto] = [Math.floor(minutos / 60), minutos % 60]
  return [horas && `${horas} h`, resto && `${resto} min`].filter(Boolean).join(' ')
}

const sugerir = (nome?: string) => (nome ? [`Lê o arquivo ${nome}`, `Abre o arquivo ${nome}`] : ['Abre o VSCode'])

function separar({ nomes = [] }: Parametros, { arquivos }: ContextoCompleto) {
  const achar = (nome: string) => arquivos.itens.find((item) => chaveDoNome(item.nome) === chaveDoNome(nome))
  const achados = nomes.flatMap((nome) => achar(nome)?.nome ?? [])
  const ausentes = nomes.filter((nome) => !achar(nome))
  const aviso: Bloco[] = ausentes.map((nome) => texto(`Não encontrei o arquivo ${emCodigo(nome)}. Ele não existe ou já passou das 24 horas.`))
  return { achados, aviso }
}

/** A pasta de todos não precisa ser dita em cada linha. */
const naPasta = (pasta: string) => (chaveDoNome(pasta) === chaveDoNome(PASTA_DOS_ARQUIVOS) ? '' : ` na pasta ${emCodigo(pasta)}`)

const listarArquivos: Executor = ({ pasta }, { arquivos }) => {
  if (arquivos.estado !== 'ok') return { fala: [SEM_SERVIDOR], sugestoes: sugerir() }
  const { agora } = arquivos
  const dentro = (outra: string) => pasta === undefined || `${chaveDoNome(outra)}/`.startsWith(`${chaveDoNome(pasta)}/`)
  const itens = arquivos.itens.filter((item) => dentro(item.pasta))
  if (!itens.length) return { fala: [texto(`Nenhum arquivo salvo ${pasta === undefined ? '' : 'nesta pasta '}agora. ${COMO_CRIAR}`)], sugestoes: sugerir() }
  const onde = pasta === undefined ? '' : ` na pasta ${emCodigo(pasta)}`
  const quantos = (itens.length === 1 ? '**1** arquivo salvo por visitante' : `**${itens.length}** arquivos salvos por visitantes`) + onde
  return {
    fala: [
      texto(`${quantos}. Cada um dura 24 horas, e mais 24 se alguém estiver com ele aberto no fim:`),
      lista(itens.slice(0, MAXIMO_NA_LISTA).map((item) => `${emCodigo(item.nome)}${naPasta(item.pasta)} (expira em ${falta(item.expiraEm - agora)})`)),
      ...(itens.length > MAXIMO_NA_LISTA ? [texto(`Estes são os ${MAXIMO_NA_LISTA} mais novos.`)] : [])
    ],
    sugestoes: sugerir(itens[0].nome)
  }
}

const abrirArquivos: Executor = (p, contexto, estado) => {
  if (contexto.arquivos.estado !== 'ok') return { fala: [SEM_SERVIDOR], sugestoes: sugerir() }
  const { achados, aviso } = separar(p, contexto)
  if (!achados.length) return { fala: aviso, sugestoes: ['Quais arquivos existem?'] }
  const nomes = achados.map(emCodigo).join(', ')
  const acao = abrir('vscode', { arquivos: achados }, `Abrir VSCode (${achados.join(', ')})`, contexto, estado)
  if (!acao) return { fala: [texto('O app **VSCode** não está disponível agora.')] }
  return { fala: [texto(`Abri ${nomes} no **VSCode**.`), ...aviso], acoes: [acao], sugestoes: [`Lê o arquivo ${achados[0]}`, 'Quais arquivos existem?'] }
}

/** O começo do texto, inteiro até onde couber. */
function cortar(inteiro: string): { parte: string; cortou: boolean } {
  const parte = inteiro.split('\n').slice(0, MAXIMO_DE_LINHAS).join('\n').slice(0, MAXIMO_DE_LETRAS)
  return { parte, cortou: parte.length < inteiro.length }
}

/** `autor`: de quem é o texto, quando se sabe. */
export function mostrar(nome: string, conteudo: string | undefined, autor = ', escrito por um visitante'): Bloco[] {
  if (conteudo === undefined) return [texto(`Não consegui ler ${emCodigo(nome)} agora.`)]
  if (!conteudo.trim()) return [texto(`O arquivo ${emCodigo(nome)} está vazio.`)]
  const { parte, cortou } = cortar(conteudo)
  return [
    texto(`Conteúdo de ${emCodigo(nome)}${autor}:`),
    codigo(parte, nome.includes('.') ? nome.split('.').pop()! : ''),
    ...(cortou ? [texto('Mostrei só o começo. O arquivo inteiro abre no VSCode.')] : [])
  ]
}

const lerArquivos: Executor = (p, contexto) => {
  if (contexto.arquivos.estado !== 'ok') return { fala: [SEM_SERVIDOR], sugestoes: sugerir() }
  const { achados, aviso } = separar(p, contexto)
  return {
    fala: [...achados.flatMap((nome) => mostrar(nome, contexto.arquivos.textos[chaveDoNome(nome)])), ...aviso],
    sugestoes: [...achados.slice(0, 1).map((nome) => `Abre o arquivo ${nome}`), 'Quais arquivos existem?']
  }
}

export const EXECUTORES_DE_ARQUIVOS = { listar_arquivos: listarArquivos, abrir_arquivos: abrirArquivos, ler_arquivos: lerArquivos }
