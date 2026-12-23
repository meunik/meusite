// Servidor estático mínimo do esboço: só em 127.0.0.1 e só a pasta esboco/.
// Uso: node esboco/ferramentas/servidor.mjs [porta=4780]   (para com Ctrl+C)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const [textoPorta = '4780'] = process.argv.slice(2);
const porta = Number(textoPorta);
if (!/^\d+$/.test(textoPorta) || porta < 1 || porta > 65535) {
  console.error(`Porta inválida: "${textoPorta}". Uso: node esboco/ferramentas/servidor.mjs [porta=4780]`);
  process.exit(1);
}

const dentroDaRaiz = (caminho) => caminho.startsWith(RAIZ + path.sep);

/** Traduz o endereço pedido em arquivo de esboco/, ou no código de erro a devolver. */
function resolverPedido(url) {
  let pedido;
  try { pedido = decodeURIComponent(url.split(/[?#]/)[0]); } catch { return { codigo: 400 }; }
  if (pedido === '/') pedido = '/index.html';
  // ":" barra letra de unidade e fluxo alternativo do NTFS (arquivo.html::$DATA).
  if (/[:\0]/.test(pedido) || pedido.split(/[\\/]/).includes('..')) return { codigo: 403 };
  const caminho = path.join(RAIZ, pedido);
  if (!dentroDaRaiz(caminho)) return { codigo: 403 };
  try {
    const real = fs.realpathSync(caminho); // um atalho dentro da pasta não pode levar para fora
    if (!dentroDaRaiz(real)) return { codigo: 403 };
    const dados = fs.statSync(real);
    return dados.isFile() ? { codigo: 200, caminho: real, tamanho: dados.size } : { codigo: 404 };
  } catch {
    return { codigo: 404 };
  }
}

const servidor = http.createServer((requisicao, resposta) => {
  const cabecalhos = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
  const recusar = (codigo) => {
    resposta.writeHead(codigo, { ...cabecalhos, 'Content-Type': 'text/plain; charset=utf-8' });
    resposta.end(`${codigo} ${http.STATUS_CODES[codigo]}\n`);
  };
  if (requisicao.method !== 'GET' && requisicao.method !== 'HEAD') return recusar(405);
  const { codigo, caminho, tamanho } = resolverPedido(requisicao.url);
  if (codigo !== 200) return recusar(codigo);

  const leitura = fs.createReadStream(caminho);
  leitura.once('error', () => (resposta.headersSent ? resposta.destroy() : recusar(404)));
  leitura.once('open', () => {
    resposta.writeHead(200, {
      ...cabecalhos,
      'Content-Type': TIPOS[path.extname(caminho).toLowerCase()] ?? 'application/octet-stream',
      'Content-Length': tamanho,
    });
    if (requisicao.method === 'HEAD') {
      leitura.destroy();
      resposta.end();
    } else leitura.pipe(resposta);
  });
  resposta.once('close', () => leitura.destroy());
});

servidor.once('error', (erro) => {
  console.error(erro.code === 'EADDRINUSE'
    ? `A porta ${porta} já está ocupada. Nada foi encerrado; use outra: node esboco/ferramentas/servidor.mjs <porta>`
    : `Não consegui subir o servidor: ${erro.message}`);
  process.exit(1);
});
servidor.listen(porta, '127.0.0.1', () => {
  console.log(`Esboço em http://127.0.0.1:${porta}/ (PID ${process.pid}; Ctrl+C para parar)`);
});
process.on('SIGINT', () => process.exit(0));
