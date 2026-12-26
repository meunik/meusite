// Botão direito na área livre do DIRETÓRIO, README na largura toda, e o caminho do Currículo até os projetos de cada empresa.
// Uso: captura.mjs "semchat=1" <saida.png> 1440 900 --animado --so=windows --passos=ferramentas/roteiros/diretorio-e-curriculo.mjs
import { criarRoteiro, daBarra, daJanela } from './comum.mjs'

const ARVORE = '[data-app=vscode] [role=tree]'

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, clicar, digitar, teclar, avaliar, assentar, esperar, capturar, janela } = r
  const nasLinhas = (seletor) => avaliar((onde) => [...document.querySelectorAll(onde)].map((item) => item.innerText.trim()), seletor)
  const pastas = () => avaliar((onde) => [...document.querySelectorAll(`${onde} [aria-expanded]`)].map((item) => item.getAttribute('aria-expanded')), ARVORE)

  // 1. Bloqueio
  await capturar('d0-bloqueio.png')
  const noBloqueio = await avaliar(() => document.querySelector('[aria-label="Tela de bloqueio"]')?.innerText ?? '')
  conferir('bloqueio: os dois tempos', /\d+ anos\s+de profissão/.test(noBloqueio) && /\d+ anos\s+como dev/.test(noBloqueio), noBloqueio)
  await r.destravar('Enter')

  // 2. A área livre do diretório
  await clicar(daBarra('vscode')); await assentar(); await esperar(400)
  const vazio = async () => {
    const ponto = await avaliar((onde) => {
      // Com tudo expandido a árvore rola, e a área livre fica no fim dela.
      document.querySelector(onde).closest('.rolagem').scrollTop = 1e6
      const { left, width, bottom } = document.querySelector(onde).getBoundingClientRect()
      return { x: Math.round(left + width / 2), y: Math.round(bottom - 12) }
    }, ARVORE)
    await clicar(ponto, { botao: 'direito' }); await esperar(150)
  }
  await vazio()
  conferir('área livre: as quatro opções', (await nasLinhas('[role=menu] [role=menuitem]')).join('|') === 'Novo Arquivo|Nova Pasta|Recolher Tudo|Expandir Tudo', await nasLinhas('[role=menu] [role=menuitem]'))
  await capturar('d1-menu.png')
  await clicar('[data-opcao=recolher]'); await esperar(200)
  conferir('recolher tudo', (await pastas()).every((aberta) => aberta === 'false'), await pastas())
  await vazio(); await clicar('[data-opcao=expandir]'); await esperar(300)
  conferir('expandir tudo', (await pastas()).length > 4 && (await pastas()).every((aberta) => aberta === 'true'), await pastas())
  await vazio(); await clicar('[data-opcao=recolher]'); await esperar(200)
  await vazio(); await clicar('[data-opcao=nova-pasta]'); await esperar(250)
  conferir('nova pasta: o cursor já está no nome', (await avaliar(() => document.activeElement?.tagName)) === 'INPUT')
  await digitar('Da área livre'); await teclar('Enter'); await esperar(250)
  conferir('nova pasta: entra na raiz', await avaliar(() => document.querySelector('[data-caminho="Da área livre"]') !== null))
  await vazio(); await clicar('[data-opcao=novo-arquivo]'); await esperar(400)
  conferir('novo arquivo: abre a aba', (await nasLinhas('[data-app=vscode] [role=tab]')).some((nome) => nome.startsWith('Sem título')))
  await clicar('[data-app=vscode] [data-caminho="README.md"]', { botao: 'direito' }); await esperar(150)
  conferir('num item, o menu é o do item', (await nasLinhas('[role=menu] [role=menuitem]'))[0] === 'Abrir ao Lado')
  await teclar('Escape')

  // 3. README na largura toda
  await clicar('[data-app=vscode] [data-caminho="README.md"]'); await esperar(400)
  const largura = await avaliar(() => {
    const regiao = document.querySelector('[data-app=vscode] [role=region][aria-label="README.md"]')
    return [regiao.clientWidth, regiao.firstElementChild.clientWidth]
  })
  conferir('README ocupa a largura toda', largura[0] === largura[1], largura)

  // 4. Do Currículo aos projetos
  await clicar(daBarra('curriculo')); await assentar()
  const botoes = await nasLinhas(`${daJanela('curriculo')} [data-secao=experiencia] button`)
  conferir('cada emprego diz quantos projetos', botoes.length === 4 && botoes.every((texto) => /^Ver \d+ projetos?$/.test(texto)), botoes)
  await capturar('d2-curriculo.png')
  for (const [indice, empresa] of ['Complexo Regulador do Município do Rio de Janeiro', 'Complexo Regulador do Município do Rio de Janeiro', 'B2Fly', '22º Ofício de Notas'].entries()) {
    if (!(await janela('curriculo')).ativa) { await clicar(daBarra('curriculo')); await assentar() }
    await avaliar((qual) => { const botao = document.querySelectorAll('[data-app=curriculo] [data-secao=experiencia] button')[qual]; botao.scrollIntoView({ block: 'center' }); botao.click() }, indice)
    await assentar()
    const visto = await avaliar((nome) => {
      const secao = document.querySelector(`[data-empresa="${nome}"]`)
      const rolagem = secao.closest('.rolagem')
      const [topo, inicio] = [secao.getBoundingClientRect().top, rolagem.getBoundingClientRect().top]
      const noFim = rolagem.scrollTop + rolagem.clientHeight >= rolagem.scrollHeight - 2
      return { distancia: Math.round(topo - inicio), noFim, foco: document.activeElement === secao }
    }, empresa)
    conferir(`emprego ${indice + 1} leva a ${empresa}`, (await janela('projetos'))?.ativa && visto.foco && (visto.distancia === 16 || visto.noFim), visto)
  }
  await capturar('d3-projetos.png')
  conferir('sem rolagem lateral', (await r.sobraLateral()) <= 0)
  return r.resultado()
}
