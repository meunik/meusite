// Cinco resoluções, com todas as aplicações: rolagem lateral, texto cortado, botão fora da tela, botão sem nome e contraste.
// A pele e o tema vêm do endereço de partida (`--so=`, `tema=`) e valem para todas as visitas.
// Uso: captura.mjs "github=falha&bloqueio=0" <saida.png> --animado --passos=ferramentas/roteiros/resolucoes.mjs
import { APPS, PARTES, controle, criarRoteiro, daJanela } from './comum.mjs'

const TAMANHOS = [[390, 844], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]]

/** Tudo o que se mede dentro da janela da frente. */
const medir = (onde) => {
  const janela = document.querySelector(onde)
  const visivel = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'
  const nome = (e) => `${e.tagName.toLowerCase()} "${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30)}"`
  const todos = [...janela.querySelectorAll('*')].filter((e) => !(e instanceof SVGElement) && visivel(e))
  const folha = (e) => e.closest('#impressao, [data-folha], [aria-hidden=true]')

  const rolaDeLado = todos.filter((e) => ['auto', 'scroll'].includes(getComputedStyle(e).overflowX) && e.scrollWidth - e.clientWidth > 1 && !e.closest('[role=tablist]')).map(nome)
  const semNome = todos.filter((e) => e.matches('button, a[href]') && !(e.innerText.trim() || e.getAttribute('aria-label') || e.title)).map((e) => e.outerHTML.slice(0, 90))
  const controles = [...janela.querySelectorAll('[data-acao]')].filter(visivel)
  const foraDaTela = controles.filter((e) => { const c = e.getBoundingClientRect(); return c.left < 0 || c.top < 0 || c.right > innerWidth + 1 || c.bottom > innerHeight }).map(nome)
  const cortado = todos.filter((e) => e.matches('button, h1, h2, h3, p, li') && e.scrollWidth - e.clientWidth > 1 && getComputedStyle(e).overflowX === 'hidden' && getComputedStyle(e).textOverflow !== 'ellipsis' && !folha(e)).map(nome)

  // Contraste: a cor passa por um canvas, que entende oklch e color-mix.
  const tela = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  const rgba = (cor) => { tela.clearRect(0, 0, 1, 1); tela.fillStyle = cor; tela.fillRect(0, 0, 1, 1); const [r, g, b, a] = tela.getImageData(0, 0, 1, 1).data; return [r, g, b, a / 255] }
  const sobre = (cima, baixo) => [0, 1, 2].map((i) => cima[i] * cima[3] + baixo[i] * (1 - cima[3])).concat(1)
  const luz = (cor) => { const [r, g, b] = cor.map((v) => { const n = v / 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
  const fundo = (e) => { const camadas = []; for (let p = e; p; p = p.parentElement) { const c = rgba(getComputedStyle(p).backgroundColor); if (c[3]) camadas.push(c); if (c[3] === 1) break } return camadas.reduceRight((baixo, cima) => sobre(cima, baixo), [0, 0, 0, 1]) }
  const fracos = new Set()
  for (const e of todos) {
    if (folha(e) || e.closest(':disabled, [aria-disabled=true]') || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue
    const atras = fundo(e); const frente = sobre(rgba(getComputedStyle(e).color), atras)
    const [a, b] = [luz(frente), luz(atras)].sort((x, y) => y - x); const razao = (a + 0.05) / (b + 0.05)
    if (razao < 4.5) fracos.add(`${razao.toFixed(2)} ${nome(e)}`)
  }
  return { rolaDeLado, semNome, foraDaTela, cortado, contraste: [...fracos].slice(0, 6) }
}

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { tema, so } = await r.avaliar(() => ({ ...document.documentElement.dataset }))
  const origem = await r.avaliar(() => location.origin)
  for (const [largura, altura] of TAMANHOS) {
    await r.emular({ largura, altura })
    for (const app of [...PARTES, ...APPS]) {
      await r.abrir(`${origem}/?tema=${tema}&so=${so}&github=falha&bloqueio=0&rapido=1&semchat=1&abrir=${app}`)
      await r.esperar(150)
      const visual = await r.avaliar(() => ({ ...document.documentElement.dataset }))
      r.conferir(`${largura}x${altura} ${app}: ${so} e ${tema}`, visual.so === so && visual.tema === tema, visual)
      const medida = await r.avaliar(medir, daJanela(app))
      const sobra = await r.sobraLateral()
      for (const [nome, achados] of Object.entries(medida)) r.conferir(`${largura}x${altura} ${app}: ${nome}`, !achados.length, achados)
      r.conferir(`${largura}x${altura} ${app}: página não rola de lado`, sobra <= 0, sobra)
      if (app === 'vscode' || app === 'marcos-code') await r.capturar(`res-${largura}-${app}.png`)
    }
    r.conferir(`${largura}x${altura}: fechar responde`, await r.clicar((await pagina.avaliar(() => Boolean(document.querySelector('[data-app=configuracoes] [data-acao=voltar]')))) ? '[data-app=configuracoes] [data-acao=voltar]' : controle('configuracoes', 'fechar')).then(() => true, () => false))
  }
  return r.resultado()
}
