// Chrome sem janela guiado pelo protocolo de depuração (CDP), com entrada de verdade: mouse, toque e teclado.
// Só módulos do Node 22. Usado por captura.mjs; contrato na ARQUITETURA da fase 2, seção 12.2.
//
// A conversa é por canos herdados (--remote-debugging-pipe), não por porta: se este processo morrer de
// qualquer jeito, até à força, o cano se rompe e o Chrome fecha sozinho. Não há como sobrar navegador órfão.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const PREFIXO_TEMPORARIO = 'desktop-captura-'
const PRAZO_SINAIS = 15_000
const PRAZO_ELEMENTO = 3_000
const PRAZO_CONDICAO = 10_000
const IDADE_DE_SOBRA = 15 * 60_000

export const dorme = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// ---------- arquivos temporários ----------

export const criarTemporaria = (nome) => fs.mkdtempSync(path.join(os.tmpdir(), `${PREFIXO_TEMPORARIO}${nome}-`))

/** O Windows segura os arquivos por um instante depois que o processo sai: insiste. Devolve se apagou. */
export async function apagarTemporaria(pasta) {
  for (let tentativa = 0; tentativa < 30; tentativa++) {
    try {
      fs.rmSync(pasta, { recursive: true, force: true })
      return true
    } catch {
      await dorme(300)
    }
  }
  return false
}

/** Pastas nossas que uma execução morta à força deixou. Nenhuma captura dura 15 minutos. */
export function apagarSobrasAntigas() {
  for (const nome of fs.readdirSync(os.tmpdir())) {
    if (!nome.startsWith(PREFIXO_TEMPORARIO)) continue
    const pasta = path.join(os.tmpdir(), nome)
    try {
      if (Date.now() - fs.statSync(pasta).mtimeMs > IDADE_DE_SOBRA) fs.rmSync(pasta, { recursive: true, force: true })
    } catch { /* fica para a próxima vez */ }
  }
}

// ---------- processo e conexão ----------

function acharChrome() {
  const daVariavel = process.env.CAPTURA_NAVEGADOR
  // O Edge se relança ao abrir: o processo aberto aqui sai e outro, órfão, fica rodando (incidente da fase 1).
  if (/msedge/i.test(daVariavel ?? '')) throw new Error('CAPTURA_NAVEGADOR: o Edge não é aceito, porque se relança e deixa processo órfão.')
  const candidatos = daVariavel
    ? [daVariavel]
    : [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
        .filter(Boolean)
        .map((pasta) => path.join(pasta, 'Google', 'Chrome', 'Application', 'chrome.exe'))
  const achado = candidatos.find((caminho) => fs.existsSync(caminho))
  if (!achado) throw new Error(`Não achei o Chrome em: ${candidatos.join(', ')}. Informe o executável em CAPTURA_NAVEGADOR.`)
  return achado
}

function abrirProcesso() {
  const executavel = acharChrome()
  const perfil = criarTemporaria('perfil')
  const filho = spawn(executavel, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--disable-background-networking', '--disable-component-update', '--disable-sync', '--mute-audio',
    `--user-data-dir=${perfil}`, '--remote-debugging-pipe', 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], windowsHide: true })

  const estado = { filho, perfil, saiu: false }
  estado.fim = new Promise((resolve) => {
    const terminar = (motivo) => { estado.saiu = true; resolve(motivo) }
    filho.once('exit', (codigo) => terminar(`O navegador fechou antes da hora (código ${codigo}).`))
    filho.once('error', (erro) => terminar(`Não consegui abrir o navegador: ${erro.message}`))
  })
  process.once('exit', () => { if (!estado.saiu) filho.kill() })
  return estado
}

