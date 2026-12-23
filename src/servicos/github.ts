import { DADOS } from '@/dados'
import { gravar, ler, remover } from '@/utilitarios/armazenar'
import type { Repo } from '@/tipos/github'

/** Repositórios públicos pela API do GitHub, e a lista guardada no navegador. Quem guarda o estado é a store. */

const API = 'https://api.github.com'
const CHAVE = 'github'
const VALIDADE = 10 * 60 * 1000 // a API sem token só aceita 60 pedidos por hora
const LIMITE_DE_ESPERA = 12_000
const POR_PAGINA = 100
const LIMITE_DA_GUARDA = 500_000 // letras; a lista cheia de 100 repositórios fica bem abaixo
const CAMPOS = new Set(['nome', 'descricao', 'linguagem', 'extensao', 'nomeArquivo', 'url', 'estrelas', 'forks', 'atualizadoEm', 'arquivado', 'fork'])

/** Extensão mostrada no VSCode para a linguagem principal do repositório. */
const EXTENSOES = new Map([
  ['JavaScript', 'js'], ['TypeScript', 'ts'], ['Python', 'py'], ['Java', 'java'], ['C++', 'cpp'], ['C', 'c'], ['C#', 'cs'],
  ['PHP', 'php'], ['Ruby', 'rb'], ['Go', 'go'], ['Rust', 'rs'], ['Swift', 'swift'], ['Kotlin', 'kt'], ['Dart', 'dart'],
  ['Vue', 'vue'], ['HTML', 'html'], ['CSS', 'css'], ['Shell', 'sh']
])

const { usuario } = DADOS.github

export class ErroDoGithub extends Error {
  constructor(readonly status: number) {
    super(`O GitHub respondeu ${status}`)
  }
}

/** `?github=falha` simula a API fora do ar. */
export function falhaForcada(): boolean {
  return typeof location !== 'undefined' && new URLSearchParams(location.search).get('github') === 'falha'
}

const extensaoDe = (linguagem: unknown) => EXTENSOES.get(String(linguagem)) ?? 'md'

/* ---------- Conferência: o que está guardado é texto de fora ---------- */

const ehObjeto = (valor: unknown): valor is Record<string, unknown> => typeof valor === 'object' && valor !== null
const textoAte = (valor: unknown, limite: number): valor is string => typeof valor === 'string' && valor.length <= limite
const contagem = (valor: unknown) => Number.isInteger(valor) && Number(valor) >= 0
const nomeValido = (nome: unknown): nome is string => textoAte(nome, 100) && /^[A-Za-z0-9._-]+$/.test(nome) && !/^\.+$/.test(nome)

/** Cada campo confere com o que `paraRepo` produz. */
function repoValido(r: unknown): r is Repo {
  return ehObjeto(r) && Object.keys(r).every((campo) => CAMPOS.has(campo)) &&
    nomeValido(r.nome) &&
    textoAte(r.url, 200) && r.url.toLowerCase() === `https://github.com/${usuario}/${r.nome}`.toLowerCase() &&
    textoAte(r.descricao, 2000) && (r.linguagem === null || textoAte(r.linguagem, 60)) &&
    r.extensao === extensaoDe(r.linguagem) && r.nomeArquivo === `${r.nome}.${r.extensao}` &&
    contagem(r.estrelas) && contagem(r.forks) &&
    (r.atualizadoEm === null || (textoAte(r.atualizadoEm, 40) && !Number.isNaN(Date.parse(r.atualizadoEm)))) &&
    typeof r.arquivado === 'boolean' && typeof r.fork === 'boolean'
}

/** Qualquer coisa fora do esperado, ou a guarda vencida, derruba a lista inteira. */
function guardaValida(valor: unknown): valor is { em: number; itens: Repo[] } {
  if (!ehObjeto(valor) || typeof valor.em !== 'number' || !Array.isArray(valor.itens)) return false
  const idade = Date.now() - valor.em
  return idade >= 0 && idade < VALIDADE && valor.itens.length <= POR_PAGINA && valor.itens.every(repoValido)
}

/** Só do `localStorage`, nunca de `window.name`, que outra página pode preencher. Guarda ruim é apagada. */
export function lerGuardados(): Repo[] | null {
  const guarda = ler<{ em: number; itens: Repo[] } | null>(CHAVE, guardaValida, null, LIMITE_DA_GUARDA)
  if (!guarda) remover(CHAVE)
  return guarda?.itens ?? null
}

/* ---------- Rede ---------- */

/** Com prazo, que vale até o fim do corpo: rede pendurada não pode deixar a tela em "carregando" para sempre. */
async function pedir<T>(caminho: string, lerCorpo: (resposta: Response) => Promise<T>, headers?: HeadersInit): Promise<T> {
  const resposta = await fetch(API + caminho, { headers, signal: AbortSignal.timeout(LIMITE_DE_ESPERA) })
  if (!resposta.ok) throw new ErroDoGithub(resposta.status)
  return lerCorpo(resposta)
}

function paraRepo(bruto: Record<string, unknown>): unknown {
  const linguagem = bruto.language || null
  const extensao = extensaoDe(linguagem)
  return {
    nome: bruto.name,
    descricao: bruto.description || '',
    linguagem,
    extensao,
    nomeArquivo: `${bruto.name}.${extensao}`,
    url: bruto.html_url,
    estrelas: bruto.stargazers_count || 0,
    forks: bruto.forks_count || 0,
    atualizadoEm: bruto.updated_at || null,
    arquivado: Boolean(bruto.archived),
    fork: Boolean(bruto.fork)
  }
}

/** Busca, confere, guarda e devolve. Rejeita se a rede ou o GitHub falhar. */
export async function pedirRepositorios(): Promise<Repo[]> {
  const caminho = `/users/${encodeURIComponent(usuario)}/repos?sort=updated&per_page=${POR_PAGINA}`
  const lista: unknown = await pedir(caminho, (resposta) => resposta.json())
  if (!Array.isArray(lista)) throw new Error('Resposta inesperada do GitHub')
  // Um item que a conferência recusa sai agora: guardado, derrubaria a lista toda na visita seguinte.
  const itens = lista.filter((r) => ehObjeto(r) && !r.private).map(paraRepo).filter(repoValido)
  gravar(CHAVE, { em: Date.now(), itens })
  return itens
}

export async function pedirReadme(nome: string): Promise<string> {
  if (!nomeValido(nome)) throw new ErroDoGithub(404)
  const caminho = `/repos/${encodeURIComponent(usuario)}/${encodeURIComponent(nome)}/readme`
  return pedir(caminho, (resposta) => resposta.text(), { Accept: 'application/vnd.github.raw' })
}
