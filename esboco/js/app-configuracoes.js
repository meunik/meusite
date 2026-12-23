/* app-configuracoes.js: app "configuracoes", tema e papel de parede (T-001) */
(function () {
  'use strict';
  if (!window.SO || !window.Util) return;
  var el = Util.el;

  var ICONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round">' +
    '<path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.75"/><circle cx="9" cy="17" r="2.75"/></svg>';

  function miniatura(tipo, id) {
    var previa = el('span', { class: 'cf-previa', 'aria-hidden': 'true' });
    previa.dataset[tipo] = id;
    previa.appendChild(el('span', { class: 'cf-previa__papel so-papel' }));
    if (tipo === 'tema') {
      previa.appendChild(el('span', { class: 'cf-previa__janela' }, [
        el('span', { class: 'cf-previa__titulo' }),
        el('span', { class: 'cf-previa__linha cf-previa__linha--destaque' }),
        el('span', { class: 'cf-previa__linha' }),
        el('span', { class: 'cf-previa__linha cf-previa__linha--curta' })
      ]));
      previa.appendChild(el('span', { class: 'cf-previa__barra' }));
    }
    return previa;
  }

  /* fonte é SO.tema ou SO.papel: os dois têm lista(), atual() e definir(). */
  function secao(tipo, titulo, fonte) {
    var idTitulo = 'cf-titulo-' + tipo;
    var botoes = fonte.lista().map(function (item) {
      return el('button', {
        class: 'cf-opcao', type: 'button', dataset: { id: item.id },
        on: { click: function () { fonte.definir(item.id); } }
      }, [
        miniatura(tipo, item.id),
        el('span', { class: 'cf-opcao__rodape' }, [
          el('span', { class: 'cf-opcao__nome', text: item.nome }),
          item.tipo ? el('span', { class: 'cf-opcao__tipo', text: item.tipo }) : null,
          el('span', { class: 'cf-opcao__uso', text: 'Em uso' })
        ])
      ]);
    });
    var raiz = el('section', { class: 'cf-secao', 'aria-labelledby': idTitulo }, [
      el('h3', { class: 'cf-secao__titulo', id: idTitulo, text: titulo }),
      el('div', { class: 'cf-opcoes cf-opcoes--' + tipo }, botoes)
    ]);

    function atualizar() {
      botoes.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.id === fonte.atual())); });
    }
    atualizar();
    return {
      raiz: raiz,
      atualizar: atualizar,
      botaoAtual: function () { return botoes.find(function (b) { return b.dataset.id === fonte.atual(); }) || botoes[0]; }
    };
  }

  /* aba vem do endereço ou do chat: só vale nome próprio da lista, nunca herdado (__proto__, constructor). */
  function secaoDe(janela, aba) {
    return Object.hasOwn(janela.dados.secoes, aba) ? janela.dados.secoes[aba] : null;
  }

  function irPara(aba, janela) {
    var alvo = secaoDe(janela, aba);
    if (!alvo) return;
    alvo.raiz.scrollIntoView({ block: 'start' });
    alvo.botaoAtual().focus({ preventScroll: true });
  }

  function montar(conteudoEl, args, janela) {
    var tema = secao('tema', 'Tema', SO.tema);
    var papel = secao('papel', 'Papel de parede', SO.papel);
    janela.dados.secoes = { tema: tema, papel: papel };
    janela.dados.cancelar = [SO.em('tema:mudou', tema.atualizar), SO.em('papel:mudou', papel.atualizar)];

    conteudoEl.appendChild(el('div', { class: 'cf-raiz u-rolagem' }, [
      tema.raiz,
      papel.raiz,
      el('p', { class: 'cf-nota', text: 'As escolhas ficam guardadas neste navegador.' })
    ]));

    var alvo = secaoDe(janela, args.aba) || tema;
    alvo.botaoAtual().setAttribute('data-foco-inicial', '');
    if (alvo === papel) papel.raiz.scrollIntoView({ block: 'start' });
  }

  SO.registrar({
    id: 'configuracoes',
    titulo: 'Configurações',
    icone: ICONE,
    largura: 560, altura: 460,
    larguraMin: 380, alturaMin: 320,
    unica: true,
    apelidos: ['config'],
    ordem: 90,
    montar: montar,
    aoReceber: function (args, janela) { irPara(args.aba, janela); },
    aoFechar: function (janela) {
      (janela.dados.cancelar || []).forEach(function (cancelar) { cancelar(); });
    }
  });
})();