/** Mensagens JSON separadas por byte zero: escreve no descritor 3, lê do 4. */
function conectar(processo) {
  const [, , , escrita, leitura] = processo.filho.stdio
  const pendentes = new Map()
  const ouvintes = new Map()
  let ultimoId = 0
  let caiu = null
  let sobra = Buffer.alloc(0)

  const derrubar = (motivo) => {
    caiu ??= motivo
    for (const { reject } of pendentes.values()) reject(new Error(caiu))
    pendentes.clear()
  }
  const receber = (mensagem) => {
    if (!mensagem.id) return ouvintes.get(mensagem.method)?.(mensagem.params)
    const pendente = pendentes.get(mensagem.id)
    pendentes.delete(mensagem.id)
    if (mensagem.error) pendente?.reject(new Error(`${pendente.metodo}: ${mensagem.error.message}`))
    else pendente?.resolve(mensagem.result)
  }
  leitura.on('data', (pedaco) => {
    sobra = Buffer.concat([sobra, pedaco])
    for (let fim = sobra.indexOf(0); fim >= 0; fim = sobra.indexOf(0)) {
      const texto = sobra.subarray(0, fim).toString('utf8')
      sobra = sobra.subarray(fim + 1)
      receber(JSON.parse(texto))
    }
  })
  for (const cano of [escrita, leitura]) cano.on('error', () => derrubar('A conexão com o navegador caiu.'))
  processo.fim.then(derrubar)

  const cdp = {
    sessao: undefined,
    arrasteNativo: null,
    ouvir: (metodo, funcao) => ouvintes.set(metodo, funcao),
    enviar: (metodo, parametros = {}) => new Promise((resolve, reject) => {
      if (caiu) return reject(new Error(caiu))
      const id = ++ultimoId
      const daPagina = !/^(Browser|Target)\./.test(metodo)
      pendentes.set(id, { resolve, reject, metodo })
      escrita.write(`${JSON.stringify({ id, method: metodo, params: parametros, sessionId: daPagina ? cdp.sessao : undefined })}\0`)
    }),
  }
  return cdp
}

// ---------- erros da página ----------

function descreverExcecao(detalhe) {
  const texto = detalhe.exception?.description?.split('\n')[0] ?? detalhe.exception?.value
  return texto === undefined ? detalhe.text : `${detalhe.text} ${texto}`
}

/** `erros`: exceções e console.error da página. `avisos`: console.warn, 404, alert, aba aberta. */
function coletarErros(cdp, erros, avisos) {
  const contextos = new Map()
  let quadroPrincipal = null
  const deOutroSite = (idContexto) => {
    const contexto = contextos.get(idContexto)
    if (!contexto || contexto.quadro === quadroPrincipal) return false
    const principal = [...contextos.values()].find((outro) => outro.quadro === quadroPrincipal)
    return contexto.origem !== principal?.origem
  }
  const local = (endereco, linha) => (endereco ? ` (${endereco}:${(linha ?? 0) + 1})` : '')

  cdp.ouvir('Runtime.executionContextCreated', ({ context }) => {
    contextos.set(context.id, { origem: context.origin, quadro: context.auxData?.frameId })
  })
  cdp.ouvir('Runtime.executionContextDestroyed', ({ executionContextId }) => contextos.delete(executionContextId))
  cdp.ouvir('Runtime.executionContextsCleared', () => contextos.clear())
  cdp.ouvir('Runtime.exceptionThrown', ({ exceptionDetails: detalhe }) => {
    if (!deOutroSite(detalhe.executionContextId)) erros.push(descreverExcecao(detalhe) + local(detalhe.url, detalhe.lineNumber))
  })
  cdp.ouvir('Runtime.consoleAPICalled', ({ type, args, executionContextId, stackTrace }) => {
    if (!['error', 'warning'].includes(type) || deOutroSite(executionContextId)) return
    const texto = args.map((a) => a.value ?? a.unserializableValue ?? a.description ?? a.type)
      .map((valor) => (typeof valor === 'object' ? JSON.stringify(valor) : String(valor))).join(' ')
    const quadro = stackTrace?.callFrames[0]
    const lista = type === 'error' ? erros : avisos
    lista.push(`console.${type === 'error' ? 'error' : 'warn'}: ${texto}${local(quadro?.url, quadro?.lineNumber)}`)
  })
  cdp.ouvir('Log.entryAdded', ({ entry }) => {
    if (entry.level === 'error') avisos.push(`${entry.text}${entry.url ? ` (${entry.url})` : ''}`)
  })
  // Um alert() travaria a página para sempre: responde sozinho.
  cdp.ouvir('Page.javascriptDialogOpening', ({ type, message }) => {
    avisos.push(`A página abriu um ${type}: ${message}`)
    cdp.enviar('Page.handleJavaScriptDialog', { accept: true }).catch(() => {})
  })
  // Arrastar um link ou uma imagem "solta" inicia o arraste do próprio navegador, que rouba o gesto da página.
  cdp.ouvir('Input.dragIntercepted', ({ data }) => {
    cdp.arrasteNativo = data
    avisos.push('O arraste virou o arraste nativo do navegador (link, imagem ou draggable): a página deixou de receber o ponteiro.')
  })
  return (idQuadro) => { quadroPrincipal = idQuadro }
}

