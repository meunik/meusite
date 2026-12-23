/* app-curriculo.js: app "curriculo", o currículo para ler na tela (T-005) */
(function () {
  'use strict';
  if (!window.SO || !window.Util) return;
  var DADOS = window.DADOS || null;
  var el = Util.el;

  var ICONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M6 3h9l4 4v14H6z"/><circle cx="10.5" cy="9.5" r="1.75"/><path d="M8.5 14.5h7M8.5 17.5h5"/></svg>';

  /* ---------- Nome das tecnologias ----------
     Experiência e projetos só trazem o nome do ícone. O nome escrito vem da habilidade com o mesmo ícone;
     sem ela, do próprio ícone (mesma regra do cérebro). GRAFIAS só acerta maiúsculas. */
  var GRAFIAS = { vscode: 'VS Code', css3: 'CSS3', json: 'JSON' };

  function nomeDaTecnologia(icone, habilidades) {
    var nome = '';
    habilidades.forEach(function (cat) {
      cat.itens.forEach(function (item) { if (item.icone === icone) nome = item.nome; });
    });
    if (nome) return nome;
    var chave = icone.split(':').pop().replace(/^file-type-(light-)?/, '').replace(/-(icon|plain|original)$/, '');
    return GRAFIAS[chave] || chave.split('-').map(function (p) { return p.charAt(0).toUpperCase() + p.slice(1); }).join(' ');
  }

  /* ---------- Pedaços ---------- */

  /* Marcas quase pretas, que somem no tema escuro: ganham um contorno na cor do texto. */
  var ICONES_ESCUROS = ['devicon:apple', 'devicon:mysql'];

  function tecnologia(icone, nome, tamanho) {
    var escuro = ICONES_ESCUROS.indexOf(icone) >= 0;
    return el('li', { class: 'cv-tec' + (escuro ? ' cv-tec--contorno' : '') }, [Util.icone(icone, { tamanho: tamanho }), nome]);
  }

  function tecnologias(icones, habilidades) {
    if (!icones || !icones.length) return null;
    return el('ul', { class: 'cv-tecs', 'aria-label': 'Tecnologias' }, icones.map(function (icone) {
      return tecnologia(icone, nomeDaTecnologia(icone, habilidades), 16);
    }));
  }

  function foto(pessoa) {
    var iniciais = pessoa.nome.split(' ').map(function (p) { return p.charAt(0); }).join('').slice(0, 2);
    var caixa = el('div', { class: 'cv-foto' });
    function semFoto() { caixa.replaceChildren(el('span', { class: 'cv-foto__iniciais', 'aria-hidden': 'true', text: iniciais })); }
    var endereco = Util.enderecoSeguro(pessoa.foto, ['https:', 'http:']);
    if (!endereco) {
      semFoto();
      return caixa;
    }
    var img = el('img', {
      alt: 'Foto de ' + pessoa.nome, width: 104, height: 104, referrerpolicy: 'no-referrer',
      on: { error: semFoto }
    });
    img.src = endereco;
    caixa.appendChild(img);
    return caixa;
  }

  function links(lista) {
    return el('ul', { class: 'cv-links', 'aria-label': 'Contato e links' }, lista.map(function (link) {
      // O título "meunikmp" sozinho não diz de qual site é: nesse caso o ícone leva o nome.
      var repete = Util.normalizar(link.titulo) === link.tipo || /^(cidade|email)$/.test(link.tipo);
      return el('li', { class: 'cv-links__item' }, [
        Util.icone(link.icone, { tamanho: 16, rotulo: repete ? '' : link.tipo }),
        link.url ? Util.linkExterno(link.url, link.titulo) : el('span', { text: link.titulo })
      ]);
    }));
  }

  function secao(id, conteudo) {
    var def = DADOS.secoesCurriculo.find(function (s) { return s.id === id; });
    return el('section', { class: 'cv-secao cv-secao--' + id, dataset: { secao: id }, 'aria-labelledby': 'cv-titulo-' + id }, [
      el('h3', { class: 'cv-secao__titulo', id: 'cv-titulo-' + id, text: def ? def.nome : id }),
      conteudo
    ]);
  }

  function cabecalho(cv) {
    var pessoa = cv.informacoesPessoais;
    return el('header', { class: 'cv-cabecalho' }, [
      cv.configuracoes.mostrarFoto && pessoa.foto ? foto(pessoa) : null,
      el('div', { class: 'cv-cabecalho__texto' }, [
        el('h3', { class: 'cv-nome', text: pessoa.nome + ' ' + pessoa.sobreNome }),
        el('p', { class: 'cv-cargo', text: pessoa.cargo }),
        links(cv.links)
      ])
    ]);
  }

  function habilidades(cv) {
    return cv.habilidades.map(function (cat) {
      return el('div', { class: 'cv-categoria' }, [
        el('h4', { class: 'cv-categoria__nome', text: cat.categoria }),
        el('ul', { class: 'cv-tecs cv-tecs--habilidades' }, cat.itens.map(function (item) {
          return tecnologia(item.icone, item.nome, 18);
        }))
      ]);
    });
  }

  function experiencias(cv) {
    return el('ol', { class: 'cv-experiencias' }, cv.experiencia.map(function (exp) {
      return el('li', { class: 'cv-experiencia' }, [
        el('p', { class: 'cv-periodo', text: exp.periodo }),
        el('div', { class: 'cv-experiencia__corpo' }, [
          el('h4', { class: 'cv-item__titulo', text: exp.cargo }),
          el('p', { class: 'cv-item__local', text: exp.empresa }),
          exp.descricao ? el('p', { class: 'cv-texto', html: Util.mdInline(exp.descricao) }) : null,
          exp.realizacoes.length ? el('ul', { class: 'cv-realizacoes' }, exp.realizacoes.map(function (r) {
            return el('li', { html: Util.mdInline(r) });
          })) : null,
          tecnologias(exp.stacks, cv.habilidades)
        ])
      ]);
    }));
  }

  function formacoes(cv) {
    return el('ul', { class: 'cv-lista' }, cv.formacao.map(function (f) {
      var situacao = f.status && f.status !== f.periodo ? f.periodo + ' · ' + f.status : f.periodo;
      return el('li', null, [
        el('h4', { class: 'cv-item__titulo', text: f.curso }),
        el('p', { class: 'cv-item__local', text: f.instituicao }),
        el('p', { class: 'cv-periodo', text: situacao })
      ]);
    }));
  }

  function projetos(cv) {
    return el('ul', { class: 'cv-lista cv-lista--projetos' }, cv.projetos.map(function (p) {
      return el('li', null, [
        el('h4', { class: 'cv-item__titulo' }, [p.url ? Util.linkExterno(p.url, p.nome) : p.nome]),
        el('p', { class: 'cv-texto', html: Util.mdInline(p.descricao) }),
        tecnologias(p.tecnologias, cv.habilidades)
      ]);
    }));
  }

  function idiomas(cv) {
    return el('ul', { class: 'cv-idiomas' }, cv.idiomas.map(function (i) {
      return el('li', null, [el('strong', { text: i.idioma }), ' ', el('span', { class: 'cv-idiomas__nivel', text: i.nivel })]);
    }));
  }

  /* ---------- App ---------- */

  function irPara(id, rolagem) {
    var alvo = Array.from(rolagem.querySelectorAll('[data-secao]')).find(function (s) { return s.dataset.secao === id; });
    if (!alvo) return;
    // Conta própria em vez de scrollIntoView, que também rolaria o desktop por trás.
    rolagem.scrollTop += alvo.getBoundingClientRect().top - rolagem.getBoundingClientRect().top - 16;
  }

  function montar(conteudoEl, args, janela) {
    if (!DADOS) {
      conteudoEl.appendChild(el('div', { class: 'u-vazio' }, [el('p', { text: 'Os dados do currículo não carregaram. Recarregue a página para tentar de novo.' })]));
      return;
    }
    var cv = DADOS.curriculo;
    var atualizacao = cv.configuracoes.atualizacao;

    var rolagem = el('div', { class: 'cv-rolagem u-rolagem', tabindex: '0', role: 'region', 'aria-label': 'Currículo', 'data-foco-inicial': '' }, [
      el('div', { class: 'cv-pagina' }, [
        cabecalho(cv),
        el('div', { class: 'cv-colunas' }, [
          el('div', { class: 'cv-principal' }, [
            secao('resumo', el('p', { class: 'cv-resumo', html: Util.mdInline(cv.informacoesPessoais.resumo) })),
            secao('experiencia', experiencias(cv)),
            secao('projetos', projetos(cv))
          ]),
          el('div', { class: 'cv-lateral' }, [
            secao('habilidades', habilidades(cv)),
            secao('formacao', formacoes(cv)),
            secao('idiomas', idiomas(cv))
          ])
        ])
      ])
    ]);

    conteudoEl.appendChild(el('div', { class: 'cv-raiz' }, [
      el('div', { class: 'cv-topo' }, [
        el('p', { class: 'cv-topo__data', text: atualizacao ? 'Atualizado em ' + atualizacao : '' }),
        SO.temApp('impressao') ? el('button', {
          class: 'u-botao u-botao--primario', type: 'button', text: 'Imprimir',
          on: { click: function () { SO.abrir('impressao'); } }
        }) : null
      ]),
      rolagem
    ]));
    janela.dados.rolagem = rolagem;
    if (args.secao) irPara(args.secao, rolagem);
  }

  SO.registrar({
    id: 'curriculo',
    titulo: 'Currículo',
    icone: ICONE,
    largura: 880, altura: 680,
    larguraMin: 420, alturaMin: 360,
    unica: true,
    apelidos: ['c'],
    ordem: 30,
    montar: montar,
    aoReceber: function (args, janela) {
      if (args.secao && janela.dados.rolagem) irPara(args.secao, janela.dados.rolagem);
    }
  });
})();
