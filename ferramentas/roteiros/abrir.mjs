// As 8 aplicações (duas são páginas de Configurações) abertas pelo menu, pela barra e pelo chat; mover e redimensionar. Nenhuma abertura mexe nas outras janelas.
// Uso: captura.mjs "github=falha" <saida.png> --animado --so=linux --passos=ferramentas/roteiros/abrir.mjs
import { APPS, PARTES, criarRoteiro, daBarra } from './comum.mjs'

const PEDIDOS = {
  vscode: 'abre o vscode', curriculo: 'mostra o curriculo', setup: 'me mostra o setup', fotos: 'abre as fotos',
  projetos: 'abre os projetos', impressao: 'imprime o curriculo', configuracoes: 'abre as configurações',
}

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, clicar, janela, janelas, assentar, capturar, arrastar } = r
  await r.destravar('Enter')
  await r.fechar('marcos-code')

  // Pelo menu, todas juntas: nenhuma mexe nas outras.
  for (const app of APPS) {
    const antes = await janelas()
    await clicar('[data-abre-menu]'); await assentar()
    if (app === 'vscode') await capturar('20-menu.png')
    const titulo = await pagina.avaliar((id) => document.querySelector(`[aria-label="Aplicativos na área de trabalho"] [data-chave="${id}"]`)?.innerText.trim(), app)
    await r.clicarNoTexto('[role=menuitem]', titulo); await assentar()
    const depois = await janelas()
    conferir(`menu abre ${app}`, depois.find((aberta) => aberta.app === app)?.ativa, titulo)
    conferir(`abrir ${app} não mexe nas outras`, antes.every((velha) => {
      const nova = depois.find((aberta) => aberta.app === velha.app)
      return nova && ['x', 'y', 'largura', 'altura', 'minimizada', 'maximizada'].every((m) => nova[m] === velha[m])
    }))
  }
  await capturar('21-todas-as-janelas.png')
  for (const app of PARTES) {
    const antes = (await janelas()).length
    await clicar(r.icone(app)); await assentar()
    conferir(`ícone abre ${app} em Configurações`, (await janela(app))?.app === 'configuracoes' && (await janelas()).length === antes, await janelas())
  }
  for (const app of APPS) await r.fechar(app)
  conferir('fechou todas', (await janelas()).length === 0, await janelas())

  // Pela barra, as fixas.
  for (const app of await r.ordem('Aplicativos na barra')) {
    await clicar(daBarra(app)); await assentar()
    conferir(`barra abre ${app}`, (await janela(app))?.ativa)
    await r.fechar(app)
  }

  // Mover e redimensionar. Para cima: a janela é alta, e para baixo a alça iria para trás da barra.
  await clicar(r.icone('fotos')); await assentar()
  const parada = await janela('fotos')
  await arrastar('[data-app=fotos] [data-cabecalho]', { dx: 60, dy: -20 }); await assentar()
  const movida = await janela('fotos')
  conferir('arrastar move', movida.x - parada.x === 60 && movida.y - parada.y === -20, [parada, movida])
  await arrastar({ x: movida.x + movida.largura - 2, y: movida.y + movida.altura - 2 }, { dx: -90, dy: -70 }); await assentar()
  const menor = await janela('fotos')
  conferir('alça redimensiona', movida.largura - menor.largura === 90 && movida.altura - menor.altura === 70, [movida, menor])
  await r.fechar('fotos')

  // Pelo chat.
  for (const [app, frase] of Object.entries(PEDIDOS)) {
    const resposta = await r.mandar(frase); await assentar()
    conferir(`chat abre ${app}`, (await janela(app))?.ativa, resposta?.tudo.slice(0, 160))
    if (app === 'setup') await capturar('30-pelo-chat.png')
    await r.fechar(app)
  }
  conferir('sem rolagem lateral', (await r.sobraLateral()) <= 0, await r.sobraLateral())
  return r.resultado()
}
