// Configurações: páginas, busca, Setup e Aplicações lá dentro, o chat falando com elas, e a janela estreita com uma coluna só.
// Uso: captura.mjs "github=falha" <saida.png> --animado --so=windows --passos=ferramentas/roteiros/configuracoes.mjs
import { controle, criarRoteiro, daBarra } from './comum.mjs'

const JANELA = '[data-app=configuracoes]'

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, clicar, avaliar, digitar, teclar, assentar, esperar, janela, capturar } = r
  const titulo = () => avaliar((onde) => document.querySelector(`${onde} [data-titulo-da-pagina]`)?.innerText.trim(), JANELA)
  const itens = () => avaliar((onde) => [...document.querySelectorAll(`${onde} [data-ir-para]`)].filter((e) => e.getClientRects().length).map((e) => e.dataset.irPara).join(' '), JANELA)
  const html = () => avaliar(() => ({ ...document.documentElement.dataset }))
  await r.destravar('Enter')

  conferir('na barra: Configurações sim, Setup e Aplicações não', await avaliar(() => [...document.querySelectorAll('[data-barra-app]')].map((e) => e.dataset.barraApp).join(' ')) === 'marcos-code vscode curriculo fotos configuracoes')
  await clicar(r.icone('setup')); await assentar()
  conferir('ícone do Setup abre a página', (await titulo()) === 'Meu Setup' && Boolean(await janela('setup')))
  await clicar(r.icone('aplicacoes')); await assentar()
  conferir('ícone de Aplicações troca de página na mesma janela', (await titulo()) === 'Aplicações' && !(await janela('setup')) && (await r.janelas()).length === 2, await r.janelas())
  await clicar(daBarra('configuracoes')); await assentar(); await clicar(daBarra('configuracoes')); await assentar()
  conferir('minimizar e voltar mantém a página', (await titulo()) === 'Aplicações')

  await clicar(`${JANELA} [data-ir-para=fundo]`); await esperar(200)
  conferir('lista leva à página', (await titulo()) === 'Fundo das janelas')
  const { so, fundo } = await html()
  conferir('fundo do sistema, sem escolha', fundo === { windows: 'fosco', macos: 'liquidGlass', linux: 'janelasDeVidro' }[so], [so, fundo])
  await r.clicarNoTexto(`${JANELA} [role=radio]`, 'Aero'); await esperar(300)
  conferir('escolher vale na hora', (await html()).fundo === 'aero')
  await capturar('ajustes-aero.png')
  await r.clicarNoTexto(`${JANELA} [role=radio]`, 'Automático'); await esperar(300)
  conferir('Automático volta ao do sistema', (await html()).fundo === fundo)

  await clicar(`${JANELA} input[type=search]`); await digitar('dracula'); await esperar(200)
  conferir('busca acha pela opção', (await itens()) === 'tema', await itens())
  await teclar('Enter'); await esperar(200)
  conferir('Enter abre a primeira', (await titulo()) === 'Cores do tema')
  await clicar(`${JANELA} input[type=search]`); await teclar('Escape'); await esperar(200)
  conferir('Esc limpa a busca', (await itens()).split(' ').length === 6, await itens())

  await r.mandar('abre o setup'); await assentar()
  conferir('chat abre o setup lá dentro', (await titulo()) === 'Meu Setup' && (await janela('setup'))?.ativa)
  const resposta = await r.mandar('fecha o setup'); await assentar()
  conferir('chat fecha o setup', !(await janela('configuracoes')), resposta?.tudo.slice(0, 160))
  await r.mandar('abre as configurações'); await assentar()
  conferir('chat abre as configurações', Boolean(await janela('configuracoes')))
  await r.fechar('configuracoes')

  const fundoDoIcone = () => avaliar((alvo) => getComputedStyle(document.querySelector(alvo)).backgroundColor, r.icone('fotos'))
  await r.fechar('marcos-code')
  const antes = await fundoDoIcone()
  await pagina.mover(r.icone('fotos')); await esperar(300)
  conferir('ícone da área não ganha fundo sob o mouse', antes === await fundoDoIcone() && await avaliar((alvo) => !document.querySelector(alvo).className.includes('hover:bg'), r.icone('fotos')), [antes, await fundoDoIcone()])

  await r.emular({ largura: 390, altura: 844 }); await assentar()
  await clicar(daBarra('configuracoes')); await assentar()
  conferir('estreita: começa pela lista', (await itens()).split(' ').length === 6, await itens())
  await clicar(`${JANELA} [data-ir-para=papel]`); await esperar(300)
  conferir('estreita: a página toma o lugar da lista, com o foco', (await itens()) === '' && /Papel de parede/.test(await r.foco()), await r.foco())
  await clicar(`${JANELA} [aria-label="Voltar para a lista"]`); await esperar(300)
  conferir('estreita: voltar mostra a lista, com o foco', (await itens()).split(' ').length === 6 && /Papel de parede/.test(await r.foco()), await r.foco())
  conferir('estreita: nada rola de lado', (await r.sobraLateral()) <= 0)
  conferir('estreita: fechar responde', await clicar(controle('configuracoes', 'fechar')).then(() => true, () => false))
  return r.resultado()
}
