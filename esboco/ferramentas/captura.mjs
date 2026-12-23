// Captura o esboço (imagem, PDF de impressão ou DOM final) num navegador sem janela,
// com área útil exata, pelo protocolo de depuração (CDP). Só módulos do Node 22.
// Contrato: .ai/desktop/ARQUITETURA.md, seção 13.1.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const USO = `Uso:
  node esboco/ferramentas/captura.mjs "<query-string>" <saida.png|.pdf|.html> [largura=1440] [altura=900]
       [--antes="<js>"] [--avaliar="<js>"] [--espera=<ms>] [--http] [--navegador=chrome|edge]
       [--falhar-com-erros] [--arquivo=<outra-pagina.html>]`;

const PASTA_ESBOCO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENDERECO_HTTP = 'http://127.0.0.1:4780/';
const PRAZO_TOTAL = 60_000;
const PRAZO_SINAIS = 15_000;
const EXTENSAO = /\.(png|pdf|html)$/i;
const NAVEGADORES = {
  chrome: [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ],
  edge: [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ],
};

const dorme = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function lerArgumentos(argumentos) {
  const opcoes = { antes: null, avaliar: null, espera: '400', navegador: null, arquivo: null, http: false, falharComErros: false };
  const posicionais = [];
  for (const argumento of argumentos) {
    if (argumento === '--http') opcoes.http = true;
    else if (argumento === '--falhar-com-erros') opcoes.falharComErros = true;
    else if (argumento.startsWith('--')) {
      const partes = /^--(antes|avaliar|espera|navegador|arquivo)=([\s\S]*)$/.exec(argumento);
      if (!partes) throw new Error(`Opção desconhecida ou sem valor: ${argumento}\n${USO}`);
      opcoes[partes[1]] = partes[2];
    } else posicionais.push(argumento);
  }
  // O Windows PowerShell 5 descarta argumento vazio: `captura.mjs "" x.png` chega só com `x.png`.
  const primeiroEhSaida = EXTENSAO.test(posicionais[0] ?? '') && !posicionais[0].includes('=');
  if (primeiroEhSaida && !EXTENSAO.test(posicionais[1] ?? '')) posicionais.unshift('');

  const [consulta, saida, largura = '1440', altura = '900'] = posicionais;
  if (!saida || posicionais.length > 4) throw new Error(USO);
  if (!EXTENSAO.test(saida)) throw new Error(`A saída precisa terminar em .png, .pdf ou .html: ${saida}`);

  const inteiro = (texto, nome, minimo, maximo) => {
    const numero = Number(texto);
    if (!/^\d+$/.test(texto) || numero < minimo || numero > maximo) {
      throw new Error(`${nome} inválida: "${texto}" (use um inteiro de ${minimo} a ${maximo})`);
    }
    return numero;
  };
  const caminhoSaida = path.resolve(saida);
  const relativo = path.relative(PASTA_ESBOCO, caminhoSaida);
  if (!relativo.startsWith('..') && !path.isAbsolute(relativo)) {
    throw new Error('A saída não pode ficar dentro de esboco/. Use .ai/desktop/tmp/<tarefa>/.');
  }
  if (opcoes.http && opcoes.arquivo) throw new Error('--http e --arquivo não combinam: escolha um.');
  const arquivo = path.resolve(opcoes.arquivo ?? path.join(PASTA_ESBOCO, 'index.html'));
  if (arquivo.toLowerCase() === caminhoSaida.toLowerCase()) throw new Error('A saída não pode ser a própria página capturada.');

  return {
    ...opcoes,
    consulta: consulta.replace(/^\?/, ''),
    saida: caminhoSaida,
    formato: path.extname(caminhoSaida).slice(1).toLowerCase(),
    largura: inteiro(largura, 'Largura', 1, 10_000),
    altura: inteiro(altura, 'Altura', 1, 10_000),
    espera: inteiro(opcoes.espera, 'Espera', 0, 30_000),
    arquivo,
  };
}

function acharNavegador(preferido) {
  if (preferido) {
    if (!Object.hasOwn(NAVEGADORES, preferido)) throw new Error(`Navegador desconhecido: ${preferido} (use chrome ou edge)`);
    const achado = NAVEGADORES[preferido].find((caminho) => fs.existsSync(caminho));
    if (!achado) throw new Error(`O ${preferido} não foi encontrado nos caminhos padrão.`);
    return achado;
  }
  const daVariavel = process.env.CAPTURA_NAVEGADOR;
  if (daVariavel) {
    if (!fs.existsSync(daVariavel)) throw new Error(`CAPTURA_NAVEGADOR aponta para um arquivo que não existe: ${daVariavel}`);
    return daVariavel;
  }
  const achado = [...NAVEGADORES.chrome, ...NAVEGADORES.edge].find((caminho) => fs.existsSync(caminho));
  if (!achado) throw new Error('Nem Chrome nem Edge nos caminhos padrão. Informe o executável em CAPTURA_NAVEGADOR.');
  return achado;
}

async function montarEndereco(opcoes) {
  let endereco;
  if (opcoes.http) {
    const resposta = await fetch(`${ENDERECO_HTTP}index.html`, { signal: AbortSignal.timeout(3000) }).catch(() => null);
    await resposta?.body?.cancel();
    if (!resposta) throw new Error(`O servidor não respondeu em ${ENDERECO_HTTP}. Suba com: node esboco/ferramentas/servidor.mjs`);
    if (!resposta.ok) throw new Error(`${ENDERECO_HTTP}index.html respondeu ${resposta.status}.`);
    endereco = new URL(ENDERECO_HTTP);
  } else {
    if (!fs.existsSync(opcoes.arquivo)) throw new Error(`A página não existe: ${opcoes.arquivo}`);
    endereco = pathToFileURL(opcoes.arquivo);
  }
  const temRapido = new URLSearchParams(opcoes.consulta).has('rapido');
  endereco.search = [opcoes.consulta, temRapido ? '' : 'rapido=1'].filter(Boolean).join('&');
  return endereco.href;
}

/** Abre o navegador com perfil próprio. `encerrar` só mexe no processo criado aqui. */
function abrirNavegador(executavel) {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'esboco-captura-'));
  const filho = spawn(executavel, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-background-networking', '--disable-sync', '--mute-audio',
    // Sem isto o Edge se relança: o processo aberto aqui sai com código 0 e outro, órfão, fica rodando.
    '--edge-skip-compat-layer-relaunch',
    `--user-data-dir=${perfil}`, '--remote-debugging-port=0', 'about:blank',
  ], { stdio: 'ignore', windowsHide: true });

  let saiu = false;
  const fim = new Promise((resolve) => {
    const terminar = (motivo) => { saiu = true; resolve(motivo); };
    filho.once('exit', (codigo) => terminar(`O navegador fechou antes da hora (código ${codigo}).`));
    filho.once('error', (erro) => terminar(`Não consegui abrir o navegador: ${erro.message}`));
  });
  // Rede de segurança: se este script cair no meio, o filho não fica para trás.
  process.once('exit', () => { if (!saiu) filho.kill(); });

  return {
    fim,
    async lerPorta() {
      while (!saiu) {
        try {
          const porta = /^(\d+)\r?\n/.exec(fs.readFileSync(path.join(perfil, 'DevToolsActivePort'), 'utf8'));
          if (porta) return porta[1];
        } catch { /* o arquivo ainda não foi escrito */ }
        await dorme(50);
      }
      throw new Error(await fim);
    },
    /** Devolve true se o processo saiu e o perfil foi apagado. */
    async encerrar(pedirFechamento) {
      pedirFechamento?.();
      if (!saiu && pedirFechamento) await Promise.race([fim, dorme(5000)]);
      if (!saiu) {
        filho.kill();
        await Promise.race([fim, dorme(5000)]);
      } else if (filho.exitCode === 0 && !pedirFechamento) await fecharRelancado(perfil);
      // O Windows segura os arquivos por um instante depois que o processo sai.
      for (let tentativa = 0; tentativa < 30; tentativa++) {
        try { fs.rmSync(perfil, { recursive: true, force: true }); break; } catch { await dorme(300); }
      }
      return saiu && !fs.existsSync(perfil);
    },
  };
}

/**
 * Se o navegador se relançou, o substituto usa o nosso perfil temporário: a porta escrita ali só pode ser dele.
 * Pede que feche por ela, sem procurar processo nenhum.
 */
async function fecharRelancado(perfil) {
  for (let tentativa = 0; tentativa < 50; tentativa++) {
    try {
      const [porta, rota] = fs.readFileSync(path.join(perfil, 'DevToolsActivePort'), 'utf8').split(/\r?\n/);
      const soquete = new WebSocket(`ws://127.0.0.1:${porta}${rota}`);
      const fechou = new Promise((resolve) => { soquete.onclose = resolve; soquete.onerror = resolve; });
      soquete.onopen = () => soquete.send('{"id":1,"method":"Browser.close"}');
      await Promise.race([fechou, dorme(5000)]);
      return;
    } catch { await dorme(100); }
  }
}

