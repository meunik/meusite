// Só teclado: destravar, menu, janela, conversa, árvore, abas, divisa e Configurações. O mouse não é usado.
// Uso: captura.mjs "github=falha" <saida.png> --animado --so=windows --passos=ferramentas/roteiros/teclado.mjs   (sem --so parte do "Automático", e a troca de sistema não aparece)
import { criarRoteiro } from './comum.mjs'

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, avaliar, teclar, digitar, assentar, esperar, janela, capturar } = r
  await r.destravar(' ')

  /** Aperta Tab até o foco cair em `seletor`. */
  const irAte = async (seletor, { tecla = 'Tab', limite = 90 } = {}) => {
    for (let vez = 0; vez < limite; vez++) {
      if (await avaliar((alvo) => Boolean(document.activeElement?.matches(alvo)), seletor)) return true
      await teclar(tecla)
      if ((await r.foco()) === 'BODY') continue
    }
    return false
  }
  const contorno = () => avaliar(() => {
    const { outlineStyle, outlineWidth } = getComputedStyle(document.activeElement)
    return outlineStyle !== 'none' && parseFloat(outlineWidth) >= 2
  })

  await digitar('abre o vscode'); await teclar('Enter')
  await esperar(() => document.querySelector('[data-app=vscode]')); await r.quieto(); await assentar()
  conferir('conversar e abrir o VSCode', (await janela('vscode'))?.ativa)
  conferir('foco foi para o VSCode', (await r.foco()).endsWith('|vscode'), await r.foco())

  conferir('Tab chega à árvore', await irAte('[data-app=vscode] [role=treeitem]'))
  await teclar('End'); await teclar('Enter'); await esperar(200)
  conferir('Enter na árvore abre o arquivo', (await r.ordem('Arquivos abertos')).includes('Setup.json'), await r.ordem('Arquivos abertos'))
  conferir('foco visível na árvore', await contorno())
  conferir('Tab chega à divisa', await irAte('[data-app=vscode] [role=separator]'))
  const largura = () => avaliar(() => Number(document.querySelector('[data-app=vscode] [role=separator]').getAttribute('aria-valuenow')))
  const antes = await largura(); await teclar('ArrowRight', { vezes: 2 })
  conferir('setas na divisa', (await largura()) - antes === 32, [antes, await largura()])
  conferir('Tab chega às abas', await irAte('[data-app=vscode] [role=tab]'))
  await teclar('Shift+ArrowLeft'); await assentar()
  conferir('Shift+seta move a aba e o foco fica nela', (await r.ordem('Arquivos abertos'))[0] === 'Setup.json' && await avaliar(() => document.activeElement.title === 'Setup.json'), await r.ordem('Arquivos abertos'))
  await teclar('Delete'); await esperar(200)
  conferir('Delete fecha a aba, sem perder o foco', !(await r.ordem('Arquivos abertos')).includes('Setup.json') && (await r.foco()).endsWith('|vscode'), await r.foco())
  await capturar('teclado-vscode.png')

  conferir('Shift+Tab chega à barra de título', await irAte('[data-app=vscode] [data-cabecalho]', { tecla: 'Shift+Tab' }))
  const parada = await janela('vscode'); await teclar('ArrowLeft', { vezes: 2 }); await assentar()
  conferir('setas movem a janela', (await janela('vscode')).x < parada.x, [parada.x, (await janela('vscode')).x])
  await teclar('Enter'); await assentar(); conferir('Enter maximiza', (await janela('vscode')).maximizada)
  await teclar('Enter'); await assentar(); conferir('Enter restaura', !(await janela('vscode')).maximizada)
  conferir('Tab chega ao minimizar', await irAte('[data-app=vscode] [data-acao=minimizar]'))
  await teclar('Enter'); await assentar()
  conferir('minimizou e o foco foi para o chat', (await janela('vscode')).minimizada && (await r.foco()).endsWith('|marcos-code'), await r.foco())
  conferir('Tab chega à barra', await irAte('[data-barra-app=vscode]'))
  conferir('foco visível na barra', await contorno())
  const barra = await r.ordem('Aplicativos na barra')
  await teclar((await avaliar(() => document.documentElement.dataset.so)) === 'linux' ? 'Shift+ArrowUp' : 'Shift+ArrowLeft'); await assentar()
  conferir('Shift+seta move na barra', (await r.ordem('Aplicativos na barra'))[0] === 'vscode', [barra, await r.ordem('Aplicativos na barra')])
  await teclar('Enter'); await assentar(); conferir('Enter na barra restaura', (await janela('vscode')).ativa)
  await irAte('[data-app=vscode] [data-acao=fechar]', { tecla: 'Shift+Tab' }); await teclar('Enter'); await assentar()
  conferir('fechou e o foco não se perdeu', !(await janela('vscode')) && (await r.foco()) !== 'BODY', await r.foco())

  conferir('Tab chega ao menu', await irAte('[data-abre-menu]'))
  await teclar('Enter'); await assentar()
  conferir('menu aberto com o foco dentro', await avaliar(() => document.activeElement?.getAttribute('role') === 'menuitem'), await r.foco())
  await teclar('End'); await teclar('Enter'); await assentar()
  conferir('Configurações pelo menu', (await janela('configuracoes'))?.ativa, await r.foco())
  await teclar('ArrowRight'); await esperar(300)
  conferir('seta troca o tema', (await avaliar(() => document.documentElement.dataset.tema)) === 'light')
  /** Volta para a lista, entra na página e chega à opção em uso, tudo por Tab. */
  const irPara = async (id) => {
    const achou = await irAte(`[data-ir-para=${id}]`, { tecla: 'Shift+Tab' }) || await irAte(`[data-ir-para=${id}]`)
    await teclar('Enter'); await esperar(200)
    return achou && irAte('[data-app=configuracoes] [aria-checked=true]')
  }
  conferir('Tab chega ao fundo', await irPara('fundo')); await teclar('ArrowRight'); await esperar(300)
  conferir('Tab e seta trocam o fundo, e a cor fica', await avaliar(() => { const { tema, fundo } = document.documentElement.dataset; return fundo === 'solido' && tema === 'light' }))
  await irPara('papel'); await teclar('ArrowRight'); await esperar(300)
  conferir('Tab e seta trocam o papel', (await avaliar(() => document.documentElement.dataset.papel)) === 'montanhas', await avaliar(() => document.documentElement.dataset.papel))
  const so = () => avaliar(() => document.documentElement.dataset.so)
  const soAntes = await so()
  await irPara('sistema'); await teclar('ArrowRight'); await assentar()
  conferir('Tab e seta trocam o sistema', (await so()) !== soAntes, [soAntes, await so()])
  await capturar('teclado-fim.png')
  return r.resultado()
}
