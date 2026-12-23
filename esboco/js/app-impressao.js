/* app-impressao.js: app "impressao" (escolher modelo e seções) e window.Impressao (a folha A4) (T-005) */
(function () {
  'use strict';
  if (!window.SO || !window.Util) return;
  var DADOS = window.DADOS || null;
  var CV = DADOS && DADOS.curriculo;
  var el = Util.el;

  var ICONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M7 8V3h10v5M7 17H4V8h16v9h-3"/><path d="M7 14h10v7H7z"/><path d="M17 11h.01"/></svg>';

  /* ==================== A folha ====================
     Porte dos layouts de apps/web/src/components/curriculo/impressao. Os originais mostram o campo "readme",
     que não existe nos dados; no lugar dele entra o resumo. Todo modelo mostra todas as seções. */

  /* Mesma regra de app-curriculo.js e do cérebro: nome da habilidade com o mesmo ícone ou o do próprio ícone. */
  var GRAFIAS = { vscode: 'VS Code', css3: 'CSS3', json: 'JSON' };

  function nomeDaTecnologia(icone) {
    var nome = '';
    CV.habilidades.forEach(function (cat) {
      cat.itens.forEach(function (item) { if (item.icone === icone) nome = item.nome; });
    });
    if (nome) return nome;
    var chave = icone.split(':').pop().replace(/^file-type-(light-)?/, '').replace(/-(icon|plain|original)$/, '');
    return GRAFIAS[chave] || chave.split('-').map(function (p) { return p.charAt(0).toUpperCase() + p.slice(1); }).join(' ');
  }

  function p(classe, conteudo) { return el('p', { class: classe }, conteudo); }
  function md(marca, classe, texto) { return texto ? el(marca, { class: classe, html: Util.mdInline(texto) }) : null; }
  /* Endereço recusado vira texto comum, sem link. */
  function link(url, rotulo) {
    var endereco = Util.enderecoSeguro(url);
    if (!endereco) return el('span', { class: 'fi-link', text: rotulo });
    return el('a', { class: 'fi-link', href: endereco, target: '_blank', rel: 'noopener noreferrer', text: rotulo });
  }
  function div(classe, filhos) { return el('div', { class: classe }, filhos); }

  /* Filhos nulos são seções desligadas; sem nenhum filho, a caixa também não entra. */
  function grade(filhos) {
    var presentes = filhos.filter(Boolean);
    if (!presentes.length) return null;
    return div('fi-grade' + (presentes.length === 1 ? ' fi-grade--uma' : ''), presentes);
  }

  function secao(titulo, conteudo) {
    return el('section', { class: 'fi-secao' }, [titulo ? el('h2', { class: 'fi-titulo', text: titulo }) : null, conteudo]);
  }

  /* Cidade, e-mail e os links que não são mailto:, nesta ordem (como formatarCurriculo). */
  function contatos() {
    var cidade = CV.links.filter(function (l) { return l.tipo === 'cidade'; }).map(function (l) { return el('span', { text: l.titulo }); });
    var email = CV.informacoesPessoais.email;
    var web = CV.links.filter(function (l) { return l.url && !/^(mailto|tel):/i.test(l.url); })
      .map(function (l) { return link(l.url, l.titulo || l.url); });
    return cidade.concat(email ? [link('mailto:' + email, email)] : [], web);
  }

  function separados(nos, separador) {
    return nos.map(function (no, i) { return i ? [separador, no] : no; });
  }

  function nomeECargo() {
    var pessoa = CV.informacoesPessoais;
    return [
      el('h1', { class: 'fi-nome', text: pessoa.nome + ' ' + pessoa.sobreNome }),
      p('fi-sub', pessoa.cargo)
    ];
  }

  function cabecalho() {
    return el('header', { class: 'fi-cabecalho' }, [nomeECargo(), p('fi-contato', separados(contatos(), '  ·  '))]);
  }

  function resumo(titulo) { return secao(titulo, md('p', 'fi-p fi-resumo', CV.informacoesPessoais.resumo)); }

  /* corpo(categoria, nomes[]) desenha uma categoria. */
  function habilidades(titulo, corpo) {
    return secao(titulo, div('fi-habilidades', CV.habilidades.map(function (cat) {
      return corpo(cat.categoria, cat.itens.map(function (i) { return i.nome; }));
    })));
  }
  function habilidadesEmLinha(titulo) {
    return habilidades(titulo, function (categoria, nomes) {
      return p('fi-p', [el('strong', { text: categoria + ':' }), ' ' + nomes.join(', ')]);
    });
  }
  function habilidadesEmBloco(titulo, separador) {
    return habilidades(titulo, function (categoria, nomes) {
      return div('fi-item', [p('fi-forte', categoria), p('fi-p', nomes.join(separador))]);
    });
  }

  /* topo(exp) desenha cargo, empresa e período; o resto é igual em todos os modelos. */
  function experiencias(titulo, topo, op) {
    return secao(titulo, div('fi-experiencias', CV.experiencia.map(function (exp) {
      return div('fi-exp', [
        topo(exp),
        md('p', 'fi-p', exp.descricao),
        exp.realizacoes.length ? el('ul', { class: 'fi-lista' }, exp.realizacoes.map(function (r) { return md('li', 'fi-lista__item', r); })) : null,
        tecnologias(exp.stacks, op)
      ]);
    })));
  }

  function tecnologias(icones, op) {
    if (!icones || !icones.length) return null;
    return p('fi-stack', ((op && op.rotulo) || '') + icones.map(nomeDaTecnologia).join((op && op.separador) || ' · '));
  }

  function projetos(titulo, op) {
    return secao(titulo, CV.projetos.map(function (pr) {
      return div('fi-item', [
        p('fi-p', [el('strong', null, [pr.url ? link(pr.url, pr.nome) : pr.nome]), pr.descricao ? ': ' + pr.descricao : '']),
        tecnologias(pr.tecnologias, op)
      ]);
    }));
  }

  function formacaoEmLinha(titulo) {
    return secao(titulo, CV.formacao.map(function (f) {
      return p('fi-p', [el('strong', { text: f.curso }), ' — ' + f.instituicao, el('span', { class: 'fi-meta', text: ' · ' + f.periodo })]);
    }));
  }
  function formacaoEmBloco(titulo) {
    return secao(titulo, CV.formacao.map(function (f) {
      return div('fi-item', [p('fi-forte', f.curso), p('fi-p', f.instituicao), p('fi-p fi-meta', f.periodo)]);
    }));
  }

  function idiomasEmLinha(titulo) {
    return secao(titulo, p('fi-p', CV.idiomas.map(function (i) { return i.idioma + ' (' + i.nivel + ')'; }).join('  ·  ')));
  }
  function idiomasEmBloco(titulo) {
    return secao(titulo, CV.idiomas.map(function (i) {
      return p('fi-p', [i.idioma, el('span', { class: 'fi-meta', text: ' — ' + i.nivel })]);
    }));
  }

  function topoComPeriodoAoLado(exp) {
    return [
      div('fi-exp__topo', [el('span', { class: 'fi-forte', text: exp.cargo }), el('span', { class: 'fi-periodo', text: exp.periodo })]),
      p('fi-empresa', exp.empresa)
    ];
  }

  /* se(id, fn): chama fn só se a seção estiver ligada. */
  var MODELOS = {
    classico: function (se) {
      var op = { rotulo: 'Stack: ' };
      return [
        cabecalho(),
        se('resumo', function () { return resumo('Resumo'); }),
        se('habilidades', function () { return habilidadesEmLinha('Competências Técnicas'); }),
        se('experiencia', function () {
          return experiencias('Experiência Profissional', function (exp) {
            return [p('fi-forte', exp.cargo + ' — ' + exp.empresa), p('fi-periodo', exp.periodo)];
          }, op);
        }),
        se('projetos', function () { return projetos('Projetos', op); }),
        se('formacao', function () { return formacaoEmLinha('Formação Acadêmica'); }),
        se('idiomas', function () { return idiomasEmLinha('Idiomas'); })
      ];
    },

    compacto: function (se) {
      return [
        el('header', { class: 'fi-cabecalho' }, [
          div('', nomeECargo()),
          div('fi-contato', contatos().map(function (c) { return p('', [c]); }))
        ]),
        se('resumo', function () { return resumo('Resumo'); }),
        se('habilidades', function () { return habilidadesEmLinha('Competências'); }),
        se('experiencia', function () {
          return experiencias('Experiência', function (exp) {
            return p('', [el('strong', { text: exp.cargo }), ' · ' + exp.empresa, el('span', { class: 'fi-meta', text: ' — ' + exp.periodo })]);
          });
        }),
        se('projetos', function () { return projetos('Projetos'); }),
        grade([
          se('formacao', function () { return formacaoEmLinha('Formação'); }),
          se('idiomas', function () { return idiomasEmLinha('Idiomas'); })
        ])
      ];
    },

    'duas-colunas': function (se) {
      var op = { rotulo: 'Stack: ' };
      return div('fi-colunas', [
        el('aside', { class: 'fi-lateral' }, [
          el('header', null, nomeECargo()),
          secao('Contato', contatos().map(function (c) { return p('fi-p', [c]); })),
          se('habilidades', function () { return habilidadesEmBloco('Competências', ', '); }),
          se('formacao', function () { return formacaoEmBloco('Formação'); }),
          se('idiomas', function () { return idiomasEmBloco('Idiomas'); })
        ]),
        div('fi-principal', [
          se('resumo', function () { return resumo('Resumo'); }),
          se('experiencia', function () {
            return experiencias('Experiência Profissional', function (exp) {
              return [p('fi-forte', exp.cargo), p('fi-empresa', exp.empresa), p('fi-periodo', exp.periodo)];
            }, op);
          }),
          se('projetos', function () { return projetos('Projetos', op); })
        ])
      ]);
    },

    timeline: function (se) {
      return [
        cabecalho(),
        se('resumo', function () { return resumo('Resumo'); }),
        se('experiencia', function () {
          return experiencias('Trajetória', function (exp) {
            return [p('fi-periodo', exp.periodo), p('fi-forte', exp.cargo), p('fi-empresa', exp.empresa)];
          });
        }),
        se('projetos', function () { return projetos('Projetos'); }),
        grade([
          se('habilidades', function () { return habilidadesEmLinha('Competências'); }),
          se('formacao', function () { return formacaoEmBloco('Formação'); })
        ]),
        se('idiomas', function () { return idiomasEmLinha('Idiomas'); })
      ];
    },

    moderno: function (se) {
      return [
        cabecalho(),
        se('resumo', function () { return resumo('Resumo'); }),
        se('habilidades', function () { return habilidadesEmBloco('Competências', ' · '); }),
        se('experiencia', function () { return experiencias('Experiência', topoComPeriodoAoLado); }),
        grade([
          se('projetos', function () { return projetos('Projetos'); }),
          se('formacao', function () { return formacaoEmBloco('Formação'); })
        ]),
        se('idiomas', function () { return idiomasEmLinha('Idiomas'); })
      ];
    },

    minimalista: function (se) {
      return [
        cabecalho(),
        se('resumo', function () { return resumo(''); }),
        se('experiencia', function () { return experiencias('Experiência', topoComPeriodoAoLado, { separador: ', ' }); }),
        se('habilidades', function () { return habilidadesEmLinha('Competências'); }),
        se('projetos', function () { return projetos('Projetos', { separador: ', ' }); }),
        grade([
          se('formacao', function () { return formacaoEmBloco('Formação'); }),
          se('idiomas', function () { return idiomasEmBloco('Idiomas'); })
        ])
      ];
    }
  };

  /* ---------- Opções ---------- */

  function layoutValido(id) {
    return !!DADOS && DADOS.layoutsImpressao.some(function (l) { return l.id === id; }) && !!MODELOS[id];
  }

  /* Aceita lista ou "a,b" (é assim que chega pela URL); ids desconhecidos caem fora. */
  function lerOcultar(valor) {
    var ids = (Array.isArray(valor) ? valor : String(valor || '').split(',')).map(function (id) { return String(id).trim(); });
    return DADOS.secoesCurriculo.map(function (s) { return s.id; }).filter(function (id) { return ids.indexOf(id) >= 0; });
  }

  function gerarFolha(opcoes) {
    var op = opcoes || {};
    if (!DADOS) return el('div', { class: 'fi-folha' });
    var layout = layoutValido(op.layout) ? op.layout : DADOS.layoutPadrao;
    var ocultar = lerOcultar(op.ocultar);
    function se(id, desenhar) { return ocultar.indexOf(id) < 0 ? desenhar() : null; }
    return el('div', { class: 'fi-folha fi-' + layout, lang: 'pt-BR' }, [
      el('div', { class: 'fi-conteudo' }, [MODELOS[layout](se)])
    ]);
  }

  /* ---------- Uma página garantida ---------- */

  var ZOOM_MINIMO = 0.45;
  var FOLGA_PX = 6; // a impressora arredonda diferente da tela; sem folga a última linha poderia ser cortada

  /* Acha o maior zoom em que o conteúdo cabe. Encolher também alarga a linha (o texto quebra menos),
     então a conta direta "área / altura" deixaria a letra menor do que precisa: por isso a busca. */
  function ajustar(folha) {
    var conteudo = folha.firstElementChild;
    if (!conteudo) return;
    var caixa = el('div', { class: 'fi-medida', 'aria-hidden': 'true' }, [folha]);
    document.body.appendChild(caixa);
    function cabe(zoom) {
      conteudo.style.zoom = zoom;
      return conteudo.getBoundingClientRect().height <= folha.getBoundingClientRect().height - FOLGA_PX;
    }
    if (!cabe(1)) {
      var menor = ZOOM_MINIMO;
      var maior = 1;
      for (var i = 0; i < 8; i++) {
        var meio = (menor + maior) / 2;
        if (cabe(meio)) menor = meio; else maior = meio;
      }
      conteudo.style.zoom = menor.toFixed(3);
    }
    caixa.remove();
  }

  function folhaPronta(opcoes) {
    var folha = gerarFolha(opcoes);
    ajustar(folha);
    return folha;
  }

  function porNoPapel(folha) {
    var destino = document.getElementById('so-impressao');
    if (!destino) return false;
    destino.replaceChildren(folha);
    document.documentElement.classList.add('so-tem-folha');
    return true;
  }

  function preparar(opcoes) { return !!DADOS && porNoPapel(folhaPronta(opcoes)); }

  function imprimir(opcoes) {
    if (preparar(opcoes)) window.print();
  }

  function limpar() {
    var destino = document.getElementById('so-impressao');
    if (destino) destino.replaceChildren();
    document.documentElement.classList.remove('so-tem-folha');
  }

  window.Impressao = { gerarFolha: gerarFolha, preparar: preparar, imprimir: imprimir, limpar: limpar };

  /* ==================== A tela do app ==================== */

  /* Miniatura de cada modelo: "x y largura altura", com "!" nas partes de destaque. */
  var MINIATURAS = {
    classico: ['4 4 13 3!', '4 9 20 1', '4 13 20 1', '4 17 20 1', '4 21 20 1', '4 25 20 1', '4 29 14 1'],
    compacto: ['4 4 9 3!', '18 4 6 1', '18 6 6 1', '4 10 20 1', '4 12 20 1', '4 15 9 1', '15 15 9 1', '4 18 20 1', '4 20 20 1', '4 23 20 1', '4 25 20 1', '4 28 12 1', '4 30 9 1'],
    'duas-colunas': ['0 0 10 36!', '13 4 11 1', '13 8 11 1', '13 11 11 1', '13 16 11 1', '13 19 11 1', '13 24 11 1', '13 27 7 1'],
    timeline: ['4 4 1 5!', '7 4 12 2', '7 7 8 1', '5 13 1 18', '4 13 3 3!', '9 14 15 1', '4 20 3 3!', '9 21 15 1', '4 27 3 3!', '9 28 11 1'],
    moderno: ['0 0 28 9!', '4 13 8 1', '4 16 20 1', '4 19 20 1', '4 24 9 1', '15 24 9 1', '4 27 9 1', '15 27 9 1'],
    minimalista: ['7 5 14 2!', '10 9 8 1', '4 13 20 .5', '4 18 20 1', '4 23 20 1', '4 28 13 1']
  };

  function miniatura(id) {
    var barras = (MINIATURAS[id] || []).map(function (barra) {
      var n = barra.replace('!', '').split(' ');
      return '<rect x="' + n[0] + '" y="' + n[1] + '" width="' + n[2] + '" height="' + n[3] + '"' +
        (barra.indexOf('!') > 0 ? ' class="im-mini__forte"' : '') + '/>';
    }).join('');
    var caixa = el('span', { class: 'im-mini', 'aria-hidden': 'true' });
    caixa.innerHTML = '<svg viewBox="0 0 28 36" fill="currentColor">' + barras + '</svg>'; // só números deste arquivo
    return caixa;
  }

  function montar(conteudoEl, args, janela) {
    if (!DADOS) {
      conteudoEl.appendChild(el('div', { class: 'u-vazio' }, [el('p', { text: 'Os dados do currículo não carregaram. Recarregue a página para tentar de novo.' })]));
      return;
    }

    var estado = { layout: DADOS.layoutPadrao, ocultar: [], ampliada: false };

    var modelos = DADOS.layoutsImpressao.map(function (l) {
      return el('button', {
        class: 'im-modelo', type: 'button', dataset: { layout: l.id },
        on: { click: function () { estado.layout = l.id; atualizar(); } }
      }, [
        miniatura(l.id),
        el('span', { class: 'im-modelo__texto' }, [
          el('span', { class: 'im-modelo__nome', text: l.nome }), ' ',
          el('span', { class: 'im-modelo__descricao', text: l.descricao })
        ])
      ]);
    });

    var caixas = DADOS.secoesCurriculo.map(function (s) {
      return el('input', { class: 'im-secao__caixa', type: 'checkbox', value: s.id, on: { change: lerCaixas } });
    });
    function lerCaixas() {
      estado.ocultar = caixas.filter(function (c) { return !c.checked; }).map(function (c) { return c.value; });
      atualizar();
    }

    var papel = el('div', { class: 'im-papel', role: 'img' });
    var palco = el('div', { class: 'im-palco u-rolagem' }, [papel]);
    var situacao = el('p', { class: 'im-situacao', role: 'status' });
    var ampliar = el('button', {
      class: 'u-botao im-ampliar', type: 'button', text: 'Ampliar', 'aria-pressed': 'false',
      on: { click: function () { estado.ampliada = !estado.ampliada; ampliar.setAttribute('aria-pressed', String(estado.ampliada)); escalar(); } }
    });

    var raiz = el('div', { class: 'im-raiz' }, [
      el('div', { class: 'im-corpo u-rolagem' }, [
        el('div', { class: 'im-opcoes u-rolagem' }, [
          el('section', { 'aria-labelledby': 'im-titulo-secoes' }, [
            el('h3', { class: 'im-titulo', id: 'im-titulo-secoes', text: 'Seções' }),
            el('div', { class: 'im-secoes', role: 'group', 'aria-labelledby': 'im-titulo-secoes' }, DADOS.secoesCurriculo.map(function (s, i) {
              return el('label', { class: 'im-secao' }, [caixas[i], s.nome]);
            })),
            el('p', { class: 'im-nota', text: 'Nome, cargo e contato sempre entram.' })
          ]),
          el('section', { 'aria-labelledby': 'im-titulo-modelo' }, [
            el('h3', { class: 'im-titulo', id: 'im-titulo-modelo', text: 'Modelo' }),
            el('div', { class: 'im-modelos' }, modelos)
          ])
        ]),
        el('section', { class: 'im-previa', 'aria-label': 'Pré-visualização' }, [
          el('div', { class: 'im-previa__topo' }, [situacao, ampliar]),
          palco
        ])
      ]),
      el('div', { class: 'im-rodape' }, [
        el('p', { class: 'im-nota', text: 'Para guardar o arquivo, escolha "Salvar como PDF" na caixa de impressão.' }),
        el('button', {
          class: 'u-botao u-botao--primario im-imprimir', type: 'button', text: 'Imprimir',
          on: { click: function () { window.Impressao.imprimir(estado); } }
        })
      ])
    ]);
    conteudoEl.appendChild(raiz);

    /* A folha tem sempre 210 mm de largura; o que muda é a escala com que aparece. */
    function escalar() {
      var folha = papel.firstElementChild;
      if (!folha) return;
      var umaColuna = getComputedStyle(palco).overflowY === 'visible';
      var estilo = getComputedStyle(palco);
      var largura = palco.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight);
      var altura = palco.clientHeight - parseFloat(estilo.paddingTop) - parseFloat(estilo.paddingBottom);
      var escala = Math.min(1, largura / folha.offsetWidth);
      if (!umaColuna && !estado.ampliada) escala = Math.min(escala, altura / folha.offsetHeight);
      escala = Math.max(0.1, escala);
      folha.style.transform = 'scale(' + escala + ')';
      papel.style.width = folha.offsetWidth * escala + 'px';
      papel.style.height = folha.offsetHeight * escala + 'px';
    }

    function atualizar() {
      var layout = DADOS.layoutsImpressao.find(function (l) { return l.id === estado.layout; });
      var fora = DADOS.secoesCurriculo.filter(function (s) { return estado.ocultar.indexOf(s.id) >= 0; }).map(function (s) { return s.nome; });
      var descricao = layout.nome + (fora.length ? ', sem ' + fora.join(', ') : ', com todas as seções');

      modelos.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.layout === estado.layout)); });
      caixas.forEach(function (c) { c.checked = estado.ocultar.indexOf(c.value) < 0; });
      situacao.textContent = descricao;
      papel.setAttribute('aria-label', 'Folha A4 no modelo ' + descricao);

      var folha = folhaPronta(estado);
      porNoPapel(folha.cloneNode(true));
      folha.inert = true; // é uma prévia: os links da folha não entram na ordem do Tab
      papel.replaceChildren(folha);
      escalar();
    }

    /* Só mexe no que veio: abrir de novo sem args mantém o que o visitante já tinha escolhido. */
    function receber(novos) {
      if (layoutValido(novos.layout)) estado.layout = novos.layout;
      if (novos.ocultar !== undefined) estado.ocultar = lerOcultar(novos.ocultar);
      atualizar();
    }

    receber(args);
    modelos.find(function (b) { return b.dataset.layout === estado.layout; }).setAttribute('data-foco-inicial', '');

    var observador = new ResizeObserver(escalar);
    observador.observe(palco);
    janela.dados.receber = receber;
    janela.dados.observador = observador;
  }

  SO.registrar({
    id: 'impressao',
    titulo: 'Imprimir currículo',
    icone: ICONE,
    largura: 1040, altura: 700,
    larguraMin: 560, alturaMin: 420,
    unica: true,
    ordem: 40,
    montar: montar,
    aoReceber: function (args, janela) { if (janela.dados.receber) janela.dados.receber(args); },
    aoFechar: function (janela) {
      if (janela.dados.observador) janela.dados.observador.disconnect();
      limpar();
    }
  });
})();
