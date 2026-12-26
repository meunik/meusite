// Arquivos de 24 horas: criar com dois cliques, salvar, endereço, outro visitante, chat, bloqueio e impressão.
// Precisa do /api/ (dev, preview ou container). Uso: captura.mjs "github=falha" <saida.png> --animado --so=windows --passos=ferramentas/roteiros/arquivos.mjs
import { criarRoteiro, daBarra } from './comum.mjs'

const FAIXA = '[data-app=vscode] [aria-label="Arquivos abertos"]'
const CAMPO = '[data-app=vscode] [role=dialog] input'

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, clicar, digitar, teclar, avaliar, assentar, esperar, capturar, janela } = r
  const marca = Date.now().toString(36)
  const [um, dois] = [`roteiro-${marca}.txt`, `roteiro ${marca}`]
  await r.destravar('Enter')

  const caminho = () => avaliar(() => decodeURIComponent(location.pathname))
  const nasLinhas = (seletor) => avaliar((onde) => [...document.querySelectorAll(onde)].map((item) => item.innerText.trim()), seletor)
  const diretorio = () => nasLinhas('[data-app=vscode] [role=treeitem]')
  const abas = () => nasLinhas('[data-app=vscode] [role=tab]')
  const rodape = () => avaliar(() => document.querySelector('[data-app=vscode] footer').innerText.replace(/\s+/g, ' '))
  const noServidor = async (nome) => avaliar(async (qual) => (await fetch(`/api/arquivos/${encodeURIComponent(qual)}`)).status, nome)
  const doisCliques = () => avaliar((onde) => {
    const faixa = document.querySelector(onde)
    const { right, top, height } = faixa.getBoundingClientRect()
    const alvo = document.elementFromPoint(right - 120, top + height / 2)
    alvo.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    return alvo === faixa
  }, FAIXA)
  const salvarComo = async (nome) => { await teclar('Control+s'); await esperar(200); await clicar(CAMPO); await digitar(nome); await teclar('Enter'); await esperar(600) }

  // 1. Criar e salvar
  await clicar(daBarra('vscode')); await assentar()
  const vscode = await janela('vscode')
  conferir('a área livre ao lado das abas recebe os dois cliques', await doisCliques()); await esperar(300)
  conferir('arquivo novo tem aba', (await abas()).includes('Sem título-1'), await abas())
  conferir('arquivo novo não está no diretório', !(await diretorio()).some((nome) => nome.startsWith('Sem título')))
  conferir('o cursor já está no texto', (await avaliar(() => document.activeElement?.tagName)) === 'TEXTAREA')
  await digitar('primeira linha <b>x</b>'); await esperar(100)
  conferir('avisa que não está salvo', (await rodape()).includes('Não salvo'), await rodape())
  await teclar('Control+s'); await esperar(200); await capturar('01-nome.png')
  conferir('Ctrl+S pede o nome', await avaliar((onde) => document.activeElement === document.querySelector(onde), CAMPO))
  await digitar('api'); await teclar('Enter'); await esperar(200)
  conferir('nome do próprio site é recusado', (await nasLinhas('[data-app=vscode] [role=dialog] [role=alert]')).length === 1)
  await teclar('Escape'); await esperar(150)
  await salvarComo(um)
  conferir('salvo: aparece no diretório', (await diretorio()).includes(um), await diretorio())
  conferir('salvo: o nome está no endereço', (await caminho()) === `/${um}/`, await caminho())
  conferir('salvo: contagem na barra de baixo', /Expira em (24:00:00|23:59:\d\d)/.test(await rodape()), await rodape())
  conferir('salvo: mora na pasta Arquivos', (await avaliar((nome) => document.querySelector(`[data-caminho="Arquivos/${nome}"]`) !== null, um)))
  const antes = await rodape(); await esperar(2100)
  conferir('a contagem anda', (await rodape()) !== antes, [antes, await rodape()])

  // 2. Editar: sobe sozinho
  await digitar('mais '); await esperar(900)
  const texto = await avaliar(async (qual) => (await (await fetch(`/api/arquivos/${qual}`)).json()).arquivo.conteudo, um)
  conferir('o que se escreve é salvo sozinho', texto.includes('mais ') && texto.includes('<b>x</b>'), texto)

  // 3. O segundo arquivo
  await doisCliques(); await esperar(300); await digitar('segundo'); await salvarComo(um)
  conferir('nome repetido é recusado', (await nasLinhas('[data-app=vscode] [role=dialog] [role=alert]')).join().includes('Já existe'))
  await teclar('Escape'); await salvarComo(dois)
  conferir('dois arquivos no endereço', (await caminho()) === `/${um}/${dois}/`, await caminho())
  await capturar('02-dois-arquivos.png')

  // 4. Outro visitante, sem nada guardado
  await avaliar(() => localStorage.clear()); await r.recarregar(); await r.destravar('Enter'); await esperar(900)
  conferir('outro visitante: abre o VSCode com os dois', (await abas()).join() === [um, dois].join(), await abas())
  conferir('outro visitante: lê o texto', await avaliar(() => [...document.querySelectorAll('[data-app=vscode] [role=tabpanel]')].some((painel) => painel.getClientRects().length && painel.innerText.includes('<b>x</b>'))))
  conferir('outro visitante: pode editar', (await rodape()).includes('Editando') && (await rodape()).includes('Expira em'), await rodape())
  // Um terceiro computador, pelo servidor: o campo aberto muda sozinho e o cursor fica na mesma letra.
  const CAMPO_ABERTO = '[data-app=vscode] [role=tabpanel]:not([style*="none"]) textarea'
  await avaliar((onde) => { const campo = document.querySelector(onde); campo.focus(); campo.setSelectionRange(3, 3) }, CAMPO_ABERTO)
  const mudarDeLonge = (nome, comeco) => avaliar(async ([qual, novo]) => {
    const { arquivo } = await (await fetch(`/api/arquivos/${qual}`)).json()
    const corpo = JSON.stringify({ conteudo: novo + arquivo.conteudo, versao: arquivo.versao })
    return (await fetch(`/api/arquivos/${qual}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: corpo })).status
  }, [nome, comeco])
  conferir('de longe: o servidor aceita', (await mudarDeLonge(um, 'LONGE ')) === 200); await esperar(900)
  const vivo = await avaliar((onde) => { const { value, selectionStart } = document.querySelector(onde); return { value, selectionStart } }, CAMPO_ABERTO)
  conferir('ao vivo: a mudança de longe aparece, e o cursor acompanha', vivo.value.startsWith('LONGE ') && vivo.selectionStart === 9, vivo)
  await digitar('AQUI'); await esperar(900)
  const junto = await avaliar(async (qual) => (await (await fetch(`/api/arquivos/${qual}`)).json()).arquivo.conteudo, um)
  conferir('outro visitante: o que ele escreve é salvo', junto.startsWith('LONGE ') && junto.includes('AQUI'), junto)
  await capturar('03-outro-visitante.png')

  // 5. O endereço não cria
  await avaliar((nome) => history.replaceState(null, '', `/${nome}/${location.search}`), `nao-existe-${marca}.txt`)
  await avaliar(() => localStorage.clear()); await r.recarregar(); await r.destravar('Enter'); await esperar(700)
  conferir('endereço que não existe: avisa', (await nasLinhas('[aria-label=Avisos]')).join().includes('não existe'), await nasLinhas('[aria-label=Avisos]'))
  conferir('endereço que não existe: volta a / e não abre o VSCode', (await caminho()) === '/' && !(await janela('vscode')), await caminho())
  conferir('endereço que não existe: nada foi criado', (await noServidor(`nao-existe-${marca}.txt`)) === 404)

  // 6. Chat
  const lista = await r.mandar('quais arquivos existem?')
  conferir('chat: lista os arquivos', lista.fala.includes(um) && lista.fala.includes(dois), lista.fala)
  const solta = await r.mandar('tem algum arquivo no vscode?')
  conferir('chat: entende a pergunta de outro jeito', solta.fala.includes(um), solta.fala)
  const lido = await r.mandar(`lê o arquivo ${um}`)
  conferir('chat: mostra o conteúdo, sem virar HTML', lido.tudo.includes('<b>x</b>'), lido.tudo)
  await capturar('04-chat.png')
  const ausente = await r.mandar('abre o arquivo sumido.txt')
  conferir('chat: diz que não existe', /não (encontrei|existe)/i.test(ausente.fala), ausente.fala)
  await r.mandar(`abre o arquivo ${dois} no vscode`); await esperar(900)
  conferir('chat: abre no VSCode', (await abas()).includes(dois) && (await caminho()) === `/${dois}/`, [await abas(), await caminho()])

  // 7. Fechar com texto por salvar
  await clicar(daBarra('vscode')); await assentar()
  if (!(await janela('vscode')).ativa) { await clicar(daBarra('vscode')); await assentar() }
  await doisCliques(); await esperar(300); await digitar('não perder'); await teclar('Escape')
  await clicar('[data-app=vscode] [role=tablist] [aria-label="Fechar Sem título-1"]'); await esperar(200)
  conferir('fechar com texto por salvar pergunta', (await nasLinhas('[data-app=vscode] [role=dialog]')).join().includes('antes de fechar'))
  await capturar('05-fechar.png')
  await r.clicarNoTexto('[data-app=vscode] [role=dialog] button', 'Fechar sem salvar'); await esperar(200)
  conferir('fechar sem salvar fecha', !(await abas()).includes('Sem título-1'), await abas())

  // 8. Atalhos da página
  await teclar('Control+l'); await assentar()
  conferir('Ctrl+L bloqueia', (await avaliar(() => document.documentElement.dataset.bloqueio)) === 'bloqueada')
  await capturar('06-bloqueada.png')
  await teclar('Control+p'); await assentar()
  conferir('bloqueada: Ctrl+P não abre nada', !(await janela('impressao')))
  await r.destravar('Enter')
  conferir('destravar devolve as janelas e o foco', (await janela('vscode'))?.ativa && (await r.foco()) !== 'BODY', await r.foco())
  await teclar('Control+p'); await assentar()
  conferir('Ctrl+P abre Imprimir currículo', (await janela('impressao'))?.ativa)
  conferir('o VSCode abre do tamanho do Currículo', vscode.largura >= 1050 && vscode.altura >= 740, vscode)
  conferir('sem rolagem lateral', (await r.sobraLateral()) <= 0)
  return r.resultado()
}
