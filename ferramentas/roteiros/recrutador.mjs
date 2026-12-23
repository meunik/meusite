// Visita do recrutador: bloqueio, perguntas, currículo e o PDF saindo da aplicação.
// Uso: captura.mjs "github=falha" <saida.pdf> --animado --passos=ferramentas/roteiros/recrutador.mjs
import { criarRoteiro } from './comum.mjs'

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, avaliar, assentar, capturar } = r
  conferir('bloqueio: janelas fora do alcance do Tab', await avaliar(() => Boolean(document.querySelector('[data-janela]')?.closest('[inert]'))))
  await r.teclar('Tab')
  conferir('bloqueio: Tab passa pelas redes e não destrava', await avaliar(() => document.activeElement?.tagName === 'A' && document.documentElement.dataset.bloqueio === 'bloqueada'))
  await r.clicar({ x: 40, y: 40 })
  await r.esperar(() => document.documentElement.dataset.bloqueio === 'livre'); await assentar()
  conferir('clique destrava e o campo do chat recebe o foco', (await r.foco()).startsWith('INPUT|Mensagem'), await r.foco())

  const quem = await r.mandar('Quem é o Marcos?')
  conferir('quem é', /Desenvolvedor Full Stack/.test(quem.fala), quem.fala)
  const ajuda = await r.mandar('/ajuda')
  conferir('ajuda lista os comandos', /\/imprimir/.test(ajuda.fala), ajuda.fala)
  await capturar('recrutador-ajuda.png')

  const pedido = await r.mandar('imprime o currículo no modelo moderno sem projetos'); await assentar()
  conferir('chat: moderno, sem Projetos', /Moderno, sem Projetos/.test(pedido.tudo), pedido.tudo)
  conferir('folha: moderno, sem a seção Projetos', await avaliar(() => {
    const folha = document.querySelector('#impressao')
    return Boolean(folha) && !/SeilaColor/.test(folha.textContent) && /SPDM/.test(folha.textContent)
  }))
  await avaliar(() => { window.impressoes = 0; window.print = () => { window.impressoes++ } })
  await r.clicarNoTexto('[data-app=impressao] button', 'Imprimir')
  conferir('Imprimir chama a impressão uma vez', (await avaliar(() => window.impressoes)) === 1, await avaliar(() => window.impressoes))
  await capturar('recrutador-impressao.png')
  await capturar('recrutador-folha.pdf')
  return r.resultado()
}
