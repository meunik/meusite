// Celular, só com toque: destravar, conversar, abrir tudo pela barra e pelos ícones, menu, minimizar e fechar.
// Uso: captura.mjs "github=falha" <saida.png> 390 844 --animado --so=linux --passos=ferramentas/roteiros/celular.mjs
import { APPS, controle, criarRoteiro, daBarra } from './comum.mjs'

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, avaliar, assentar, capturar, esperar, janela } = r
  const tocar = (alvo) => pagina.clicar(alvo, { toque: true })

  await tocar({ x: 195, y: 180 })
  await esperar(() => document.documentElement.dataset.bloqueio === 'livre'); await assentar()
  conferir('o teclado não abre sozinho', !(await r.foco()).startsWith('INPUT'), await r.foco())
  await capturar('cel-01-chat.png')
  await tocar('[data-app=marcos-code] [aria-label="Sugestões"] button, [data-app=marcos-code] [role=region] button')
  await esperar(100); await r.quieto(); await assentar(); await capturar('cel-02-resposta.png')
  conferir('sugestão responde', Boolean((await r.ultimaResposta())?.fala), await r.ultimaResposta())

  conferir('barra: os fixos cabem inteiros', await avaliar(() => [...document.querySelectorAll('[data-barra-app]')].every((item) => item.getBoundingClientRect().right <= innerWidth)))
  await tocar(controle('marcos-code', 'minimizar')); await assentar(); await capturar('cel-03-area.png')
  conferir('ícones: todos inteiros na tela', await avaliar(() => [...document.querySelectorAll('[aria-label="Aplicativos na área de trabalho"] button')].every((icone) => { const { left, right } = icone.getBoundingClientRect(); return left >= 0 && right <= innerWidth })))
  for (const app of APPS.filter((id) => id !== 'marcos-code')) {
    await tocar(r.icone(app)); await assentar(); await esperar(400)
    const aberta = await janela(app)
    conferir(`${app}: ocupa a largura toda`, aberta?.ativa && aberta.largura === 390, aberta)
    const sobra = await avaliar((id) => {
      const moldura = document.querySelector(`[data-app="${id}"]`)
      return [...moldura.querySelectorAll('*')].filter((e) => e.getClientRects().length && getComputedStyle(e).overflowX !== 'visible' && getComputedStyle(e).overflowX !== 'clip')
        .filter((e) => e.scrollWidth - e.clientWidth > 1 && getComputedStyle(e).overflowX !== 'hidden').map((e) => `${e.tagName}.${String(e.className).slice(0, 50)} +${e.scrollWidth - e.clientWidth}`)
    }, app)
    conferir(`${app}: nada rola de lado`, sobra.filter((texto) => !/tablist|scrollbar-width/.test(texto)).length === 0, sobra)
    const botoes = await avaliar((id) => [...document.querySelectorAll(`[data-app="${id}"] [data-acao]`)].map((botao) => { const { width, height } = botao.getBoundingClientRect(); return [Math.round(width), Math.round(height)] }), app)
    conferir(`${app}: minimizar e fechar com 40x40 ou mais`, botoes.length === 2 && botoes.every(([largura, altura]) => largura >= 40 && altura >= 40), botoes)
    await capturar(`cel-${app}.png`)
    await tocar(controle(app, 'fechar')); await assentar()
  }
  await tocar(daBarra('curriculo')); await assentar()
  conferir('barra abre o currículo', (await janela('curriculo'))?.ativa)
  await tocar('[data-abre-menu]'); await assentar(); await capturar('cel-04-menu.png')
  await r.teclar('Escape'); await assentar()
  conferir('página não rola de lado', (await r.sobraLateral()) <= 0, await r.sobraLateral())
  return r.resultado()
}
