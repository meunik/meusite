/* app-marcos-code.js: app "marcos-code", a tela do chat (T-003).
   A tela não entende frases nem sabe nada sobre o Marcos: envia o texto ao Cerebro, executa as ações
   pelo SO e desenha a fala que voltou. Assim a troca das regras por uma LLM não mexe aqui. */
(function () {
  'use strict';
  if (!window.SO || !window.Util) return;
  var el = Util.el;

  var ICONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M4 17.5V7l4.5 6L13 7v10.5"/><path d="M18.5 12.5v5" stroke-width="3.5" stroke-linecap="butt"/></svg>';
  var ICONE_ENVIAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M19 5v6a3 3 0 0 1-3 3H5"/><path d="m9.5 9.5-4.5 4.5 4.5 4.5"/></svg>';

  var PAUSA_PENSANDO = 260;      // ms de "pensando" antes da resposta, só com animação ligada
  var MS_POR_LETRA = 6;
  var DURACAO_TEXTO = [240, 1300]; // o texto nunca pisca nem faz esperar demais
  var ESPERA_REPOSITORIOS = 6000;
  var MENSAGENS_NO_HISTORICO = 6;
  var MAXIMO_DA_MENSAGEM = 600;  // o Cerebro lê até aqui; mostrar mais daria a entender que o resto foi lido
  var SEM_ASSISTENTE = 'O assistente não carregou. Recarregue a página para tentar de novo.';
  var SEM_RESPOSTA = 'Não consegui responder agora. Tente de novo.';

  function espera(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function bloco(texto) { return { tipo: 'texto', texto: texto }; }

  /* Vale para o que se digita, para ?cmd= e para SO.abrir. O fim não deixa meio emoji para trás. */
  function aparar(bruto) {
    var texto = String(bruto).trim();
    if (texto.length <= MAXIMO_DA_MENSAGEM) return texto;
    SO.avisar('Mensagem longa: só os primeiros ' + MAXIMO_DA_MENSAGEM + ' caracteres foram enviados.', 'aviso');
    return texto.slice(0, MAXIMO_DA_MENSAGEM).replace(/[\uD800-\uDBFF]$/, '').trim();
  }

  /* ---------- Letreiro em blocos, desenhado em SVG para não depender da fonte ---------- */

  var LETRAS = {
    M: ['10001', '11011', '10101', '10001', '10001'], A: ['0110', '1001', '1111', '1001', '1001'],
    R: ['1110', '1001', '1110', '1010', '1001'], C: ['0111', '1000', '1000', '1000', '0111'],
    O: ['0110', '1001', '1001', '1001', '0110'], S: ['0111', '1000', '0110', '0001', '1110'],
    D: ['1110', '1001', '1001', '1001', '1110'], E: ['1111', '1000', '1110', '1000', '1111']
  };

  function letreiro() {
    var x = 0;
    function palavra(texto) {
      var tracos = '';
      texto.split('').forEach(function (letra) {
        LETRAS[letra].forEach(function (linha, y) {
          linha.split('').forEach(function (ponto, i) { if (ponto === '1') tracos += 'M' + (x + i) + ' ' + y + 'h1v1h-1z'; });
        });
        x += LETRAS[letra][0].length + 1;
      });
      x += 2;
      return tracos;
    }
    var marcos = palavra('MARCOS');
    var code = palavra('CODE');
    x -= 2;
    var caixa = el('div', { class: 'mc-letreiro', 'aria-hidden': 'true' });
    caixa.innerHTML = '<svg viewBox="0 0 ' + (x + 3) + ' 5" shape-rendering="crispEdges">' +
      '<path class="mc-letreiro__marca" d="' + marcos + '"/><path class="mc-letreiro__nome" d="' + code + '"/>' +
      '<path class="mc-letreiro__cursor" d="M' + x + ' 0h2v5h-2z"/></svg>';
    return caixa;
  }

  /* ---------- Fala: do formato do Cerebro para o DOM ---------- */

  function comMarcacao(marca, classe, texto) { return el(marca, { class: classe, html: Util.mdInline(texto) }); }

  function desenharBloco(b) {
    if (b.tipo === 'titulo') return comMarcacao('h3', 'mc-titulo', b.texto);
    if (b.tipo === 'lista') {
      return el('ul', { class: 'mc-lista' }, (b.itens || []).map(function (item) { return comMarcacao('li', 'mc-lista__item', item); }));
    }
    if (b.tipo === 'pares') {
      return el('dl', { class: 'mc-pares' }, (b.itens || []).map(function (par) {
        return el('div', { class: 'mc-par' }, [comMarcacao('dt', 'mc-par__nome', par[0]), comMarcacao('dd', 'mc-par__valor', par[1])]);
      }));
    }
    return comMarcacao('p', 'mc-texto', b.texto);
  }

  function desenharFala(fala) { return el('div', { class: 'mc-fala' }, fala.map(desenharBloco)); }

  /* ---------- App ---------- */

  function montar(conteudoEl, args, janela) {
    var cerebro = window.Cerebro || null;
    var comandos = cerebro ? cerebro.comandos() : [];
    var fila = [];              // [{ texto, turno }] ainda sem resposta
    var respondendo = false;
    var historico = [];         // o que o Cerebro recebe em contexto.historico
    var enviadas = [];          // o que a seta para cima percorre
    var posicao = null;         // índice em enviadas, ou null fora da navegação
    var completarTexto = null;  // mostra de uma vez o texto que está surgindo
    var sugestoesAtuais = null;
    var filtrados = [];
    var escolhido = 0;
    var idLista = 'mc-comandos-' + janela.id;

    var conversaEl = el('div', { class: 'mc-conversa u-rolagem', role: 'region', 'aria-label': 'Conversa', tabindex: '0' });
    var vozEl = el('div', { class: 'u-so-leitores mc-voz', 'aria-live': 'polite' });
    var listaEl = el('ul', { class: 'mc-comandos u-rolagem', id: idLista, role: 'listbox', 'aria-label': 'Comandos', hidden: true });
    var campoEl = el('input', {
      class: 'mc-campo', type: 'text', 'data-foco-inicial': '', placeholder: 'Pergunte algo ou digite /',
      'aria-label': 'Mensagem para o Marcos Code', role: 'combobox', 'aria-autocomplete': 'list', 'aria-expanded': 'false',
      'aria-controls': idLista, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'send'
    });
    var enviarEl = el('button', { class: 'mc-enviar', type: 'button', 'aria-label': 'Enviar', title: 'Enviar' });
    enviarEl.innerHTML = ICONE_ENVIAR;

    conteudoEl.appendChild(el('div', { class: 'mc-raiz' }, [
      conversaEl,
      el('div', { class: 'mc-rodape' }, [
        listaEl,
        el('div', { class: 'mc-entrada' }, [el('span', { class: 'mc-prompt', 'aria-hidden': 'true', text: '>' }), campoEl, enviarEl]),
        el('p', { class: 'mc-dicas', 'aria-hidden': 'true' }, [
          el('span', null, [el('kbd', { text: 'Enter' }), ' envia']),
          el('span', null, [el('kbd', { text: '/' }), ' comandos']),
          el('span', null, [el('kbd', { text: '↑' }), ' última mensagem'])
        ])
      ]),
      vozEl
    ]));

    function fechada() { return janela.dados.fechada === true; }

    /* No celular o foco no campo abriria o teclado por cima da resposta. */
    function devolverFoco() { (SO.ehCelular() ? conversaEl : campoEl).focus({ preventScroll: true }); }

    /* Mostra o fim da conversa, sem empurrar para fora da tela o começo da resposta. */
    function rolarAte(turno) {
      var fim = conversaEl.scrollHeight - conversaEl.clientHeight;
      var topo = turno.getBoundingClientRect().top - conversaEl.getBoundingClientRect().top + conversaEl.scrollTop - 12;
      conversaEl.scrollTop = Math.min(fim, topo);
    }

    /* ---------- Peças da conversa ---------- */

    function desenharSugestoes(frases) {
      return el('div', { class: 'mc-sugestoes', role: 'group', 'aria-label': 'Sugestões' }, frases.map(function (frase) {
        return el('button', {
          class: 'mc-sugestao', type: 'button', text: frase,
          on: { click: function () { devolverFoco(); enviar(frase); } }
        });
      }));
    }

    function desenharAcao(acao, resultado) {
      return el('div', { class: 'mc-acao' + (resultado.ok ? '' : ' mc-acao--falha') }, [
        el('p', { class: 'mc-acao__rotulo' }, [
          el('span', { class: 'mc-marca', 'aria-hidden': 'true', text: '●' }), el('span', { text: acao.rotulo || acao.tipo })
        ]),
        el('p', { class: 'mc-acao__detalhe' }, [
          el('span', { class: 'mc-marca', 'aria-hidden': 'true', text: '⎿' }), el('span', { text: resultado.detalhe })
        ])
      ]);
    }

    function criarTurno(texto) {
      return el('article', { class: 'mc-turno' }, [
        el('p', { class: 'mc-visitante' }, [
          el('span', { class: 'mc-marca', 'aria-hidden': 'true', text: '>' }),
          el('span', { class: 'u-so-leitores', text: 'Você: ' }),
          el('span', { class: 'mc-visitante__texto', text: texto })
        ])
      ]);
    }

    function mostrarAbertura() {
      var abertura = cerebro ? cerebro.boasVindas(contexto()) : { fala: [bloco(SEM_ASSISTENTE)], sugestoes: [] };
      conversaEl.replaceChildren(el('div', { class: 'mc-abertura' }, [
        letreiro(), desenharFala(abertura.fala), abertura.sugestoes.length ? desenharSugestoes(abertura.sugestoes) : null
      ]));
      conversaEl.scrollTop = 0;
      return abertura;
    }

    /* O bloco inteiro já nasce no DOM (nada é remontado); só o texto e os itens é que vão aparecendo. */
    function surgir(falaEl, turno) {
      if (SO.semAnimacao() || document.hidden) { rolarAte(turno); return Promise.resolve(); }

      var trechos = [];
      var total = 0;
      var andador = document.createTreeWalker(falaEl, NodeFilter.SHOW_TEXT);
      while (andador.nextNode()) {
        trechos.push({ no: andador.currentNode, texto: andador.currentNode.data, inicio: total });
        total += andador.currentNode.data.length;
      }
      var itens = Array.from(falaEl.querySelectorAll('.mc-titulo, .mc-texto, .mc-lista__item, .mc-par'));
      itens.forEach(function (item) { item.hidden = true; });
      trechos.forEach(function (t) { t.no.data = ''; });

      return new Promise(function (pronto) {
        var duracao = Util.limitar(total * MS_POR_LETRA, DURACAO_TEXTO[0], DURACAO_TEXTO[1]);
        var comeco = performance.now();
        var seguindo = true;    // para de rolar se o visitante rolar por conta própria
        function soltar() { seguindo = false; }
        conversaEl.addEventListener('wheel', soltar, { passive: true });
        conversaEl.addEventListener('touchmove', soltar, { passive: true });

        function mostrar(ate) {
          while (trechos.length && trechos[0].inicio <= ate) {
            var t = trechos[0];
            var item = t.no.parentElement.closest('[hidden]');
            if (item && falaEl.contains(item)) item.hidden = false;
            t.no.data = t.texto.slice(0, ate - t.inicio);
            if (t.no.data.length < t.texto.length) break;
            trechos.shift();
          }
          if (seguindo) rolarAte(turno);
        }
        function terminar() {
          clearInterval(relogio);
          completarTexto = null;
          mostrar(total);
          itens.forEach(function (i) { i.hidden = false; });
          conversaEl.removeEventListener('wheel', soltar);
          conversaEl.removeEventListener('touchmove', soltar);
          pronto();
        }
        var relogio = setInterval(function () {
          var parte = (performance.now() - comeco) / duracao;
          if (parte >= 1 || document.hidden || fechada()) terminar();
          else mostrar(Math.floor(parte * total));
        }, 16);
        completarTexto = terminar;
      });
    }

    /* ---------- Conversa com o Cerebro ---------- */

    function contexto() {
      return Object.assign(SO.contexto(), {
        repositorios: window.GitHub ? GitHub.estado() : undefined,
        historico: historico.slice(-MENSAGENS_NO_HISTORICO)
      });
    }

    /* A lista do GitHub pode não ter chegado quando a pergunta vem. Só a resposta que depende dela espera,
       e é montada de novo com a lista; a frase não é interpretada outra vez. */
    async function comRepositorios(resposta) {
      var depende = (resposta.chamadas || []).some(function (c) { return c.ferramenta === 'listar_repositorios'; });
      if (!depende || !window.GitHub || GitHub.estado().estado === 'ok') return resposta;
      await Promise.race([GitHub.buscarRepositorios(), espera(ESPERA_REPOSITORIOS)]);
      return cerebro.executar(resposta.chamadas, contexto());
    }

    async function perguntar(texto) {
      if (!cerebro) return { fala: [bloco(SEM_ASSISTENTE)], acoes: [], sugestoes: [] };
      try {
        return await comRepositorios(await cerebro.responder(texto, contexto()));
      } catch (erro) {
        console.warn('[Marcos Code] resposta falhou', erro);
        return { fala: [bloco(SEM_RESPOSTA)], acoes: [], sugestoes: [] };
      }
    }

    async function responder(pedido) {
      var turno = pedido.turno;
      if (!turno.isConnected) conversaEl.appendChild(turno);
      if (sugestoesAtuais) { sugestoesAtuais.remove(); sugestoesAtuais = null; }
      var pensando = el('p', { class: 'mc-pensando' }, [el('span', { class: 'mc-pensando__cursor', 'aria-hidden': 'true' }), 'Pensando…']);
      turno.appendChild(pensando);
      rolarAte(turno);

      var pausa = SO.semAnimacao() ? null : espera(PAUSA_PENSANDO);
      var resposta = await perguntar(pedido.texto);
      await pausa;
      if (fechada()) return;
      pensando.remove();

      var fala = resposta.fala;
      var falhas = [];
      var limpou = false;
      resposta.acoes.forEach(function (acao) {
        if (acao.tipo === 'limpar') { limpou = true; return; }
        var resultado = SO.executar(acao);
        if (!resultado.ok) falhas = falhas.concat(cerebro.falaDeFalha(acao, resultado));
        turno.appendChild(desenharAcao(acao, resultado));
      });
      if (fechada()) return; // o pedido pode ter sido fechar esta janela
      if (falhas.length) fala = falhas;

      if (limpou) {
        historico = [];
        var abertura = mostrarAbertura();
        if (!fala.length) { vozEl.textContent = cerebro.falaEmTexto(abertura.fala); return; }
        conversaEl.appendChild(turno);
      }

      var emTexto = cerebro ? cerebro.falaEmTexto(fala) : SEM_ASSISTENTE;
      vozEl.textContent = emTexto;
      historico.push({ de: 'visitante', texto: pedido.texto }, { de: 'assistente', texto: emTexto });

      var falaEl = desenharFala(fala);
      turno.appendChild(el('div', { class: 'mc-resposta' }, [el('span', { class: 'mc-marca', 'aria-hidden': 'true', text: '●' }), falaEl]));
      await surgir(falaEl, turno);
      if (resposta.sugestoes.length) {
        sugestoesAtuais = desenharSugestoes(resposta.sugestoes);
        turno.appendChild(sugestoesAtuais);
        rolarAte(turno);
      }
    }

    async function processarFila() {
      if (respondendo) return;
      respondendo = true;
      var liberar = SO.ocupar();
      try {
        while (fila.length && !fechada()) await responder(fila.shift());
      } finally {
        respondendo = false;
        liberar();
      }
    }

    /* Quem digita vê a mensagem na hora, mesmo com outra resposta em andamento. */
    function enviar(bruto) {
      var texto = aparar(bruto);
      if (!texto) return;
      if (enviadas[enviadas.length - 1] !== texto) enviadas.push(texto);
      posicao = null;
      var turno = criarTurno(texto);
      if (completarTexto) completarTexto();
      conversaEl.appendChild(turno);
      rolarAte(turno);
      fila.push({ texto: texto, turno: turno });
      processarFila();
    }

    /* Frases que chegam prontas (?cmd=, SO.abrir): cada uma entra na tela quando chega a vez dela. */
    janela.dados.receber = function (pedidos) {
      var frases = Array.isArray(pedidos) ? pedidos : [pedidos];
      frases.forEach(function (frase) {
        var texto = typeof frase === 'string' ? aparar(frase) : '';
        if (!texto) return;
        enviadas.push(texto);
        fila.push({ texto: texto, turno: criarTurno(texto) });
      });
      if (fila.length) processarFila();
    };

    /* ---------- Lista de comandos ---------- */

    function listaAberta() { return !listaEl.hidden; }

    function fecharLista() {
      listaEl.hidden = true;
      campoEl.setAttribute('aria-expanded', 'false');
      campoEl.removeAttribute('aria-activedescendant');
    }

    function marcar(indice) {
      escolhido = (indice + filtrados.length) % filtrados.length;
      Array.from(listaEl.children).forEach(function (item, i) { item.setAttribute('aria-selected', String(i === escolhido)); });
      var atual = listaEl.children[escolhido];
      campoEl.setAttribute('aria-activedescendant', atual.id);
      atual.scrollIntoView({ block: 'nearest' });
    }

    function usarComando(indice) {
      var comando = filtrados[indice].comando;
      campoEl.value = '';
      fecharLista();
      enviar(comando);
    }

    function filtrarLista() {
      var digitado = campoEl.value.toLowerCase();
      filtrados = /^\/\S*$/.test(digitado)
        ? comandos.filter(function (c) { return c.comando.indexOf(digitado) === 0; })
        : [];
      if (!filtrados.length) { fecharLista(); return; }
      listaEl.replaceChildren.apply(listaEl, filtrados.map(function (c, i) {
        return el('li', {
          class: 'mc-comando', id: idLista + '-' + i, role: 'option', 'aria-selected': 'false',
          on: {
            pointerdown: function (ev) { ev.preventDefault(); }, // o foco continua no campo
            click: function () { usarComando(i); }
          }
        }, [el('span', { class: 'mc-comando__nome', text: c.comando }), el('span', { class: 'mc-comando__descricao', text: c.descricao })]);
      }));
      listaEl.hidden = false;
      campoEl.setAttribute('aria-expanded', 'true');
      marcar(0);
    }

    /* ---------- Teclado ---------- */

    function enviarCampo() {
      var texto = campoEl.value;
      if (!texto.trim()) return;
      campoEl.value = '';
      fecharLista();
      enviar(texto);
    }

    function percorrerEnviadas(passo) {
      var alvo = (posicao === null ? enviadas.length : posicao) + passo;
      if (alvo < 0 || !enviadas.length) return;
      posicao = alvo >= enviadas.length ? null : alvo;
      campoEl.value = posicao === null ? '' : enviadas[posicao];
      campoEl.setSelectionRange(campoEl.value.length, campoEl.value.length);
    }

    function teclaNaLista(ev) {
      if (ev.key === 'ArrowDown') marcar(escolhido + 1);
      else if (ev.key === 'ArrowUp') marcar(escolhido - 1);
      else if (ev.key === 'Enter') usarComando(escolhido);
      else if (ev.key === 'Tab' && !ev.shiftKey) {
        campoEl.value = filtrados[escolhido].comando + ' ';
        fecharLista();
      } else if (ev.key === 'Escape') fecharLista();
      else return false;
      return true;
    }

    campoEl.addEventListener('keydown', function (ev) {
      if (ev.isComposing) return;
      var tratada = true;
      if (listaAberta() && teclaNaLista(ev)) { /* já resolvida pela lista */ }
      else if (ev.key === 'Enter') enviarCampo();
      else if (ev.key === 'ArrowUp' && (!campoEl.value || posicao !== null)) percorrerEnviadas(-1);
      else if (ev.key === 'ArrowDown' && posicao !== null) percorrerEnviadas(1);
      else tratada = false;
      if (tratada) ev.preventDefault();
    });
    campoEl.addEventListener('input', function () { posicao = null; filtrarLista(); });
    campoEl.addEventListener('blur', fecharLista);
    enviarEl.addEventListener('click', function () { enviarCampo(); devolverFoco(); });
    // Como num terminal: clicar no vazio volta para o prompt, sem atrapalhar quem seleciona texto.
    conversaEl.addEventListener('click', function (ev) {
      if (SO.ehCelular() || ev.target.closest('a, button') || String(window.getSelection())) return;
      campoEl.focus({ preventScroll: true });
    });

    mostrarAbertura();
    // Em segundo plano, para a lista já estar pronta quando perguntarem. Nunca rejeita (seção 8.2).
    if (window.GitHub) GitHub.buscarRepositorios();
    if (args.comandos) janela.dados.receber(args.comandos);
  }

  SO.registrar({
    id: 'marcos-code',
    titulo: 'Marcos Code',
    icone: ICONE,
    largura: 780, altura: 540,
    larguraMin: 420, alturaMin: 320,
    unica: true,
    apelidos: ['chat'],
    ordem: 10,
    montar: montar,
    aoReceber: function (args, janela) { if (args.comandos) janela.dados.receber(args.comandos); },
    aoFechar: function (janela) { janela.dados.fechada = true; }
  });
})();