// ---------- teclado ----------

const MODIFICADORES = {
  Alt: { bit: 1, key: 'Alt', code: 'AltLeft', vk: 18 },
  Ctrl: { bit: 2, key: 'Control', code: 'ControlLeft', vk: 17 },
  Meta: { bit: 4, key: 'Meta', code: 'MetaLeft', vk: 91 },
  Shift: { bit: 8, key: 'Shift', code: 'ShiftLeft', vk: 16 },
}
const TECLAS = {
  Backspace: 8, Tab: 9, Enter: 13, Escape: 27, PageUp: 33, PageDown: 34, End: 35, Home: 36,
  ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Insert: 45, Delete: 46, ContextMenu: 93,
}
for (let n = 1; n <= 12; n++) TECLAS[`F${n}`] = 111 + n
const APELIDOS = { Esc: 'Escape', Espaco: ' ', Space: ' ', Control: 'Ctrl' }
const PONTUACAO = { ',': ['Comma', 188], '.': ['Period', 190], '/': ['Slash', 191], ';': ['Semicolon', 186], '-': ['Minus', 189], '=': ['Equal', 187], '+': ['Equal', 187], '`': ['Backquote', 192] }

/** 'Ctrl+Shift+P' -> modificadores e a tecla, no formato do Input.dispatchKeyEvent. */
function lerTecla(combinacao) {
  const partes = combinacao.split(/\+(?=.)/).map((parte) => APELIDOS[parte] ?? parte)
  const nome = partes.pop()
  const modificadores = partes.map((parte) => {
    if (!Object.hasOwn(MODIFICADORES, parte)) throw new Error(`Modificador desconhecido em "${combinacao}": ${parte} (use Ctrl, Shift, Alt ou Meta)`)
    return MODIFICADORES[parte]
  })
  const bits = modificadores.reduce((soma, { bit }) => soma | bit, 0)
  if (Object.hasOwn(MODIFICADORES, nome)) return { modificadores, bits: bits | MODIFICADORES[nome].bit, tecla: MODIFICADORES[nome], texto: '' }
  if (Object.hasOwn(TECLAS, nome)) return { modificadores, bits, tecla: { key: nome, code: nome, vk: TECLAS[nome] }, texto: nome === 'Enter' ? '\r' : '' }
  if ([...nome].length !== 1) throw new Error(`Tecla desconhecida: "${nome}". Use um caractere ou: ${Object.keys(TECLAS).join(', ')}, Espaco`)

  const key = bits & 8 ? nome.toUpperCase() : nome
  const maiuscula = nome.toUpperCase()
  let [code, vk] = PONTUACAO[nome] ?? ['', 0]
  if (nome === ' ') [code, vk] = ['Space', 32]
  else if (/^[A-Z]$/.test(maiuscula)) [code, vk] = [`Key${maiuscula}`, maiuscula.charCodeAt(0)]
  else if (/^\d$/.test(nome)) [code, vk] = [`Digit${nome}`, nome.charCodeAt(0)]
  return { modificadores, bits, tecla: { key, code, vk }, texto: bits & 7 ? '' : key }
}

// ---------- a página, do ponto de vista de quem usa ----------

/** Roda na página: o centro do primeiro elemento visível que casa com o seletor. */
function localizarNaPagina(seletor) {
  const visivel = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'
  const elemento = [...document.querySelectorAll(seletor)].find(visivel)
  if (!elemento) return null
  const medir = () => {
    const { left, top, width, height } = elemento.getBoundingClientRect()
    const x = left + width / 2
    const y = top + height / 2
    const topo = document.elementFromPoint(x, y)
    return { x, y, livre: !!topo && (elemento.contains(topo) || topo.contains(elemento)), porCima: topo?.outerHTML.slice(0, 120) ?? 'fora da tela' }
  }
  const agora = medir()
  if (agora.livre) return agora
  elemento.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
  return medir()
}

function lerSinais() {
  const { pronto, soPronto, ocupado, soOcupado, bloqueio, abertura } = document.documentElement?.dataset ?? {}
  // `so*` são os nomes do esboço: assim a mesma ferramenta fotografa os dois, para comparar.
  return (pronto ?? soPronto) === '1' && (ocupado ?? soOcupado ?? '0') === '0' && bloqueio !== 'destravando' && (abertura ?? 'fechada') === 'fechada'
}

