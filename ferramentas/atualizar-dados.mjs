// Atualiza os JSON com os fatos do Marcos a partir da API pública dele (ARQUITETURA da fase 2, seção 9).
// Três GET, sem credencial. Qualquer resposta errada: não grava nada e sai com 1. Quem revisa é o git diff.
// Uso: npm run dados:atualizar [-- --api=https://api.marcospaulo.dev/api] [--saida=<pasta>]
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const API_PADRAO = 'https://api.marcospaulo.dev/api'
const PASTA_PADRAO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/dados/json')
const PRAZO = 20_000
const MAXIMO_DE_MUDANCAS = 60

/** Formato mínimo que a aplicação usa, por arquivo: 'texto', 'texto?' (pode faltar ou ser nulo), [item] é lista com ao menos um. */
const FONTES = [
  {
    nome: 'curriculo',
    rota: '/curriculo',
    formato: {
      informacoesPessoais: { nome: 'texto', sobreNome: 'texto', cargo: 'texto', email: 'texto', foto: 'texto', resumo: 'texto' },
      links: [{ tipo: 'texto', titulo: 'texto', url: 'texto?', icone: 'texto?' }],
      habilidades: [{ categoria: 'texto' }],
      experiencia: [{ cargo: 'texto', empresa: 'texto', periodo: 'texto', descricao: 'texto' }],
      formacao: [{ curso: 'texto', instituicao: 'texto', periodo: 'texto?', status: 'texto?' }],
      projetos: [{ nome: 'texto', descricao: 'texto', url: 'texto?' }],
      idiomas: [{ idioma: 'texto', nivel: 'texto' }],
    },
  },
  {
    nome: 'setup',
    rota: '/setup',
    formato: {
      cpu: { nome: 'texto' },
      placaMae: { nome: 'texto' },
      memoriaRam: { quantidade: 'texto' },
      video: { gpu: { nome: 'texto' }, monitores: [{ nome: 'texto' }] },
      armazenamento: [{ tipo: 'texto', capacidade: 'texto' }],
      perifericos: [{ nome: 'texto', categoria: 'texto' }],
      outrosDispositivos: [{ nome: 'texto' }],
    },
  },
  { nome: 'aplicacoes', rota: '/servers', formato: [{ id: 'texto', nome: 'texto', url: 'texto', icone: 'texto' }] },
]

function conferirFormato(valor, formato, caminho) {
  if (typeof formato === 'string') {
    const opcional = formato.endsWith('?') && valor == null
    return opcional || (typeof valor === 'string' && (formato.endsWith('?') || valor.trim())) ? [] : [`${caminho}: esperava um texto`]
  }
  if (Array.isArray(formato)) {
    if (!Array.isArray(valor) || !valor.length) return [`${caminho}: esperava uma lista com itens`]
    return valor.flatMap((item, indice) => conferirFormato(item, formato[0], `${caminho}[${indice}]`))
  }
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return [`${caminho}: esperava um objeto`]
  return Object.entries(formato).flatMap(([chave, dentro]) => conferirFormato(valor[chave], dentro, `${caminho}.${chave}`))
}

