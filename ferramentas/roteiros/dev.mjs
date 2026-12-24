// Visita do dev: reordenar nos três lugares, painéis do VSCode, tema, papel e sistema, e tudo de volta depois de recarregar.
// Uso: captura.mjs "" <saida.png> --animado --so=windows --passos=ferramentas/roteiros/dev.mjs
import { comRepositorios, controle, criarRoteiro, daBarra, simularGithub } from './comum.mjs'

const BARRA = 'Aplicativos na barra'
const AREA = 'Aplicativos na área de trabalho'
const ABAS = 'Arquivos abertos'
const iguais = (a, b) => JSON.stringify(a) === JSON.stringify(b)

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, clicar, arrastar, assentar, esperar, capturar, avaliar, janela, ordem } = r
  await comRepositorios(pagina)
  await r.destravar('Enter')
  const html = (nome) => avaliar((dado) => document.documentElement.dataset[dado], nome)

  // 1. Barra
  const barra = await ordem(BARRA)
  await arrastar(daBarra('configuracoes'), daBarra('marcos-code'), { passos: 20, soltar: false })
  await esperar(250); await capturar('01-arrastando-barra.png'); await r.soltar(); await assentar()
  const barraNova = await ordem(BARRA)
  conferir('barra: o último foi para a frente', barraNova[0] === 'configuracoes' && barraNova.length === barra.length, barraNova)
  conferir('barra: arrastar não abre o aplicativo', !(await janela('configuracoes')))

  // 2. Ícones
  await arrastar(r.icone('configuracoes'), r.icone('vscode'), { passos: 20, soltar: false })
  await esperar(250); await capturar('02-arrastando-icone.png'); await r.soltar(); await assentar()
  const area = await ordem(AREA)
  conferir('ícones: Configurações subiu para o 2º lugar', area[1] === 'configuracoes', area)
  conferir('ícones: arrastar não abre o aplicativo', !(await janela('configuracoes')))

  // 3. VSCode: abas, painéis
  await clicar(daBarra('vscode')); await assentar()
  const abrir = async (nome) => { await r.clicarNoTexto('[data-app=vscode] [role=treeitem]', nome); await esperar(300) }
  for (const nome of ['README.md', 'Setup.json', 'package.json', 'painel.vue']) await abrir(nome)
  await capturar('03-vscode.png')
  const abas = await ordem(ABAS)
  conferir('VSCode: cinco abas', abas.length === 5, abas)
  const ativa = () => avaliar(() => document.querySelector('[data-app=vscode] [role=tab][aria-selected=true]')?.title)
  const antes = await ativa()
  await arrastar(`[data-chave="${abas.at(-2)}"] [role=tab]`, `[data-chave="${abas[0]}"] [role=tab]`, { passos: 20, soltar: false })
  await esperar(250); await capturar('04-arrastando-aba.png'); await r.soltar(); await assentar()
  const abasNovas = await ordem(ABAS)
  conferir('VSCode: a aba foi para a frente', abasNovas[0] === abas.at(-2), abasNovas)
  conferir('VSCode: arrastar não troca a ativa', (await ativa()) === antes, [antes, await ativa()])

  const largura = () => avaliar(() => Math.round(document.querySelector('[data-app=vscode] aside').getBoundingClientRect().width))
  const larguraInicial = await largura()
  await arrastar('[data-app=vscode] [role=separator]', { dx: 80 }); await esperar(100)
  const larguraNova = await largura()
  conferir('VSCode: a divisa alarga o painel', larguraNova - larguraInicial === 80, [larguraInicial, larguraNova])
  // Com arquivo editável, a calha dos números fica encostada na divisa e não pode cobri-la.
  await r.clicarNoTexto('[data-app=vscode] [role=treeitem]', 'package.json'); await esperar(300)
  const ativaAntesDeRecarregar = await ativa()
  conferir('VSCode: a divisa responde na largura toda', await avaliar(() => {
    const divisa = document.querySelector('[data-app=vscode] aside + [role=separator]')
    const { left, top, width, height } = divisa.getBoundingClientRect()
    return Array.from({ length: Math.round(width) }, (_, x) => document.elementFromPoint(left + x + 0.5, top + height / 2)).every((alvo) => alvo === divisa)
  }))

  // 4. Configurações, a partir do VSCode
  await clicar('[data-app=vscode] [aria-label="Configurações"]'); await assentar()
  conferir('Configurações abre pelo VSCode', (await janela('configuracoes'))?.ativa)
  const opcao = async (nome) => { await r.clicarNoTexto('[data-app=configuracoes] [role=radio]', nome); await esperar(700) }
  const irPara = async (id) => { await clicar(`[data-app=configuracoes] [data-ir-para=${id}]`); await esperar(200) }
  await opcao('Light'); conferir('tema claro na hora', (await html('tema')) === 'light', await html('tema'))
  await irPara('fundo'); await opcao('Liquid Glass'); conferir('fundo na hora, com a mesma cor', (await html('fundo')) === 'liquidGlass' && (await html('tema')) === 'light', await html('fundo'))
  await irPara('papel'); await opcao('Montanhas'); conferir('papel na hora', (await html('papel')) === 'montanhas', await html('papel'))
  await capturar('05-claro-montanhas.png')
  const so = await html('so')
  const outra = { windows: 'macOS', macos: 'Linux', linux: 'Windows' }[so]
  const abertas = (await r.janelas()).map(({ app }) => app)
  await irPara('sistema'); await opcao(outra); await assentar()
  conferir(`sistema: ${so} para ${outra}`, (await html('so')) === outra.toLowerCase(), await html('so'))
  conferir('sistema: nenhuma janela fechou', iguais((await r.janelas()).map(({ app }) => app), abertas))
  conferir('sistema: a ordem da barra é a mesma', iguais((await ordem(BARRA)).slice(0, 6), barraNova.slice(0, 6)), await ordem(BARRA))
  await capturar('06-outra-pele.png')

  // 5. Recarregar: sem `so` na URL, vale o guardado
  await avaliar(() => { history.replaceState(null, '', location.pathname) })
  await r.recarregar(); await capturar('07-bloqueio-de-volta.png')
  conferir('recarregar: volta bloqueada', (await html('bloqueio')) === 'bloqueada', await html('bloqueio'))
  await simularGithub(pagina)
  await r.destravar(' ')
  conferir('recarregar: tema, fundo, papel e sistema', iguais([await html('tema'), await html('fundo'), await html('papel'), await html('so')], ['light', 'liquidGlass', 'montanhas', outra.toLowerCase()]), [await html('tema'), await html('papel'), await html('so')])
  conferir('recarregar: ordem da barra', iguais(await ordem(BARRA), barraNova), await ordem(BARRA))
  conferir('recarregar: ordem dos ícones', iguais(await ordem(AREA), area), await ordem(AREA))
  await clicar(daBarra('vscode')); await assentar(); await esperar(600)
  conferir('recarregar: ordem das abas', iguais(await ordem(ABAS), abasNovas), await ordem(ABAS))
  conferir('recarregar: aba ativa', ativaAntesDeRecarregar === 'package.json' && (await ativa()) === ativaAntesDeRecarregar, await ativa())
  conferir('recarregar: largura do painel', (await largura()) === larguraNova, await largura())
  await capturar('08-vscode-de-volta.png')

  // 6. README que falha: tentar de novo
  await abrir('robo.py'); await esperar(400); await capturar('09-readme-falhou.png')
  await r.clicarNoTexto('[data-app=vscode] [role=tabpanel] button', 'Tentar de novo'); await esperar(400)
  conferir('README que falhou volta em "Tentar de novo"', await avaliar(() => [...document.querySelectorAll('[data-app=vscode] [role=tabpanel]')].some((painel) => painel.getClientRects().length && painel.innerText.includes('README simulado'))))

  // 7. Quadro externo dentro do editor: um endereço só, clicável
  await clicar('[data-app=vscode] [data-atividade=extensoes]'); await esperar(300)
  await clicar('[data-app=vscode] aside [title^="https://qr"]'); await esperar(2500)
  const links = await avaliar(() => {
    const documento = [...document.querySelectorAll('[data-app=vscode] [role=tabpanel]')].find((painel) => painel.getClientRects().length)
    return [...documento.querySelectorAll('a')].map((link) => link.innerText.trim())
  })
  conferir('quadro no VSCode: o endereço aparece uma vez só', links.filter((texto) => texto.startsWith('https://')).length === 1, links)
  await capturar('10-extensao.png')
  await clicar(controle('vscode', 'maximizar')); await assentar(); await capturar('11-vscode-cheio.png')
  conferir('sem rolagem lateral', (await r.sobraLateral()) <= 0, await r.sobraLateral())
  return r.resultado()
}
