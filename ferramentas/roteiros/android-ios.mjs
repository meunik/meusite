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
  const deslizar = (de, dx, dy, opcoes) => pagina.arrastar(de, { dx, dy }, { toque: true, segurar: 0, ...opcoes })
  /** Leva o dedo, para e só então solta: sem lance no fim. */
  const levar = async (de, dx, dy) => { await deslizar(de, dx, dy, { passos: 20, soltar: false }); await esperar(300); await pagina.soltar(); await assentar(); await assentar() }
  const voltar = async () => { await avaliar(() => { history.back() }); await assentar() }
  const camadas = () => avaliar(() => history.state?.camadas ?? 0)
  const inicio = () => avaliar(() => getComputedStyle(document.querySelector('[data-tela-inicial]')).visibility === 'visible' && !document.querySelector('[data-janela][data-ativa]'))
  const lista = () => avaliar(() => Boolean(document.querySelector('[role=dialog][aria-label=Aplicativos][data-aberta]')))
  const cartoes = () => avaliar(() => [...document.querySelectorAll('[data-abertos] [data-cartao-de]')].map((e) => document.querySelector(`[data-janela="${e.dataset.cartaoDe}"]`)?.dataset.app).join())
  const naFrente = () => avaliar(() => document.querySelector('[data-janela][data-ativa]')?.dataset.app)
  const tela = () => avaliar(() => { const { scrollLeft, clientWidth } = document.querySelector('[data-tela-inicial]').firstElementChild; return Math.round(scrollLeft / clientWidth * 100) / 100 })
  /** Vai direto a uma das telas, para tocar num ícone dela. */
  const irParaTela = async (n) => { await avaliar((i) => { const e = document.querySelector('[data-tela-inicial]').firstElementChild; e.scrollTo({ left: i * e.clientWidth, behavior: 'instant' }) }, n); await esperar(1100) }
  const livre = () => avaliar(() => document.documentElement.dataset.bloqueio === 'livre')
  const titulo = (app) => avaliar((id) => document.querySelector(`[data-app="${id}"] [data-cabecalho] h2`)?.innerText, app)

  await pagina.emular({ userAgent: APARELHOS[so] })
  await pagina.recarregar(); await esperar(900)
  const raiz = await avaliar(() => ({ ...document.documentElement.dataset }))
  conferir('reconhece o aparelho e usa o fundo dele', raiz.so === so && raiz.fundo === { android: 'fosco', ios: 'liquidGlass' }[so], raiz)
  await capturar(`${so}-01-bloqueio.png`)

  const hora = await avaliar(() => parseFloat(getComputedStyle(document.querySelector('[aria-label="Tela de bloqueio"] time')).fontSize))
  conferir('hora do tamanho das de hoje, tempo de profissão e nenhuma stack', hora <= 80 && await avaliar(() => { const { innerText } = document.querySelector('[aria-label="Tela de bloqueio"]'); return /\d+ anos de profissão/.test(innerText) && /\d+ anos como dev/.test(innerText) && !document.querySelector('[aria-label="Tela de bloqueio"] [title="Vue.js"]') }), hora)
  await tocar({ x: 195, y: 230 }); await assentar()
  conferir('tocar não destrava', !(await livre()))
  await deslizar({ x: 195, y: 700 }, 0, -40, { passos: 30 }); await assentar()
  conferir('puxar pouco não destrava', !(await livre()))
  await deslizar({ x: 195, y: 700 }, 0, -250); await assentar(); await assentar()
  conferir('puxar para cima destrava', await livre())
  conferir('começa na tela inicial, sem janela', await inicio() && !(await r.janelas()).length)
  conferir('a primeira tela tem o nome, o cargo e as stacks, sem aplicativos', (await tela()) === 0 && await avaliar(() => /Marcos Paulo[\s\S]*Desenvolvedor/.test(document.querySelector('[aria-label="Sobre mim"]').innerText) && document.querySelectorAll('[aria-label="Sobre mim"] svg, [aria-label="Sobre mim"] img').length > 10))
  await capturar(`${so}-02-inicio.png`)
  await deslizar({ x: 330, y: 500 }, -260, 0, { passos: 8 }); await esperar(1400)
  conferir('arrastar de lado vai para a segunda tela', (await tela()) === 1, await tela())
  const icones = await avaliar(() => [...document.querySelectorAll('[data-tela-inicial] [data-barra-app]')].map((e) => { const { left, right, top, bottom } = e.getBoundingClientRect(); return { app: e.dataset.barraApp, dentro: left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight } }))
  conferir('ícones inteiros na tela e sem repetir', icones.length === 16 && icones.every(({ dentro }) => dentro) && new Set(icones.map(({ app }) => app)).size === 16, icones)
  await capturar(`${so}-02-segunda.png`)

  if (so === 'ios') {
    await deslizar({ x: 330, y: 560 }, -260, 0, { passos: 8 }); await esperar(1400)
    const biblioteca = await avaliar(() => [...document.querySelectorAll('[aria-label="Biblioteca de Apps"] [data-aplicativo]')].length)
    conferir('depois da última tela vem a Biblioteca, com todos e sem a dock', (await tela()) === 2 && biblioteca === 16 && await avaliar(() => document.querySelector('[data-tela-inicial] nav[aria-label="Barra de aplicativos"]').getBoundingClientRect().right <= 0), [await tela(), biblioteca])
    await capturar('ios-03-biblioteca.png')
    await deslizar({ x: 60, y: 560 }, 260, 0, { passos: 8 }); await esperar(1400)
    conferir('arrastar de volta não sai da página', (await tela()) === 1, await tela())
  }
  const abrirLista = () => (so === 'android' ? levar({ x: 195, y: 620 }, 0, -260) : levar({ x: 195, y: 560 }, 0, 200))
  await abrirLista()
  conferir('puxar abre a lista; só a busca do iPhone chama o teclado', await lista() && (await r.foco()).startsWith('INPUT') === (so === 'ios'), await r.foco())
  await capturar(`${so}-03-lista.png`)
  await levar({ x: 195, y: 480 }, 0, 40)
  conferir('puxar pouco para baixo não fecha', await lista())
  await levar({ x: 80, y: 420 }, 0, 330)
  conferir('puxar para baixo do meio da lista fecha', !(await lista()) && await inicio())
  await abrirLista()
  await voltar()
  conferir('voltar do aparelho fecha a lista', !(await lista()) && await inicio())
  await levar({ x: 195, y: 340 }, 0, 40)
  conferir('puxar pouco a tela inicial não bloqueia', await livre() && await avaliar(() => !document.querySelector('[aria-label="Tela de bloqueio"]')))
  await levar({ x: 195, y: 340 }, 0, 330)
  conferir('puxar para baixo traz a tela de bloqueio', !(await livre()) && await avaliar(() => Math.abs(document.querySelector('[aria-label="Tela de bloqueio"]').getBoundingClientRect().top) < 1))
  await deslizar({ x: 195, y: 700 }, 0, -300); await assentar(); await assentar()
  conferir('e subir de novo volta para a mesma tela', await livre() && (await tela()) === 1)
  if (so === 'ios') await tocar('[data-abre-menu]')
  else { await abrirLista(); await tocar('[role=dialog][data-aberta] input') }
  await assentar()
  conferir('a busca abre com o cursor nela', (await r.foco()).startsWith('INPUT'), await r.foco())
  await pagina.digitar('curri')
  conferir('a busca filtra', await avaliar(() => [...document.querySelectorAll('[role=dialog] [data-aplicativo]')].map((e) => e.dataset.aplicativo).join()) === 'curriculo,impressao')
  await tocar('[role=dialog] [data-aplicativo=curriculo]'); await assentar(); await esperar(400)
  const curriculo = await janela('curriculo')
  conferir('o aplicativo ocupa a tela toda', curriculo?.ativa && curriculo.largura === 390 && curriculo.altura === 844, curriculo)
  conferir('a tela inicial some por trás dele', !(await inicio()))
  conferir('uma camada no histórico', (await camadas()) === 1, await camadas())
  const alto = await avaliar(() => { const e = document.querySelector('[data-app=curriculo] [data-cabecalho]'); const b = e.querySelector('[data-acao-no-alto]'); return { texto: e.innerText, botao: [b?.getAttribute('aria-label'), b?.innerText.trim()], impressao: /Imprimir/.test(document.querySelector('[data-app=curriculo]').innerText) } })
  conferir('data e imprimir ficam no alto, e o botão é só o ícone', alto.texto.includes('Atualizado em') && alto.botao[0] === 'Imprimir' && alto.botao[1] === '' && !alto.impressao, alto)
  if (so === 'ios') {
    const altura = () => avaliar(() => document.querySelector('[data-app=curriculo] [data-cabecalho]').offsetHeight)
    const antes = await altura()
    await avaliar(() => { [...document.querySelectorAll('[data-app=curriculo] .rolagem')].find((e) => e.scrollHeight > e.clientHeight).scrollTop = 300 }); await assentar()
    conferir('o título grande encolhe ao rolar', antes === 96 && (await altura()) === 44, [antes, await altura()])
    await capturar('ios-04-rolado.png')
  }
  await tocar('[data-app=curriculo] [data-acao=voltar]'); await assentar(); await assentar()
  conferir('voltar na tela fecha e limpa o histórico', !(await janela('curriculo')) && await inicio() && (await camadas()) === 0, await camadas())

  await irParaTela(1)
  await tocar('[data-barra-app=configuracoes]'); await assentar(); await esperar(300)
  await tocar('[data-ir-para=papel]'); await assentar()
  conferir('o cabeçalho leva o nome da página de dentro', (await titulo('configuracoes')) === 'Papel de parede', await titulo('configuracoes'))
  await voltar()
  conferir('voltar vai para a lista de Configurações', (await titulo('configuracoes')) === 'Configurações' && Boolean(await janela('configuracoes')), await titulo('configuracoes'))
  await tocar('[data-ir-para=sistema]'); await assentar()
  conferir('Sistema oferece os cinco', await avaliar(() => document.querySelectorAll('[data-app=configuracoes] [role=radio]').length) === 6)
  await deslizar('[data-barra-de-gestos]', 0, -260, { passos: 6 }); await assentar(); await assentar()
  conferir('lance na barrinha: tela inicial, com o aplicativo guardado', await inicio() && (await janela('configuracoes'))?.minimizada && (await camadas()) === 0, await r.janelas())
  await tocar('[data-barra-app=projetos]'); await assentar(); await esperar(300)
  conferir('Projetos abre direto', (await titulo('configuracoes')) === 'Projetos', await titulo('configuracoes'))
  await voltar()
  conferir('e voltar dele vai para a tela inicial', await inicio())

  for (const app of ['curriculo', 'vscode']) { await tocar(`[data-barra-app=${app}]`); await assentar(); await esperar(300); await tocar('[data-barra-de-gestos]'); await assentar(); await assentar() }
  await tocar('[data-barra-app=vscode]'); await assentar(); await esperar(300)
  await levar('[data-barra-de-gestos]', 0, -240)
  conferir('parar no meio mostra os abertos em cartões, do mais recente ao mais antigo', (await cartoes()) === 'vscode,curriculo', await cartoes())
  await capturar(`${so}-08-abertos.png`)
  conferir('os cartões são menores que a tela', await avaliar(() => { const { width } = document.querySelector('[data-app=vscode]').getBoundingClientRect(); return width > innerWidth * 0.5 && width < innerWidth * 0.8 }))
  await voltar()
  conferir('voltar do aparelho sai dos cartões', !(await cartoes()) && (await naFrente()) === 'vscode', await naFrente())
  await levar('[data-barra-de-gestos]', 0, -240)
  await deslizar({ x: 195, y: 420 }, 0, -320); await assentar(); await assentar(); await assentar()
  conferir('puxar o cartão para cima fecha o aplicativo', (await cartoes()) === 'curriculo' && !(await janela('vscode')), await cartoes())
  await tocar({ x: 195, y: 420 }); await assentar(); await assentar()
  conferir('tocar no cartão abre', !(await cartoes()) && (await naFrente()) === 'curriculo')
  await tocar('[data-barra-de-gestos]'); await assentar(); await assentar()
  await tocar('[data-barra-app=vscode]'); await assentar(); await esperar(300)
  await deslizar({ x: 90, y: 832 }, 240, 0, { passos: 8 }); await assentar(); await assentar()
  conferir('barrinha para a direita: aplicativo anterior', (await naFrente()) === 'curriculo', await naFrente())
  await deslizar({ x: 300, y: 832 }, -240, 0, { passos: 8 }); await assentar(); await assentar()
  conferir('e para a esquerda volta', (await naFrente()) === 'vscode', await naFrente())
  await levar('[data-barra-de-gestos]', 0, -240)
  if (so === 'android') await tocar('[data-fechar-tudo]')
  else for (let i = 0; i < 2; i++) { await deslizar({ x: 195, y: 420 }, 0, -320); await assentar(); await assentar() }
  await assentar(); await assentar()
  conferir('fechados todos, a tela inicial volta', await inicio() && !(await r.janelas()).length && (await camadas()) === 0, await r.janelas())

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

  await irParaTela(1)
  const ordem = () => r.ordem('Aplicativos na tela inicial')
  const antes = await ordem()
  await pagina.arrastar(`[data-tela-inicial] [data-chave="${antes[0]}"] button`, `[data-tela-inicial] [data-chave="${antes[2]}"] button`, { toque: true, segurar: 450 }); await assentar()
  conferir('segurar e arrastar muda a ordem, sem abrir a lista', (await ordem())[2] === antes[0] && !(await lista()), await ordem())

  await pagina.emular({ largura: 844, altura: 390 }); await esperar(500); await irParaTela(1)
  conferir('deitado continua celular, e tudo cabe', await inicio() && await avaliar(() => [...document.querySelectorAll('[data-tela-inicial] [data-barra-app]')].every((e) => { const { top, bottom } = e.getBoundingClientRect(); return top >= 0 && bottom <= innerHeight })))
  await tocar('[data-barra-app=curriculo]'); await assentar(); await assentar()
  conferir('deitado, o aplicativo ocupa tudo', (await janela('curriculo'))?.largura === 844, await janela('curriculo'))
  await capturar(`${so}-06-deitado.png`)
  await pagina.emular({ largura: 320, altura: 568 }); await voltar(); await irParaTela(1)
  conferir('no menor celular os ícones não se cobrem', await avaliar(() => { const c = [...document.querySelectorAll('[data-tela-inicial] [data-barra-app]')].map((e) => e.getBoundingClientRect()); return c.every((a, i) => c.every((b, j) => i === j || a.right <= b.left + 1 || b.right <= a.left + 1 || a.bottom <= b.top + 1 || b.bottom <= a.top + 1)) }))
  await capturar(`${so}-07-pequeno.png`)
  conferir('a página não rola de lado', (await r.sobraLateral()) <= 0)
  return r.resultado()
}