async function conectar(porta) {
  let pagina;
  while (!pagina) {
    const alvos = await (await fetch(`http://127.0.0.1:${porta}/json/list`, { signal: AbortSignal.timeout(10_000) })).json();
    pagina = alvos.find((alvo) => alvo.type === 'page');
    if (!pagina) await dorme(50);
  }
  const soquete = new WebSocket(pagina.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    soquete.onopen = resolve;
    soquete.onerror = () => reject(new Error('Não consegui conectar ao navegador pela porta de depuração.'));
  });

  let ultimoId = 0;
  const pendentes = new Map();
  const ouvintes = new Map();
  soquete.onmessage = ({ data }) => {
    const mensagem = JSON.parse(data);
    if (!mensagem.id) return ouvintes.get(mensagem.method)?.(mensagem.params);
    const pendente = pendentes.get(mensagem.id);
    pendentes.delete(mensagem.id);
    if (mensagem.error) pendente?.reject(new Error(`${pendente.metodo}: ${mensagem.error.message}`));
    else pendente?.resolve(mensagem.result);
  };
  soquete.onclose = () => {
    for (const { reject } of pendentes.values()) reject(new Error('A conexão com o navegador caiu.'));
    pendentes.clear();
  };
  return {
    ouvir: (metodo, funcao) => ouvintes.set(metodo, funcao),
    enviar: (metodo, parametros = {}) => new Promise((resolve, reject) => {
      if (soquete.readyState !== WebSocket.OPEN) return reject(new Error('A conexão com o navegador caiu.'));
      const id = ++ultimoId;
      pendentes.set(id, { resolve, reject, metodo });
      soquete.send(JSON.stringify({ id, method: metodo, params: parametros }));
    }),
    fechar: () => soquete.close(),
  };
}

