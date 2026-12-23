/* app-setup.js: app "setup", as peças do computador (T-006)
   Mostra DADOS.setup como está: sem soma, sem nota e sem corrigir valor. */
(function () {
  'use strict';
  if (!window.SO || !window.Util) return;
  var el = Util.el;
  var setup = (window.DADOS && window.DADOS.setup) || null;

  var ICONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="2.5" y="4" width="12" height="9" rx="1.5"/><path d="M8.5 13v3.5M5.5 16.5h6"/>' +
    '<rect x="17" y="4" width="4.5" height="16" rx="1.2"/><path d="M19.25 7.5v.1M2.5 20h12"/></svg>';

  /* O campo "cor" das peças usa os nomes do site atual; aqui vira token, para seguir o tema. */
  var CORES = { blue: '--info', yellow: '--aviso', green: '--sucesso', red: '--erro' };

  function grupo(item, titulo, filhos) {
    var idTitulo = 'st-titulo-' + item;
    return el('section', { class: 'st-grupo', 'aria-labelledby': idTitulo, dataset: { item: item } }, [
      el('h3', { class: 'st-grupo__titulo', id: idTitulo, text: titulo }),
      filhos
    ]);
  }

  /* pares: [[rótulo, valor]]; o que não está nos dados não aparece. */
  function ficha(pares) {
    return el('dl', { class: 'st-ficha' }, pares.filter(function (p) { return p[1]; }).map(function (p) {
      return el('div', { class: 'st-ficha__par' }, [el('dt', { text: p[0] }), el('dd', { text: p[1] })]);
    }));
  }

  function peca(item, titulo, dados, nome, detalhe) {
    if (!dados) return null;
    var secao = grupo(item, titulo, [
      el('p', { class: 'st-nome', text: nome }),
      detalhe
    ]);
    secao.classList.add('st-peca');
    secao.insertBefore(Util.icone(dados.icone, { tamanho: 28, cor: CORES[dados.cor] || '--icone-normal' }), secao.firstChild);
    return secao;
  }

  /* Contorno da tela na proporção da resolução e na escala da diagonal, para comparar os monitores.
     É só desenho: se os textos não tiverem os números, o monitor fica sem ele. */
  function medidas(monitor) {
    var pixels = /(\d+)x(\d+)/.exec(monitor.resolucao || '');
    var diagonal = parseFloat(monitor.tamanho);
    if (!pixels || !diagonal) return null;
    var l = Number(pixels[1]);
    var a = Number(pixels[2]);
    return { largura: diagonal * l / Math.sqrt(l * l + a * a), proporcao: l + ' / ' + a };
  }

  function monitores(lista) {
    var telas = lista.map(medidas);
    var maior = Math.max.apply(null, telas.map(function (t) { return t ? t.largura : 0; }));
    return grupo('monitores', 'Monitores', el('ul', { class: 'st-monitores' }, lista.map(function (m, i) {
      var tela = null;
      if (telas[i]) {
        tela = el('span', { class: 'st-tela' });
        tela.style.width = (100 * telas[i].largura / maior) + '%';
        tela.style.aspectRatio = telas[i].proporcao;
      }
      return el('li', { class: 'st-monitor' }, [
        tela && el('div', { class: 'st-monitor__desenho', 'aria-hidden': 'true' }, tela),
        el('p', { class: 'st-nome' }, [Util.icone(m.icone, { tamanho: 18 }), el('span', { text: m.nome })]),
        ficha([['Tamanho', m.tamanho], ['Tipo', m.tipo], ['Taxa', m.taxa], ['Resolução', m.resolucao]])
      ]);
    })));
  }

  function armazenamento(lista) {
    return grupo('armazenamento', 'Armazenamento', el('ul', { class: 'st-discos' }, lista.map(function (d) {
      return el('li', { class: 'st-disco' }, [
        Util.icone(d.icone, { tamanho: 20 }),
        el('span', { class: 'st-disco__capacidade', text: d.capacidade }),
        el('span', { class: 'st-disco__tipo', text: d.tipo }),
        el('span', { class: 'st-disco__modelo', text: d.modelo })
      ]);
    })));
  }

  function itens(item, titulo, lista) {
    return grupo(item, titulo, el('ul', { class: 'st-itens' }, lista.map(function (x) {
      // A categoria (teclado, mouse, audio...) tem o mesmo nome dos itens de consultar_setup.
      return el('li', { class: 'st-item', dataset: x.categoria ? { item: x.categoria } : {} }, [
        Util.icone(x.icone, { tamanho: 24 }),
        el('div', { class: 'st-item__texto' }, [
          el('p', { class: 'st-nome', text: x.nome }),
          x.tipo ? el('p', { class: 'st-detalhe', text: x.tipo }) : null,
          x.cor ? ficha([['Cor', x.cor]]) : null,
          x.detalhes ? el('p', { class: 'st-detalhe', text: x.detalhes }) : null
        ])
      ]);
    })));
  }

  function destacar(args, janela) {
    var raiz = janela.dados.raiz;
    if (!raiz) return;
    var pedidos = String(args.destaque || '').split(',').map(function (p) { return p.trim(); });
    var primeiro = null;
    raiz.querySelectorAll('[data-item]').forEach(function (no) {
      var achou = pedidos.indexOf(no.dataset.item) >= 0;
      no.classList.toggle('is-destaque', achou);
      if (achou && !primeiro) primeiro = no;
    });
    if (primeiro) raiz.scrollTop += primeiro.getBoundingClientRect().top - raiz.getBoundingClientRect().top - 16;
    else if (pedidos.indexOf('tudo') >= 0) raiz.scrollTop = 0;
  }

  function montar(conteudoEl, args, janela) {
    if (!setup) {
      conteudoEl.appendChild(el('div', { class: 'u-vazio' }, el('p', { text: 'Os dados do setup não foram carregados.' })));
      return;
    }
    var placa = setup.placaMae || {};
    var memoria = setup.memoriaRam || {};
    var video = setup.video || {};
    var gpu = video.gpu || {};

    var raiz = el('div', { class: 'st-raiz u-rolagem', tabindex: '0', role: 'region', 'aria-label': 'Peças do setup' },
      el('div', { class: 'st-folha' }, [
        el('div', { class: 'st-pecas' }, [
          peca('cpu', 'Processador', setup.cpu, (setup.cpu || {}).nome),
          peca('placa_mae', 'Placa-mãe', setup.placaMae, placa.nome, ficha([['Soquete', placa.socket]])),
          peca('memoria', 'Memória RAM', setup.memoriaRam, memoria.quantidade, el('p', { class: 'st-detalhe', text: memoria.detalhes })),
          peca('gpu', 'Placa de vídeo', video.gpu, gpu.nome, ficha([['Fabricante', gpu.fabricante]]))
        ]),
        video.monitores && monitores(video.monitores),
        setup.armazenamento && armazenamento(setup.armazenamento),
        setup.perifericos && itens('perifericos', 'Periféricos', setup.perifericos),
        setup.outrosDispositivos && itens('outros', 'Outros dispositivos', setup.outrosDispositivos)
      ]));
    conteudoEl.appendChild(raiz);
    janela.dados.raiz = raiz;
    destacar(args, janela);
  }

  SO.registrar({
    id: 'setup',
    titulo: 'Meu Setup',
    icone: ICONE,
    largura: 920, altura: 640,
    larguraMin: 420, alturaMin: 360,
    unica: true,
    ordem: 50,
    montar: montar,
    aoReceber: destacar
  });
})();
