/* app-vscode.js: app "vscode", o herdeiro do site atual dentro de uma janela (T-004) */
(function () {
  'use strict';
  if (!window.SO || !window.Util) return;
  var el = Util.el;
  var DADOS = window.DADOS || null;

  var INICIAL = 'README.md';
  var PASTA_GITHUB = 'Profissional/GitHub';
  var LARGURA_ESTREITA = 640; // abaixo disso o painel lateral vira gaveta
  var CAMPOS_DO_BANCO = ['_id', '__v', 'createdAt', 'updatedAt'];

  /* ---------- Ícones: desenhos fixos deste arquivo, nunca dado ---------- */

  var DESENHOS = {
    explorador: '<path d="M8 3h7l5 5v9H8z"/><path d="M15 3v5h5"/><path d="M16 17v4H4V7h4"/>',
    aplicacoes: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/><rect x="14" y="3" width="6.5" height="6.5" rx="1" transform="rotate(12 17 6)"/>',
    seta: '<path d="m9 6 6 6-6 6"/>',
    pasta: '<path d="M3 6.5h6l2 2.5h10v10H3z"/>',
    markdown: '<path d="M6 3h8l4 4v14H6z"/><path d="M9 11h6M9 14h6M9 17h4"/>',
    json: '<path d="M9 4H8a2 2 0 0 0-2 2v4l-2 2 2 2v4a2 2 0 0 0 2 2h1M15 4h1a2 2 0 0 1 2 2v4l2 2-2 2v4a2 2 0 0 1-2 2h-1"/>',
    repositorio: '<circle cx="7" cy="5.5" r="2"/><circle cx="7" cy="18.5" r="2"/><circle cx="17" cy="8" r="2"/><path d="M7 7.5v9M17 10c0 4-10 2-10 6"/>',
    aviso: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4.5M12 17v.5"/>',
    sair: '<path d="M13 4h7v7M20 4l-9 9M10 5H5v14h14v-5"/>',
    repetir: '<path d="M19 12a7 7 0 1 1-2-5l2 2"/><path d="M19 4v5h-5"/>',
    fechar: '<path d="m6 6 12 12M18 6 6 18"/>'
  };

  function icone(nome) {
    var caixa = el('span', { class: 'vs-icone vs-icone--' + nome, 'aria-hidden': 'true' });
    caixa.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + DESENHOS[nome] + '</svg>';
    return caixa;
  }

  var ICONE_APP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="M7.5 4v16M13 9.5 10.5 12l2.5 2.5M16 9.5l2.5 2.5-2.5 2.5"/></svg>';

  /* ---------- Conteúdo gerado a partir de DADOS ---------- */

  /* Cópia fiel de nomeDaTecnologia do app-curriculo.js, para as duas telas mostrarem os mesmos nomes.
     Pedido ao CTO no PR-004: levar a função para o Util. */
  var GRAFIAS = { vscode: 'VS Code', css3: 'CSS3', json: 'JSON' };

  function nomeDaTecnologia(icone, habilidades) {
    var nome = '';
    habilidades.forEach(function (cat) {
      cat.itens.forEach(function (item) { if (item.icone === icone) nome = item.nome; });
    });
    if (nome) return nome;
    var chave = icone.split(':').pop().replace(/^file-type-(light-)?/, '').replace(/-(icon|plain|original)$/, '');
    return Object.hasOwn(GRAFIAS, chave) ? GRAFIAS[chave] : chave.split('-').map(function (p) { return p.charAt(0).toUpperCase() + p.slice(1); }).join(' ');
  }

  /* Link em markdown; se o endereço for recusado, só o texto. */
  function linkMd(rotulo, url) {
    var endereco = Util.enderecoSeguro(url);
    return endereco ? '[' + rotulo + '](' + endereco + ')' : rotulo;
  }

  function gerarCurriculo(cv) {
    var pessoa = cv.informacoesPessoais;
    var blocos = [];
    function por() { blocos.push.apply(blocos, arguments); }
    function lista(itens) { if (itens.length) por(itens.map(function (i) { return '- ' + i; }).join('\n')); }
    function tecnologias(icones) {
      return icones.map(function (i) { return nomeDaTecnologia(i, cv.habilidades); }).join(', ');
    }

    por('# ' + pessoa.nome + ' ' + pessoa.sobreNome, '**' + pessoa.cargo + '**');
    por('## Resumo', pessoa.resumo);
    por('## Contato');
    var rotulos = { cidade: 'Cidade', email: 'E-mail', linkedin: 'LinkedIn', instagram: 'Instagram', github: 'GitHub' };
    lista(cv.links.map(function (l) {
      var rotulo = Object.hasOwn(rotulos, l.tipo) ? rotulos[l.tipo] : '';
      return (rotulo && rotulo !== l.titulo ? rotulo + ': ' : '') + linkMd(l.titulo, l.url);
    }));
    por('## Habilidades');
    cv.habilidades.forEach(function (grupo) {
      por('### ' + grupo.categoria, grupo.itens.map(function (i) { return i.nome; }).join(', '));
    });
    por('## Experiência');
    cv.experiencia.forEach(function (e) {
      por('### ' + e.cargo, '**' + e.empresa + '**', '*' + e.periodo + '*', e.descricao);
      lista(e.realizacoes);
      if (e.stacks.length) por('Tecnologias: ' + tecnologias(e.stacks));
    });
    por('## Formação');
    cv.formacao.forEach(function (f) {
      por('### ' + f.curso, f.instituicao, f.periodo === f.status ? f.status : f.periodo + ' (' + f.status + ')');
    });
    por('## Projetos');
    cv.projetos.forEach(function (p) {
      por('### ' + p.nome, p.descricao, linkMd(p.url, p.url));
      if (p.tecnologias.length) por('Tecnologias: ' + tecnologias(p.tecnologias));
    });
    por('## Idiomas');
    lista(cv.idiomas.map(function (i) { return '**' + i.idioma + '**: ' + i.nivel; }));
    return blocos.filter(Boolean).join('\n\n');
  }

  function idDaAplicacao(a) { return a.hostname.split('.')[0]; }

  /* Pedidos sugeridos no README: na tela viram botões que mandam a frase ao Marcos Code. */
  var FRASES = ['quem é o Marcos?', 'abre o setup', 'imprime o currículo no modelo moderno, sem projetos', '/ajuda'];

  function ligarFrases(artigo) {
    artigo.querySelectorAll('li code').forEach(function (codigo) {
      var frase = codigo.textContent;
      if (FRASES.indexOf(frase) < 0) return;
      var botao = el('button', {
        class: 'vs-frase', type: 'button', title: 'Enviar ao Marcos Code',
        on: { click: function () { SO.abrir('marcos-code', { comandos: [frase] }); } }
      });
      codigo.replaceWith(botao);
      botao.appendChild(codigo);
    });
  }

  function gerarReadme() {
    var pessoa = DADOS.curriculo.informacoesPessoais;
    var descricoes = {
      'marcos-code': 'o chat. Responde perguntas e abre as outras janelas.',
      'vscode': 'esta janela: os arquivos da página e os repositórios públicos do GitHub.',
      'curriculo': 'o currículo pronto para ler.',
      'impressao': 'escolha o modelo e as seções, confira e imprima.',
      'setup': 'as peças do PC e os periféricos.',
      'fotos': 'a galeria de fotos.',
      'aplicacoes': DADOS.aplicacoes.map(function (a) { return a.nome; }).join(', ') + '.',
      'configuracoes': 'tema e papel de parede.'
    };
    var blocos = [
      '# ' + pessoa.nome,
      'Esta é a página pessoal de **' + pessoa.nome + ' ' + pessoa.sobreNome + '**, ' + pessoa.cargo +
        '. Ela funciona como a tela de um computador: cada assunto é um app que abre em uma janela, e as janelas podem ser movidas, minimizadas e maximizadas.',
      DADOS.notas.comoTrabalha
    ];
    if (SO.temApp('marcos-code')) {
      blocos.push('## Comece pelo Marcos Code',
        'Escreva o que você quer saber ou abrir. Alguns pedidos que funcionam (clique para enviar):',
        FRASES.map(function (f) { return '- `' + f + '`' + (f === '/ajuda' ? ' mostra todos os comandos' : ''); }).join('\n'));
    }
    var apps = SO.apps().filter(function (a) { return Object.hasOwn(descricoes, a.id); });
    blocos.push('## O que há em cada app',
      apps.map(function (a) { return '- **' + a.titulo + '**: ' + descricoes[a.id]; }).join('\n'));
    blocos.push('## Os arquivos desta janela',
      '- `Profissional/Curriculo.md`: o currículo em texto\n' +
      '- `Profissional/GitHub`: um arquivo por repositório público de ' + linkMd(DADOS.github.usuario, DADOS.github.perfil) + '\n' +
      '- `Setup.json`: as peças do setup como dados');
    return blocos.join('\n\n');
  }

  function gerarSetup() {
    return JSON.stringify(DADOS.setup, function (chave, valor) {
      return CAMPOS_DO_BANCO.indexOf(chave) >= 0 ? undefined : valor;
    }, 2);
  }

  /* Uma linha por elemento; o número é um contador do CSS, para não ir junto ao copiar. */
  function desenharJson(json) {
    var PECAS = /("(?:\\.|[^"\\])*")(\s*:)?|(-?\d[\d.eE+-]*|true|false|null)|([{}[\],]+)/g;
    return el('div', { class: 'vs-codigo' }, json.split('\n').map(function (linha) {
      var recuo = /^ */.exec(linha)[0].length;
      var conteudo = [];
      linha.replace(PECAS, function (_, texto, doisPontos, literal, pontuacao) {
        if (texto) conteudo.push(el('span', { class: doisPontos ? 'vs-cod-chave' : 'vs-cod-texto', text: texto }));
        if (doisPontos) conteudo.push(el('span', { class: 'vs-cod-pontuacao', text: doisPontos + ' ' }));
        if (literal) conteudo.push(el('span', { class: 'vs-cod-numero', text: literal }));
        if (pontuacao) conteudo.push(el('span', { class: 'vs-cod-pontuacao', text: pontuacao }));
        return '';
      });
      var codigo = el('code', { class: 'vs-linha__codigo' }, [' '.repeat(recuo), conteudo]);
      codigo.style.setProperty('--vs-recuo', recuo + 'ch'); // a linha quebrada continua alinhada
      return el('div', { class: 'vs-linha' }, codigo);
    }));
  }

  /* ---------- README de repositório ----------
     Pode ser de terceiros e ter de tudo. A segurança é do Util.mdBloco, que escapa todo o texto; aqui o trabalho
     é reduzir o que ele não desenha (HTML, imagem, tabela, lista numerada) a texto limpo. Não é um renderizador
     completo de markdown: o que se perde está no GitHub, a um clique. */

  var MAXIMO_DO_README = 40000; // o resto é cortado: um README gigante ou hostil não pode travar a aba

  var ENTIDADES = {
    nbsp: ' ', lt: '<', gt: '>', quot: '"', amp: '&', apos: "'", copy: '©', reg: '®', trade: '™',
    mdash: '\u2014', ndash: '–', hellip: '…', bull: '•', middot: '·', rarr: '→', larr: '←', times: '×'
  };

  function decodificarEntidades(texto) {
    return texto.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]{2,8}));/gi, function (inteira, decimal, hexa, nome) {
      if (nome) return Object.hasOwn(ENTIDADES, nome.toLowerCase()) ? ENTIDADES[nome.toLowerCase()] : inteira;
      var ponto = decimal ? Number(decimal) : parseInt(hexa, 16);
      return ponto < 32 || ponto > 0x10ffff ? '' : String.fromCodePoint(ponto);
    });
  }

  /* O endereço do repositório vem da API ou da guarda do navegador; se não servir, monta a partir do perfil. */
  function enderecoDoRepo(repo) {
    return Util.enderecoSeguro(repo.url, ['https:']) || DADOS.github.perfil + '/' + encodeURIComponent(repo.nome);
  }

  /* Link no formato que o mdInline entende. Âncora, esquema recusado e destino inválido viram só o rótulo. */
  function linkDoReadme(rotulo, destino, repo) {
    var texto = rotulo.replace(/<[^<>]*>/g, ' ').replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim();
    if (!texto) return '';
    var alvo = decodificarEntidades(destino).trim();
    if (!alvo || /^(#|\/\/)/.test(alvo)) return texto;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(alvo)) alvo = enderecoDoRepo(repo) + '/blob/HEAD/' + alvo.replace(/^(\.?\/)+/, '');
    if (!Util.enderecoSeguro(alvo)) return texto;
    return '[' + texto + '](' + new URL(alvo).href.replace(/\(/g, '%28').replace(/\)/g, '%29') + ')';
  }

  function semHtml(texto, repo) {
    return texto
      .replace(/<!--[\s\S]*?-->|<(script|style|svg|iframe|object|template|video|audio)\b[\s\S]*?<\/\1\s*>/gi, '')
      // Dentro de link a imagem empresta o alt como rótulo. O miolo não atravessa outro <a>: há README com <a> sem fechar.
      .replace(/<a\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>((?:(?!<a\b)[\s\S])*?)<\/a\s*>/gi, function (_, aspas, apostrofos, miolo) {
        var rotulo = miolo.replace(/<img\b[^>]*?\balt\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>/gi, function (_, a, b) { return ' ' + (a || b || '') + ' '; });
        return linkDoReadme(rotulo, aspas || apostrofos || '', repo);
      })
      .replace(/<(https?:\/\/[^>\s]+|mailto:[^>\s]+)>/gi, function (_, url) { return linkDoReadme(url, url, repo); })
      .replace(/<h([1-6])\b[^>]*>/gi, function (_, n) { return '\n\n' + '#'.repeat(Math.min(n, 4)) + ' '; })
      .replace(/<li\b[^>]*>\s*/gi, '\n- ')
      .replace(/<\/t[dh]\s*>\s*(?=<t[dh]\b)/gi, ' · ')
      .replace(/<br\s*\/?>|<\/(?:p|div|h[1-6]|li|ul|ol|tr|table|summary|details|blockquote|pre)\s*>/gi, '\n\n')
      .replace(/<\/?[a-z](?:"[^"]*"|'[^']*'|[^'"<>])*>/gi, '')
      .replace(/<\/?[a-z][^<>]*>/gi, '') // sobra de atributo com aspas sem par
      .replace(/<!--|-->/g, '');
  }

  /* Imagem solta é omitida; dentro de link, o alt vira o rótulo. Resolve também os links por referência. */
  function semImagens(texto, repo) {
    var referencias = Object.create(null); // chave escrita pelo autor do README: sem protótipo
    var DESTINO = '\\(\\s*((?:[^()\\s]|\\([^()\\s]*\\))*)(?:\\s+(?:"[^"]*"|\'[^\']*\'))?\\s*\\)';
    var IMAGEM = '!\\[([^\\]]*)\\](?:' + DESTINO + '|\\[[^\\]]*\\])';
    return texto
      .replace(/^ {0,3}\[(?!\^)([^\]\n]+)\]:[ \t]*<?([^\s>]+)>?.*$/gm, function (_, nome, url) {
        referencias[nome.toLowerCase()] = url;
        return '';
      })
      .replace(new RegExp('\\[((?:\\s*' + IMAGEM + ')+)\\s*\\](?=[(\\[])', 'g'), function (_, imagens) {
        return '[' + imagens.replace(new RegExp(IMAGEM, 'g'), '$1') + ']';
      })
      .replace(new RegExp(IMAGEM, 'g'), '')
      .replace(new RegExp('\\[((?:[^\\[\\]\\n]|\\n(?!\\s*\\n))*)\\]' + DESTINO, 'g'), function (_, rotulo, destino) {
        return linkDoReadme(rotulo, destino, repo);
      })
      .replace(/\[([^[\]\n]+)\](?:\[([^[\]\n]*)\])?(?!\()/g, function (inteiro, rotulo, nome) {
        var url = referencias[(nome || rotulo).toLowerCase()];
        return url ? linkDoReadme(rotulo, url, repo) : inteiro;
      });
  }

  function limparLinhas(texto) {
    var SEPARADOR = /^\|?(?:\s*:?-+:?\s*\|)+(?:\s*:?-+:?)?\s*$/;
    var linhas = [];
    var naTabela = false;

    function celulas(linha) {
      return '- ' + linha.replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); }).filter(Boolean).join(' · ');
    }

    texto.split('\n').forEach(function (bruta) {
      var linha = bruta.trim().replace(/^(?:>\s?)+/, '').replace(/^\[!\w+\]$/, '')
        .replace(/\s+#+$/, '').replace(/^#{5,}(?=\s)/, '####').replace(/^\+(?=\s)/, '-')
        .replace(/^(?:·\s*)+|\s*\\$/g, '');
      var anterior = linhas[linhas.length - 1];
      naTabela = naTabela && linha.indexOf('|') >= 0;

      if (/^(?:#+|[-*]|\d+[.)])$/.test(linha)) linhas.push(''); // título ou item que só tinha imagem
      else if (/^(?:=+|-{2,})$/.test(linha) && anterior && !/^(?:[#-]|\d+[.)]\s)/.test(anterior)) {
        linhas[linhas.length - 1] = (linha[0] === '=' ? '# ' : '## ') + anterior; // título sublinhado
      } else if (/^([-*_=])(?:\s*\1){2,}$/.test(linha)) linhas.push(''); // régua
      else if (SEPARADOR.test(linha) && anterior && anterior.indexOf('|') >= 0) {
        linhas[linhas.length - 1] = celulas(anterior); // só agora se sabe que a linha de cima era cabeçalho
        naTabela = true;
      } else if (naTabela) linhas.push(celulas(linha));
      else if (/^\d+[.)]\s/.test(linha)) linhas.push('', linha, ''); // cada passo numerado em seu parágrafo
      else linhas.push(linha);
    });
    return linhas.join('\n');
  }

  function limparMarkdown(markdown, repo) {
    var codigos = [];
    var texto = markdown.slice(0, MAXIMO_DO_README).replace(/\r\n?/g, '\n').replace(/[\u0000\u0001]/g, '')
      .replace(/^([ \t]*)~~~/gm, '$1```')
      // O código sai antes de tudo e volta no fim, intocado.
      .replace(/^[ \t]*```[^\n]*\n[\s\S]*?^[ \t]*```[ \t]*$|`[^`\n]+`/gm, function (codigo) {
        codigos.push(codigo);
        return '\u0001' + (codigos.length - 1) + '\u0001';
      })
      // \* \[ \| e os outros escapes viram entidade, para nada adiante os tomar por marcação.
      .replace(/\\([!-/:-@[-`{-~])/g, function (_, sinal) { return '&#' + sinal.charCodeAt(0) + ';'; });

    texto = limparLinhas(semImagens(semHtml(texto, repo), repo))
      .replace(/(^|[\s(])(__?)([^_\n]+)\2(?=$|[\s).,;:!?])/gm, function (_, antes, marca, miolo) {
        return antes + marca.replace(/_/g, '*') + miolo + marca.replace(/_/g, '*');
      })
      .replace(/~~([^~\n]+)~~/g, '$1');

    return decodificarEntidades(texto).replace(/\u0001(\d+)\u0001/g, function (_, i) { return codigos[i]; }).trim();
  }

  /* ---------- Janela ---------- */

  function montar(conteudoEl, args, janela) {
    if (!DADOS) {
      conteudoEl.appendChild(el('div', { class: 'u-vazio', text: 'Os dados da página não carregaram.' }));
      return;
    }

    var github = window.GitHub || null;
    var repos = { estado: 'carregando', itens: [] };
    var expandidas = { 'Profissional': true, 'Profissional/GitHub': true };
    var abas = [];            // [{ no, corpo }]
    var ativa = null;         // aba ativa
    var selecionado = INICIAL; // caminho do item da árvore que recebe o Tab
    var repoPendente = null;  // repositório pedido antes de a lista chegar
    var painelAtual = 'explorador';
    var painelVisivel = true;
    var estreito = false;
    var encerrada = false;

    /* ----- Estrutura ----- */

    function botaoAtividade(id, rotulo) {
      return el('button', {
        class: 'vs-atividade', type: 'button', 'aria-label': rotulo, title: rotulo, 'aria-controls': 'vs-painel-' + janela.id,
        on: { click: function () { alternarPainel(id); } }
      }, icone(id));
    }
    var atividades = {
      explorador: botaoAtividade('explorador', 'Explorador'),
      aplicacoes: botaoAtividade('aplicacoes', 'Aplicações')
    };
    var tituloPainel = el('h3', { class: 'vs-painel__titulo' });
    var arvoreEl = el('div', { class: 'vs-arvore', role: 'tree', 'aria-label': 'Arquivos', on: { keydown: teclaNaArvore } });
    var aplicacoesEl = el('div', { class: 'vs-aplicacoes' }, desenharAplicacoes());
    var painelEl = el('aside', { class: 'vs-painel', id: 'vs-painel-' + janela.id, 'aria-label': 'Painel lateral' }, [
      tituloPainel, el('div', { class: 'vs-painel__corpo u-rolagem' }, [arvoreEl, aplicacoesEl])
    ]);
    var fundoEl = el('div', { class: 'vs-fundo', on: { click: function () { mostrarPainel(false); } } });
    var abasEl = el('div', { class: 'vs-abas', role: 'group', 'aria-label': 'Arquivos abertos' });
    var caminhoEl = el('span', { class: 'vs-caminho' });
    var acoesEl = el('div', { class: 'vs-acoes' });
    var ferramentasEl = el('div', { class: 'vs-ferramentas' }, [caminhoEl, acoesEl]);
    var vazioEl = el('div', { class: 'u-vazio vs-vazio' });
    var editorEl = el('div', { class: 'vs-editor' }, vazioEl);
    var estadoArquivo = el('span', { class: 'vs-estado__arquivo' });
    var estadoGithub = el('span', { class: 'vs-estado__github' });
    var raiz = el('div', { class: 'vs-raiz', on: { keydown: teclaNaJanela } }, [
      el('div', { class: 'vs-corpo' }, [
        el('nav', { class: 'vs-atividades', 'aria-label': 'Painéis' }, [atividades.explorador, atividades.aplicacoes]),
        painelEl, fundoEl,
        el('div', { class: 'vs-principal' }, [abasEl, ferramentasEl, editorEl])
      ]),
      el('div', { class: 'vs-estado' }, [estadoGithub, estadoArquivo, el('span', { text: 'Somente leitura' })])
    ]);

    /* ----- Painel lateral ----- */

    function mostrarPainel(visivel) {
      painelVisivel = visivel;
      painelEl.hidden = !visivel;
      fundoEl.hidden = !(visivel && estreito);
      tituloPainel.textContent = painelAtual === 'explorador' ? 'Explorador' : 'Aplicações';
      arvoreEl.hidden = painelAtual !== 'explorador';
      aplicacoesEl.hidden = painelAtual !== 'aplicacoes';
      Object.keys(atividades).forEach(function (id) {
        var aberto = visivel && id === painelAtual;
        atividades[id].setAttribute('aria-expanded', String(aberto));
        atividades[id].classList.toggle('is-ativa', aberto);
      });
    }

    function alternarPainel(id) {
      var fechar = painelVisivel && painelAtual === id;
      painelAtual = id;
      mostrarPainel(!fechar);
    }

    function teclaNaJanela(ev) {
      if (ev.key !== 'Escape' || !estreito || !painelVisivel) return;
      mostrarPainel(false);
      atividades[painelAtual].focus();
    }

    function medir() {
      var agora = conteudoEl.clientWidth < LARGURA_ESTREITA;
      if (!conteudoEl.clientWidth || agora === estreito) return; // largura 0: janela minimizada
      estreito = agora;
      raiz.classList.toggle('is-estreito', estreito);
      mostrarPainel(!estreito);
    }

    function desenharAplicacoes() {
      return DADOS.aplicacoes.map(function (a) {
        var id = idDaAplicacao(a);
        var img = el('img', {
          alt: '', width: 32, height: 32, src: 'img/aplicacoes/' + encodeURIComponent(a.icone),
          on: { error: function () { img.replaceWith(icone('aplicacoes')); } }
        });
        var filhos = [img, el('span', { class: 'vs-aplicacao__textos' }, [
          el('span', { class: 'vs-aplicacao__nome', text: a.nome }),
          el('span', { class: 'vs-aplicacao__endereco', text: a.hostname })
        ])];
        // Sem o app da janela registrado, ainda dá para chegar à aplicação pelo endereço dela.
        if (!SO.temApp(id)) {
          var endereco = Util.enderecoSeguro(a.url);
          return endereco
            ? el('a', { class: 'vs-aplicacao', href: endereco, target: '_blank', rel: 'noopener noreferrer' }, filhos)
            : el('div', { class: 'vs-aplicacao' }, filhos);
        }
        return el('button', { class: 'vs-aplicacao', type: 'button', on: { click: function () { SO.abrir(id); } } }, filhos);
      });
    }

    /* ----- Árvore ----- */

    function arquivosDoGithub() {
      if (repos.estado === 'carregando') return [{ tipo: 'nota', nome: 'Carregando repositórios…' }];
      if (repos.estado === 'erro') {
        return [
          { tipo: 'nota', nome: 'Não foi possível carregar os repositórios', icone: 'aviso' },
          { tipo: 'link', nome: 'Ver no GitHub', url: DADOS.github.perfil, icone: 'sair' },
          { tipo: 'comando', nome: 'Tentar de novo', icone: 'repetir', acao: carregarRepositorios }
        ];
      }
      if (!repos.itens.length) return [{ tipo: 'nota', nome: 'Nenhum repositório público' }];
      return repos.itens.map(function (r) {
        return { tipo: 'arquivo', nome: r.nomeArquivo, formato: 'repositorio', repo: r };
      });
    }

    function estrutura() {
      return [
        { tipo: 'pasta', nome: 'Profissional', filhos: [
          { tipo: 'arquivo', nome: 'Curriculo.md', formato: 'markdown' },
          { tipo: 'pasta', nome: 'GitHub', filhos: arquivosDoGithub() }
        ] },
        { tipo: 'arquivo', nome: 'Setup.json', formato: 'json' },
        { tipo: 'arquivo', nome: 'README.md', formato: 'markdown' }
      ];
    }

    /* Lista achatada, na ordem da tela. Com soVisiveis, pula o que está em pasta fechada. */
    function listarNos(soVisiveis) {
      var saida = [];
      (function percorrer(nos, pai, nivel) {
        nos.forEach(function (no) {
          no.caminho = pai ? pai + '/' + no.nome : no.nome;
          no.pai = pai;
          no.nivel = nivel;
          saida.push(no);
          if (no.filhos && (!soVisiveis || expandidas[no.caminho])) percorrer(no.filhos, no.caminho, nivel + 1);
        });
      })(estrutura(), '', 1);
      return saida;
    }

    function acharNo(caminho) {
      var alvo = caminho.toLowerCase();
      return listarNos().find(function (n) { return (n.tipo === 'pasta' || n.tipo === 'arquivo') && n.caminho.toLowerCase() === alvo; });
    }

    function itemDaArvore(no) {
      var pasta = no.tipo === 'pasta';
      var link = no.tipo === 'link';
      var atual = !!ativa && ativa.no.caminho === no.caminho;
      var item = el(link ? 'a' : 'button', {
        class: 'vs-item vs-item--' + no.tipo + (atual ? ' is-atual' : ''),
        type: link ? null : 'button',
        href: link ? Util.enderecoSeguro(no.url) || null : null, target: link ? '_blank' : null, rel: link ? 'noopener noreferrer' : null,
        role: 'treeitem', tabindex: -1, title: no.nome,
        'aria-level': no.nivel, 'aria-expanded': pasta ? String(!!expandidas[no.caminho]) : null,
        'aria-selected': String(atual), 'aria-disabled': no.tipo === 'nota' ? 'true' : null,
        dataset: { caminho: no.caminho },
        on: {
          focus: function () { marcarTab(item); },
          click: function () {
            if (pasta) alternarPasta(no.caminho, !expandidas[no.caminho]);
            else if (no.tipo === 'comando') no.acao();
            else if (no.tipo === 'arquivo') escolherArquivo(no);
          }
        }
      }, [
        pasta ? icone('seta') : null,
        no.icone || no.formato || pasta ? icone(pasta ? 'pasta' : no.icone || no.formato) : null,
        el('span', { class: 'vs-item__nome', text: no.nome })
      ]);
      item.style.setProperty('--vs-nivel', no.nivel - 1);
      return item;
    }

    function itens() { return Array.prototype.slice.call(arvoreEl.children); }

    /* Só um item da árvore entra na ordem do Tab; as setas andam pelos outros. */
    function marcarTab(item) {
      itens().forEach(function (i) { i.tabIndex = i === item ? 0 : -1; i.toggleAttribute('data-foco-inicial', i === item); });
      if (item) selecionado = item.dataset.caminho;
    }

    function itemPorCaminho(caminho) {
      return itens().find(function (i) { return i.dataset.caminho === caminho; });
    }

    function desenharArvore() {
      var tinhaFoco = arvoreEl.contains(document.activeElement);
      arvoreEl.replaceChildren.apply(arvoreEl, listarNos(true).map(itemDaArvore));
      var item = itemPorCaminho(selecionado);
      // O item sumiu (pasta fechada ou lista trocada): sobe até a pasta mais próxima que está na tela.
      for (var c = selecionado; !item && c; ) {
        c = c.split('/').slice(0, -1).join('/');
        item = itemPorCaminho(c);
      }
      item = item || arvoreEl.firstChild;
      marcarTab(item);
      if (tinhaFoco) item.focus();
    }

    function alternarPasta(caminho, abrir) {
      expandidas[caminho] = abrir;
      desenharArvore();
    }

    function revelar(caminho) {
      var partes = caminho.split('/').slice(0, -1);
      partes.forEach(function (_, i) { expandidas[partes.slice(0, i + 1).join('/')] = true; });
      selecionado = caminho;
      desenharArvore();
      var item = itemPorCaminho(caminho);
      if (item && painelVisivel) item.scrollIntoView({ block: 'nearest' });
    }

    function teclaNaArvore(ev) {
      var item = ev.target.closest('.vs-item');
      if (!item || ev.ctrlKey || ev.altKey || ev.metaKey) return;
      var lista = itens();
      var i = lista.indexOf(item);
      var caminho = item.dataset.caminho;
      var aberta = item.getAttribute('aria-expanded'); // null quando não é pasta
      var destino = null;
      if (ev.key === 'ArrowDown') destino = lista[i + 1];
      else if (ev.key === 'ArrowUp') destino = lista[i - 1];
      else if (ev.key === 'Home') destino = lista[0];
      else if (ev.key === 'End') destino = lista[lista.length - 1];
      else if (ev.key === 'ArrowRight') {
        if (aberta === 'false') alternarPasta(caminho, true);
        else if (aberta === 'true') destino = lista[i + 1];
      } else if (ev.key === 'ArrowLeft') {
        if (aberta === 'true') alternarPasta(caminho, false);
        else destino = itemPorCaminho(caminho.split('/').slice(0, -1).join('/'));
      } else return;
      ev.preventDefault();
      if (destino) destino.focus();
    }

    /* ----- Abas ----- */

    function escolherArquivo(no) {
      abrirArquivo(no);
      if (!estreito) return;
      mostrarPainel(false);
      focarAbaAtiva();
    }

    function abrirArquivo(no) {
      repoPendente = null;
      var aba = abas.find(function (a) { return a.no.caminho === no.caminho; });
      if (!aba) {
        aba = { no: no, corpo: el('div', { class: 'vs-documento u-rolagem', tabindex: 0, role: 'region', 'aria-label': no.nome }) };
        preencher(aba);
        abas.push(aba);
        editorEl.appendChild(aba.corpo);
      }
      ativar(aba);
    }

    function ativar(aba) {
      ativa = aba;
      desenharAbas();
      if (aba) revelar(aba.no.caminho); else desenharArvore();
    }

    function fecharAba(aba) {
      var i = abas.indexOf(aba);
      if (i < 0) return;
      abas.splice(i, 1);
      aba.corpo.remove();
      if (aba === ativa) ativar(abas[i] || abas[i - 1] || null); else desenharAbas();
      if (ativa) focarAbaAtiva(); else vazioEl.querySelector('button').focus();
    }

    function focarAbaAtiva() {
      var botao = abasEl.querySelector('.vs-aba.is-ativa .vs-aba__nome');
      if (botao) botao.focus();
    }

    function desenharAbas() {
      abasEl.replaceChildren.apply(abasEl, abas.map(function (aba) {
        var atual = aba === ativa;
        return el('div', {
          class: 'vs-aba' + (atual ? ' is-ativa' : ''),
          // Botão do meio fecha a aba, como em um editor.
          on: { auxclick: function (ev) { if (ev.button === 1) { ev.preventDefault(); fecharAba(aba); } } }
        }, [
          el('button', {
            class: 'vs-aba__nome', type: 'button', title: aba.no.caminho, 'aria-current': atual ? 'true' : null,
            on: { click: function () { repoPendente = null; ativar(aba); focarAbaAtiva(); } }
          }, [icone(aba.no.formato), el('span', { text: aba.no.nome })]),
          el('button', {
            class: 'vs-aba__fechar', type: 'button', 'aria-label': 'Fechar ' + aba.no.nome,
            on: { click: function () { fecharAba(aba); } }
          }, icone('fechar'))
        ]);
      }));
      abas.forEach(function (aba) { aba.corpo.hidden = aba !== ativa; });
      abasEl.hidden = !abas.length;
      ferramentasEl.hidden = !ativa;
      vazioEl.hidden = !!ativa;
      caminhoEl.textContent = ativa ? ativa.no.caminho.split('/').join(' › ') : '';
      acoesEl.replaceChildren.apply(acoesEl, ativa ? acoesDoArquivo(ativa.no) : []);
      estadoArquivo.textContent = ativa ? { markdown: 'Markdown', json: 'JSON', repositorio: 'Repositório' }[ativa.no.formato] : '';
      janela.definirTitulo(ativa ? ativa.no.nome + ' · VSCode' : 'VSCode');
      var abaEl = abasEl.querySelector('.is-ativa');
      if (abaEl) abaEl.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }

    function acoesDoArquivo(no) {
      var acoes = { 'Profissional/Curriculo.md': [['curriculo', 'Abrir no app Currículo'], ['impressao', 'Imprimir']], 'Setup.json': [['setup', 'Abrir Meu Setup']] };
      return (acoes[no.caminho] || []).filter(function (a) { return SO.temApp(a[0]); }).map(function (a) {
        return el('button', { class: 'u-botao vs-acao', type: 'button', text: a[1], on: { click: function () { SO.abrir(a[0]); } } });
      });
    }

    /* ----- Conteúdo dos arquivos ----- */

    function preencher(aba) {
      var no = aba.no;
      if (no.repo) preencherRepositorio(aba.corpo, no.repo);
      else if (no.formato === 'json') aba.corpo.appendChild(desenharJson(gerarSetup()));
      else {
        var markdown = no.nome === 'README.md' ? gerarReadme() : gerarCurriculo(DADOS.curriculo);
        var artigo = el('article', { class: 'vs-md', html: Util.mdBloco(markdown) });
        if (no.nome === 'README.md') ligarFrases(artigo);
        aba.corpo.appendChild(artigo);
      }
    }

    function preencherRepositorio(corpo, repo) {
      var leitura = el('div', { class: 'vs-md__readme' }, el('p', { class: 'vs-suave', text: 'Carregando o README…' }));
      corpo.appendChild(el('article', { class: 'vs-md' }, [
        el('header', { class: 'vs-repo' }, [
          el('h3', { text: repo.nome }),
          repo.descricao ? el('p', { text: repo.descricao }) : null,
          el('div', { class: 'vs-repo__fatos' }, [
            repo.linguagem ? el('span', { class: 'u-chip', text: repo.linguagem }) : null,
            el('span', { class: 'u-chip', text: repo.estrelas + (repo.estrelas === 1 ? ' estrela' : ' estrelas') }),
            repo.fork ? el('span', { class: 'u-chip', text: 'Fork' }) : null,
            repo.arquivado ? el('span', { class: 'u-chip', text: 'Arquivado' }) : null,
            Util.linkExterno(enderecoDoRepo(repo), 'Ver no GitHub')
          ])
        ]),
        leitura
      ]));
      github.buscarReadme(repo.nome).then(function (r) {
        if (encerrada) return;
        var bruto = r.ok ? String(r.markdown || '') : '';
        var markdown = limparMarkdown(bruto, repo);
        if (markdown) {
          leitura.replaceChildren(
            el('p', { class: 'vs-suave vs-md__nota', text: 'Exibição simplificada, sem imagens' + (bruto.length > MAXIMO_DO_README ? ' e só com o começo do texto' : '') + '. O original está no GitHub.' }),
            el('div', { html: Util.mdBloco(markdown) })
          );
        } else {
          leitura.replaceChildren(el('p', {
            class: 'vs-suave',
            // O módulo GitHub não diz se foi 404 ou falha de rede, então o texto não afirma um dos dois.
            text: bruto.trim() ? 'O README deste repositório não tem texto para mostrar aqui. Veja no GitHub.'
              : r.ok ? 'O README deste repositório está vazio.' : 'Não há README para mostrar: ou o repositório não tem um, ou o GitHub não respondeu.'
          }));
        }
      });
    }

    /* ----- Repositórios ----- */

    function carregarRepositorios() {
      repos = { estado: 'carregando', itens: [] };
      mostrarEstadoGithub();
      desenharArvore();
      var busca = github ? github.buscarRepositorios() : Promise.resolve({ estado: 'erro', itens: [] });
      busca.then(function (resultado) {
        if (encerrada) return;
        repos = resultado;
        mostrarEstadoGithub();
        desenharArvore();
        if (!repoPendente) return;
        var pedido = repoPendente;
        repoPendente = null;
        abrirCaminho(pedido);
      });
    }

    function mostrarEstadoGithub() {
      estadoGithub.textContent = repos.estado === 'carregando' ? 'GitHub: carregando…'
        : repos.estado === 'erro' ? 'GitHub: indisponível'
        : 'GitHub: ' + repos.itens.length + (repos.itens.length === 1 ? ' repositório' : ' repositórios');
    }

    /* ----- Caminho pedido por args ----- */

    function abrirCaminho(pedido) {
      var caminho = String(pedido || '').trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
      var no = caminho ? acharNo(caminho) : null;
      if (no && no.tipo === 'arquivo') {
        if (estreito) mostrarPainel(false);
        abrirArquivo(no);
        return;
      }
      if (no) {
        if (!ativa) abrirArquivo(acharNo(INICIAL)); // antes de revelar: abrir um arquivo muda a seleção
        expandidas[no.caminho] = true;
        painelAtual = 'explorador';
        mostrarPainel(true);
        revelar(no.caminho);
        return;
      }
      var ehRepo = caminho.toLowerCase().indexOf(PASTA_GITHUB.toLowerCase() + '/') === 0;
      if (ehRepo && repos.estado === 'carregando') {
        repoPendente = caminho; // abre quando a lista chegar
        return;
      }
      if (caminho) {
        SO.avisar(ehRepo && repos.estado === 'erro' ? 'Não foi possível carregar os repositórios do GitHub.' : 'O arquivo "' + caminho + '" não existe.', 'aviso');
      }
      if (!ativa) abrirArquivo(acharNo(INICIAL));
    }

    /* ----- Arranque ----- */

    vazioEl.append(
      el('p', { text: 'Nenhum arquivo aberto. Escolha um no explorador.' }),
      el('button', {
        class: 'u-botao', type: 'button', text: 'Abrir README.md',
        on: { click: function () { abrirArquivo(acharNo(INICIAL)); focarAbaAtiva(); } }
      })
    );
    conteudoEl.appendChild(raiz);
    mostrarPainel(true);
    medir();
    desenharAbas();
    carregarRepositorios();
    abrirCaminho(args.arquivo);

    var observador = new ResizeObserver(medir);
    observador.observe(conteudoEl);
    janela.dados.receber = function (novos) { if (novos.arquivo) abrirCaminho(novos.arquivo); };
    janela.dados.encerrar = function () { encerrada = true; observador.disconnect(); };
  }

  SO.registrar({
    id: 'vscode',
    titulo: 'VSCode',
    icone: ICONE_APP,
    largura: 1000, altura: 640,
    larguraMin: 520, alturaMin: 360,
    unica: true,
    apelidos: ['code'],
    ordem: 20,
    montar: montar,
    aoReceber: function (args, janela) { if (janela.dados.receber) janela.dados.receber(args); },
    aoFechar: function (janela) { if (janela.dados.encerrar) janela.dados.encerrar(); }
  });
})();
