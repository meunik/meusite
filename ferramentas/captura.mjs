// Captura a aplicação (imagem, PDF de impressão ou DOM final) num Chrome sem janela, com área útil exata.
// Contrato: ARQUITETURA da fase 2, seção 12.2. O navegador e os gestos moram em navegador.mjs.
import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Worker } from 'node:worker_threads'
import { abrirNavegador, apagarSobrasAntigas, apagarTemporaria, criarTemporaria, dorme, prepararPagina } from './navegador.mjs'

const USO = `Uso:
  node ferramentas/captura.mjs "<parametros>" <saida.png|.pdf|.html> [largura=1440] [altura=900]
       [--so=windows|macos|linux|android|ios] [--passos=<arquivo.mjs>] [--avaliar="<js>"] [--espera=<ms>] [--animado]
       [--endereco=http://127.0.0.1:5180] [--falhar-com-erros] [--prazo=<ms, até 90000>]`

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PRAZO_MAXIMO = 90_000
const FOLGA_PARA_FECHAR = 25_000
const PORTAS = Array.from({ length: 19 }, (_, indice) => 5181 + indice) // a 5180 é a do `npm run dev`
/** Pastas do projeto: a ferramenta apaga a saída antiga antes de gravar, então nenhuma captura pode cair nelas. */
const PASTAS_PROTEGIDAS = ['src', 'testes', 'ferramentas', 'public', 'esboco']
const EXTENSAO = /\.(png|pdf|html)$/i
const SISTEMAS = ['windows', 'macos', 'linux', 'android', 'ios']

// O `npm run` troca a pasta atual pela raiz do projeto; INIT_CWD é a pasta de onde a pessoa chamou.
const PASTA_DE_ORIGEM = process.env.npm_lifecycle_event === 'captura' ? process.env.INIT_CWD : process.cwd()

function resolverSaida(texto, base = PASTA_DE_ORIGEM) {
  if (!EXTENSAO.test(texto)) throw new Error(`A saída precisa terminar em .png, .pdf ou .html: ${texto}`)
  const caminho = path.resolve(base, texto)
  const relativo = path.relative(RAIZ, caminho).toLowerCase() // no Windows, SRC e src são a mesma pasta
  if (relativo === 'index.html' || PASTAS_PROTEGIDAS.includes(relativo.split(path.sep)[0])) {
    throw new Error(`A saída não pode ser o index.html do projeto nem ficar em ${PASTAS_PROTEGIDAS.map((pasta) => `${pasta}/`).join(', ')}: ${caminho}. Use .ai/tmp/.`)
  }
  return { caminho, formato: path.extname(caminho).slice(1).toLowerCase() }
}

function lerInteiro(texto, nome, minimo, maximo) {
  const numero = Number(texto)
  if (/^\d+$/.test(texto) && numero >= minimo && numero <= maximo) return numero
  throw new Error(`Valor inválido para ${nome}: "${texto}" (use um inteiro de ${minimo} a ${maximo})`)
}