/** Junta em `erros` as exceções e os console.error, e em `avisos` o que o navegador reclamou (404, bloqueios). */
function coletarErros(cdp, erros, avisos) {
  const contextos = new Map();
  let quadroPrincipal = null;
  const deOutroSite = (idContexto) => {
    const contexto = contextos.get(idContexto);
    if (!contexto || contexto.quadro === quadroPrincipal) return false;
    const principal = [...contextos.values()].find((outro) => outro.quadro === quadroPrincipal);
    return contexto.origem !== principal?.origem;
  };
  const local = (endereco, linha) => (endereco ? ` (${endereco}:${(linha ?? 0) + 1})` : '');

  cdp.ouvir('Runtime.executionContextCreated', ({ context }) => {
    contextos.set(context.id, { origem: context.origin, quadro: context.auxData?.frameId });
  });
  cdp.ouvir('Runtime.executionContextDestroyed', ({ executionContextId }) => contextos.delete(executionContextId));
  cdp.ouvir('Runtime.executionContextsCleared', () => contextos.clear());
  cdp.ouvir('Runtime.exceptionThrown', ({ exceptionDetails: detalhe }) => {
    if (deOutroSite(detalhe.executionContextId)) return;
    erros.push(descreverExcecao(detalhe) + local(detalhe.url, detalhe.lineNumber));
  });
  cdp.ouvir('Runtime.consoleAPICalled', ({ type, args, executionContextId, stackTrace }) => {
    if (type !== 'error' || deOutroSite(executionContextId)) return;
    const texto = args.map((a) => a.value ?? a.unserializableValue ?? a.description ?? a.type)
      .map((valor) => (typeof valor === 'object' ? JSON.stringify(valor) : String(valor))).join(' ');
    const quadro = stackTrace?.callFrames[0];
    erros.push(`console.error: ${texto}${local(quadro?.url, quadro?.lineNumber)}`);
  });
  cdp.ouvir('Log.entryAdded', ({ entry }) => {
    if (entry.level === 'error') avisos.push(`${entry.text}${entry.url ? ` (${entry.url})` : ''}`);
  });
  return (idQuadro) => { quadroPrincipal = idQuadro; };
}

function descreverExcecao(detalhe) {
  const excecao = detalhe.exception;
  const texto = excecao?.description?.split('\n')[0] ?? excecao?.value;
  return texto === undefined ? detalhe.text : `${detalhe.text} ${texto}`;
}

