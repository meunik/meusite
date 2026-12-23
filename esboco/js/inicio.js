/* inicio.js: arranque e links diretos (T-001). Último script da página.
   Parâmetros e ordem descritos na ARQUITETURA.md, seção 12. */
(function () {
  'use strict';
  if (!window.SO) return;

  /* Um link não pode enfileirar frases sem fim no chat (com LLM, cada uma seria um pedido pago).
     Dez passa do que qualquer roteiro usa; o tamanho de cada frase é limitado pelo próprio chat. */
  var MAXIMO_DE_COMANDOS = 10;

  var params = new URLSearchParams(window.location.search);

  function idDoApp(nome) {
    var app = SO.apps().find(function (a) { return a.id === nome || a.apelidos.indexOf(nome) >= 0; });
    return app ? app.id : null;
  }

  /* ?vscode.arquivo=README.md vira args { arquivo: 'README.md' } do app vscode. */
  function argsDaUrl(id) {
    var args = {};
    params.forEach(function (valor, chave) {
      var ponto = chave.indexOf('.');
      if (ponto > 0 && idDoApp(chave.slice(0, ponto)) === id) args[chave.slice(ponto + 1)] = valor;
    });
    return args;
  }

  function abrir(nome, args) {
    var id = idDoApp(nome);
    if (!id) {
      console.info('Link direto: o app "' + nome + '" não existe e foi ignorado.');
      return null;
    }
    return SO.abrir(id, args || argsDaUrl(id), { silencioso: true });
  }

  function abrirPedidos() {
    var comandos = params.getAll('cmd').map(function (c) { return c.trim(); }).filter(Boolean);
    var pedidos = (params.get('abrir') || '').split(',').map(function (p) { return p.trim().toLowerCase(); }).filter(Boolean);

    if (params.get('semchat') !== '1' || comandos.length) abrir('marcos-code', {});

    var ultima = null;
    pedidos.forEach(function (nome) { ultima = abrir(nome) || ultima; });
    if (ultima && params.get('max') === '1') SO.maximizar(ultima);

    if (comandos.length > MAXIMO_DE_COMANDOS) {
      SO.avisar('O link trazia ' + comandos.length + ' mensagens. Só as ' + MAXIMO_DE_COMANDOS + ' primeiras foram enviadas.', 'aviso');
      comandos = comandos.slice(0, MAXIMO_DE_COMANDOS);
    }
    if (comandos.length) abrir('marcos-code', { comandos: comandos });
  }

  SO.iniciar();
  try {
    abrirPedidos();
  } finally {
    // O sinal sai mesmo se algo falhar, para a ferramenta de captura não ficar esperando.
    document.documentElement.dataset.soPronto = '1';
    SO.emitir('so:pronto', {});
  }
})();
