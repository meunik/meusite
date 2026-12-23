/* app-navegador.js: apps "fotos", "aplicacoes" e um app por item de DADOS.aplicacoes (T-006)
   As páginas abrem numa "janela de navegador": endereço, recarregar, link para outra aba e o iframe. */
(function () {
  'use strict';
  if (!window.SO || !window.Util || !window.DADOS) return;
  var el = Util.el;
  var DADOS = window.DADOS;

  var ESPERA_MAXIMA = 12000; // sem o load até aqui, a janela avisa da demora

  /* Sites que sabidamente recusam o iframe, com a frase que a janela mostra.
     Conferido com curl -I em 2026-12-22: fotos.marcospaulo.dev manda "frame-ancestors 'self'" e "X-Frame-Options: SAMEORIGIN".
     Se o servidor passar a permitir, basta apagar a linha. */
  var SITES_QUE_RECUSAM = {
    'fotos.marcospaulo.dev': 'O site de fotos não permite ser aberto dentro de outra página.'
  };

  var TRACO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var ICONES = {
    fotos: TRACO + '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.6"/><path d="m3.5 17 5-4 3.5 2.6 4-4.1 4.5 4.5"/></svg>',
    aplicacoes: TRACO + '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><path d="M17 13.5v7M13.5 17h7"/></svg>',
    aplicacao: TRACO + '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M3 9h18M6 6.8v.1M8.5 6.8v.1"/></svg>',
    recarregar: TRACO + '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9"/><path d="M19.5 4.5V9H15"/></svg>',
    seta: TRACO + '<path d="m9 5.5 6.5 6.5L9 18.5"/></svg>'
  };

  /* Ícone próprio da aplicação na barra, no menu e no título: o PNG dela sobre fundo claro, como em .nv-imagem.
     O nome do arquivo vem dos dados e entra em texto de SVG: encodeURIComponent não deixa passar aspas nem < >. */
  function iconeDaAplicacao(arquivo) {
    if (!arquivo) return ICONES.aplicacao;
    return '<svg class="nv-icone" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="4"/>' +
      '<image href="img/aplicacoes/' + encodeURIComponent(arquivo) + '" x="2" y="2" width="20" height="20"/></svg>';
  }

  /* Quem desenha esses ícones é o SO. Se o PNG falhar, o desenho genérico entra no lugar (error não borbulha: captura). */
  document.addEventListener('error', function (ev) {
    var svg = ev.target instanceof SVGImageElement ? ev.target.closest('.nv-icone') : null;
    if (svg) svg.replaceWith(desenho('aplicacao'));
  }, true);

  var APELIDOS = { fileshare: ['fs'], yd: ['youtube'], qr: ['qrcode'] };

  function desenho(nome) {
    var molde = document.createElement('template');
    molde.innerHTML = ICONES[nome]; // texto fixo deste arquivo, nunca dos dados
    return molde.content.firstChild;
  }

  /* Imagem da aplicação; sem o arquivo, o desenho genérico. */
  function imagemDaAplicacao(arquivo) {
    var caixa = el('span', { class: 'nv-imagem', 'aria-hidden': 'true' });
    function trocar() {
      caixa.classList.add('nv-imagem--generica');
      caixa.replaceChildren(desenho('aplicacao'));
    }
    if (!arquivo) { trocar(); return caixa; }
    var img = el('img', { alt: '', on: { error: trocar } });
    img.src = 'img/aplicacoes/' + encodeURIComponent(arquivo);
    caixa.appendChild(img);
    return caixa;
  }

  /* pagina: { nome, url, imagem() }
     O navegador não conta à página se o site recusou o iframe (o load dispara igual). O que dá para saber:
     o site está em SITES_QUE_RECUSAM, o load não veio no prazo, ou o endereço não responde a um pedido simples.
     Fora disso, o rodapé fala no condicional e o link para outra aba fica sempre à vista. */
  function montarNavegador(conteudoEl, janela, pagina) {
    var site = new URL(pagina.url).hostname;
    var recusa = Object.hasOwn(SITES_QUE_RECUSAM, site) ? SITES_QUE_RECUSAM[site] : null;
    var espera = null;
    var tentativa = 0;      // descarta a resposta de uma tentativa anterior
    var aguardando = false; // só o load de uma tentativa em curso interessa

    var quadro = el('iframe', {
      class: 'nv-quadro', title: pagina.nome, referrerpolicy: 'no-referrer',
      sandbox: 'allow-scripts allow-same-origin allow-forms allow-popups allow-downloads allow-modals',
      on: { load: aoCarregar }
    });
    var cobertura = el('div', { class: 'nv-carregando' }, [
      el('span', { class: 'nv-carregando__giro', 'aria-hidden': 'true' }),
      el('p', { text: 'Carregando ' + pagina.nome + '…' })
    ]);
    var avisoTitulo = el('p', { class: 'nv-aviso__titulo' });
    var avisoTexto = el('p', { class: 'nv-aviso__texto' });
    var abrirNoAviso = Util.linkExterno(pagina.url, 'Abrir ' + pagina.nome + ' em outra aba');
    abrirNoAviso.className = 'u-botao u-botao--primario nv-aviso__abrir';
    var mostrarMesmoAssim = el('button', { class: 'u-botao u-botao--fantasma', type: 'button', text: 'Mostrar a página', on: { click: function () { mostrar('carregada'); recarregar.focus(); } } });
    var aviso = el('div', { class: 'nv-aviso u-rolagem' }, el('div', { class: 'nv-aviso__miolo' }, [
      pagina.imagem(),
      el('div', { role: 'status' }, [avisoTitulo, avisoTexto]),
      abrirNoAviso,
      el('div', { class: 'nv-aviso__acoes' }, [
        el('button', { class: 'u-botao u-botao--fantasma', type: 'button', text: 'Tentar de novo', on: { click: function () { recarregar.focus(); tentarDeNovo(); } } }),
        mostrarMesmoAssim
      ])
    ]));
    var rodape = el('p', { class: 'nv-rodape', role: 'status' });
    var recarregar = el('button', { class: 'u-botao u-botao--fantasma nv-recarregar', type: 'button', 'aria-label': 'Recarregar', title: 'Recarregar', on: { click: tentarDeNovo } }, desenho('recarregar'));

    var RODAPES = {
      carregando: 'Carregando ' + pagina.nome + '…',
      carregada: 'Se a página não aparecer aqui, o site pode estar fora do ar ou não permitir ser aberto dentro desta janela. Nesse caso, abra em outra aba.'
    };
    var AVISOS = {
      recusa: [recusa, 'Em outra aba ele abre por inteiro.'],
      demorando: [pagina.nome + ' está demorando para responder.', 'A página ainda pode aparecer aqui. Se preferir, abra em outra aba.'],
      duvida: [pagina.nome + ' pode não ter carregado.', 'O navegador não informa se a página abriu dentro desta janela. Se preferir, abra em outra aba.']
    };

    function mostrar(estado) {
      var textos = AVISOS[estado];
      cobertura.hidden = estado !== 'carregando';
      aviso.hidden = !textos;
      quadro.classList.toggle('is-coberto', !!textos);
      rodape.hidden = !!textos;
      rodape.textContent = RODAPES[estado] || '';
      avisoTitulo.textContent = textos ? textos[0] : '';
      avisoTexto.textContent = textos ? textos[1] : '';
      mostrarMesmoAssim.hidden = estado !== 'duvida';
    }

    function carregar() {
      tentativa++;
      aguardando = true;
      clearTimeout(espera);
      espera = setTimeout(function () { mostrar('demorando'); }, ESPERA_MAXIMA);
      mostrar('carregando');
      quadro.src = pagina.url;
    }

    function tentarDeNovo() {
      recusa = null; // quem insiste vê o resultado da tentativa, não a lista
      carregar();
    }

    function aoCarregar() {
      if (!aguardando) return;
      aguardando = false;
      clearTimeout(espera);
      if (recusa) return; // o aviso da recusa conhecida já está na tela
      mostrar('carregada');
      var esta = tentativa;
      // Falha aqui é sinal de site fora do ar ou bloqueado, não certeza: por isso vira "pode não ter carregado".
      fetch(pagina.url, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(function () {
        if (esta === tentativa) mostrar('duvida');
      });
    }

    var abrirFora = Util.linkExterno(pagina.url, 'Abrir em outra aba');
    abrirFora.className = 'u-botao nv-abrir';

    carregar();
    if (recusa) {
      clearTimeout(espera);
      mostrar('recusa');
      abrirNoAviso.setAttribute('data-foco-inicial', '');
    }
    conteudoEl.appendChild(el('div', { class: 'nv-raiz' }, [
      el('div', { class: 'nv-barra' }, [
        recarregar,
        el('p', { class: 'nv-endereco' }, [
          pagina.imagem(),
          el('span', { class: 'u-so-leitores', text: 'Endereço: ' }),
          el('span', { class: 'nv-endereco__texto', text: pagina.url, title: pagina.url })
        ]),
        abrirFora
      ]),
      el('div', { class: 'nv-pagina' }, [quadro, cobertura, aviso]),
      rodape
    ]));

    janela.dados.parar = function () {
      clearTimeout(espera);
      aguardando = false;
      tentativa++;
      quadro.src = ''; // para o som e a rede da página durante a animação de saída
    };
  }

  /* Endereço que não é https: não entra em iframe. O texto aparece, com link só se o esquema permitir. */
  function montarSemPagina(conteudoEl, pagina) {
    conteudoEl.appendChild(el('div', { class: 'u-vazio' }, [
      el('p', { text: 'O endereço de ' + pagina.nome + ' não pode ser aberto dentro desta janela.' }),
      el('p', null, Util.linkExterno(pagina.url))
    ]));
  }

  function registrarNavegador(app, pagina) {
    SO.registrar(Object.assign({
      largura: 1000, altura: 680,
      larguraMin: 420, alturaMin: 360,
      unica: true,
      montar: function (conteudoEl, args, janela) {
        if (Util.enderecoSeguro(pagina.url, ['https:'])) montarNavegador(conteudoEl, janela, pagina);
        else montarSemPagina(conteudoEl, pagina);
      },
      aoFechar: function (janela) { if (janela.dados.parar) janela.dados.parar(); }
    }, app));
  }

  if (DADOS.fotos) {
    registrarNavegador({ id: 'fotos', titulo: 'Fotos', icone: ICONES.fotos, apelidos: ['ft', 'foto'], ordem: 60 }, {
      nome: DADOS.fotos.titulo,
      url: DADOS.fotos.url,
      imagem: function () { return el('span', { class: 'nv-imagem nv-imagem--generica', 'aria-hidden': 'true' }, desenho('fotos')); }
    });
  }

  var aplicacoes = (DADOS.aplicacoes || []).slice() // cópia: DADOS é congelado
    .sort(function (a, b) { return a.posicao - b.posicao; })
    .map(function (a) { return { id: a.hostname.split('.')[0], nome: a.nome, url: a.url, icone: a.icone }; });

  aplicacoes.forEach(function (a, i) {
    registrarNavegador({
      id: a.id, titulo: a.nome, icone: iconeDaAplicacao(a.icone),
      apelidos: Object.hasOwn(APELIDOS, a.id) ? APELIDOS[a.id] : [], ordem: 71 + i,
      visivel: { areaDeTrabalho: false, menu: true }
    }, { nome: a.nome, url: a.url, imagem: function () { return imagemDaAplicacao(a.icone); } });
  });

  function montarLancador(conteudoEl) {
    if (!aplicacoes.length) {
      conteudoEl.appendChild(el('div', { class: 'u-vazio' }, el('p', { text: 'Nenhuma aplicação nos dados.' })));
      return;
    }
    conteudoEl.appendChild(el('div', { class: 'nv-lancador u-rolagem' }, el('ul', { class: 'nv-lista' }, aplicacoes.map(function (a) {
      return el('li', {}, el('button', { class: 'nv-cartao', type: 'button', on: { click: function () { SO.abrir(a.id); } } }, [
        imagemDaAplicacao(a.icone),
        el('span', { class: 'nv-cartao__texto' }, [
          el('span', { class: 'nv-cartao__nome', text: a.nome }),
          el('span', { class: 'nv-cartao__endereco', text: a.url })
        ]),
        desenho('seta')
      ]));
    }))));
  }

  SO.registrar({
    id: 'aplicacoes',
    titulo: 'Aplicações',
    icone: ICONES.aplicacoes,
    largura: 620, altura: 420,
    larguraMin: 360, alturaMin: 300,
    unica: true,
    ordem: 70,
    montar: montarLancador
  });
})();