function lerArgumentos(argumentos) {
  const opcoes = { espera: '400', prazo: String(PRAZO_MAXIMO), animado: false, falharComErros: false }
  const posicionais = []
  for (const argumento of argumentos) {
    if (argumento === '--animado') opcoes.animado = true
    else if (argumento === '--falhar-com-erros') opcoes.falharComErros = true
    else if (argumento.startsWith('--')) {
      const partes = /^--(so|passos|avaliar|espera|endereco|prazo)=([\s\S]+)$/.exec(argumento)
      if (!partes) throw new Error(`Opção desconhecida ou sem valor: ${argumento}\n${USO}`)
      opcoes[partes[1]] = partes[2]
    } else posicionais.push(argumento)
  }
  // Parâmetros vazios ("") podem sumir no caminho (PowerShell 5): `captura saida.png` também vale.
  const primeiroEhSaida = EXTENSAO.test(posicionais[0] ?? '') && !posicionais[0].includes('=')
  if (primeiroEhSaida && !EXTENSAO.test(posicionais[1] ?? '')) posicionais.unshift('')

  const [parametros, saida, largura = '1440', altura = '900'] = posicionais
  if (!saida || posicionais.length > 4) throw new Error(USO)
  if (opcoes.so && !SISTEMAS.includes(opcoes.so)) throw new Error(`--so inválido: "${opcoes.so}" (use ${SISTEMAS.join(', ')})`)
  if (opcoes.endereco && !/^https?:\/\//.test(opcoes.endereco)) throw new Error(`--endereco precisa começar com http:// ou https://: ${opcoes.endereco}`)
  const passos = opcoes.passos && path.resolve(PASTA_DE_ORIGEM, opcoes.passos)
  if (passos && !fs.existsSync(passos)) throw new Error(`O arquivo de --passos não existe: ${passos}`)

  return {
    ...opcoes,
    passos,
    parametros: parametros.replace(/^\?/, ''),
    saida: resolverSaida(saida).caminho,
    largura: lerInteiro(largura, 'largura', 1, 10_000),
    altura: lerInteiro(altura, 'altura', 1, 10_000),
    espera: lerInteiro(opcoes.espera, '--espera', 0, 30_000),
    prazo: lerInteiro(opcoes.prazo, '--prazo', 1000, PRAZO_MAXIMO),
  }
}

/** O texto dos parâmetros segue como veio; só entram os que faltam. Com --animado não entra rapido nem bloqueio. */
function montarEndereco(base, { parametros, so, animado }) {
  const dados = new URLSearchParams(parametros)
  const extras = []
  if (so && dados.has('so') && dados.get('so') !== so) throw new Error(`--so=${so} contradiz os parâmetros (so=${dados.get('so')}).`)
  if (so && !dados.has('so')) extras.push(`so=${so}`)
  if (!animado && !dados.has('rapido')) extras.push('rapido=1')
  if (!animado && !dados.has('bloqueio')) extras.push('bloqueio=0')
  const endereco = new URL(base)
  endereco.search = [endereco.search.slice(1), parametros, ...extras].filter(Boolean).join('&')
  return endereco.href
}

const portaResponde = (porta, host) => new Promise((resolve) => {
  const soquete = net.connect({ port: porta, host })
  const terminar = (resposta) => { soquete.destroy(); resolve(resposta) }
  soquete.once('connect', () => terminar(true))
  soquete.once('error', () => terminar(false))
  soquete.setTimeout(500, () => terminar(true))
})

/** O Vite roda dentro deste processo, com cache próprio: morre junto e não briga com outros agentes. */
async function subirVite(recursos, erros, avisos) {
  if (!fs.existsSync(path.join(RAIZ, 'vite.config.ts'))) {
    throw new Error('Não há vite.config.ts na raiz do projeto. Use --endereco=http://127.0.0.1:<porta>.')
  }
  const { createLogger, createServer } = await import('vite')
  recursos.cache = criarTemporaria('vite')
  const semCor = (texto) => String(texto).replace(/\x1b\[[0-9;]*m/g, '').trim()
  const registro = createLogger('silent')
  registro.error = (texto) => { erros.push(`Vite: ${semCor(texto)}`) }
  registro.warn = registro.warnOnce = (texto) => { avisos.push(`Vite: ${semCor(texto)}`) }

  for (const porta of PORTAS) {
    if ((await Promise.all(['127.0.0.1', '::1'].map((host) => portaResponde(porta, host)))).some(Boolean)) continue
    const servidor = await createServer({
      root: RAIZ,
      cacheDir: recursos.cache,
      customLogger: registro,
      clearScreen: false,
      server: { host: '127.0.0.1', port: porta, strictPort: true, hmr: false, open: false },
      // Por gancho, porque `watch: null` na configuração em linha é ignorado na junção com o vite.config.ts.
      plugins: [{ name: 'captura-sem-vigia', config: (config) => { config.server.watch = null } }],
    })
    recursos.vite = servidor
    try {
      await servidor.listen()
      return `http://127.0.0.1:${porta}/`
    } catch (erro) {
      await servidor.close()
      recursos.vite = null
      if (!/already in use|EADDRINUSE|EACCES/.test(erro.message)) throw erro // outra captura pegou a porta agora: tenta a próxima
    }
  }
  throw new Error('Nenhuma porta livre de 5181 a 5199. Nada foi encerrado.')
}

async function trabalhar(opcoes, recursos, relatorio) {
  const { erros, avisos, capturas } = relatorio
  const base = opcoes.endereco ?? await subirVite(recursos, erros, avisos)
  if (recursos.fechando) return
  relatorio.endereco = montarEndereco(base, opcoes)
  recursos.navegador = abrirNavegador()
  const pagina = await prepararPagina(recursos.navegador, {
    largura: opcoes.largura, altura: opcoes.altura, erros, avisos,
    resolverSaida: (arquivo) => resolverSaida(arquivo, path.dirname(opcoes.saida)),
  })
  relatorio.pronto = await pagina.abrir(relatorio.endereco)

  if (opcoes.passos) {
    const { default: passos } = await import(pathToFileURL(opcoes.passos).href)
    if (typeof passos !== 'function') throw new Error(`${opcoes.passos} precisa de "export default async (pagina) => {...}".`)
    const capturar = async (arquivo) => {
      const caminho = await pagina.capturar(arquivo)
      capturas.push(caminho)
      return caminho
    }
    relatorio.passos = (await passos({ ...pagina, capturar })) ?? null
    await pagina.soltar()
    if (relatorio.pronto) relatorio.pronto = await pagina.esperarSinais()
  }
  await dorme(opcoes.espera)
  if (opcoes.avaliar) relatorio.avaliar = await pagina.avaliar(opcoes.avaliar, undefined, { nome: '--avaliar' })
  const contados = Number(await pagina.avaliar('document.documentElement.dataset.erros ?? 0'))
  if (contados > erros.length) avisos.push(`A página contou ${contados} erro(s) em data-erros; aqui chegaram ${erros.length}.`)
  relatorio.saida = await pagina.capturar(opcoes.saida)
}

/** Fecha só o que esta execução abriu. Devolve true se nada ficou. */
async function encerrar(recursos) {
  recursos.fechando = true
  const partes = await Promise.all([
    recursos.navegador?.encerrar() ?? true,
    (async () => {
      const fechou = recursos.vite ? await Promise.race([recursos.vite.close().then(() => true, () => false), dorme(5000).then(() => false)]) : true
      return (recursos.cache ? await apagarTemporaria(recursos.cache) : true) && fechou
    })(),
  ])
  return partes.every(Boolean)
}

async function principal() {
  const relatorio = {
    saida: null, largura: null, altura: null, endereco: null, pronto: false, erros: [], avaliar: null, passos: null, capturas: [], avisos: [],
  }
  const recursos = { navegador: null, vite: null, cache: null, fechando: false }
  let opcoes = null
  let relogio
  let interromper
  const interrupcao = new Promise((_, reject) => { interromper = reject })
  interrupcao.catch(() => {})
  for (const sinal of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP']) process.on(sinal, () => interromper(new Error(`Interrompido (${sinal}).`)))

  try {
    opcoes = lerArgumentos(process.argv.slice(2))
    relatorio.largura = opcoes.largura
    relatorio.altura = opcoes.altura
    relogio = setTimeout(() => interromper(new Error(`Tempo esgotado: passou de ${opcoes.prazo / 1000} s.`)), opcoes.prazo)
    // Um laço infinito em --passos trava este processo e o relógio acima: outra linha de execução o derruba.
    new Worker(`setTimeout(() => {
      require('node:fs').writeSync(2, 'A captura travou e foi derrubada pelo relógio de segurança.\\n')
      process.kill(process.pid, 'SIGKILL')
    }, ${opcoes.prazo + FOLGA_PARA_FECHAR})`, { eval: true }).unref()
    apagarSobrasAntigas()
    fs.rmSync(opcoes.saida, { force: true }) // uma captura antiga não pode passar por nova se esta falhar
    const trabalho = trabalhar(opcoes, recursos, relatorio)
    trabalho.catch(() => {})
    await Promise.race([trabalho, interrupcao])
  } catch (erro) {
    relatorio.falha = erro.message
    console.error(erro.message)
  }
  clearTimeout(relogio)
  relatorio.encerrado = await encerrar(recursos)
  if (relatorio.falha) {
    // O trabalho pode ter gravado a imagem entre a interrupção e o fechamento: falhou, não fica arquivo.
    relatorio.saida = null
    if (opcoes) fs.rmSync(opcoes.saida, { force: true })
  }

  const codigo = relatorio.falha ? 1 : opcoes.falharComErros && relatorio.erros.length ? 2 : 0
  process.stdout.write(`${JSON.stringify(relatorio)}\n`, () => process.exit(codigo))
}

await principal()