const emExpressao = (codigo, argumento) =>
  typeof codigo === 'function' ? `(${codigo})(${argumento === undefined ? '' : JSON.stringify(argumento)})` : codigo

function criarPagina(cdp, avisos, resolverSaida) {
  let gesto = null // { ponto, toque, botao } enquanto algo está apertado
  let ultimoPonto = { x: 0, y: 0 }
  let medidas = {}

  const avaliar = async (codigo, argumento, { nome = 'avaliar', porValor = true } = {}) => {
    const resposta = await cdp.enviar('Runtime.evaluate', {
      expression: emExpressao(codigo, argumento), awaitPromise: true, returnByValue: porValor, userGesture: true,
    })
    if (resposta.exceptionDetails) throw new Error(`${nome} falhou: ${descreverExcecao(resposta.exceptionDetails)}`)
    return resposta.result.value ?? resposta.result.unserializableValue ?? null
  }

  /** Pergunta até dar verdadeiro. Uma recarga no meio destrói o contexto: tenta de novo. */
  const insistir = async (codigo, argumento, prazo, nome) => {
    const limite = Date.now() + prazo
    for (;;) {
      try {
        const valor = await avaliar(codigo, argumento, { nome })
        if (valor) return valor
      } catch (erro) {
        if (!/context|navigated/i.test(erro.message) || /falhou:/.test(erro.message)) throw erro
      }
      if (Date.now() >= limite) return null
      await dorme(50)
    }
  }
  const esperarSinais = async () => !!(await insistir(lerSinais, undefined, PRAZO_SINAIS, 'Leitura dos sinais'))

  /** Aceita 'seletor', { seletor, dx, dy } a partir do centro dele, { x, y } da tela e, com `origem`, { dx, dy }. */
  const resolverPonto = async (alvo, origem) => {
    if (typeof alvo === 'string') return resolverPonto({ seletor: alvo }, origem)
    if (alvo?.seletor) {
      const achado = await insistir(localizarNaPagina, alvo.seletor, PRAZO_ELEMENTO, `Seletor ${alvo.seletor}`)
      if (!achado) throw new Error(`Nenhum elemento visível para o seletor: ${alvo.seletor}`)
      if (!achado.livre) avisos.push(`O centro de "${alvo.seletor}" está coberto por: ${achado.porCima}`)
      return { x: achado.x + (alvo.dx ?? 0), y: achado.y + (alvo.dy ?? 0) }
    }
    if (Number.isFinite(alvo?.x) && Number.isFinite(alvo?.y)) return { x: alvo.x, y: alvo.y }
    if (origem && alvo && ('dx' in alvo || 'dy' in alvo)) return { x: origem.x + (alvo.dx ?? 0), y: origem.y + (alvo.dy ?? 0) }
    throw new Error(`Ponto inválido: ${JSON.stringify(alvo)}. Use 'seletor', { seletor, dx, dy } ou { x, y }.`)
  }

  const BITS_DO_BOTAO = { left: 1, right: 2, middle: 4 }
  const BOTOES = { esquerdo: 'left', direito: 'right', meio: 'middle' }
  const mouse = (type, ponto, botao = 'left', vezes = 0, apertado = false) => {
    ultimoPonto = ponto
    return cdp.enviar('Input.dispatchMouseEvent', {
      type, ...ponto, button: type === 'mouseMoved' && !apertado ? 'none' : botao, buttons: apertado ? BITS_DO_BOTAO[botao] : 0, clickCount: vezes,
    })
  }
  const dedo = (type, ponto) => cdp.enviar('Input.dispatchTouchEvent', { type, touchPoints: ponto ? [ponto] : [] })
  const lerBotao = (nome) => {
    if (!Object.hasOwn(BOTOES, nome)) throw new Error(`Botão desconhecido: ${nome} (use esquerdo, direito ou meio)`)
    return BOTOES[nome]
  }

  const mover = async (alvo) => mouse('mouseMoved', await resolverPonto(alvo))

  const clicar = async (alvo, { vezes = 1, botao = 'esquerdo', toque = false } = {}) => {
    const ponto = await resolverPonto(alvo)
    if (toque) {
      for (let vez = 0; vez < vezes; vez++) {
        await dedo('touchStart', ponto)
        await dedo('touchEnd')
      }
      return
    }
    const nome = lerBotao(botao)
    await mouse('mouseMoved', ponto)
    for (let vez = 1; vez <= vezes; vez++) {
      await mouse('mousePressed', ponto, nome, vez, true)
      await mouse('mouseReleased', ponto, nome, vez)
    }
  }

  const soltar = async () => {
    if (!gesto) return
    const { ponto, toque, botao } = gesto
    gesto = null
    if (toque) {
      await dorme(100) // dedo parado antes de sair: senão o Chrome lê como lance e engole o toque seguinte
      await dedo('touchEnd')
      return
    }
    if (cdp.arrasteNativo) {
      await cdp.enviar('Input.dispatchDragEvent', { type: 'dragCancel', ...ponto, data: cdp.arrasteNativo })
      cdp.arrasteNativo = null
    }
    await mouse('mouseReleased', ponto, botao, 1)
  }

  /** `segurar`: ms parado antes de andar (no toque, 350: o arraste da página começa em 280). `soltar: false` deixa apertado. */
  const arrastar = async (de, para, { passos = 12, segurar, toque = false, botao = 'esquerdo', soltar: soltarNoFim = true } = {}) => {
    if (gesto) throw new Error('Já há um arraste em andamento: chame soltar() antes.')
    const inicio = await resolverPonto(de)
    const fim = await resolverPonto(para, inicio)
    const nome = lerBotao(botao)
    if (toque) await dedo('touchStart', inicio)
    else {
      await mouse('mouseMoved', inicio)
      await mouse('mousePressed', inicio, nome, 1, true)
    }
    gesto = { ponto: inicio, toque, botao: nome }
    await dorme(segurar ?? (toque ? 350 : 0))
    for (let passo = 1; passo <= passos; passo++) {
      const parte = passo / passos
      gesto.ponto = { x: inicio.x + (fim.x - inicio.x) * parte, y: inicio.y + (fim.y - inicio.y) * parte }
      if (toque) await dedo('touchMove', gesto.ponto)
      else await mouse('mouseMoved', gesto.ponto, nome, 0, true)
      await dorme(16)
    }
    if (soltarNoFim) await soltar()
  }

  const rolar = async (alvo, { dx = 0, dy = 0 } = {}) => {
    const ponto = await resolverPonto(alvo ?? ultimoPonto)
    await cdp.enviar('Input.dispatchMouseEvent', { type: 'mouseWheel', ...ponto, deltaX: dx, deltaY: dy })
  }

  const evento = (type, { key, code, vk }, modifiers, text = '') =>
    cdp.enviar('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk, modifiers, ...(text && { text }) })

  const teclar = async (combinacao, { vezes = 1 } = {}) => {
    const { modificadores, bits, tecla, texto } = lerTecla(combinacao)
    let acumulado = 0
    for (const modificador of modificadores) await evento('rawKeyDown', modificador, (acumulado |= modificador.bit))
    for (let vez = 0; vez < vezes; vez++) {
      await evento(texto ? 'keyDown' : 'rawKeyDown', tecla, bits, texto)
      await evento('keyUp', tecla, bits)
    }
    for (const modificador of modificadores.reverse()) await evento('keyUp', modificador, (acumulado &= ~modificador.bit))
  }

  /** Uma tecla por caractere, com acento; o que não cabe numa tecla (emoji) entra como texto colado. */
  const digitar = async (texto) => {
    for (const caractere of texto) {
      if (caractere === '\n') await teclar('Enter')
      else if (caractere.length > 1) await cdp.enviar('Input.insertText', { text: caractere })
      else {
        const { tecla } = lerTecla(caractere)
        await evento('keyDown', tecla, 0, caractere)
        await evento('keyUp', tecla, 0)
      }
    }
  }

  const esperar = async (oque, { prazo = PRAZO_CONDICAO } = {}) => {
    if (typeof oque === 'number') return dorme(oque)
    if (oque === undefined) return esperarSinais()
    const valor = await insistir(oque, undefined, prazo, 'esperar')
    if (!valor) throw new Error(`A condição não se cumpriu em ${prazo} ms: ${oque}`)
    return valor
  }

  const emular = async (opcoes = {}) => {
    medidas = { ...medidas, ...opcoes }
    const { largura, altura, movimentoReduzido = false, userAgent, semRede } = medidas
    const celular = largura < 768
    await cdp.enviar('Emulation.setDeviceMetricsOverride', { width: largura, height: altura, deviceScaleFactor: 1, mobile: celular })
    await cdp.enviar('Emulation.setTouchEmulationEnabled', { enabled: celular, maxTouchPoints: celular ? 5 : 1 })
    // Sempre explícito: sem isto o Chrome herda a preferência do Windows de quem roda.
    await cdp.enviar('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: movimentoReduzido ? 'reduce' : 'no-preference' }],
    })
    if (userAgent !== undefined) await cdp.enviar('Emulation.setUserAgentOverride', { userAgent })
    if (semRede !== undefined) {
      await cdp.enviar('Network.enable')
      await cdp.enviar('Network.emulateNetworkConditions', { offline: semRede, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
    }
  }

  /** Devolve se a página deu sinal de pronta. */
  const abrir = async (endereco) => {
    const navegacao = await cdp.enviar('Page.navigate', { url: endereco })
    if (navegacao.errorText) throw new Error(`Não consegui abrir ${endereco}: ${navegacao.errorText}`)
    return esperarSinais()
  }
  const recarregar = async () => abrir(await avaliar('location.href'))

  const fotografar = async (formato) => {
    if (formato === 'html') return avaliar(`(document.doctype ? '<!DOCTYPE html>\\n' : '') + document.documentElement.outerHTML`)
    const { data } = formato === 'png'
      ? await cdp.enviar('Page.captureScreenshot', { format: 'png' })
      : await cdp.enviar('Page.printToPDF', {
          paperWidth: 210 / 25.4, paperHeight: 297 / 25.4, printBackground: true, displayHeaderFooter: false, preferCSSPageSize: true,
        })
    return Buffer.from(data, 'base64')
  }
  const capturar = async (arquivo) => {
    const { caminho, formato } = resolverSaida(arquivo)
    const conteudo = await fotografar(formato)
    fs.mkdirSync(path.dirname(caminho), { recursive: true })
    fs.writeFileSync(caminho, conteudo)
    return caminho
  }

  return { clicar, mover, arrastar, soltar, rolar, teclar, digitar, avaliar, esperar, emular, recarregar, capturar, abrir, esperarSinais }
}

/** Separado de prepararPagina para que quem chama já possa encerrar o que abriu, mesmo se o resto falhar. */
export function abrirNavegador() {
  const processo = abrirProcesso()
  const cdp = conectar(processo)
  return {
    cdp,
    pid: processo.filho.pid,
    queda: processo.fim,
    /** Devolve true se o processo saiu e o perfil foi apagado (enquanto algum Chrome vive, o perfil não sai). */
    async encerrar() {
      if (!processo.saiu) {
        cdp.enviar('Browser.close').catch(() => {})
        await Promise.race([processo.fim, dorme(4000)])
      }
      if (!processo.saiu) {
        processo.filho.kill()
        await Promise.race([processo.fim, dorme(4000)])
      }
      return (await apagarTemporaria(processo.perfil)) && processo.saiu
    },
  }
}

export async function prepararPagina({ cdp }, { largura, altura, erros, avisos, resolverSaida }) {
  const { targetInfos } = await cdp.enviar('Target.getTargets')
  const { targetId } = targetInfos.find(({ type }) => type === 'page') ?? await cdp.enviar('Target.createTarget', { url: 'about:blank' })
  cdp.sessao = (await cdp.enviar('Target.attachToTarget', { targetId, flatten: true })).sessionId

  const abas = new Set()
  cdp.ouvir('Target.targetInfoChanged', ({ targetInfo: { type, targetId: id, url } }) => {
    if (type !== 'page' || id === targetId || abas.has(id) || !url || url === 'about:blank') return
    abas.add(id)
    avisos.push(`A página abriu outra aba: ${url}`)
  })
  await cdp.enviar('Target.setDiscoverTargets', { discover: true })

  const definirQuadro = coletarErros(cdp, erros, avisos)
  await cdp.enviar('Page.enable')
  definirQuadro((await cdp.enviar('Page.getFrameTree')).frameTree.frame.id)
  await cdp.enviar('Runtime.enable')
  await cdp.enviar('Log.enable')
  await cdp.enviar('Input.setInterceptDrags', { enabled: true })
  await cdp.enviar('Emulation.setFocusEmulationEnabled', { enabled: true })

  const pagina = criarPagina(cdp, avisos, resolverSaida)
  await pagina.emular({ largura, altura })
  return pagina
}
