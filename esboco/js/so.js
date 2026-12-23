/* so.js: window.SO, o núcleo do desktop (T-001)
   Registro de apps, janelas, barra de tarefas, menu, temas, avisos e executor de ações.
   Contrato na ARQUITETURA.md, seções 5, 6 e 15. Nenhuma função daqui lança por argumento errado. */
(function () {
  'use strict';
  if (!window.Util) return;
  var el = Util.el;
  var html = document.documentElement;

  var LARGURA_MINIMA = 360;
  var ALTURA_MINIMA = 240;
  var ALTURA_DO_TITULO = 36;    // igual a --janela-barra-altura
  var SOBRA_A_DIREITA = 80;     // o quanto da barra de título continua visível na borda direita
  var SOBRA_A_ESQUERDA = 200;   // aqui sobra o lado dos três botões: 80 px só de botões não daria para arrastar de volta
  var PASSO_CASCATA = 28;
  var PASSO_TECLADO = 16;
  var DURACAO_SAIDA = 140;
  var APP_DO_CHAT = 'marcos-code'; // as janelas abertas a partir dele não cobrem a conversa, quando cabe
  var VAO = 12;                 // espaço entre janelas lado a lado e até a borda
  var LARGURA_DO_CHAT = 540;    // o quanto o chat pode encolher para dar lugar à janela nova
  var LARGURA_AO_LADO = 480;    // menos que isso ao lado do chat não serve: melhor a cascata

  var TEMAS = [
    { id: 'seilaColor', nome: 'SeilaColor', tipo: 'escuro' },
    { id: 'light', nome: 'Light', tipo: 'claro' }
  ];
  var PAPEIS = [
    { id: 'grade', nome: 'Grade' },
    { id: 'ondas', nome: 'Ondas' },
    { id: 'liso', nome: 'Liso' }
  ];

  var TRACO = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">';
  var ICONES = {
    minimizar: TRACO + '<path d="M3.5 8.5h9"/></svg>',
    maximizar: TRACO + '<rect x="3.5" y="3.5" width="9" height="9" rx="1.5"/></svg>',
    restaurar: TRACO + '<rect x="2.9" y="5.4" width="7.7" height="7.7" rx="1.4"/><path d="M5.6 3h5.9A1.6 1.6 0 0 1 13.1 4.6v5.8"/></svg>',
    fechar: TRACO + '<path d="m4 4 8 8M12 4l-8 8"/></svg>',
    info: TRACO + '<circle cx="8" cy="8" r="6"/><path d="M8 7.4v3.4M8 5.1v.1"/></svg>',
    sucesso: TRACO + '<circle cx="8" cy="8" r="6"/><path d="m5.5 8.2 1.8 1.8 3.3-3.8"/></svg>',
    aviso: TRACO + '<path d="M8 2.4 14.2 13H1.8zM8 6.4v3M8 11.2v.1"/></svg>',
    erro: TRACO + '<circle cx="8" cy="8" r="6"/><path d="m6 6 4 4M10 6l-4 4"/></svg>',
    marca: '<svg viewBox="0 0 24 24"><path d="M4 18V6.5l5 6.8 5-6.8V18" fill="none" stroke="var(--destaque)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect class="so-marca__cursor" x="17" y="12.6" width="3.6" height="6.6" rx=".8" fill="currentColor"/></svg>'
  };

  var desktopEl = document.getElementById('so-desktop');
  var iconesEl = document.getElementById('so-icones');
  var janelasEl = document.getElementById('so-janelas');
  var avisosEl = document.getElementById('so-avisos');
  var menuEl = document.getElementById('so-menu');
  var inicioEl = document.getElementById('so-inicio');
  var barraAppsEl = document.getElementById('so-barra-apps');
  var bandejaConfigEl = document.getElementById('so-bandeja-config');
  var relogioEl = document.getElementById('so-relogio');

  var params = new URLSearchParams(window.location.search);
  var movimentoReduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
  var telaLarga = window.matchMedia('(min-width: 768px)');

  var apps = [];
  /* Registros internos das janelas, do fundo para a frente. A ativa é sempre a última não minimizada:
     nada de guardar "quem é a ativa" em outro lugar para depois divergir. */
  var janelas = [];
  var contadorDeJanelas = 0;
  var iniciado = false;

  /* ---------- Diagnóstico e trabalho em andamento ---------- */

  var erros = [];
  var prontoEm = null;
  var ocupados = 0;
  html.dataset.soErros = '0';
  html.dataset.soOcupado = '0';

  function mensagemDoErro(erro) { return String((erro && erro.message) || erro || 'Erro sem mensagem'); }

  function registrarErro(erro, origem) {
    erros.push({ mensagem: mensagemDoErro(erro), origem: origem });
    html.dataset.soErros = String(erros.length);
  }

  window.addEventListener('error', function (ev) {
    // Aviso inofensivo do navegador quando um ResizeObserver muda o layout: não é erro do código.
    if (/^ResizeObserver loop/.test(ev.message)) return;
    registrarErro(ev.error || ev.message, (ev.filename || 'página') + ':' + (ev.lineno || 0));
  });
  window.addEventListener('unhandledrejection', function (ev) { registrarErro(ev.reason, 'promessa'); });

  /* Roda código de app sem deixar a exceção derrubar o desktop. */
  function protegido(origem, fn) {
    try { fn(); return true; } catch (erro) {
      console.error('[SO] ' + origem, erro);
      registrarErro(erro, origem);
      return false;
    }
  }

  function ocupar() {
    var liberado = false;
    ocupados += 1;
    html.dataset.soOcupado = String(ocupados);
    return function () {
      if (liberado) return;
      liberado = true;
      ocupados -= 1;
      html.dataset.soOcupado = String(ocupados);
    };
  }

  /* ---------- Eventos ---------- */

  var ouvintes = Object.create(null); // sem protótipo: 'constructor' é um nome de evento como outro qualquer

  function em(evento, fn) {
    if (typeof fn !== 'function') { console.warn('[SO] SO.em("' + evento + '") sem função'); return function () {}; }
    (ouvintes[evento] = ouvintes[evento] || []).push(fn);
    return function () { ouvintes[evento] = ouvintes[evento].filter(function (f) { return f !== fn; }); };
  }

  function emitir(evento, dados) {
    (ouvintes[evento] || []).slice().forEach(function (fn) {
      protegido('ouvinte de ' + evento, function () { fn(dados || {}); });
    });
  }

  function emitirDaJanela(evento, r) { emitir('janela:' + evento, { janela: retrato(r) }); }

  em('so:pronto', function () { prontoEm = Math.round(performance.now()); });

  /* ---------- Apoio ---------- */

  function ehCelular() { return !telaLarga.matches; }
  function semAnimacao() { return movimentoReduzido.matches || params.get('rapido') === '1'; }

  function aplicarMovimento() { html.classList.toggle('so-sem-animacao', semAnimacao()); }

  /* Só recebe SVG escrito no código (deste arquivo ou do registro de um app), nunca dado externo. */
  function svg(texto) {
    var molde = document.createElement('template');
    molde.innerHTML = texto;
    var no = molde.content.firstElementChild || document.createElement('span');
    no.setAttribute('aria-hidden', 'true');
    no.setAttribute('focusable', 'false');
    return no;
  }

  function acharApp(id) {
    return apps.find(function (a) { return a.id === id || a.apelidos.indexOf(id) >= 0; }) || null;
  }

  function janelaAtiva() {
    return janelas.filter(function (r) { return !r.minimizada; }).pop() || null;
  }

  function acharJanela(alvo) {
    if (!alvo) return null;
    var id = typeof alvo === 'object' ? alvo.id : alvo;
    var porId = janelas.find(function (r) { return r.publica.id === id; });
    if (porId || typeof alvo === 'object') return porId || null;
    var app = acharApp(id);
    return app ? janelas.filter(function (r) { return r.app === app; }).pop() || null : null;
  }

  function maximizadaNaTela(r) { return r.maximizada || ehCelular(); }

  function estadoDe(r) { return r.minimizada ? 'minimizada' : maximizadaNaTela(r) ? 'maximizada' : 'normal'; }

  function retrato(r) {
    return { id: r.publica.id, app: r.app.id, titulo: r.titulo, estado: estadoDe(r), ativa: janelaAtiva() === r };
  }

  /* ---------- Geometria ---------- */

  function areaUtil() { return { largura: desktopEl.clientWidth, altura: desktopEl.clientHeight }; }

  function minimosDe(r) {
    var area = areaUtil();
    return {
      largura: Math.min(r.app.larguraMin, area.largura),
      altura: Math.min(r.app.alturaMin, area.altura)
    };
  }

  /* Encaixa sem alterar o que o visitante escolheu (r.geo): se a página encolher e depois crescer, a janela volta. */
  function encaixar(geo, r) {
    var area = areaUtil();
    var min = minimosDe(r);
    var largura = Util.limitar(geo.largura, min.largura, Math.max(min.largura, area.largura));
    var altura = Util.limitar(geo.altura, min.altura, Math.max(min.altura, area.altura));
    return {
      largura: largura,
      altura: altura,
      x: Util.limitar(geo.x, SOBRA_A_ESQUERDA - largura, Math.max(0, area.largura - SOBRA_A_DIREITA)),
      y: Util.limitar(geo.y, 0, Math.max(0, area.altura - ALTURA_DO_TITULO))
    };
  }

  function definirGeo(r, geo) {
    r.geo = encaixar(geo, r);
    r.areaDaGeo = areaUtil();
  }

  /* Geometria que vale agora. Se a página encolheu desde que a janela foi posta ali, ela vem inteira para dentro;
     r.geo não muda, então ao crescer de novo a janela volta para o lugar. */
  function geoNaTela(r) {
    var g = encaixar(r.geo, r);
    var area = areaUtil();
    if (area.largura < r.areaDaGeo.largura) g.x = Math.max(0, Math.min(g.x, area.largura - g.largura));
    if (area.altura < r.areaDaGeo.altura) g.y = Math.max(0, Math.min(g.y, area.altura - g.altura));
    return g;
  }

  /* Onde termina a coluna de ícones da área de trabalho (mais de uma, em tela baixa). */
  function fimDosIcones() {
    return Array.from(iconesEl.children).reduce(function (fim, no) {
      return Math.max(fim, no.offsetLeft + no.offsetWidth + VAO);
    }, 0);
  }

  /* Faixa livre { x, largura } ao lado do chat para a janela nova, ou null se não couber. Se o visitante
     não mexeu no chat, ele encosta nos ícones e encolhe até LARGURA_DO_CHAT; se mexeu, fica onde está. */
  function faixaAoLadoDoChat(chat, app) {
    var area = areaUtil();
    var g = geoNaTela(chat);
    var minima = Math.max(app.larguraMin, Math.min(app.largura, LARGURA_AO_LADO));
    var direita = { x: g.x + g.largura + VAO };
    direita.largura = area.largura - VAO - direita.x;
    if (direita.largura >= app.largura) return direita;

    if (!chat.ajustada) {
      var inicio = fimDosIcones() || VAO;
      var livre = area.largura - inicio - 2 * VAO;
      var larguraDoChat = Math.min(g.largura, Math.max(LARGURA_DO_CHAT, livre - app.largura));
      if (livre - larguraDoChat >= minima) {
        definirGeo(chat, { x: inicio, y: g.y, largura: larguraDoChat, altura: g.altura });
        return { x: inicio + larguraDoChat + VAO, largura: livre - larguraDoChat };
      }
    }
    var esquerda = { x: VAO, largura: g.x - 2 * VAO };
    var maior = esquerda.largura > direita.largura ? esquerda : direita;
    return maior.largura >= minima ? maior : null;
  }

  /* A primeira janela abre no centro do espaço que os ícones deixam livre; ao lado do chat quando ele está
     na frente e cabe; as outras, em cascata a partir da que está na frente. */
  function posicaoInicial(app) {
    var area = areaUtil();
    var largura = Math.min(app.largura, area.largura);
    var altura = Math.min(app.altura, area.altura);
    var sobraX = area.largura - largura;
    var sobraY = area.altura - altura;
    var frente = janelaAtiva();
    var y = Math.round(sobraY * 0.42);
    function ocupada(px, py) { return janelas.some(function (r) { return r.geo.x === px && r.geo.y === py; }); }

    if (!frente || maximizadaNaTela(frente)) {
      var icones = frente ? 0 : fimDosIcones();
      if (icones > sobraX) icones = 0;
      return { x: Math.round((icones + sobraX) / 2), y: y, largura: largura, altura: altura };
    }

    var faixa = frente.app.id === APP_DO_CHAT ? faixaAoLadoDoChat(frente, app) : null;
    if (faixa) {
      // Já há janela nesse ponto: desce um passo, para a barra de título de baixo continuar à vista.
      for (var n = 0; n < 12 && ocupada(faixa.x, y) && y + PASSO_CASCATA <= area.altura - app.alturaMin; n++) y += PASSO_CASCATA;
      return { x: faixa.x, y: y, largura: Math.min(app.largura, faixa.largura), altura: Math.min(altura, area.altura - y) };
    }

    var base = geoNaTela(frente);
    var x = Math.max(0, Math.min(base.x + PASSO_CASCATA, sobraX));
    y = Math.max(0, Math.min(base.y + PASSO_CASCATA, sobraY));
    // Encostou no canto onde já há uma janela: recomeça a cascata perto do canto de cima.
    for (var i = 1; i <= 12 && ocupada(x, y); i++) {
      x = Math.min(i * PASSO_CASCATA, Math.max(0, sobraX));
      y = Math.min(i * PASSO_CASCATA, Math.max(0, sobraY));
    }
    return { x: x, y: y, largura: largura, altura: altura };
  }

  function aplicarGeometria(r) {
    var estilo = r.publica.el.style;
    if (maximizadaNaTela(r)) {
      estilo.left = '0px'; estilo.top = '0px'; estilo.width = '100%'; estilo.height = '100%';
      return;
    }
    var g = geoNaTela(r);
    estilo.left = g.x + 'px'; estilo.top = g.y + 'px'; estilo.width = g.largura + 'px'; estilo.height = g.altura + 'px';
  }

  /* ---------- Desenho do estado (janelas e barra de tarefas) ---------- */

  function atualizarJanela(r, indice, ativa) {
    var janelaEl = r.publica.el;
    var maximizada = maximizadaNaTela(r);
    janelaEl.classList.toggle('is-ativa', r === ativa);
    janelaEl.classList.toggle('is-minimizada', r.minimizada);
    janelaEl.classList.toggle('is-maximizada', maximizada);
    janelaEl.inert = r.minimizada;
    janelaEl.style.zIndex = String(indice + 1);
    aplicarGeometria(r);

    r.tituloEl.textContent = r.titulo;
    r.barraEl.setAttribute('aria-label', ehCelular()
      ? 'Janela ' + r.titulo
      : 'Mover janela ' + r.titulo + ' (setas movem, Shift+setas redimensionam)');
    if (r.botaoMaximizar.dataset.desenho !== String(maximizada)) {
      r.botaoMaximizar.dataset.desenho = String(maximizada);
      r.botaoMaximizar.setAttribute('aria-label', maximizada ? 'Restaurar' : 'Maximizar');
      r.botaoMaximizar.replaceChildren(svg(maximizada ? ICONES.restaurar : ICONES.maximizar));
    }

    r.botaoBarra.classList.toggle('is-ativa', r === ativa);
    r.botaoBarra.classList.toggle('is-minimizada', r.minimizada);
    r.botaoBarra.setAttribute('aria-pressed', String(r === ativa));
    r.botaoBarra.setAttribute('aria-label', r.titulo + (r.minimizada ? ' (minimizada)' : ''));
    r.botaoBarra.title = r.titulo;
    r.botaoBarra.lastElementChild.textContent = r.titulo;
  }

  function atualizar() {
    var ativa = janelaAtiva();
    janelas.forEach(function (r, i) { atualizarJanela(r, i, ativa); });
    if (ativa) ativa.botaoBarra.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    marcarSobraDaBarra();
  }

  /* As pontas da lista de janelas esmaecem onde há mais botões para rolar. */
  function marcarSobraDaBarra() {
    var resto = barraAppsEl.scrollWidth - barraAppsEl.clientWidth - barraAppsEl.scrollLeft;
    barraAppsEl.classList.toggle('tem-antes', barraAppsEl.scrollLeft > 1);
    barraAppsEl.classList.toggle('tem-depois', resto > 1);
  }

  /* ---------- Foco ---------- */

  function focarElemento(alvo) {
    if (!alvo || !alvo.isConnected) return false;
    alvo.focus({ preventScroll: true });
    return document.activeElement === alvo;
  }

  /* Volta para onde o visitante estava dentro da janela; na primeira vez, para data-foco-inicial. */
  function focarDentro(r) {
    if (r.publica.el.contains(document.activeElement)) return;
    if (focarElemento(r.ultimoFoco)) return;
    if (focarElemento(r.publica.conteudoEl.querySelector('[data-foco-inicial]'))) return;
    focarElemento(r.publica.el);
  }

  function focarProxima() {
    var proxima = janelaAtiva();
    if (!proxima) { focarElemento(inicioEl); return; }
    focarDentro(proxima);
    emitirDaJanela('focada', proxima);
  }

  /* Traz para a frente sem mexer no foco do teclado (quem clicou já o pôs no lugar certo). */
  function trazerParaFrente(r) {
    var eraAtiva = janelaAtiva() === r;
    var estavaMinimizada = r.minimizada;
    if (eraAtiva || janelas.indexOf(r) < 0) return;
    janelas.splice(janelas.indexOf(r), 1);
    janelas.push(r);
    r.minimizada = false;
    atualizar();
    if (estavaMinimizada) emitirDaJanela('restaurada', r);
    emitirDaJanela('focada', r);
  }

  /* Clique dentro de um iframe não chega à página: o sinal é a window perder o foco para ele.
     Ir de um iframe direto para outro não gera novo blur, por isso a checagem enquanto o foco estiver num iframe. */
  var vigiaDeIframe = null;
  var iframeVisto = null;

  function conferirIframe() {
    var focado = document.activeElement;
    if (!focado || focado.tagName !== 'IFRAME') { pararVigia(); return; }
    if (focado === iframeVisto) return;
    iframeVisto = focado;
    var janelaEl = focado.closest('.so-janela');
    var r = janelaEl && acharJanela(janelaEl.dataset.janela);
    if (r) trazerParaFrente(r);
  }

  function pararVigia() {
    clearInterval(vigiaDeIframe);
    vigiaDeIframe = null;
    iframeVisto = null;
  }

  window.addEventListener('blur', function () {
    fecharMenu(false);
    setTimeout(function () { // o activeElement só muda depois do blur
      if (!document.activeElement || document.activeElement.tagName !== 'IFRAME') return;
      pararVigia();
      vigiaDeIframe = setInterval(conferirIframe, 250);
      conferirIframe();
    }, 0);
  });
  window.addEventListener('focus', pararVigia);

  /* ---------- Arrastar e redimensionar ---------- */

  function acompanharPonteiro(ev, r, alvo, aoMover, aoTerminar) {
    var ponteiro = ev.pointerId;
    try { alvo.setPointerCapture(ponteiro); } catch (e) { /* ponteiro já solto: os ouvintes abaixo ainda limpam */ }
    document.body.classList.add('so-arrastando');

    function mover(e) { if (e.pointerId === ponteiro) aoMover(e); }
    function terminar(e) {
      if (e && e.pointerId !== ponteiro) return;
      alvo.removeEventListener('pointermove', mover);
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { alvo.removeEventListener(t, terminar); });
      document.body.classList.remove('so-arrastando');
      r.publica.el.classList.remove('is-arrastando');
      r.soltarPonteiro = null;
      aoTerminar();
    }
    alvo.addEventListener('pointermove', mover);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { alvo.addEventListener(t, terminar); });
    r.soltarPonteiro = terminar;
  }

  function iniciarArrasto(ev, r) {
    if (ev.button !== 0 || ehCelular() || r.soltarPonteiro || ev.target.closest('button')) return;
    var inicio = { x: ev.clientX, y: ev.clientY };
    var origem = geoNaTela(r);
    var moveu = false;

    acompanharPonteiro(ev, r, r.barraEl, function (e) {
      var dx = e.clientX - inicio.x;
      var dy = e.clientY - inicio.y;
      if (!moveu) {
        if (Math.abs(dx) + Math.abs(dy) < 4) return; // tremida do clique não é arrasto
        moveu = true;
        r.publica.el.classList.add('is-arrastando');
        if (r.maximizada) { // puxar a barra de uma janela maximizada a solta debaixo do ponteiro
          var fracao = inicio.x / Math.max(1, areaUtil().largura);
          r.maximizada = false;
          origem.x = Math.round(inicio.x - origem.largura * fracao);
          origem.y = 0;
          atualizar();
          emitirDaJanela('restaurada', r);
        }
      }
      r.ajustada = true;
      definirGeo(r, { x: origem.x + dx, y: origem.y + dy, largura: origem.largura, altura: origem.altura });
      aplicarGeometria(r);
    }, function () {});
  }

  /* direcao: n s l o (norte, sul, leste, oeste) e as combinações ne no se so */
  function redimensionar(r, origem, direcao, dx, dy) {
    var min = minimosDe(r);
    var area = areaUtil();
    var g = Object.assign({}, origem);
    var direita = origem.x + origem.largura;
    var base = origem.y + origem.altura;
    if (['l', 'ne', 'se'].indexOf(direcao) >= 0) {
      g.largura = Math.max(min.largura, SOBRA_A_ESQUERDA - origem.x, origem.largura + dx);
    }
    if (['o', 'no', 'so'].indexOf(direcao) >= 0) {
      g.x = Math.min(origem.x + dx, direita - min.largura, area.largura - SOBRA_A_DIREITA);
      g.largura = direita - g.x;
    }
    if (['s', 'se', 'so'].indexOf(direcao) >= 0) {
      g.altura = Math.max(min.altura, origem.altura + dy);
    }
    if (['n', 'ne', 'no'].indexOf(direcao) >= 0) {
      g.y = Util.limitar(origem.y + dy, 0, Math.max(0, base - min.altura));
      g.altura = base - g.y;
    }
    r.ajustada = true;
    definirGeo(r, g);
    aplicarGeometria(r);
  }

  function iniciarRedimensionamento(ev, r, alca) {
    if (ev.button !== 0 || maximizadaNaTela(r) || r.soltarPonteiro) return;
    var limites = desktopEl.getBoundingClientRect();
    var inicio = { x: ev.clientX, y: ev.clientY };
    var origem = geoNaTela(r);
    r.publica.el.classList.add('is-arrastando');
    acompanharPonteiro(ev, r, alca, function (e) {
      // O ponteiro preso à área útil impede a borda de sumir da tela.
      var x = Util.limitar(e.clientX, limites.left, limites.right);
      var y = Util.limitar(e.clientY, limites.top, limites.bottom);
      redimensionar(r, origem, alca.dataset.dir, x - inicio.x, y - inicio.y);
    }, function () {
      if (janelas.indexOf(r) >= 0) emitirDaJanela('redimensionada', r);
    });
  }

  function teclaNaBarra(ev, r) {
    if (ev.target !== r.barraEl || ev.ctrlKey || ev.altKey || ev.metaKey) return;
    if (ev.key === 'Enter') {
      ev.preventDefault();
      alternarMaximizada(r);
      return;
    }
    var passos = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    var passo = passos[ev.key];
    if (!passo) return;
    ev.preventDefault();
    if (maximizadaNaTela(r)) return;
    var g = geoNaTela(r);
    if (ev.shiftKey) {
      redimensionar(r, g, passo[0] ? 'l' : 's', passo[0] * PASSO_TECLADO, passo[1] * PASSO_TECLADO);
      emitirDaJanela('redimensionada', r);
      return;
    }
    g.x += passo[0] * PASSO_TECLADO;
    g.y += passo[1] * PASSO_TECLADO;
    r.ajustada = true;
    definirGeo(r, g);
    aplicarGeometria(r);
  }

  /* ---------- Janelas ---------- */

  function botaoDeControle(acao, rotulo, extra) {
    return el('button', { class: 'so-janela__botao' + (extra || ''), type: 'button', 'data-acao': acao, 'aria-label': rotulo }, [svg(ICONES[acao])]);
  }

  function criarJanela(app) {
    contadorDeJanelas += 1;
    var id = 'j' + contadorDeJanelas;
    var r = {
      app: app, titulo: app.titulo, geo: posicaoInicial(app), areaDaGeo: areaUtil(),
      ajustada: false, // o visitante já moveu ou redimensionou esta janela
      minimizada: false, maximizada: false, falhou: false, ultimoFoco: null, soltarPonteiro: null
    };

    r.tituloEl = el('h2', { class: 'so-janela__titulo', id: 'so-titulo-' + id });
    r.botaoMaximizar = botaoDeControle('maximizar', 'Maximizar');
    r.barraEl = el('header', { class: 'so-janela__barra', tabindex: '0', role: 'group' }, [
      el('span', { class: 'so-janela__icone', 'aria-hidden': 'true' }, [svg(app.icone)]),
      r.tituloEl,
      el('div', { class: 'so-janela__controles' }, [
        botaoDeControle('minimizar', 'Minimizar'),
        r.botaoMaximizar,
        botaoDeControle('fechar', 'Fechar', ' so-janela__botao--fechar')
      ])
    ]);
    var conteudoEl = el('div', { class: 'so-janela__conteudo app-' + app.id });
    var alcas = ['n', 's', 'l', 'o', 'ne', 'no', 'se', 'so'].map(function (dir) {
      return el('div', { class: 'so-janela__alca', dataset: { dir: dir } });
    });
    var janelaEl = el('section', {
      class: 'so-janela', dataset: { janela: id, app: app.id }, role: 'dialog', 'aria-labelledby': 'so-titulo-' + id, tabindex: '-1'
    }, [r.barraEl, conteudoEl, alcas]);

    r.botaoBarra = el('button', {
      class: 'so-barra__app', type: 'button', dataset: { janela: id },
      on: { click: function () { if (janelaAtiva() === r) minimizar(r.publica); else focar(r.publica); } }
    }, [svg(app.icone), el('span', { class: 'so-barra__nome' })]);

    r.publica = {
      id: id, app: app.id, el: janelaEl, conteudoEl: conteudoEl, dados: {},
      definirTitulo: function (titulo) {
        r.titulo = String(titulo || app.titulo);
        if (janelas.indexOf(r) >= 0) atualizar();
      },
      estado: function () { return estadoDe(r); },
      fechar: function () { return fechar(r.publica); },
      minimizar: function () { return minimizar(r.publica); },
      maximizar: function () { return maximizar(r.publica); },
      restaurar: function () { return restaurar(r.publica); },
      focar: function () { return focar(r.publica); }
    };
    ligarEventosDaJanela(r, alcas);
    return r;
  }

  function ligarEventosDaJanela(r, alcas) {
    var janelaEl = r.publica.el;
    janelaEl.addEventListener('pointerdown', function () { trazerParaFrente(r); }, true);
    janelaEl.addEventListener('focusin', function (ev) {
      if (r.publica.conteudoEl.contains(ev.target)) r.ultimoFoco = ev.target;
      if (janelas.indexOf(r) >= 0 && !r.minimizada) trazerParaFrente(r);
    });

    // Clicar na barra de título não tira o cursor de onde o visitante estava escrevendo.
    r.barraEl.addEventListener('mousedown', function (ev) {
      if (ev.target.closest('button')) return;
      ev.preventDefault();
      focarDentro(r);
    });
    r.barraEl.addEventListener('pointerdown', function (ev) { iniciarArrasto(ev, r); });
    r.barraEl.addEventListener('dblclick', function (ev) { if (!ev.target.closest('button')) alternarMaximizada(r); });
    r.barraEl.addEventListener('keydown', function (ev) { teclaNaBarra(ev, r); });
    r.barraEl.addEventListener('click', function (ev) {
      var botao = ev.target.closest('[data-acao]');
      if (!botao) return;
      if (botao.dataset.acao === 'minimizar') minimizar(r.publica);
      else if (botao.dataset.acao === 'fechar') fechar(r.publica);
      else alternarMaximizada(r);
    });
    alcas.forEach(function (alca) {
      alca.addEventListener('pointerdown', function (ev) { iniciarRedimensionamento(ev, r, alca); });
    });
  }

  function mostrarFalha(r) {
    r.falhou = true;
    r.publica.conteudoEl.replaceChildren(el('div', { class: 'u-vazio', role: 'alert' }, [
      el('h3', { text: r.app.titulo + ' não abriu' }),
      el('p', { text: 'Deu erro ao montar esta janela. O resto da página continua funcionando: feche e abra de novo para tentar outra vez.' })
    ]));
  }

  function animarEntrada(janelaEl) {
    if (semAnimacao()) return;
    janelaEl.classList.add('is-abrindo');
    janelaEl.addEventListener('animationend', function fim(ev) {
      if (ev.target !== janelaEl) return; // animação de um filho que subiu até aqui
      janelaEl.removeEventListener('animationend', fim);
      janelaEl.classList.remove('is-abrindo');
    });
  }

  function abrir(id, args, opcoes) {
    var app = acharApp(id);
    var dados = args && typeof args === 'object' ? Object.assign({}, args) : {};
    if (!app) {
      var mensagem = 'O app "' + id + '" não está disponível';
      console.warn('[SO] ' + mensagem);
      if (!opcoes || !opcoes.silencioso) avisar(mensagem, 'aviso');
      return null;
    }

    var existente = app.unica ? acharJanela(app.id) : null;
    if (existente && existente.falhou) { // abrir de novo é a forma de tentar outra vez
      fechar(existente.publica);
      existente = null;
    }
    if (existente) {
      focar(existente.publica);
      if (app.aoReceber) protegido('aoReceber de ' + app.id, function () { app.aoReceber(dados, existente.publica); });
      return existente.publica;
    }

    // Uma janela do mesmo app ainda saindo de cena teria os mesmos ids no DOM.
    janelasEl.querySelectorAll('.is-fechando[data-app="' + app.id + '"]').forEach(function (n) { n.remove(); });

    var r = criarJanela(app);
    janelas.push(r);
    janelasEl.appendChild(r.publica.el);
    barraAppsEl.appendChild(r.botaoBarra);
    atualizar();
    if (!protegido('montar de ' + app.id, function () { app.montar(r.publica.conteudoEl, dados, r.publica); })) mostrarFalha(r);
    if (janelas.indexOf(r) < 0) return null; // o próprio app se fechou ao montar

    animarEntrada(r.publica.el); // depois de montar, para o app medir a janela parada
    emitirDaJanela('aberta', r);
    if (janelaAtiva() === r) {
      focarDentro(r);
      emitirDaJanela('focada', r);
    }
    return r.publica;
  }

  /* O foco só muda de lugar se estava nesta janela, no botão dela na barra ou em lugar nenhum. */
  function perdeOFoco(r) {
    var focado = document.activeElement;
    return janelaAtiva() === r || !focado || focado === document.body || r.publica.el.contains(focado) || focado === r.botaoBarra;
  }

  function fechar(alvo) {
    var r = acharJanela(alvo);
    if (!r) return false;
    var moverFoco = perdeOFoco(r);
    var final = retrato(r);
    final.ativa = false;
    janelas.splice(janelas.indexOf(r), 1); // antes do aoFechar: se ele chamar fechar de novo, não entra em laço
    if (r.soltarPonteiro) r.soltarPonteiro();
    if (r.app.aoFechar) protegido('aoFechar de ' + r.app.id, function () { r.app.aoFechar(r.publica); });

    var janelaEl = r.publica.el;
    r.botaoBarra.remove();
    if (semAnimacao() || r.minimizada) janelaEl.remove();
    else {
      janelaEl.inert = true;
      janelaEl.classList.remove('is-ativa', 'is-abrindo');
      janelaEl.classList.add('is-fechando');
      setTimeout(function () { janelaEl.remove(); }, DURACAO_SAIDA);
    }
    atualizar();
    emitir('janela:fechada', { janela: final });
    if (moverFoco) focarProxima();
    return true;
  }

  function minimizar(alvo) {
    var r = acharJanela(alvo);
    if (!r) return false;
    if (r.minimizada) return true;
    var moverFoco = perdeOFoco(r);
    if (r.soltarPonteiro) r.soltarPonteiro();

    // A janela encolhe na direção do botão dela na barra de tarefas.
    var j = r.publica.el.getBoundingClientRect();
    var b = r.botaoBarra.getBoundingClientRect();
    r.publica.el.style.setProperty('--so-ida-x', Math.round(b.left + b.width / 2 - j.left - j.width / 2) + 'px');
    r.publica.el.style.setProperty('--so-ida-y', Math.round(b.top + b.height / 2 - j.top - j.height / 2) + 'px');

    r.minimizada = true;
    atualizar();
    emitirDaJanela('minimizada', r);
    if (moverFoco) focarProxima();
    return true;
  }

  function focar(alvo) {
    var r = acharJanela(alvo);
    if (!r) return false;
    trazerParaFrente(r);
    focarDentro(r);
    return true;
  }

  function maximizar(alvo) {
    var r = acharJanela(alvo);
    if (!r) return false;
    var jaEstava = maximizadaNaTela(r);
    r.maximizada = r.maximizada || !ehCelular(); // no celular já é maximizada; não marca, para voltar ao normal na tela larga
    focar(r.publica);
    if (!jaEstava) {
      atualizar();
      emitirDaJanela('maximizada', r);
    }
    return true;
  }

  function restaurar(alvo) {
    var r = acharJanela(alvo);
    if (!r) return false;
    var saiDeMaximizada = !r.minimizada && r.maximizada;
    if (saiDeMaximizada) r.maximizada = false;
    focar(r.publica);
    if (saiDeMaximizada) {
      atualizar();
      emitirDaJanela('restaurada', r);
    }
    return true;
  }

  function alternarMaximizada(r) {
    if (ehCelular()) return;
    if (r.maximizada) restaurar(r.publica); else maximizar(r.publica);
  }

  /* ---------- Registro de apps ---------- */

  function registrar(def) {
    var valido = def && /^[a-z0-9-]+$/.test(def.id || '') && def.titulo && def.icone && typeof def.montar === 'function';
    if (!valido) { console.warn('[SO] Registro de app incompleto', def); return false; }
    if (apps.some(function (a) { return a.id === def.id; })) { console.warn('[SO] O app "' + def.id + '" já está registrado'); return false; }
    var visivel = def.visivel || {};
    apps.push({
      id: def.id,
      titulo: String(def.titulo),
      icone: String(def.icone),
      largura: def.largura || 800,
      altura: def.altura || 560,
      larguraMin: Math.max(LARGURA_MINIMA, def.larguraMin || 0),
      alturaMin: Math.max(ALTURA_MINIMA, def.alturaMin || 0),
      unica: def.unica !== false,
      apelidos: (def.apelidos || []).slice(),
      ordem: typeof def.ordem === 'number' ? def.ordem : 100,
      visivel: { areaDeTrabalho: visivel.areaDeTrabalho !== false, menu: visivel.menu !== false },
      montar: def.montar, aoReceber: def.aoReceber, aoFechar: def.aoFechar
    });
    apps.sort(function (a, b) { return a.ordem - b.ordem; });
    if (iniciado) desenharApps();
    return true;
  }

  function listarApps() {
    return apps.map(function (a) {
      return { id: a.id, titulo: a.titulo, icone: a.icone, unica: a.unica, apelidos: a.apelidos.slice(), ordem: a.ordem, visivel: Object.assign({}, a.visivel) };
    });
  }

  function desenharApps() {
    iconesEl.replaceChildren.apply(iconesEl, apps.filter(function (a) { return a.visivel.areaDeTrabalho; }).map(function (a) {
      return el('button', { class: 'so-icone', type: 'button', dataset: { app: a.id }, on: { click: function () { abrir(a.id); } } }, [
        el('span', { class: 'so-icone__img', 'aria-hidden': 'true' }, [svg(a.icone)]),
        el('span', { class: 'so-icone__nome', text: a.titulo })
      ]);
    }));
    menuEl.replaceChildren.apply(menuEl, apps.filter(function (a) { return a.visivel.menu; }).map(function (a) {
      return el('button', {
        class: 'so-menu__item', type: 'button', role: 'menuitem', tabindex: '-1', dataset: { app: a.id },
        on: { click: function () { fecharMenu(false); abrir(a.id); } }
      }, [svg(a.icone), el('span', { text: a.titulo })]);
    }));
    var config = acharApp('configuracoes');
    bandejaConfigEl.hidden = !config;
    if (config) bandejaConfigEl.replaceChildren(svg(config.icone));
  }

  /* ---------- Menu de aplicativos ---------- */

  function itensDoMenu() { return Array.from(menuEl.children); }

  function abrirMenu(ultimo) {
    menuEl.hidden = false;
    inicioEl.setAttribute('aria-expanded', 'true');
    var itens = itensDoMenu();
    focarElemento(itens[ultimo ? itens.length - 1 : 0]);
  }

  function fecharMenu(devolverFoco) {
    if (menuEl.hidden) return;
    menuEl.hidden = true;
    inicioEl.setAttribute('aria-expanded', 'false');
    if (devolverFoco) focarElemento(inicioEl);
  }

  function teclaNoMenu(ev) {
    var itens = itensDoMenu();
    var atual = itens.indexOf(document.activeElement);
    var destino = null;
    if (ev.key === 'Escape') { ev.preventDefault(); fecharMenu(true); return; }
    if (ev.key === 'Tab') { fecharMenu(true); return; } // o Tab segue a partir do botão
    if (ev.key === 'ArrowDown') destino = (atual + 1) % itens.length;
    else if (ev.key === 'ArrowUp') destino = (atual - 1 + itens.length) % itens.length;
    else if (ev.key === 'Home') destino = 0;
    else if (ev.key === 'End') destino = itens.length - 1;
    else if (/^[a-z0-9]$/i.test(ev.key) && !ev.ctrlKey && !ev.altKey && !ev.metaKey) {
      var letra = Util.normalizar(ev.key);
      for (var i = 1; i <= itens.length && destino === null; i++) {
        var candidato = (atual + i) % itens.length;
        if (Util.normalizar(itens[candidato].textContent).indexOf(letra) === 0) destino = candidato;
      }
    }
    if (destino === null) return;
    ev.preventDefault();
    itens[destino].focus();
  }

  function ligarMenu() {
    inicioEl.replaceChildren(svg(ICONES.marca));
    inicioEl.addEventListener('click', function () { if (menuEl.hidden) abrirMenu(false); else fecharMenu(true); });
    inicioEl.addEventListener('keydown', function (ev) {
      if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return;
      ev.preventDefault();
      abrirMenu(ev.key === 'ArrowUp');
    });
    menuEl.addEventListener('keydown', teclaNoMenu);
    document.addEventListener('pointerdown', function (ev) {
      if (!menuEl.contains(ev.target) && !inicioEl.contains(ev.target)) fecharMenu(false);
    }, true);
    bandejaConfigEl.addEventListener('click', function () { abrir('configuracoes'); });
  }

  /* ---------- Relógio ---------- */

  var esperaDoRelogio = null;

  function atualizarRelogio() {
    var agora = new Date();
    var hora = String(agora.getHours()).padStart(2, '0') + ':' + String(agora.getMinutes()).padStart(2, '0');
    relogioEl.textContent = hora;
    relogioEl.dateTime = hora;
    relogioEl.title = agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    clearTimeout(esperaDoRelogio);
    esperaDoRelogio = setTimeout(atualizarRelogio, 60000 - (agora.getSeconds() * 1000 + agora.getMilliseconds()) + 20);
  }

  /* ---------- Tema e papel de parede ---------- */

  /* As duas escolhas têm o mesmo comportamento: atributo no <html>, chave gravada e evento. */
  function criarEscolha(nome, atributo, opcoes, padrao) {
    function existe(id) { return opcoes.some(function (o) { return o.id === id; }); }
    function atual() { return html.dataset[atributo]; }
    function aplicar(id) {
      if (atual() === id) return;
      html.dataset[atributo] = id;
      var dados = {};
      dados[nome] = id;
      emitir(nome + ':mudou', dados);
    }
    return {
      publica: {
        lista: function () { return opcoes.map(function (o) { return Object.assign({}, o); }); },
        atual: atual,
        definir: function (id) {
          if (!existe(id)) { console.warn('[SO] ' + nome + ' inexistente: ' + id); return false; }
          Util.armazenar.gravar(nome, id);
          aplicar(id);
          return true;
        }
      },
      // Endereço (não grava) > valor gravado > padrão
      carregar: function () {
        aplicar([params.get(nome), Util.armazenar.ler(nome, padrao), padrao].find(existe));
      }
    };
  }

  var tema = criarEscolha('tema', 'tema', TEMAS, 'seilaColor');
  var papel = criarEscolha('papel', 'papel', PAPEIS, 'grade');

  /* ---------- Avisos ---------- */

  function avisar(texto, tipo, duracao) {
    var tipoCerto = ['info', 'sucesso', 'aviso', 'erro'].indexOf(tipo) >= 0 ? tipo : 'info';
    var aviso = el('div', { class: 'so-aviso so-aviso--' + tipoCerto }, [svg(ICONES[tipoCerto]), el('span', { text: texto })]);
    avisosEl.appendChild(aviso);
    while (avisosEl.children.length > 4) avisosEl.firstElementChild.remove();
    setTimeout(function () {
      aviso.classList.add('is-saindo');
      setTimeout(function () { aviso.remove(); }, semAnimacao() ? 0 : DURACAO_SAIDA);
    }, duracao > 0 ? duracao : 4000);
  }

  /* ---------- Executor de ações ---------- */

  var OPERACOES = {
    fechar: { fn: fechar, feito: 'fechada' },
    minimizar: { fn: minimizar, feito: 'minimizada' },
    maximizar: { fn: maximizar, feito: 'maximizada' },
    restaurar: { fn: restaurar, feito: 'restaurada' }
  };

  function resposta(ok, detalhe) { return { ok: ok, detalhe: detalhe }; }

  function nomeDaOpcao(escolha, id) {
    return escolha.lista().find(function (o) { return o.id === id; }).nome;
  }

  function executarAbrir(acao) {
    var app = acharApp(acao.app);
    var jaAberta = app && app.unica && acharJanela(app.id);
    var janela = abrir(acao.app, acao.args, { silencioso: true });
    if (!janela) return resposta(false, 'O app "' + acao.app + '" não está disponível');
    var r = acharJanela(janela);
    if (r && r.falhou) return resposta(false, 'O app "' + app.titulo + '" abriu com erro');
    return resposta(true, jaAberta ? 'Janela trazida para a frente' : 'Janela aberta');
  }

  function executarEmTodas(acao, operacao) {
    if (acao.tipo !== 'fechar' && acao.tipo !== 'minimizar') return resposta(false, 'Só dá para fechar ou minimizar todas as janelas');
    var poupado = acharApp(acao.exceto);
    // Do fundo para a frente: o foco só troca de lugar uma vez, no fim.
    var alvos = janelas.filter(function (r) { return r.app !== poupado && !(acao.tipo === 'minimizar' && r.minimizada); });
    if (!alvos.length) return resposta(false, 'Não há outra janela aberta');
    alvos.forEach(function (r) { operacao.fn(r.publica); });
    return resposta(true, alvos.length === 1 ? '1 janela ' + operacao.feito : alvos.length + ' janelas ' + operacao.feito + 's');
  }

  function executarNaJanela(acao) {
    var operacao = OPERACOES[acao.tipo];
    if (acao.alvo === 'todas') return executarEmTodas(acao, operacao);
    var r = acharJanela(acao.alvo);
    if (!r) {
      var app = acharApp(acao.alvo);
      return resposta(false, (app ? app.titulo : String(acao.alvo || 'Esse app')) + ' não está aberto');
    }
    if (acao.tipo === 'restaurar' && ehCelular() && !r.minimizada) return resposta(false, 'Nesta tela as janelas ficam sempre maximizadas');
    operacao.fn(r.publica);
    return resposta(true, 'Janela ' + operacao.feito);
  }

  function executar(acao) {
    var tipo = acao && acao.tipo;
    if (tipo === 'abrir') return executarAbrir(acao);
    if (Object.prototype.hasOwnProperty.call(OPERACOES, String(tipo))) return executarNaJanela(acao);
    if (tipo === 'tema') {
      return tema.publica.definir(acao.id)
        ? resposta(true, 'Tema: ' + nomeDaOpcao(tema.publica, acao.id))
        : resposta(false, 'O tema "' + acao.id + '" não existe');
    }
    if (tipo === 'papel') {
      return papel.publica.definir(acao.id)
        ? resposta(true, 'Papel de parede: ' + nomeDaOpcao(papel.publica, acao.id))
        : resposta(false, 'O papel de parede "' + acao.id + '" não existe');
    }
    return resposta(false, 'Ação desconhecida: ' + tipo);
  }

  /* ---------- Arranque ---------- */

  function iniciar() {
    if (iniciado) return;
    iniciado = true;
    aplicarMovimento();
    movimentoReduzido.addEventListener('change', aplicarMovimento);
    tema.carregar();
    papel.carregar();
    ligarMenu();
    desenharApps();
    atualizarRelogio();
    // Com a aba escondida o navegador atrasa os timers: acerta a hora na volta.
    document.addEventListener('visibilitychange', function () { if (!document.hidden) atualizarRelogio(); });
    new ResizeObserver(atualizar).observe(desktopEl);
    barraAppsEl.addEventListener('scroll', marcarSobraDaBarra, { passive: true });
    telaLarga.addEventListener('change', atualizar);
  }

  window.SO = {
    registrar: registrar,
    abrir: abrir, fechar: fechar, minimizar: minimizar, maximizar: maximizar, restaurar: restaurar, focar: focar,
    janela: function (alvo) { var r = acharJanela(alvo); return r ? r.publica : null; },
    janelas: function () { return janelas.map(retrato); },
    apps: listarApps,
    temApp: function (id) { return Boolean(acharApp(id)); },
    em: em, emitir: emitir,
    tema: tema.publica, papel: papel.publica,
    avisar: avisar,
    executar: executar,
    contexto: function () {
      return {
        janelas: janelas.map(retrato),
        tema: tema.publica.atual(),
        temas: tema.publica.lista(),
        papel: papel.publica.atual(),
        apps: apps.map(function (a) { return a.id; })
      };
    },
    ehCelular: ehCelular,
    semAnimacao: semAnimacao,
    ocupar: ocupar,
    diagnostico: function () { return { erros: erros.map(function (e) { return Object.assign({}, e); }), prontoEm: prontoEm }; },
    iniciar: iniciar
  };
})();
