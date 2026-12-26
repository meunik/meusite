// Roda dentro do index.html, antes do primeiro desenho: escolhe as cores da abertura e se ela aparece.
(function () {
  var raiz = document.documentElement
  var busca = new URLSearchParams(location.search)
  var guardado = null
  try { guardado = JSON.parse(localStorage.getItem('desktop.tema')) } catch (erro) { /* fica o padrão */ }
  var tema = [busca.get('tema'), guardado].find(function (id) { return __TEMAS__.indexOf(id) >= 0 })
  if (tema) raiz.dataset.tema = tema
  raiz.dataset.abertura = busca.get('rapido') === '1' || busca.has('vitrine') ? 'fechada' : 'aberta'
  performance.mark('abertura')
  // O arquivo do site nem chegou: sem isto a abertura ficaria rodando para sempre.
  addEventListener('error', function (evento) {
    var tela = document.getElementById('abertura')
    if (tela && evento.target.tagName === 'SCRIPT') tela.dataset.jogo = 'falha'
  }, true)
})()
