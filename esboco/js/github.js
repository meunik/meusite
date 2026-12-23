/* github.js: window.GitHub, repositórios públicos pela API do GitHub (T-002).
   Nenhuma promessa daqui rejeita: falha vira estado 'erro' e quem mostra oferece o link do perfil. */
(function (raiz) {
  'use strict';

  var API = 'https://api.github.com';
  var CHAVE = 'esboco.github';
  var VALIDADE = 10 * 60 * 1000;   // a API sem token só aceita 60 pedidos por hora
  var LIMITE_ESPERA = 12000;
  var POR_PAGINA = 100;
  var LIMITE_GUARDA = 500000;      // letras; a lista cheia de 100 repositórios fica bem abaixo
  var CAMPOS = ['nome', 'descricao', 'linguagem', 'extensao', 'nomeArquivo', 'url', 'estrelas', 'forks', 'atualizadoEm', 'arquivado', 'fork'];

  /* Mesma tabela de apps/web/src/stores/github.ts */
  var EXTENSOES = {
    'JavaScript': 'js', 'TypeScript': 'ts', 'Python': 'py', 'Java': 'java', 'C++': 'cpp', 'C': 'c', 'C#': 'cs',
    'PHP': 'php', 'Ruby': 'rb', 'Go': 'go', 'Rust': 'rs', 'Swift': 'swift', 'Kotlin': 'kt', 'Dart': 'dart',
    'Vue': 'vue', 'HTML': 'html', 'CSS': 'css', 'Shell': 'sh'
  };

  var atual = { estado: 'nao-carregado', itens: [], erro: null };
  var buscaEmAndamento = null;
  var readmes = {};

  function usuario() {
    return raiz.DADOS && raiz.DADOS.github ? raiz.DADOS.github.usuario : '';
  }

  function falhaForcada() {
    try {
      return new URLSearchParams(raiz.location.search).get('github') === 'falha';
    } catch (e) {
      return false;
    }
  }

  function ocupar() {
    if (typeof raiz.SO === 'object' && raiz.SO && typeof raiz.SO.ocupar === 'function') {
      try {
        var liberar = raiz.SO.ocupar();
        if (typeof liberar === 'function') return liberar;
      } catch (e) { /* o núcleo falhar não pode impedir a busca */ }
    }
    return function () {};
  }

  /* A guarda usa o localStorage direto, e não Util.armazenar: aquele também lê window.name, que outra página pode
     preencher antes de o visitante chegar. Sem localStorage, a lista fica só na memória desta visita (atual). */
  function lerGuardado() {
    try {
      var json = raiz.localStorage.getItem(CHAVE);
      if (json === null) return null;
      var itens = json.length <= LIMITE_GUARDA ? conferirGuarda(JSON.parse(json)) : null;
      if (!itens) raiz.localStorage.removeItem(CHAVE);
      return itens;
    } catch (e) {
      return null;   // sem armazenamento ou texto que não é JSON: busca de novo, e a lista nova substitui
    }
  }

  function guardar(itens) {
    try {
      raiz.localStorage.setItem(CHAVE, JSON.stringify({ em: Date.now(), itens: itens }));
    } catch (e) { /* sem armazenamento, a lista vale só para esta visita */ }
  }

  function textoAte(valor, limite) { return typeof valor === 'string' && valor.length <= limite; }
  function contagem(valor) { return Number.isInteger(valor) && valor >= 0; }

  /* O que está guardado é texto de fora: cada campo confere com o que paraRepo produz, ou a guarda inteira cai. */
  function repoValido(r) {
    return !!r && typeof r === 'object' && Object.keys(r).every(function (k) { return CAMPOS.indexOf(k) >= 0; }) &&
      textoAte(r.nome, 100) && /^[A-Za-z0-9._-]+$/.test(r.nome) && !/^\.+$/.test(r.nome) &&
      textoAte(r.url, 200) && r.url.toLowerCase() === ('https://github.com/' + usuario() + '/' + r.nome).toLowerCase() &&
      textoAte(r.descricao, 2000) && (r.linguagem === null || textoAte(r.linguagem, 60)) &&
      r.extensao === extensaoDe(r.linguagem) && r.nomeArquivo === r.nome + '.' + r.extensao &&
      contagem(r.estrelas) && contagem(r.forks) &&
      (r.atualizadoEm === null || (textoAte(r.atualizadoEm, 40) && !isNaN(Date.parse(r.atualizadoEm)))) &&
      typeof r.arquivado === 'boolean' && typeof r.fork === 'boolean';
  }

  /* Devolve os itens, ou null quando a guarda venceu ou tem qualquer coisa fora do esperado. */
  function conferirGuarda(guardado) {
    if (!guardado || typeof guardado !== 'object' || typeof guardado.em !== 'number' || !Array.isArray(guardado.itens)) return null;
    var idade = Date.now() - guardado.em;
    if (!(idade >= 0 && idade < VALIDADE)) return null;
    return usuario() && guardado.itens.length <= POR_PAGINA && guardado.itens.every(repoValido) ? guardado.itens : null;
  }

  function extensaoDe(linguagem) {
    return Object.prototype.hasOwnProperty.call(EXTENSOES, linguagem) ? EXTENSOES[linguagem] : 'md';
  }

  function paraRepo(bruto) {
    var linguagem = bruto.language || null;
    var extensao = extensaoDe(linguagem);
    return {
      nome: bruto.name,
      descricao: bruto.description || '',
      linguagem: linguagem,
      extensao: extensao,
      nomeArquivo: bruto.name + '.' + extensao,
      url: bruto.html_url,
      estrelas: bruto.stargazers_count || 0,
      forks: bruto.forks_count || 0,
      atualizadoEm: bruto.updated_at || null,
      arquivado: !!bruto.archived,
      fork: !!bruto.fork
    };
  }

  /* fetch com prazo: rede pendurada não pode deixar a tela em "carregando" para sempre. */
  function pedir(url, opcoes) {
    var controle = typeof AbortController === 'function' ? new AbortController() : null;
    var prazo = setTimeout(function () { if (controle) controle.abort(); }, LIMITE_ESPERA);
    var pedido = Object.assign({}, opcoes, controle ? { signal: controle.signal } : {});
    return fetch(url, pedido).then(function (resposta) {
      if (!resposta.ok) {
        var erro = new Error('O GitHub respondeu ' + resposta.status);
        erro.status = resposta.status;
        throw erro;
      }
      return pedido.headers ? resposta.text() : resposta.json();
    }).finally(function () { clearTimeout(prazo); });
  }

  function definir(estado, itens, erro) {
    atual = { estado: estado, itens: itens, erro: erro };
    return atual;
  }

  function estado() {
    return atual;
  }

  function buscarRepositorios() {
    if (buscaEmAndamento) return buscaEmAndamento;
    if (falhaForcada()) return Promise.resolve(definir('erro', [], 'Falha simulada pela URL'));
    if (atual.estado === 'ok') return Promise.resolve(atual);

    var guardados = lerGuardado();
    if (guardados) return Promise.resolve(definir('ok', guardados, null));

    var liberar = ocupar();
    definir('carregando', [], null);
    buscaEmAndamento = Promise.resolve().then(function () {
      return pedir(API + '/users/' + encodeURIComponent(usuario()) + '/repos?sort=updated&per_page=' + POR_PAGINA);
    }).then(function (lista) {
      if (!Array.isArray(lista)) throw new Error('Resposta inesperada do GitHub');
      var itens = lista.filter(function (r) { return r && r.name && !r.private; }).map(paraRepo);
      guardar(itens);
      return definir('ok', itens, null);
    }).catch(function (erro) {
      return definir('erro', [], (erro && erro.message) || 'Falha de rede');
    }).then(function (resultado) {
      buscaEmAndamento = null;
      liberar();
      return resultado;
    });
    return buscaEmAndamento;
  }

  function buscarReadme(nome) {
    var chave = String(nome == null ? '' : nome);
    if (Object.prototype.hasOwnProperty.call(readmes, chave)) return readmes[chave];
    if (falhaForcada()) return Promise.resolve({ ok: false, markdown: '' });

    var liberar = ocupar();
    var guardarResultado = true;
    readmes[chave] = Promise.resolve().then(function () {
      return pedir(API + '/repos/' + encodeURIComponent(usuario()) + '/' + encodeURIComponent(chave) + '/readme', {
        headers: { Accept: 'application/vnd.github.raw' }
      });
    }).then(function (markdown) {
      return { ok: true, markdown: markdown };
    }).catch(function (erro) {
      // 404 é definitivo (repositório sem README); o resto pode dar certo numa nova tentativa
      guardarResultado = !!erro && erro.status === 404;
      return { ok: false, markdown: '' };
    }).then(function (resultado) {
      if (!guardarResultado) delete readmes[chave];
      liberar();
      return resultado;
    });
    return readmes[chave];
  }

  raiz.GitHub = { estado: estado, buscarRepositorios: buscarRepositorios, buscarReadme: buscarReadme };
})(typeof window !== 'undefined' ? window : globalThis);