async function baixar(api, { nome, rota, formato }) {
  const endereco = `${api}${rota}`
  let texto
  try {
    const resposta = await fetch(endereco, { headers: { Accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(PRAZO) })
    if (!resposta.ok) throw new Error(`respondeu ${resposta.status}`)
    texto = await resposta.text()
  } catch (erro) {
    throw new Error(`GET ${endereco}: ${erro.cause?.message ?? erro.message}`)
  }
  let dados
  try {
    dados = JSON.parse(texto)
  } catch {
    throw new Error(`GET ${endereco}: a resposta não é JSON`)
  }
  const problemas = conferirFormato(dados, formato, nome)
  if (problemas.length) throw new Error(`GET ${endereco}: formato inesperado\n  ${problemas.slice(0, 10).join('\n  ')}`)
  return { nome, texto, dados }
}

const somar = (dados) => createHash('sha256').update(JSON.stringify(dados)).digest('hex')

function lerJson(arquivo) {
  try {
    return JSON.parse(fs.readFileSync(arquivo, 'utf8'))
  } catch {
    return undefined // não existe ou está quebrado: conta como novo
  }
}

const mostrar = (valor) => {
  const texto = JSON.stringify(valor) ?? 'nada'
  return texto.length > 100 ? `${texto.slice(0, 97)}...` : texto
}

function comparar(antes, depois, caminho) {
  if (JSON.stringify(antes) === JSON.stringify(depois)) return []
  const composto = (valor) => valor !== null && typeof valor === 'object'
  if (!composto(antes) || !composto(depois) || Array.isArray(antes) !== Array.isArray(depois)) {
    return [`  ${caminho}: ${mostrar(antes)} -> ${mostrar(depois)}`]
  }
  const chaves = [...new Set([...Object.keys(antes), ...Object.keys(depois)])]
  const mudancas = chaves.flatMap((chave) => comparar(antes[chave], depois[chave], Array.isArray(depois) ? `${caminho}[${chave}]` : `${caminho}.${chave}`))
  return mudancas.length ? mudancas : [`  ${caminho}: mudou só a ordem das chaves`]
}

/** Escreve tudo ao lado e só então troca: uma falha de disco no meio não deixa metade nova, metade velha. */
function gravar(pasta, arquivos) {
  fs.mkdirSync(pasta, { recursive: true })
  const provisorios = arquivos.map(([nome, conteudo]) => [path.join(pasta, `.${nome}.novo`), path.join(pasta, nome), conteudo])
  try {
    for (const [provisorio, , conteudo] of provisorios) fs.writeFileSync(provisorio, conteudo)
    for (const [provisorio, definitivo] of provisorios) fs.renameSync(provisorio, definitivo)
  } finally {
    for (const [provisorio] of provisorios) fs.rmSync(provisorio, { force: true })
  }
}

function lerArgumentos(argumentos) {
  const opcoes = { api: API_PADRAO, saida: null }
  for (const argumento of argumentos) {
    const partes = /^--(api|saida)=(.+)$/.exec(argumento)
    if (!partes) throw new Error(`Opção desconhecida ou sem valor: ${argumento}. Uso: [--api=<endereço>] [--saida=<pasta>]`)
    opcoes[partes[1]] = partes[2]
  }
  if (!/^https?:\/\/[^@]+$/.test(opcoes.api)) throw new Error(`--api precisa ser http(s) e sem usuário e senha: ${opcoes.api}`)
  // O `npm run` troca a pasta atual pela raiz do projeto; INIT_CWD é a pasta de onde a pessoa chamou.
  const origem = process.env.npm_lifecycle_event === 'dados:atualizar' ? process.env.INIT_CWD : process.cwd()
  return { api: opcoes.api.replace(/\/+$/, ''), pasta: opcoes.saida ? path.resolve(origem, opcoes.saida) : PASTA_PADRAO }
}

async function principal() {
  const { api, pasta } = lerArgumentos(process.argv.slice(2))
  const baixados = await Promise.all(FONTES.map((fonte) => baixar(api, fonte)))

  const mudancas = baixados.flatMap(({ nome, dados }) => {
    const antes = lerJson(path.join(pasta, `${nome}.json`))
    return antes === undefined ? [`  ${nome}: arquivo novo`] : comparar(antes, dados, nome)
  })
  const sha256 = Object.fromEntries(baixados.map(({ nome, dados }) => [nome, somar(dados)]))
  const origemEmDia = JSON.stringify(lerJson(path.join(pasta, 'origem.json'))?.sha256) === JSON.stringify(sha256)
  if (!mudancas.length && origemEmDia) {
    console.log(`Nada mudou em ${api}. Nenhum arquivo foi tocado.`)
    return
  }

  gravar(pasta, [
    ...baixados.map(({ nome, texto }) => [`${nome}.json`, texto]),
    ['origem.json', `${JSON.stringify({ api, baixadoEm: new Date().toISOString(), sha256 }, null, 2)}\n`],
  ])
  console.log(mudancas.length ? `Mudou (${mudancas.length}):` : 'Os dados são os mesmos; só o origem.json estava desatualizado.')
  for (const mudanca of mudancas.slice(0, MAXIMO_DE_MUDANCAS)) console.log(mudanca)
  if (mudancas.length > MAXIMO_DE_MUDANCAS) console.log(`  ... e mais ${mudancas.length - MAXIMO_DE_MUDANCAS}`)
  console.log(`Gravado em ${pasta}. Confira com git diff e rode os testes.`)
}

try {
  await principal()
} catch (erro) {
  console.error(`Nada foi gravado. ${erro.message}`)
  process.exitCode = 1
}
