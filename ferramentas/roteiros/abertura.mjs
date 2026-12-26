// A abertura: entra e sai aos poucos, o espaço vira jogo, bater, recomeçar, entrar, e o carregamento pequeno.
// Uso: captura.mjs "semchat=1" <saida.png> 1440 900 --animado --so=windows --passos=ferramentas/roteiros/abertura.mjs
import { criarRoteiro } from './comum.mjs'

const estado = () => document.documentElement.dataset.abertura
const jogo = () => document.querySelector('#abertura')?.dataset.jogo ?? null
/** Anota a opacidade da tela e da cena a cada quadro, para medir as passagens. */
const espiar = () => {
  window.espiado = []
  const inicio = performance.now()
  const olhar = () => {
    const tela = document.querySelector('#abertura')
    if (!tela) return
    window.espiado.push([Math.round(performance.now() - inicio), Number(getComputedStyle(tela).opacity), Number(getComputedStyle(tela.querySelector('.ab-palco')).opacity)])
    requestAnimationFrame(olhar)
  }
  olhar()
}

export default async (pagina) => {
  const { avaliar, esperar, teclar, clicar } = pagina
  const { conferir, capturar, resultado } = { ...criarRoteiro(pagina), capturar: pagina.capturar }
  const celular = await avaliar(() => matchMedia('(pointer: coarse)').matches)
  const recomecar = async () => {
    await avaliar(() => { document.documentElement.dataset.velha = '1'; location.reload() })
    await esperar(() => document.documentElement?.dataset.abertura && !document.documentElement.dataset.velha && document.querySelector('#abertura[data-pode-jogar]'), { prazo: 15_000 })
  }

  // Sozinha: entra, espera e sai devagar.
  await recomecar()
  await avaliar(espiar)
  await esperar(500)
  await capturar('ab-1-entrando.png')
  await esperar(1000)
  await capturar('ab-2-laco.png')
  conferir('o site fica quieto por baixo', await avaliar(() => document.querySelector('#app').inert))
  await esperar(() => document.documentElement.dataset.abertura === 'saindo', { prazo: 15_000 })
  await esperar(900)
  await capturar('ab-3-saindo.png')
  await esperar(() => document.documentElement.dataset.abertura === 'fechada', { prazo: 5000 })
  const medidas = await avaliar(() => window.espiado)
  const passagem = (coluna) => {
    const meio = medidas.filter((medida) => medida[coluna] > 0.03 && medida[coluna] < 0.97)
    const maiorSalto = Math.max(...medidas.slice(1).map((medida, indice) => Math.abs(medida[coluna] - medidas[indice][coluna])))
    return { dura: meio.length ? meio.at(-1)[0] - meio[0][0] : 0, quadros: meio.length, maiorSalto }
  }
  conferir('o fundo sai aos poucos', passagem(1).dura > 600 && passagem(1).maiorSalto < 0.25, passagem(1))
  conferir('a cena entra e sai aos poucos', passagem(2).dura > 1500 && passagem(2).maiorSalto < 0.25, passagem(2))
  conferir('a abertura sai da página', await avaliar(() => !document.querySelector('#abertura') && !document.querySelector('#app').inert))
  conferir('o bloqueio continua lá', await avaliar(() => document.documentElement.dataset.bloqueio) === 'bloqueada')

  // O jogo.
  await recomecar()
  await esperar(1300)
  await (celular ? clicar('[data-ab="jogar"]') : teclar('Space'))
  conferir('começa a jogar', await avaliar(jogo) === 'jogando')
  await esperar(300)
  await capturar('ab-4-abrindo.png')
  await esperar(1000)
  await capturar('ab-5-jogando.png')
  await esperar(() => document.querySelector('#abertura').dataset.jogo === 'fim', { prazo: 15_000 })
  await esperar(700)
  await capturar('ab-6-bateu.png')
  conferir('com o jogo a abertura não sai sozinha', await avaliar(estado) === 'aberta')
  await (celular ? clicar('[data-ab="de-novo"]') : teclar('Space'))
  conferir('joga de novo', await avaliar(jogo) === 'jogando')

  // Um robô que só vê a tela: pula quando o bug chega perto.
  const pontos = await avaliar(() => new Promise((resolve) => {
    const limite = performance.now() + 15_000
    const olhar = () => {
      const tela = document.querySelector('#abertura')
      const quantos = Number(tela.querySelector('[data-ab="pontos"]').textContent)
      if (quantos >= 6 || tela.dataset.jogo === 'fim' || performance.now() > limite) return resolve(quantos)
      const xDe = (bug) => new DOMMatrixReadOnly(getComputedStyle(bug).transform).m41
      const perto = [...tela.querySelectorAll('.pb-bug')].some((bug) => getComputedStyle(bug).opacity === '1' && xDe(bug) > 8 && xDe(bug) < 22)
      if (perto) window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))
      requestAnimationFrame(olhar)
    }
    olhar()
  }))
  conferir('pula bugs e conta', pontos >= 6, pontos)
  await capturar('ab-7-pontos.png')
  await esperar(() => document.querySelector('#abertura').dataset.jogo === 'fim', { prazo: 15_000 })
  await esperar(300)
  await capturar('ab-8-recorde.png')
  conferir('guarda o recorde', Number(await avaliar(() => localStorage.getItem('desktop.recorde-do-bug'))) >= 6)
  await (celular ? clicar('[data-ab="entrar"]') : teclar('Enter'))
  conferir('entra no site', await avaliar(estado) === 'saindo')
  await esperar(() => document.documentElement.dataset.abertura === 'fechada', { prazo: 5000 })
  conferir('o Enter não passa direto pelo bloqueio', await avaliar(() => document.documentElement.dataset.bloqueio) === 'bloqueada')

  // Espaço quando ela já começou a sair.
  if (!celular) {
    await recomecar()
    await esperar(() => document.documentElement.dataset.abertura === 'saindo', { prazo: 15_000 })
    await esperar(350)
    await teclar('Space')
    await esperar(900)
    conferir('espaço no começo da saída volta e joga', await avaliar(() => {
      const tela = document.querySelector('#abertura')
      return document.documentElement.dataset.abertura === 'aberta' && Boolean(tela?.dataset.jogo) && getComputedStyle(tela).opacity === '1'
    }))
    await teclar('Escape')
    await esperar(() => document.documentElement.dataset.abertura === 'fechada', { prazo: 5000 })
  }
  await esperar()
  return resultado()
}
