// Roda dentro do index.html, antes do primeiro desenho: escolhe as cores e o papel de parede da abertura, e se ela aparece.
(function () {
  var raiz = document.documentElement
  var busca = new URLSearchParams(location.search)
  // O link ganha do guardado, como em stores/preferencias.ts; sem nenhum dos dois, fica o do index.html.
  function escolher(nome, validos) {
    var guardado = null
    try { guardado = JSON.parse(localStorage.getItem('desktop.' + nome)) } catch (erro) { /* fica o padrão */ }
    var id = [busca.get(nome), guardado].find(function (id) { return validos.indexOf(id) >= 0 })
    if (id) raiz.dataset[nome] = id
  }
  escolher('tema', __TEMAS__)
  escolher('papel', __PAPEIS__)
  raiz.dataset.abertura = busca.get('rapido') === '1' || busca.has('vitrine') ? 'fechada' : 'aberta'
  performance.mark('abertura')
  // O arquivo do site nem chegou: sem isto a abertura ficaria rodando para sempre.
  addEventListener('error', function (evento) {
    var tela = document.getElementById('abertura')
    if (tela && evento.target.tagName === 'SCRIPT') tela.dataset.jogo = 'falha'
  }, true)
})()
