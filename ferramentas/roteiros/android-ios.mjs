// Android e iPhone reconhecidos pelo navegador: bloqueio, tela inicial, lista, aplicativo, gestos e o voltar do aparelho.
// Uso: captura.mjs "github=falha" <saida.png> 390 844 --animado --passos=ferramentas/roteiros/android-ios.mjs
// (APARELHO=ios, variável de ambiente, para o iPhone; sem --so: é o reconhecimento que se testa)
import { criarRoteiro } from './comum.mjs'

const APARELHOS = {
  android: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
  ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',
}

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, avaliar, assentar, capturar, esperar, janela } = r
  const so = process.env.APARELHO ?? 'android'
  const tocar = (alvo) => pagina.clicar(alvo, { toque: true })
  const deslizar = (de, dx, dy) => pagina.arrastar(de, { dx, dy }, { toque: true, segurar: 0 })
  const voltar = async () => { await avaliar(() => { history.back() }); await assentar() }
  const camadas = () => avaliar(() => history.state?.camadas ?? 0)
  const inicio = () => avaliar(() => getComputedStyle(document.querySelector('[data-tela-inicial]')).visibility === 'visible' && !document.querySelector('[data-barra-de-gestos]'))
  const lista = () => avaliar(() => Boolean(document.querySelector('[role=dialog][aria-label=Aplicativos]')))
  const livre = () => avaliar(() => document.documentElement.dataset.bloqueio === 'livre')
  const titulo = (app) => avaliar((id) => document.querySelector(`[data-app="${id}"] [data-cabecalho] h2`)?.innerText, app)

  await pagina.emular({ userAgent: APARELHOS[so] })
  await pagina.recarregar(); await esperar(900)
  const raiz = await avaliar(() => ({ ...document.documentElement.dataset }))
  conferir('reconhece o aparelho e usa o fundo dele', raiz.so === so && raiz.fundo === { android: 'fosco', ios: 'liquidGlass' }[so], raiz)
  await capturar(`${so}-01-bloqueio.png`)

  await deslizar({ x: 195, y: 700 }, 0, -40); await assentar()
  conferir('puxar pouco não destrava', !(await livre()))
  await deslizar({ x: 195, y: 700 }, 0, -250); await assentar(); await assentar()
  conferir('puxar para cima destrava', await livre())
  conferir('começa na tela inicial, sem janela', await inicio() && !(await r.janelas()).length)
  const icones = await avaliar(() => [...document.querySelectorAll('[data-tela-inicial] [data-barra-app]')].map((e) => { const { left, right, top, bottom } = e.getBoundingClientRect(); return { app: e.dataset.barraApp, dentro: left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight } }))
  conferir('ícones inteiros na tela e sem repetir', icones.length === 8 && icones.every(({ dentro }) => dentro) && new Set(icones.map(({ app }) => app)).size === 8, icones)
  await capturar(`${so}-02-inicio.png`)

  if (so === 'android') await deslizar({ x: 195, y: 350 }, 0, -120)
  else await deslizar({ x: 300, y: 350 }, -120, 0)
  await assentar()
  conferir('deslizar abre a lista, sem chamar o teclado', await lista() && !(await r.foco()).startsWith('INPUT'), await r.foco())
  await capturar(`${so}-03-lista.png`)
  await voltar()
  conferir('voltar do aparelho fecha a lista', !(await lista()) && await inicio())
  await tocar('[data-abre-menu]'); await assentar()
  conferir('a busca abre com o cursor nela', (await r.foco()).startsWith('INPUT'), await r.foco())
  await pagina.digitar('curri')
  conferir('a busca filtra', await avaliar(() => [...document.querySelectorAll('[data-aplicativo]')].map((e) => e.dataset.aplicativo).join()) === 'curriculo,impressao')
  await tocar('[data-aplicativo=curriculo]'); await assentar(); await esperar(400)
  const curriculo = await janela('curriculo')
  conferir('o aplicativo ocupa a tela toda', curriculo?.ativa && curriculo.largura === 390 && curriculo.altura === 844, curriculo)
  conferir('a tela inicial some por trás dele', !(await inicio()))
  conferir('uma camada no histórico', (await camadas()) === 1, await camadas())
  if (so === 'ios') {
    const altura = () => avaliar(() => document.querySelector('[data-app=curriculo] [data-cabecalho]').offsetHeight)
    const antes = await altura()
    await avaliar(() => { [...document.querySelectorAll('[data-app=curriculo] .rolagem')].find((e) => e.scrollHeight > e.clientHeight).scrollTop = 300 }); await assentar()
    conferir('o título grande encolhe ao rolar', antes === 96 && (await altura()) === 44, [antes, await altura()])
    await capturar('ios-04-rolado.png')
  }
  await tocar('[data-app=curriculo] [data-acao=voltar]'); await assentar(); await assentar()
  conferir('voltar na tela fecha e limpa o histórico', !(await janela('curriculo')) && await inicio() && (await camadas()) === 0, await camadas())

  await tocar('[data-barra-app=configuracoes]'); await assentar(); await esperar(300)
  await tocar('[data-ir-para=papel]'); await assentar()
  conferir('o cabeçalho leva o nome da página de dentro', (await titulo('configuracoes')) === 'Papel de parede', await titulo('configuracoes'))
  await voltar()
  conferir('voltar vai para a lista de Configurações', (await titulo('configuracoes')) === 'Configurações' && Boolean(await janela('configuracoes')), await titulo('configuracoes'))
  await tocar('[data-ir-para=sistema]'); await assentar()
  conferir('Sistema oferece os cinco', await avaliar(() => document.querySelectorAll('[data-app=configuracoes] [role=radio]').length) === 6)
  await deslizar('[data-barra-de-gestos]', 0, -120); await assentar(); await assentar()
  conferir('barra de gestos: tela inicial, com o aplicativo guardado', await inicio() && (await janela('configuracoes'))?.minimizada && (await camadas()) === 0, await r.janelas())
  await tocar('[data-barra-app=projetos]'); await assentar(); await esperar(300)
  conferir('Projetos abre direto', (await titulo('configuracoes')) === 'Projetos', await titulo('configuracoes'))
  await voltar()
  conferir('e voltar dele vai para a tela inicial', await inicio())

  await tocar('[data-barra-app=marcos-code]'); await assentar(); await esperar(300)
  await tocar('[data-app=marcos-code] [role=region] button'); await esperar(100); await r.quieto(); await assentar()
  conferir('o chat responde', Boolean((await r.ultimaResposta())?.fala))
  await tocar('[data-app=marcos-code] [role=combobox]'); await pagina.digitar('abre o vscode'); await pagina.teclar('Enter'); await r.quieto(); await assentar(); await assentar()
  const doChat = await avaliar(() => ({ frente: document.querySelector('[data-janela][data-ativa]')?.dataset.app, chat: getComputedStyle(document.querySelector('[data-app=marcos-code]')).visibility }))
  conferir('aplicativo aberto pelo chat cobre o chat, que some', doChat.frente === 'vscode' && doChat.chat === 'hidden', doChat)
  await capturar(`${so}-05-vscode.png`)
  await voltar()
  conferir('voltar dele devolve ao chat', (await janela('marcos-code'))?.ativa && !(await janela('vscode')))
  await voltar()

  const ordem = () => r.ordem('Aplicativos na tela inicial')
  const antes = await ordem()
  await pagina.arrastar(`[data-tela-inicial] [data-chave="${antes[0]}"] button`, `[data-tela-inicial] [data-chave="${antes[2]}"] button`, { toque: true, segurar: 450 }); await assentar()
  conferir('segurar e arrastar muda a ordem, sem abrir a lista', (await ordem())[2] === antes[0] && !(await lista()), await ordem())

  await pagina.emular({ largura: 844, altura: 390 }); await esperar(500)
  conferir('deitado continua celular, e tudo cabe', await inicio() && await avaliar(() => [...document.querySelectorAll('[data-tela-inicial] button')].every((e) => { const { top, bottom } = e.getBoundingClientRect(); return top >= 0 && bottom <= innerHeight })))
  await tocar('[data-barra-app=curriculo]'); await assentar(); await assentar()
  conferir('deitado, o aplicativo ocupa tudo', (await janela('curriculo'))?.largura === 844, await janela('curriculo'))
  await capturar(`${so}-06-deitado.png`)
  await pagina.emular({ largura: 320, altura: 568 }); await voltar()
  conferir('no menor celular os ícones não se cobrem', await avaliar(() => { const c = [...document.querySelectorAll('[data-tela-inicial] button')].map((e) => e.getBoundingClientRect()); return c.every((a, i) => c.every((b, j) => i === j || a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1)) }))
  await capturar(`${so}-07-pequeno.png`)
  conferir('a página não rola de lado', (await r.sobraLateral()) <= 0)
  return r.resultado()
}
