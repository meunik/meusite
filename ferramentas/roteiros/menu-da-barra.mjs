// Botão direito na barra: abrir, maximizar, restaurar, minimizar, fechar, fixar e desafixar, com mouse e teclado.
// Uso: captura.mjs "github=falha" <saida.png> --animado --so=linux --passos=ferramentas/roteiros/menu-da-barra.mjs
import { criarRoteiro, daBarra } from './comum.mjs'

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, clicar, janela, assentar, capturar } = r
  const { avaliar, teclar, recarregar } = pagina

  const opcoes = () => avaliar(() => [...document.querySelectorAll('[data-opcao]')].map((item) => item.dataset.opcao).join(' '))
  const naBarra = () => avaliar(() => [...document.querySelectorAll('[data-barra-app]')].map((item) => item.dataset.barraApp))
  const abrirMenu = async (app) => { await clicar(daBarra(app), { botao: 'direito' }); await pagina.esperar(80); return opcoes() }
  const escolher = async (app, opcao) => { await abrirMenu(app); await clicar(`[data-opcao="${opcao}"]`); await assentar() }

  await r.destravar()
  conferir('chat aberto: opções da janela', await abrirMenu('marcos-code') === 'maximizar minimizar desafixar fechar', await opcoes())
  const caixa = await avaliar(() => {
    const { left, top, right, bottom } = document.querySelector('[role="menu"]').getBoundingClientRect()
    return { left, top, right, bottom, largura: innerWidth, altura: innerHeight }
  })
  conferir('menu inteiro na tela', caixa.left >= 0 && caixa.top >= 0 && caixa.right <= caixa.largura && caixa.bottom <= caixa.altura, caixa)
  await capturar('menu-aberto.png')
  conferir('trocar de item num clique só', await abrirMenu('fotos') === 'abrir desafixar', await opcoes())
  await clicar({ x: 700, y: 60 }); await pagina.esperar(80)
  conferir('clicar fora fecha', await opcoes() === '')

  await escolher('marcos-code', 'maximizar')
  conferir('maximizar', (await janela('marcos-code')).maximizada)
  conferir('maximizada: oferece restaurar', await abrirMenu('marcos-code') === 'restaurar minimizar desafixar fechar', await opcoes())
  await clicar('[data-opcao="restaurar"]'); await assentar()
  conferir('restaurar', !(await janela('marcos-code')).maximizada)
  await escolher('marcos-code', 'minimizar')
  conferir('minimizar', (await janela('marcos-code')).minimizada)
  await escolher('marcos-code', 'restaurar')
  conferir('voltar de minimizada', !(await janela('marcos-code')).minimizada)
  await escolher('marcos-code', 'fechar')
  conferir('fechar: some a janela, fica o ícone', !(await janela('marcos-code')) && (await naBarra()).includes('marcos-code'))
  conferir('foco não se perde', (await r.foco()) !== 'BODY', await r.foco())
  await escolher('curriculo', 'abrir')
  conferir('abrir', (await janela('curriculo'))?.ativa)

  await escolher('curriculo', 'desafixar')
  conferir('desafixado e aberto: continua na barra', (await naBarra()).includes('curriculo'), await naBarra())
  await escolher('curriculo', 'fechar')
  conferir('desafixado e fechado: sai', !(await naBarra()).includes('curriculo'), await naBarra())
  await clicar(r.icone('impressao')); await assentar()
  await escolher('impressao', 'fixar')
  await escolher('impressao', 'fechar')
  conferir('fixado e fechado: fica', (await naBarra()).includes('impressao'), await naBarra())

  await avaliar((alvo) => document.querySelector(alvo).focus(), daBarra('vscode'))
  await teclar('Shift+F10'); await pagina.esperar(80)
  if (await opcoes()) {
    await teclar('ArrowDown')
    conferir('setas andam no menu', (await avaliar(() => document.activeElement.dataset.opcao)) === 'desafixar')
    await teclar('Escape')
    conferir('Esc fecha e devolve o foco', (await opcoes()) === '' && (await r.foco()).includes('VSCode'), await r.foco())
  } else conferir('Shift + F10 abre o menu', false)

  await recarregar(); await r.destravar()
  const depois = await naBarra()
  conferir('recarregar: a escolha fica', depois.includes('impressao') && !depois.includes('curriculo'), depois)
  return r.resultado()
}
