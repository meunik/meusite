// Fotos: a grade, a foto aberta e a troca pelo teclado, na janela e na aba do VSCode.
// Precisa do /api/ e da internet. Uso: captura.mjs "github=falha" <saida.png> --animado --passos=ferramentas/roteiros/fotos.mjs
import { criarRoteiro, daBarra } from './comum.mjs'

const NA_JANELA = '[data-app=fotos]'

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, clicar, teclar, avaliar, assentar, esperar, capturar } = r
  await r.destravar('Enter')

  const contar = (onde) => avaliar((alvo) => document.querySelectorAll(`${alvo} li img`).length, onde)
  const aberta = (onde) => avaliar((alvo) => document.querySelector(`${alvo} [role=dialog]`)?.getAttribute('aria-label') ?? '', onde)
  const ate = async (condicao) => { for (let vez = 0; vez < 60; vez++) { if (await condicao()) return true; await esperar(250) } return false }
  const fotoCarregada = () => avaliar((alvo) => { const foto = document.querySelector(`${alvo} [role=dialog] img`); return Boolean(foto?.complete && foto.naturalWidth) }, NA_JANELA)

  await clicar(daBarra('fotos')); await assentar()
  conferir('a grade traz o álbum', await ate(async () => (await contar(NA_JANELA)) > 10), await contar(NA_JANELA))
  const visiveis = () => avaliar((alvo) => {
    const area = document.querySelector(`${alvo} ul`).getBoundingClientRect()
    return [...document.querySelectorAll(`${alvo} li img`)].filter((foto) => foto.getBoundingClientRect().top < area.bottom).every((foto) => foto.complete && foto.naturalWidth)
  }, NA_JANELA)
  conferir('as miniaturas à vista aparecem', await ate(visiveis)); await esperar(300)
  conferir('nenhuma foto sai da largura da grade', await avaliar((alvo) => {
    const grade = document.querySelector(`${alvo} ul`)
    return grade.scrollWidth <= grade.clientWidth
  }, NA_JANELA))
  await capturar('fotos-grade.png')

  await clicar(`${NA_JANELA} li:nth-child(3) button`); await esperar(300)
  conferir('clicar abre a foto', (await aberta(NA_JANELA)).startsWith('Foto 3 de'), await aberta(NA_JANELA))
  conferir('a grade não aparece por trás da foto', await avaliar((alvo) => getComputedStyle(document.querySelector(`${alvo} ul`)).visibility === 'hidden', NA_JANELA))
  conferir('a foto grande carrega', await ate(fotoCarregada)); await esperar(400); await capturar('fotos-aberta.png')
  await teclar('ArrowRight'); conferir('seta para a direita', (await aberta(NA_JANELA)).startsWith('Foto 4 de'))
  await teclar('ArrowLeft'); await teclar('ArrowLeft'); conferir('seta para a esquerda', (await aberta(NA_JANELA)).startsWith('Foto 2 de'))
  await teclar('Escape'); await esperar(200)
  conferir('Esc fecha a foto, e não a janela', (await aberta(NA_JANELA)) === '' && Boolean(await r.janela('fotos')))
  conferir('o foco volta para a miniatura', await avaliar(() => document.activeElement?.getAttribute('aria-label')?.startsWith('Abrir a foto 2 de') ?? false))
  await r.fechar('fotos')

  await clicar(daBarra('vscode')); await assentar()
  await clicar('[data-app=vscode] button[aria-label="Fotos"]')
  conferir('no VSCode abre numa aba', await ate(async () => (await contar('[data-app=vscode]')) > 10)); await esperar(1500)
  await capturar('fotos-vscode.png')
  return r.resultado()
}