async function capturar(cdp, endereco, opcoes, erros, avisos) {
  const avaliar = async (expressao, nome, porValor = true) => {
    const resposta = await cdp.enviar('Runtime.evaluate', { expression: expressao, awaitPromise: true, returnByValue: porValor });
    if (resposta.exceptionDetails) throw new Error(`${nome} falhou: ${descreverExcecao(resposta.exceptionDetails)}`);
    return resposta.result.value ?? resposta.result.unserializableValue ?? null;
  };
  const esperarSinais = async () => {
    const limite = Date.now() + PRAZO_SINAIS;
    const expressao = `document.documentElement?.dataset.soPronto === '1' && (document.documentElement.dataset.soOcupado ?? '0') === '0'`;
    for (;;) {
      if (await avaliar(expressao, 'Leitura dos sinais')) return true;
      if (Date.now() >= limite) return false;
      await dorme(100);
    }
  };

  const definirQuadro = coletarErros(cdp, erros, avisos);
  // Um alert() ou confirm() travaria a página para sempre: responde sozinho.
  cdp.ouvir('Page.javascriptDialogOpening', ({ type, message }) => {
    avisos.push(`A página abriu um ${type}: ${message}`);
    cdp.enviar('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
  });

  await cdp.enviar('Page.enable');
  const { frameTree } = await cdp.enviar('Page.getFrameTree');
  definirQuadro(frameTree.frame.id);
  await cdp.enviar('Runtime.enable');
  await cdp.enviar('Log.enable');
  await cdp.enviar('Emulation.setDeviceMetricsOverride', {
    width: opcoes.largura, height: opcoes.altura, deviceScaleFactor: 1, mobile: opcoes.largura < 768,
  });
  const navegacao = await cdp.enviar('Page.navigate', { url: endereco });
  if (navegacao.errorText) throw new Error(`Não consegui abrir ${endereco}: ${navegacao.errorText}`);

  let pronto = await esperarSinais();
  if (opcoes.antes) {
    // Sem returnByValue: a chamada pode devolver um elemento ou uma janela, que não viram JSON.
    await avaliar(opcoes.antes, '--antes', false);
    if (pronto) pronto = await esperarSinais();
  }
  await dorme(opcoes.espera);
  const valor = opcoes.avaliar ? await avaliar(opcoes.avaliar, '--avaliar') : null;

  let conteudo;
  if (opcoes.formato === 'png') {
    const { data } = await cdp.enviar('Page.captureScreenshot', { format: 'png' });
    conteudo = Buffer.from(data, 'base64');
  } else if (opcoes.formato === 'pdf') {
    const { data } = await cdp.enviar('Page.printToPDF', {
      paperWidth: 210 / 25.4, paperHeight: 297 / 25.4,
      printBackground: true, displayHeaderFooter: false, preferCSSPageSize: true,
    });
    conteudo = Buffer.from(data, 'base64');
  } else {
    conteudo = await avaliar(`(document.doctype ? '<!DOCTYPE html>\\n' : '') + document.documentElement.outerHTML`, 'Leitura do DOM');
  }
  return { pronto, valor, conteudo };
}

async function principal() {
  const erros = [];
  const avisos = [];
  let opcoes = null;
  let navegador = null;
  let cdp = null;
  let resultado = null;
  let falha = null;
  let relogio;

  const interrupcao = new Promise((_, reject) => {
    relogio = setTimeout(() => reject(new Error(`Tempo esgotado: passou de ${PRAZO_TOTAL / 1000} s.`)), PRAZO_TOTAL);
    for (const sinal of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP']) {
      process.on(sinal, () => reject(new Error(`Interrompido (${sinal}).`)));
    }
  });

  try {
    opcoes = lerArgumentos(process.argv.slice(2));
    const executavel = acharNavegador(opcoes.navegador);
    const endereco = await montarEndereco(opcoes);
    // Uma captura antiga no mesmo caminho não pode passar por nova se esta falhar.
    fs.rmSync(opcoes.saida, { force: true });
    navegador = abrirNavegador(executavel);
    const trabalho = (async () => {
      cdp = await conectar(await navegador.lerPorta());
      return capturar(cdp, endereco, opcoes, erros, avisos);
    })();
    const queda = navegador.fim.then((motivo) => { throw new Error(motivo); });
    queda.catch(() => {});
    resultado = await Promise.race([trabalho, queda, interrupcao]);
    fs.mkdirSync(path.dirname(opcoes.saida), { recursive: true });
    fs.writeFileSync(opcoes.saida, resultado.conteudo);
  } catch (erro) {
    falha = erro;
  } finally {
    clearTimeout(relogio);
    interrupcao.catch(() => {});
    if (navegador) {
      const limpo = await navegador.encerrar(cdp && (() => cdp.enviar('Browser.close').catch(() => {})));
      cdp?.fechar();
      if (!limpo) avisos.push('Não consegui encerrar o navegador aberto pelo script ou apagar o perfil temporário (esboco-captura-*).');
    }
  }

  const relatorio = {
    saida: falha ? null : opcoes.saida,
    largura: opcoes?.largura ?? null,
    altura: opcoes?.altura ?? null,
    pronto: resultado?.pronto ?? false,
    erros,
    avaliar: resultado?.valor ?? null,
    avisos,
  };
  if (falha) {
    relatorio.falha = falha.message;
    console.error(falha.message);
  }
  const codigo = falha ? 1 : opcoes.falharComErros && erros.length ? 2 : 0;
  process.stdout.write(`${JSON.stringify(relatorio)}\n`, () => process.exit(codigo));
}

await principal();
