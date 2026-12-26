// Confere os padrões do Marcos em src/ (ARQUITETURA da fase 2, seção 3.5) e sai com 1 se achar erro.
// Uma linha por achado: `arquivo:linha regra trecho`. Uso: npm run padroes [-- --raiz=<pasta>]
//
// Comentário e texto da tela são apagados antes da procura (trocados por espaço, para a linha não mudar).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** Onde cada regra não vale, e por quê. caminho relativo à raiz do projeto, com barra normal. */
const EXCECOES = [
  { regra: 'cor', onde: /^src\/estilos\/(temas|materiais)\//, motivo: 'é onde as cores são definidas' },
  { regra: 'cor', onde: /^src\/icones\/desenhos\//, motivo: 'desenho próprio tem as suas cores' },
  { regra: 'cor', onde: /^src\/dados\/json\//, motivo: 'dado, não estilo' },
  { regra: 'cor', onde: /^src\/aplicacoes\/impressao\/folha\/folha\.css$/, motivo: 'a folha A4 é papel branco em qualquer tema' },
  { regra: 'borda', onde: /^src\/aplicacoes\/vscode\//, motivo: 'copia o visual do VSCode' },
  { regra: 'borda', onde: /^src\/aplicacoes\/marcos-code\//, motivo: 'o interior do terminal segue o Claude Code' },
  { regra: 'borda', onde: /^src\/aplicacoes\/impressao\/folha\//, motivo: 'modelos de currículo impresso usam filetes' },
  { regra: 'borda', onde: /^src\/componentes\/base\/MenuDeContexto\.vue$/, motivo: 'o traço entre os grupos do menu, como no VSCode' },
  { regra: 'v-html', onde: /^src\/componentes\/base\/Icone\.vue$/, motivo: 'desenho que sai do build, nunca de fora' },
  { regra: 'v-html', onde: /^src\/componentes\/conteudo\/CodigoColorido\.vue$/, motivo: 'o highlight.js escapa o texto' },
  { regra: 'v-html', onde: /^src\/componentes\/base\/Carregando\.vue$/, motivo: 'desenho do projeto, nunca de fora' },
  { regra: 'cor', onde: /^src\/abertura\/.*\.css$/, motivo: 'só o preto das máscaras; as cores vêm do tema' },
  { regra: 'duracao', onde: /^src\/abertura\/.*\.css$/, motivo: 'vai dentro do index.html, antes dos tokens' },
  { regra: 'duracao', onde: /^src\/estilos\/base\.css$/, motivo: 'é onde o movimento reduzido se resolve' },
  // { regra: 'tamanho', onde: /^src\/...\.vue$/, motivo: 'justificativa aceita pelo CTO' },
]

/** As da seção 1.1. Dependência nova é decisão do CTO: aprovada, entra aqui. */
const DEPENDENCIAS = new Set([
  '@tailwindcss/vite', 'highlight.js', 'pinia', 'tailwindcss', 'vue', '@iconify-json/devicon', '@iconify-json/grommet-icons',
  '@iconify-json/logos', '@iconify-json/lucide', '@iconify-json/material-icon-theme', '@iconify-json/mdi', '@iconify-json/vscode-icons',
  '@iconify/utils', '@types/node', '@vitejs/plugin-vue', 'typescript', 'vite', 'vitest', 'vue-tsc',
  // só do deploy.js
  'chalk', 'dotenv', 'node-ssh', 'ora', 'prompts',
])
const LIMITE_VUE = 120
const TETO_VUE = 140
const PARTE_ACIMA = 0.1

// ---------- vocabulário ----------

const PALETA = 'white|black|slate|gray|zinc|neutral|stone|mauve|olive|mist|taupe|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'
const NOMES_DE_COR = `aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|dark(?:blue|cyan|goldenrod|gr[ae]y|green|khaki|magenta|olivegreen|orange|orchid|red|salmon|seagreen|slateblue|slategr[ae]y|turquoise|violet)|deeppink|deepskyblue|dimgr[ae]y|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gr[ae]y|green|greenyellow|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|light(?:blue|coral|cyan|goldenrodyellow|gr[ae]y|green|pink|salmon|seagreen|skyblue|slategr[ae]y|steelblue|yellow)|lime|limegreen|linen|magenta|maroon|medium(?:aquamarine|blue|orchid|purple|seagreen|slateblue|springgreen|turquoise|violetred)|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategr[ae]y|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen`

const HEX = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi
const FUNCAO_DE_COR = /(?<![\w-])(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color)\(/gi
const NOME_SOLTO = new RegExp(`(?<![\\w-])(?:${NOMES_DE_COR})(?![\\w-])`, 'gi')
const PROPRIEDADE_DE_COR = /^(?:--.*|color|background(?:-color|-image)?|fill|stroke|(?:border|outline|column-rule|text-decoration|caret|accent|flood|stop|scrollbar|text-emphasis).*|box-shadow|text-shadow|filter)$/
const COR_NO_SCRIPT = new RegExp(`\\b(?:color|background(?:Color)?|fill|stroke|(?:border|outline|caret|accent|stop)\\w*Color)['"]?\\s*:\\s*['"\`](?:${NOMES_DE_COR})['"\`]`, 'gi')
const CLASSE_DE_COR = new RegExp(`^(?:bg|text|fill|stroke|from|via|to|border(?:-[xytrbles])?|outline|ring(?:-offset)?|inset-ring|(?:inset-|drop-|text-)?shadow|decoration|accent|caret|divide|placeholder)-(?:${PALETA})(?:-\\d{2,3})?(?:/.+)?$`)
const COR_ARBITRARIA = new RegExp(`\\[(?:[a-z-]+:)?(?:${NOMES_DE_COR})\\]`, 'i')
const TEMPO = /(?<![\w-])(?!0+m?s\b)\d*\.?\d+m?s\b/
const ICONE = /^(?:lucide|mdi|devicon|logos|vscode-icons|material-icon-theme|grommet-icons|app):/
const ATRIBUTOS_DE_COR = new Set(['fill', 'stroke', 'color', 'stop-color', 'flood-color', 'bgcolor'])
const ATRIBUTOS_SEM_CLASSE = new Set(['href', 'id', 'src', 'to', 'for', 'name', 'd', 'key', 'ref', 'points', 'viewbox', 'xmlns'])

// ---------- leitura: separar código, texto entre aspas, classes e CSS ----------

const apagar = (texto) => texto.replace(/[^\n]/g, ' ')

/** Percorre TypeScript e devolve o código sem comentários e sem o miolo das aspas, e a lista desses miolos. */
function lerScript(fonte, inicio = 0) {
  const codigo = fonte.split('')
  const textos = []
  const semComentario = [...codigo]
  const limpar = (de, ate, comentario) => {
    for (let k = de; k < ate; k++) {
      if (codigo[k] === '\n') continue
      codigo[k] = ' '
      if (comentario) semComentario[k] = ' '
    }
  }
  const fimDasAspas = (de, aspa) => {
    let k = de
    while (k < fonte.length && fonte[k] !== aspa && !(aspa !== '`' && fonte[k] === '\n')) k += fonte[k] === '\\' ? 2 : 1
    return Math.min(k, fonte.length)
  }
  const percorrer = (de, fechaEm) => {
    let k = de
    let chaves = 0
    let anterior = ''
    while (k < fonte.length) {
      const c = fonte[k]
      if (fechaEm && c === '}' && chaves === 0) return k
      if (c === '{') chaves++
      if (c === '}') chaves--
      const comentario = c === '/' && (fonte[k + 1] === '/' || fonte[k + 1] === '*')
      if (comentario) {
        const achado = fonte[k + 1] === '/' ? fonte.indexOf('\n', k) : fonte.indexOf('*/', k + 2) + 2
        const fim = achado < k + 2 ? fonte.length : achado
        limpar(k, fim, true)
        k = fim
      } else if (c === "'" || c === '"') {
        const fim = fimDasAspas(k + 1, c)
        textos.push({ inicio: inicio + k + 1, texto: fonte.slice(k + 1, fim) })
        limpar(k + 1, fim)
        k = fim + 1
        anterior = c
      } else if (c === '`') {
        k = percorrerModelo(k + 1)
        anterior = c
      } else if (c === '/' && /^(?:|[(,=:[!&|?{};+\-*%~^<>]|return|typeof|case)$/.test(anterior)) {
        // expressão regular: não é texto nem classe
        let fim = k + 1
        for (let lista = false; fim < fonte.length && fonte[fim] !== '\n' && (lista || fonte[fim] !== '/'); fim++) {
          if (fonte[fim] === '\\') fim++
          else if (fonte[fim] === '[') lista = true
          else if (fonte[fim] === ']') lista = false
        }
        limpar(k + 1, fim)
        k = fim + 1
        anterior = '/'
      } else {
        const palavra = /^[\w$]+/.exec(fonte.slice(k, k + 80))?.[0]
        if (palavra) anterior = palavra
        else if (!/\s/.test(c)) anterior = c
        k += palavra?.length ?? 1
      }
    }
    return k
  }
  const percorrerModelo = (de) => {
    let k = de
    let trecho = de
    const guardar = (ate) => {
      if (ate > trecho) textos.push({ inicio: inicio + trecho, texto: fonte.slice(trecho, ate) })
      limpar(trecho, ate)
    }
    while (k < fonte.length && fonte[k] !== '`') {
      if (fonte[k] === '\\') k += 2
      else if (fonte.startsWith('${', k)) {
        guardar(k)
        k = percorrer(k + 2, true) + 1
        trecho = k
      } else k++
    }
    guardar(Math.min(k, fonte.length))
    return k + 1
  }
  percorrer(0, false)
  return { inicio, codigo: codigo.join(''), semComentario: semComentario.join(''), textos }
}

const ATRIBUTO = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g
const MARCA = /<([a-zA-Z][\w.-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g

/** Separa um .vue ou .ts em pedaços já classificados, com a posição de cada um no arquivo. */
function lerArquivo(caminho, conteudo) {
  const partes = { scripts: [], classes: [], textos: [], atributos: [], estilos: [], marcas: [], blocos: [] }
  if (caminho.endsWith('.css')) {
    partes.estilos.push({ inicio: 0, texto: conteudo })
    return partes
  }
  const guardarScript = (texto, inicio, comoClasse) => {
    const script = lerScript(texto, inicio)
    partes.scripts.push(script)
    ;(comoClasse ? partes.classes : partes.textos).push(...script.textos)
    // :class="{ border: ativo }": a classe é a chave, sem aspas.
    if (comoClasse) for (const { 0: chave, index } of script.codigo.matchAll(/(?<=[{,]\s*)[a-z]+(?=\s*:)/g)) partes.classes.push({ inicio: inicio + index, texto: chave })
  }
  if (caminho.endsWith('.ts')) {
    guardarScript(conteudo, 0)
    return partes
  }

  let molde = conteudo.replace(/<!--[\s\S]*?-->/g, apagar)
  molde = molde.replace(/^<(script|style)\b((?:"[^"]*"|'[^']*'|[^>"'])*)>([\s\S]*?)^<\/\1>/gm, (bloco, tipo, atributos, miolo, posicao) => {
    const inicio = posicao + bloco.indexOf('>', 1 + tipo.length + atributos.length) + 1
    partes.blocos.push({ tipo, atributos, posicao })
    if (tipo === 'script') guardarScript(conteudo.slice(inicio, inicio + miolo.length), inicio)
    else partes.estilos.push({ inicio, texto: miolo })
    return apagar(bloco)
  })
  const semMarcas = molde.replace(MARCA, (marca, nome, atributos, posicao) => {
    partes.marcas.push({ nome, posicao })
    const base = posicao + 1 + nome.length
    for (const achado of atributos.matchAll(ATRIBUTO)) {
      const valor = achado[2] ?? achado[3]
      const chave = achado[1]
      const inicio = base + achado.index + achado[0].length - 1 - (valor?.length ?? 0)
      partes.atributos.push({ nome: chave, valor, posicao: base + achado.index })
      if (!valor) continue
      if (/^(?::|v-|@|#)/.test(chave)) guardarScript(valor, inicio, /^(?::|v-bind:)class$/.test(chave))
      else if (chave === 'class') partes.classes.push({ inicio, texto: valor })
      else if (chave === 'style') partes.estilos.push({ inicio, texto: `${valor};` })
      else if (ATRIBUTOS_DE_COR.has(chave)) partes.textos.push({ inicio, texto: valor, cor: true })
      else if (!ATRIBUTOS_SEM_CLASSE.has(chave.toLowerCase())) partes.textos.push({ inicio, texto: valor })
    }
    return apagar(marca)
  })
  for (const { 1: expressao, index } of semMarcas.matchAll(/\{\{([\s\S]*?)\}\}/g)) guardarScript(expressao, index + 2)
  return partes
}

// ---------- regras ----------

/** Camada de sombra sem desfoque é contorno: `0 0 0 1px cor`. */
function sombraDura(valor) {
  const camadas = valor.replace(/\([^()]*(?:\([^()]*\)[^()]*)*\)/g, '()').split(',')
  return camadas.some((camada) => {
    const medidas = camada.trim().split(/\s+/).filter((parte) => /^-?\d*\.?\d+[a-z]*$/.test(parte)).map(Number.parseFloat)
    return medidas.length >= 2 && !medidas[2] && medidas.some((medida) => medida !== 0)
  })
}

function conferirClasses({ inicio, texto }, ehClasse, achar) {
  const itens = [...texto.matchAll(/\S+/g)].filter(([item]) => !ICONE.test(item)).map(({ 0: item, index }) => {
    const corte = item.replace(/\[[^\]]*\]|\([^)]*\)/g, (trecho) => '_'.repeat(trecho.length)).lastIndexOf(':') + 1
    return { item, posicao: inicio + index, variantes: item.slice(0, corte), nome: item.slice(corte).replace(/^[!-]+|!$/g, '') }
  })
  // Texto comum entre aspas ("a borda do border collie") não é lista de classes.
  const parecido = itens.length > 0 && itens.every(({ item }) => /^[a-z0-9@!*_:.,/#%&<>~=+'"$()[\]-]+$/i.test(item) && !/^[A-Z]/.test(item)) &&
    itens.some(({ item }) => /[a-z\]][-:][a-z0-9[(]/.test(item) || /^(?:flex|grid|block|hidden|relative|absolute|fixed|truncate)$/.test(item))
  if (!ehClasse && !parecido) return

  const temFocoVisivel = itens.some(({ variantes, nome }) => /focus/.test(variantes) && /^(?:bg|outline|ring|shadow|text)-/.test(nome) && !/^outline-(?:none|hidden)$/.test(nome))
  for (const { item, posicao, variantes, nome } of itens) {
    if (CLASSE_DE_COR.test(nome) || COR_ARBITRARIA.test(nome)) achar('cor', posicao, item)
    if (/^(?:border|divide|ring|inset-ring)(?:-|$)/.test(nome)) achar('borda', posicao, item)
    if (/^outline-(?:none|hidden)$/.test(nome)) {
      if (!temFocoVisivel) achar('foco', posicao, `${item} sem substituto`)
    } else if (/^outline(?:-|$)/.test(nome) && !/focus/.test(variantes)) achar('borda', posicao, item)
    if (/^shadow-\[/.test(nome) && sombraDura(nome.slice(8, -1).replaceAll('_', ' '))) achar('borda', posicao, `${item} (sombra sem desfoque)`)
    if (/^[hw]-(?:px|\[1px\])$/.test(nome) && itens.some((outro) => outro.variantes === variantes && /^bg-(?!transparent)/.test(outro.nome))) {
      achar('borda', posicao, `${item} (linha de 1 px com fundo)`)
    }
    const numero = /^(?:duration|delay)-(?:\[(.+)\]|(\d+))$/.exec(nome)
    if (Number(numero?.[2]) > 0 || TEMPO.test(numero?.[1] ?? '')) achar('duracao', posicao, item)
    if (/^(?:animate|transition)-\[/.test(nome) && TEMPO.test(nome.replaceAll('_', ' '))) achar('duracao', posicao, item)
    if (variantes.includes('motion-reduce:') || variantes.includes('motion-safe:')) achar('duracao', posicao, `${item} (os tokens já cuidam do movimento reduzido)`)
  }
}

function conferirCoresNoTexto({ inicio, texto, cor }, achar) {
  for (const { 0: hex, index } of texto.matchAll(HEX)) {
    const antes = texto.slice(0, index)
    // "#123" no meio de uma frase é número de chamado, não cor.
    const isolado = texto.trim() === hex || /[[(:,=]\s*$/.test(antes)
    const pareceCor = /(?:^|\s)$/.test(antes) && (/\d/.test(hex) && /[a-f]/i.test(hex) || hex.length >= 7)
    if (isolado || pareceCor) achar('cor', inicio + index, hex)
  }
  for (const { 0: funcao, index } of texto.matchAll(FUNCAO_DE_COR)) achar('cor', inicio + index, `${funcao}...)`)
  if (cor) for (const { 0: nome, index } of texto.matchAll(NOME_SOLTO)) achar('cor', inicio + index, nome)
}

function conferirScript({ inicio, codigo, semComentario }, original, achar) {
  for (const { index } of codigo.matchAll(/(?<![.\w$])any\b(?!\s*[:(])/g)) achar('any', inicio + index, linhaDe(original, inicio + index))
  for (const { 0: diretiva, index } of original.slice(inicio, inicio + codigo.length).matchAll(/\/[/*]+\s*@ts-(?:ignore|nocheck)/g)) {
    achar('any', inicio + index, diretiva)
  }
  for (const { 0: trecho, index } of codigo.matchAll(/\b(?:innerHTML|outerHTML)\s*(?:=(?!=)|:)|\binsertAdjacentHTML\s*\(/g)) achar('v-html', inicio + index, trecho)
  for (const { 0: trecho, index } of codigo.matchAll(/\bduration\s*:\s*(?!0\b)\d+/g)) achar('duracao', inicio + index, trecho)
  for (const { 0: trecho, index, 1: valor } of semComentario.matchAll(/\b(?:transition|animation)\w*\s*:\s*['"`]([^'"`\n]*)/g)) {
    if (TEMPO.test(valor)) achar('duracao', inicio + index, trecho)
  }
  for (const { 0: trecho, index } of semComentario.matchAll(COR_NO_SCRIPT)) achar('cor', inicio + index, trecho)
}

function conferirDeclaracao(propriedade, valor, posicao, seletor, achar) {
  const limpo = valor.replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, apagar)
  const trecho = `${propriedade}: ${valor.trim().replace(/\s+/g, ' ')}`
  const semVariaveis = limpo.replace(/--[\w-]+/g, apagar)
  const temNome = PROPRIEDADE_DE_COR.test(propriedade) && semVariaveis.match(NOME_SOLTO)
  if (limpo.match(HEX) || limpo.match(FUNCAO_DE_COR) || temNome) achar('cor', posicao, trecho)

  const nula = /^\s*(?:0(?:px)?|none)\s*(?:!important\s*)?$/.test(limpo)
  if (/^border(?!.*(?:radius|collapse|spacing))/.test(propriedade) && !nula) achar('borda', posicao, trecho)
  if (/^outline(?:-style|-width)?$/.test(propriedade)) {
    if (nula && !seletor.includes(':not(:focus-visible)')) achar('foco', posicao, `${trecho} sem substituto`)
    else if (!nula && !/:focus/.test(seletor)) achar('borda', posicao, trecho)
  }
  if (/^(?:box-shadow|--(?:sombra|shadow).*)$/.test(propriedade) && sombraDura(limpo)) achar('borda', posicao, `${trecho} (sombra sem desfoque)`)
  if (/^(?:transition|animation)/.test(propriedade) && TEMPO.test(semVariaveis)) achar('duracao', posicao, trecho)
}

function conferirEstilo({ inicio, texto }, achar) {
  const css = texto.replace(/\/\*[\s\S]*?\*\//g, apagar)
  const pilha = [{ seletor: '' }]
  let comeco = 0
  let parenteses = 0
  let aspas = ''
  for (let k = 0; k < css.length; k++) {
    if (aspas) { if (css[k] === aspas) aspas = ''; continue }
    if (css[k] === '"' || css[k] === "'") { aspas = css[k]; continue }
    if (css[k] === '(') parenteses++
    if (css[k] === ')') parenteses--
    if (parenteses > 0 || !'{};'.includes(css[k])) continue
    const trecho = css.slice(comeco, k)
    const posicao = inicio + comeco + trecho.search(/\S|$/)
    const bloco = pilha.at(-1)
    if (css[k] === '{') {
      if (/@media[^{]*prefers-reduced-motion/.test(trecho)) achar('duracao', posicao, `${trecho.trim()} (os tokens já cuidam disso)`)
      pilha.push({ seletor: `${bloco.seletor} ${trecho.trim()}` })
    } else {
      const [, propriedade, valor] = /^\s*([\w*-]+)\s*:([\s\S]*)$/.exec(trecho) ?? []
      if (/^\s*@apply\b/.test(trecho)) achar('estilo', posicao, trecho.trim())
      else if (propriedade) {
        conferirDeclaracao(propriedade, valor, posicao, bloco.seletor, achar)
        if (/^(?:width|height|inline-size|block-size)$/.test(propriedade) && /^\s*1px\s*$/.test(valor)) bloco.fina = posicao
        if (/^background/.test(propriedade) && !/^\s*(?:none|transparent)\s*$/.test(valor)) bloco.fundo = true
      }
      if (css[k] === '}' && pilha.length > 1) {
        if (bloco.fina !== undefined && bloco.fundo) achar('borda', bloco.fina, 'linha de 1 px com fundo')
        pilha.pop()
      }
    }
    comeco = k + 1
  }
}

function conferirMolde({ marcas, atributos, blocos }, achar) {
  for (const { nome, posicao } of marcas) if (nome === 'hr') achar('borda', posicao, '<hr>')
  for (const { nome, posicao } of atributos) if (/^(?:v-html|:innerHTML|v-bind:innerHTML)$/i.test(nome)) achar('v-html', posicao, nome)
  const scripts = blocos.filter(({ tipo }) => tipo === 'script')
  if (!scripts.some(({ atributos: lista }) => /\bsetup\b/.test(lista) && /\blang=["']ts["']/.test(lista))) {
    achar('componente', 0, 'falta <script setup lang="ts">')
  }
  for (const { tipo, atributos: lista, posicao } of blocos) {
    if (tipo === 'style' && !/\bscoped\b/.test(lista)) achar('estilo', posicao, '<style> sem scoped')
  }
}

// ---------- varredura ----------

const contarLinhas = (texto, ate = texto.length) => texto.slice(0, ate).split('\n').length
const linhaDe = (texto, posicao) => texto.slice(texto.lastIndexOf('\n', posicao - 1) + 1).split('\n', 1)[0].trim()

function listar(pasta, ignoradas = []) {
  if (!fs.existsSync(pasta)) return []
  return fs.readdirSync(pasta, { withFileTypes: true }).flatMap((item) => {
    if (ignoradas.includes(item.name)) return []
    const caminho = path.join(pasta, item.name)
    return item.isDirectory() ? listar(caminho, ignoradas) : [caminho]
  })
}

function verificar(raiz) {
  const achados = []
  const relativo = (caminho) => path.relative(raiz, caminho).replaceAll('\\', '/')
  const anotar = (arquivo, linha, regra, trecho, aviso = false) => {
    if (EXCECOES.some((excecao) => excecao.regra === regra && excecao.onde.test(arquivo))) return
    const curto = trecho.replace(/\s+/g, ' ').trim().slice(0, 120)
    achados.push({ arquivo, linha, regra, aviso, texto: `${arquivo}:${linha} ${regra} ${aviso ? 'aviso: ' : ''}${curto}` })
  }

  const arquivos = listar(path.join(raiz, 'src')).filter((caminho) => /\.(?:vue|ts|css)$/.test(caminho))
  const grandes = []
  for (const caminho of arquivos) {
    const arquivo = relativo(caminho)
    const conteudo = fs.readFileSync(caminho, 'utf8').replaceAll('\r\n', '\n')
    const achar = (regra, posicao, trecho) => anotar(arquivo, contarLinhas(conteudo, posicao), regra, trecho)
    const partes = lerArquivo(caminho, conteudo)
    for (const classe of partes.classes) {
      conferirClasses(classe, true, achar)
      conferirCoresNoTexto(classe, achar)
    }
    for (const texto of partes.textos) {
      conferirClasses(texto, false, achar)
      conferirCoresNoTexto(texto, achar)
    }
    for (const script of partes.scripts) conferirScript(script, conteudo, achar)
    for (const estilo of partes.estilos) conferirEstilo(estilo, achar)
    if (!arquivo.endsWith('.vue')) continue
    conferirMolde(partes, achar)
    const linhas = contarLinhas(conteudo.replace(/\n$/, ''))
    if (linhas > TETO_VUE) anotar(arquivo, linhas, 'tamanho', `${linhas} linhas (teto ${TETO_VUE})`)
    else if (linhas > LIMITE_VUE) {
      grandes.push(arquivo)
      anotar(arquivo, linhas, 'tamanho', `${linhas} linhas (o combinado é ${LIMITE_VUE})`, true)
    }
  }
  const componentes = arquivos.filter((caminho) => caminho.endsWith('.vue')).length
  if (grandes.length > componentes * PARTE_ACIMA) {
    anotar('src', 0, 'tamanho', `${grandes.length} de ${componentes} componentes entre ${LIMITE_VUE + 1} e ${TETO_VUE} linhas (no máximo ${PARTE_ACIMA * 100}%)`)
  }

  for (const caminho of listar(raiz, ['node_modules', 'esboco', 'dist', 'testes'])) {
    if (/^(?:tailwind|postcss)\.config\./.test(path.basename(caminho))) anotar(relativo(caminho), 1, 'configuracao', 'Tailwind se configura só pelos .css')
  }
  const pacote = path.join(raiz, 'package.json')
  if (fs.existsSync(pacote)) {
    const conteudo = fs.readFileSync(pacote, 'utf8')
    const { dependencies, devDependencies, optionalDependencies, peerDependencies } = JSON.parse(conteudo)
    for (const nome of Object.keys({ ...dependencies, ...devDependencies, ...optionalDependencies, ...peerDependencies })) {
      if (!DEPENDENCIAS.has(nome)) anotar('package.json', contarLinhas(conteudo, conteudo.indexOf(`"${nome}"`)), 'dependencia', `${nome} não está na seção 1.1 da ARQUITETURA`)
    }
  }
  return { achados, total: arquivos.length }
}

const argumento = process.argv.slice(2)
if (argumento.length > 1 || (argumento[0] && !argumento[0].startsWith('--raiz='))) {
  console.error('Uso: node ferramentas/verificar-padroes.mjs [--raiz=<pasta do projeto>]')
  process.exit(1)
}
const raiz = argumento[0] ? path.resolve(argumento[0].slice('--raiz='.length)) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
if (!fs.existsSync(path.join(raiz, 'src'))) {
  console.error(`Não há src/ em ${raiz}.`)
  process.exit(1)
}
const { achados, total } = verificar(raiz)
achados.sort((a, b) => a.arquivo.localeCompare(b.arquivo) || a.linha - b.linha)
for (const { texto } of achados) console.log(texto)
const erros = achados.filter(({ aviso }) => !aviso).length
console.log(`${erros} erro(s) e ${achados.length - erros} aviso(s) em ${total} arquivo(s).`)
process.exitCode = erros ? 1 : 0
