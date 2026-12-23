/* util.js: window.Util, funções de apoio sem dependência de SO nem de DADOS (T-001) */
(function () {
  'use strict';

  /* ---------- DOM ---------- */

  function anexar(pai, filho) {
    if (filho === null || filho === undefined || filho === false) return;
    if (Array.isArray(filho)) { filho.forEach(function (f) { anexar(pai, f); }); return; }
    pai.appendChild(filho instanceof Node ? filho : document.createTextNode(String(filho)));
  }

  function el(marca, props, filhos) {
    var no = document.createElement(marca);
    Object.keys(props || {}).forEach(function (chave) {
      var valor = props[chave];
      if (valor === null || valor === undefined) return;
      if (chave === 'class') no.className = valor;
      else if (chave === 'text') no.textContent = valor;
      else if (chave === 'html') no.innerHTML = valor; // só para saída de Util.md* e SVG escrito neste arquivo
      else if (chave === 'dataset') Object.assign(no.dataset, valor);
      else if (chave === 'on') Object.keys(valor).forEach(function (ev) { no.addEventListener(ev, valor[ev]); });
      else if (typeof valor === 'boolean' && chave.indexOf('aria-') !== 0) no.toggleAttribute(chave, valor);
      else no.setAttribute(chave, String(valor));
    });
    anexar(no, filhos);
    return no;
  }

  var ESQUEMAS_DE_LINK = ['https:', 'http:', 'mailto:', 'tel:'];

  /* Único lugar que decide se um endereço vindo de dados ou de fora pode virar href ou src.
     Devolve o endereço, ou '' se ele for relativo, inválido ou de outro esquema (javascript:, data:...).
     Para iframe, passar ['https:']. O new URL ignora espaços e quebras de linha no esquema, como o navegador. */
  function enderecoSeguro(url, esquemas) {
    var endereco = String(url === null || url === undefined ? '' : url).trim();
    try {
      return (esquemas || ESQUEMAS_DE_LINK).indexOf(new URL(endereco).protocol) >= 0 ? endereco : '';
    } catch (e) { return ''; }
  }

  /* Endereço recusado vira texto comum, sem link. */
  function linkExterno(url, rotulo) {
    var endereco = enderecoSeguro(url);
    if (!endereco) return el('span', { text: rotulo || url || '' });
    return el('a', { class: 'u-link', href: endereco, target: '_blank', rel: 'noopener noreferrer', text: rotulo || url });
  }

  /* ---------- Texto ---------- */

  function texto(valor) { return valor === null || valor === undefined ? '' : String(valor); }

  function escapar(valor) {
    return texto(valor)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function enfase(html) {
    return html
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');
  }

  /* Código e links saem do texto antes da ênfase e voltam no fim: assim um * dentro de uma URL
     ou de um `código` não vira itálico. A marca usa \u0000, que é removido da entrada. */
  function mdInline(entrada) {
    var guardados = [];
    function guardar(html) { guardados.push(html); return '\u0000' + (guardados.length - 1) + '\u0000'; }
    function devolver(html) {
      return html.replace(/\u0000(\d+)\u0000/g, function (_, i) { return devolver(guardados[i]); });
    }
    var html = escapar(texto(entrada).replace(/\u0000/g, ''))
      .replace(/`([^`]+)`/g, function (_, codigo) { return guardar('<code>' + codigo + '</code>'); })
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1') // imagem de README vira o texto alternativo
      .replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:|tel:)[^\s)]+)\)/g, function (_, rotulo, url) {
        return guardar('<a class="u-link" href="' + url + '" target="_blank" rel="noopener noreferrer">' + enfase(rotulo) + '</a>');
      });
    return devolver(enfase(html));
  }

  function mdBloco(markdown) {
    var html = '';
    var lista = [];
    var paragrafo = [];
    var codigo = null; // linhas do bloco ``` aberto, ou null

    function fecharLista() {
      if (lista.length) html += '<ul>' + lista.map(function (li) { return '<li>' + mdInline(li) + '</li>'; }).join('') + '</ul>';
      lista = [];
    }
    function fecharParagrafo() {
      if (paragrafo.length) html += '<p>' + mdInline(paragrafo.join(' ')) + '</p>';
      paragrafo = [];
    }
    function fecharCodigo() {
      if (codigo) html += '<pre><code>' + escapar(codigo.join('\n')) + '</code></pre>';
      codigo = null;
    }

    texto(markdown).replace(/\r\n?/g, '\n').split('\n').forEach(function (bruta) {
      var linha = bruta.trim();
      if (/^```/.test(linha)) {
        if (codigo) { fecharCodigo(); return; }
        fecharLista(); fecharParagrafo();
        codigo = [];
        return;
      }
      if (codigo) { codigo.push(bruta); return; }

      var titulo = linha.match(/^(#{1,4})\s+(.*)$/);
      var item = linha.match(/^[-*]\s+(.*)$/);
      if (titulo) {
        fecharLista(); fecharParagrafo();
        var nivel = titulo[1].length + 2; // a janela já tem h2: o conteúdo começa em h3
        html += '<h' + nivel + '>' + mdInline(titulo[2]) + '</h' + nivel + '>';
      } else if (item) {
        fecharParagrafo();
        lista.push(item[1]);
      } else if (!linha) {
        fecharLista(); fecharParagrafo();
      } else {
        fecharLista();
        paragrafo.push(linha);
      }
    });
    fecharCodigo(); fecharLista(); fecharParagrafo();
    return html;
  }

  function normalizar(valor) {
    return texto(valor).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function limitar(n, min, max) { return Math.max(min, Math.min(max, n)); }

  /* ---------- Ícones do Iconify ---------- */

  var CONJUNTOS_DE_UMA_COR = ['mdi', 'grommet-icons', 'line-md'];
  var iconesColoridos = []; // [{ ref: WeakRef(<img>), nome, cor }], para trocar a cor junto com o tema
  var limpezaEm = 200;      // tamanho da lista que dispara a retirada dos ícones que já saíram da memória

  function iconeUrl(nome, cor) {
    var partes = /^([a-z0-9-]+):([a-z0-9-]+)$/.exec(texto(nome));
    if (!partes) return '';
    var url = 'https://api.iconify.design/' + partes[1] + '/' + partes[2] + '.svg';
    var colorir = cor && CONJUNTOS_DE_UMA_COR.indexOf(partes[1]) >= 0;
    return colorir ? url + '?color=' + encodeURIComponent(cor) : url;
  }

  /* Aceita o nome de um token ('--icone-normal') ou uma cor; o Iconify só entende #rrggbb. */
  function corEmHex(cor) {
    var valor = texto(cor);
    if (valor.indexOf('--') === 0) valor = getComputedStyle(document.documentElement).getPropertyValue(valor).trim();
    var rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/.exec(valor);
    if (!rgb) return valor;
    return '#' + rgb.slice(1).map(function (n) { return Number(n).toString(16).padStart(2, '0'); }).join('');
  }

  /* Desenhos próprios para quando o Iconify falha ou demora. A primeira regra que casar com o nome vale;
     são figuras de objeto, para nunca parecerem campo de formulário nem imagem quebrada. */
  var GLIFOS = [
    [/cpu|memory/, 'M7 7h10v10H7zM10 7V4M14 7V4M10 20v-3M14 20v-3M7 10H4M7 14H4M20 10h-3M20 14h-3'],
    [/expansion-card/, 'M4 4v16M4 7h16v9H4M8 16v2.5h6V16M16 11.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0z'],
    [/disk/, 'M19 6.5C19 7.9 15.9 9 12 9S5 7.9 5 6.5 8.1 4 12 4s7 1.1 7 2.5zM5 6.5v11C5 18.9 8.1 20 12 20s7-1.1 7-2.5v-11M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5'],
    [/monitor/, 'M3 5h18v11H3zM12 16v4M8 20h8'],
    [/keyboard/, 'M2.5 7h19v10h-19zM6.5 10.5h.01M10 10.5h.01M14 10.5h.01M17.5 10.5h.01M8 13.8h8'],
    [/mouse/, 'M12 3a6 6 0 0 1 6 6v6a6 6 0 0 1-12 0V9a6 6 0 0 1 6-6zM12 7v3.5'],
    [/laptop/, 'M5 6h14v9.5H5zM2.5 19h19'],
    [/tablet/, 'M6 3h12v18H6zM10.5 18h3'],
    [/headphones/, 'M5 15v-3a7 7 0 0 1 14 0v3M5 14h3v6H5zM16 14h3v6h-3z'],
    [/microphone/, 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4M9 21h6'],
    [/speaker/, 'M7 3h10v18H7zM12 7h.01M15 14.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0z'],
    [/chair/, 'M8 3h8v8H8zM5.5 10v4h13v-4M12 14v4M7.5 21l4.5-3 4.5 3'],
    [/mail/, 'M3 6h18v12H3zM3.5 6.5 12 13l8.5-6.5'],
    [/location|map/, 'M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11zM14.2 10a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 0 1 4.4 0z'],
    [/^grommet-icons:/, 'M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'], // redes: um elo
    [/^(devicon|logos|vscode-icons):/, 'M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5M13.5 5l-3 14'], // tecnologias: </>
    [/(?:)/, 'm12 5 7 7-7 7-7-7z']
  ];

  function glifo(nome) {
    var desenho = GLIFOS.find(function (g) { return g[0].test(texto(nome)); })[1];
    return el('span', {
      class: 'u-icone__glifo', 'aria-hidden': 'true',
      html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="' + desenho + '"/></svg>'
    });
  }

  var ESPERA_DO_ICONE = 1500; // até aqui o espaço fica vazio; depois entra o glifo, e a imagem o troca se ainda chegar

  /* A caixa tem sempre o mesmo tamanho e o mesmo nome acessível; u-icone--falha só decide o que aparece nela. */
  function icone(nome, opcoes) {
    var op = opcoes || {};
    var cor = op.cor || '--icone-normal';
    var caixa = el('span', op.rotulo
      ? { class: 'u-icone', role: 'img', 'aria-label': op.rotulo }
      : { class: 'u-icone', 'aria-hidden': 'true' }, [glifo(nome)]);
    if (op.tamanho) { caixa.style.width = op.tamanho + 'px'; caixa.style.height = op.tamanho + 'px'; }

    function falhou(sim) { caixa.classList.toggle('u-icone--falha', sim); }

    var url = iconeUrl(nome, corEmHex(cor));
    if (!url) { falhou(true); return caixa; }
    var img = el('img', {
      alt: '', decoding: 'async', referrerpolicy: 'no-referrer',
      on: { load: function () { falhou(false); }, error: function () { falhou(true); } }
    });
    img.src = url;
    caixa.appendChild(img);
    setTimeout(function () { if (!img.complete) falhou(true); }, ESPERA_DO_ICONE);
    if (url.indexOf('?color=') > 0) lembrarIconeColorido({ ref: new WeakRef(img), nome: nome, cor: cor });
    return caixa;
  }

  function lembrarIconeColorido(item) {
    iconesColoridos.push(item);
    if (iconesColoridos.length < limpezaEm) return;
    iconesColoridos = iconesColoridos.filter(function (i) { return i.ref.deref(); });
    limpezaEm = Math.max(200, iconesColoridos.length * 2);
  }

  /* Observa o atributo em vez do evento tema:mudou para o Util não depender do SO. */
  new MutationObserver(function () {
    iconesColoridos = iconesColoridos.filter(function (item) {
      var img = item.ref.deref();
      if (!img) return false;
      var url = iconeUrl(item.nome, corEmHex(item.cor));
      if (img.src !== url) img.src = url;
      return true;
    });
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });

  /* ---------- Armazenamento: localStorage, depois window.name, depois memória ---------- */

  var PREFIXO = 'esboco.';
  var memoria = {}; // chave -> JSON em texto, ou null quando removida

  function lerNomeDaJanela() {
    try {
      var dados = JSON.parse(window.name || '{}');
      // Se o nome já é usado por outra página, não mexe nele.
      return dados && typeof dados === 'object' && !Array.isArray(dados) ? dados : null;
    } catch (e) { return null; }
  }

  function gravarNomeDaJanela(chave, json) {
    var dados = lerNomeDaJanela();
    if (!dados) return false;
    if (json === null) delete dados[chave]; else dados[chave] = json;
    try { window.name = Object.keys(dados).length ? JSON.stringify(dados) : ''; return true; } catch (e) { return false; }
  }

  function ler(chave, padrao) {
    var nome = PREFIXO + chave;
    var json = memoria[nome];
    if (json === undefined) {
      try { json = window.localStorage.getItem(nome); } catch (e) { json = null; }
      if (json === null) json = (lerNomeDaJanela() || {})[nome];
    }
    if (typeof json !== 'string') return padrao;
    try { return JSON.parse(json); } catch (e) { return padrao; }
  }

  /* Devolve false quando o valor ficou só em memória (não sobrevive a recarregar). */
  function gravar(chave, valor) {
    var nome = PREFIXO + chave;
    var json;
    try { json = JSON.stringify(valor); } catch (e) { return false; }
    if (json === undefined) return false;
    memoria[nome] = json;
    try { window.localStorage.setItem(nome, json); return true; } catch (e) { return gravarNomeDaJanela(nome, json); }
  }

  function remover(chave) {
    var nome = PREFIXO + chave;
    memoria[nome] = null;
    try { window.localStorage.removeItem(nome); } catch (e) { /* sem localStorage: segue para o window.name */ }
    gravarNomeDaJanela(nome, null);
  }

  window.Util = {
    el: el,
    escapar: escapar,
    mdInline: mdInline,
    mdBloco: mdBloco,
    enderecoSeguro: enderecoSeguro,
    linkExterno: linkExterno,
    normalizar: normalizar,
    limitar: limitar,
    icone: icone,
    iconeUrl: iconeUrl,
    armazenar: { ler: ler, gravar: gravar, remover: remover }
  };
})();
