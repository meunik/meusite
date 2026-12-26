// Botão direito nos arquivos do VSCode: ao lado, chat, compartilhar, copiar, renomear e excluir; e quantas pessoas estão vendo.
// Precisa do /api/ (dev, preview ou container). Uso: captura.mjs "github=falha&semchat=1" <saida.png> 1440 900 --animado --so=windows --passos=ferramentas/roteiros/menu-dos-arquivos.mjs
import { criarRoteiro, daBarra } from './comum.mjs'

const VSCODE = '[data-app=vscode]'
const DIALOGO = `${VSCODE} [role=dialog]`

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, clicar, digitar, teclar, avaliar, assentar, esperar, capturar, janela } = r
  const marca = Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
  const [um, dois, tres] = [`menu-${marca}.txt`, `menu-dois-${marca}.txt`, `menu-tres-${marca}.txt`]
  const pasta = `Pasta ${marca}`

  const api = (metodo, caminho, corpo) => avaliar(async ([method, onde, dados]) => {
    const resposta = await fetch(`/api/${onde}`, { method, headers: { 'Content-Type': 'application/json' }, body: dados && JSON.stringify(dados) })
    return { status: resposta.status, ...(await resposta.json()) }
  }, [metodo, caminho, corpo])
  const nasLinhas = (seletor) => avaliar((onde) => [...document.querySelectorAll(onde)].map((item) => item.innerText.trim()), seletor)
  const abas = () => nasLinhas(`${VSCODE} [role=tab]`)
  const itemDe = (caminho) => `${VSCODE} [data-caminho="${caminho}"]`
  const existe = (seletor) => avaliar((onde) => document.querySelector(onde) !== null, seletor)
  // Com muitos arquivos, o item pode estar rolado para fora da vista.
  const menuEm = async (seletor) => { await avaliar((onde) => document.querySelector(onde)?.scrollIntoView({ block: 'center' }), seletor); await clicar(seletor, { botao: 'direito' }); await esperar(120) }
  const escolher = async (seletor, opcao) => { await menuEm(seletor); await clicar(`[data-opcao="${opcao}"]`); await esperar(250) }
  const copiado = () => avaliar(() => window.__copiado)
  const pessoas = () => avaliar(() => document.querySelector('[data-pessoas]')?.innerText.trim().split(/\s/)[0] ?? null)

  await r.destravar('Enter')
  for (const [nome, conteudo, onde] of [[um, 'texto do um', 'Arquivos'], [dois, 'texto do dois', pasta], [tres, 'texto do três', `${pasta}/Dentro`]]) await api('POST', 'arquivos', { nome, conteudo, pasta: onde })
  await avaliar(() => { navigator.clipboard.writeText = async (texto) => { window.__copiado = texto } })
  await clicar(daBarra('vscode')); await assentar(); await esperar(500)

  // 1. O menu
  await menuEm(itemDe(`Arquivos/${um}`))
  conferir('as opções, na ordem', (await nasLinhas('[role=menu] [role=menuitem]')).join('|') === 'Abrir ao Lado|Abrir no Chat|Compartilhar|Copiar|Copiar o Caminho|Copiar nome do arquivo|Renomear...|Excluir', await nasLinhas('[role=menu] [role=menuitem]'))
  conferir('três traços', (await nasLinhas('[role=menu] [role=separator]')).length === 3)
  await capturar('m1-menu.png')
  await teclar('Escape'); await esperar(100)
  conferir('Esc fecha', !(await existe('[role=menu]')))
  await menuEm(itemDe('README.md'))
  conferir('arquivo da página: não dá para renomear nem excluir', (await nasLinhas('[role=menu] [role=menuitem]:disabled')).join() === 'Renomear...,Excluir', await nasLinhas('[role=menu] [role=menuitem]:disabled'))
  await teclar('Escape')

  // 2. Copiar
  await escolher(itemDe(`Arquivos/${um}`), 'copiar'); await esperar(400)
  conferir('Copiar leva o texto', (await copiado()) === 'texto do um', await copiado())
  await escolher(itemDe(`Arquivos/${um}`), 'copiar-caminho')
  conferir('Copiar o Caminho leva o link', (await copiado()) === `${await avaliar(() => location.origin)}/${um}/`, await copiado())
  await escolher(itemDe(`Arquivos/${um}`), 'copiar-nome')
  conferir('Copiar nome', (await copiado()) === um, await copiado())

  // 3. Compartilhar
  await escolher(itemDe(`Arquivos/${um}`), 'compartilhar')
  const destinos = await avaliar(() => [...document.querySelectorAll('[data-destino]')].map((item) => [item.innerText.trim(), item.getAttribute('href')]))
  conferir('Compartilhar: quatro destinos', destinos.map(([nome]) => nome).join() === 'WhatsApp,Telegram,Mail,Copiar link', destinos)
  conferir('Compartilhar: o link vai em todos', destinos.slice(0, 3).every(([, endereco]) => decodeURIComponent(endereco).includes(`/${um}/`)), destinos)
  await capturar('m2-compartilhar.png')
  await clicar('[data-destino=link]'); await esperar(200)
  conferir('Copiar link copia e fecha', (await copiado()).endsWith(`/${um}/`) && !(await existe(DIALOGO)))

  // 4. Abrir ao lado
  await clicar(itemDe(`Arquivos/${um}`)); await esperar(500)
  await clicar(itemDe(pasta)); await esperar(200)
  await escolher(itemDe(`${pasta}/${dois}`), 'ao-lado'); await esperar(500)
  const areas = await avaliar(() => [...document.querySelectorAll('[data-app=vscode] [role=tabpanel]')].filter((painel) => painel.getClientRects().length).map((painel) => [painel.querySelector('textarea')?.value, Math.round(painel.getBoundingClientRect().left)]))
  conferir('dois arquivos lado a lado', areas.length === 2 && areas[0][0] === 'texto do um' && areas[1][0] === 'texto do dois' && areas[1][1] > areas[0][1], areas)
  await digitar('!'); await esperar(900)
  conferir('o que se escreve ao lado também é salvo', (await api('GET', `arquivos/${dois}`)).arquivo.conteudo.includes('!'))
  await capturar('m3-ao-lado.png')
  // No macOS os avisos saem no alto e, por instantes, cobrem este botão.
  for (let vez = 0; vez < 40 && (await nasLinhas('[aria-label=Avisos]')).join(''); vez++) await esperar(250)
  await clicar(`${VSCODE} [aria-label="Fechar a área ao lado"]`); await esperar(200)
  conferir('fechar a área mantém a aba', (await abas()).includes(dois) && !(await existe(`${VSCODE} [aria-label^="Ao lado"]`)), await abas())

  // 5. Quantas pessoas
  await clicar(itemDe(`Arquivos/${um}`)); await esperar(500)
  conferir('só eu: 1', (await pessoas()) === '1', await pessoas())
  await avaliar((nome) => new Promise((pronto) => {
    const [canal, pessoa] = [0, 1].map(() => crypto.randomUUID().replaceAll('-', ''))
    window.__outra = new EventSource(`/api/ao-vivo?canal=${canal}&pessoa=${pessoa}`)
    window.__outra.addEventListener('lista', async () => {
      await fetch('/api/vendo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ canal, arquivos: [nome] }) })
      pronto()
    })
  }), um)
  await esperar(300)
  conferir('chegou outra pessoa: 2', (await pessoas()) === '2', await pessoas())
  await capturar('m4-pessoas.png')
  await avaliar(() => window.__outra.close()); await esperar(500)
  conferir('ela saiu: 1', (await pessoas()) === '1', await pessoas())

  // 6. Renomear
  const novo = `outro-${marca}.txt`
  await escolher(itemDe(`Arquivos/${um}`), 'renomear')
  conferir('o nome vem selecionado, sem a extensão', await avaliar(() => { const { value, selectionStart, selectionEnd } = document.activeElement; return value.slice(selectionStart, selectionEnd) }) === um.replace('.txt', ''))
  await capturar('m5-renomear.png')
  await digitar(novo.replace('.txt', '')); await teclar('Enter'); await esperar(600)
  conferir('renomeado: aba, diretório e endereço', (await abas()).includes(novo) && await existe(itemDe(`Arquivos/${novo}`)) && (await avaliar(() => location.pathname)).includes(novo), await abas())
  conferir('renomeado: o nome antigo não existe mais', (await api('GET', `arquivos/${um}`)).status === 404)

  // 7. Abrir no chat
  await escolher(itemDe(`Arquivos/${novo}`), 'no-chat'); await assentar(); await r.quieto()
  const fala = await r.ultimaResposta()
  conferir('Abrir no Chat mostra o texto', fala?.tudo.includes('texto do um'), fala)
  await capturar('m6-chat.png')
  await r.fechar('marcos-code')
  await escolher(itemDe('README.md'), 'no-chat'); await assentar(); await r.quieto()
  conferir('Abrir no Chat vale para os da página', (await r.ultimaResposta())?.tudo.includes('README.md'), await r.ultimaResposta())
  await r.fechar('marcos-code')
  if (!(await janela('vscode')).ativa) { await clicar(daBarra('vscode')); await assentar() }

  // 8. Excluir
  await escolher(itemDe(`Arquivos/${novo}`), 'excluir')
  await capturar('m7-excluir.png')
  await r.clicarNoTexto(`${DIALOGO} button`, 'Cancelar'); await esperar(200)
  conferir('cancelar não exclui', (await api('GET', `arquivos/${novo}`)).status === 200)
  await escolher(itemDe(`Arquivos/${novo}`), 'excluir'); await r.clicarNoTexto(`${DIALOGO} button`, 'Excluir'); await esperar(500)
  conferir('excluído: some do servidor, do diretório e das abas', (await api('GET', `arquivos/${novo}`)).status === 404 && !(await existe(itemDe(`Arquivos/${novo}`))) && !(await abas()).includes(novo), await abas())
  await escolher(itemDe(pasta), 'excluir')
  conferir('a pasta diz quantos arquivos vão junto', (await nasLinhas(DIALOGO)).join().includes('2 arquivos'), await nasLinhas(DIALOGO))
  await r.clicarNoTexto(`${DIALOGO} button`, 'Excluir'); await esperar(500)
  conferir('excluir a pasta apaga tudo dentro dela', (await api('GET', `arquivos/${dois}`)).status === 404 && (await api('GET', `arquivos/${tres}`)).status === 404 && !(await existe(itemDe(pasta))))
  conferir('nada ficou parado atrás da pergunta', !(await avaliar(() => document.querySelector('[data-app=vscode] [inert]'))))
  conferir('sem rolagem lateral', (await r.sobraLateral()) <= 0)
  return r.resultado()
}
