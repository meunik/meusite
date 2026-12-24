// A rede cai logo depois da carga, ainda no bloqueio: tudo o que é local precisa continuar funcionando.
// Só vale contra o build (`npm run preview`): no servidor de desenvolvimento cada módulo é buscado na hora.
// Uso: captura.mjs "" <saida.png> --endereco=http://127.0.0.1:5197 --animado --passos=ferramentas/roteiros/sem-rede.mjs
import { criarRoteiro, daBarra, daJanela } from './comum.mjs'

const LOCAIS = { vscode: /Olá, sou Marcos/, curriculo: /SPDM/, setup: /i7-13700F/, projetos: /Salem[\s\S]*FileShare/, impressao: /Moderno/, configuracoes: /SeilaColor/ }

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, avaliar, assentar, capturar, janela } = r
  await r.esperar(1500)
  await r.emular({ semRede: true })
  await r.destravar('Enter')

  /** Ícone sem desenho ou imagem local que não veio. */
  const falhos = () => avaliar(() => [
    ...[...document.querySelectorAll('svg')].filter((svg) => svg.getClientRects().length && !svg.innerHTML.trim()).map(() => 'svg vazio'),
    ...[...document.images].filter((imagem) => imagem.getClientRects().length && imagem.complete && !imagem.naturalWidth).map((imagem) => imagem.src.slice(0, 80)),
  ])

  conferir('chat responde', /Desenvolvedor Full Stack/.test((await r.mandar('quem é o marcos?')).fala))
  for (const [app, texto] of Object.entries(LOCAIS)) {
    await r.mandar(`abre ${app === 'impressao' ? 'a impressão' : app === 'projetos' ? 'os projetos' : app === 'configuracoes' ? 'as configurações' : `o ${app}`}`)
    await assentar()
    const corpo = await avaliar((onde) => document.querySelector(onde)?.innerText ?? '', daJanela(app))
    conferir(`${app}: abre com o conteúdo`, texto.test(corpo), corpo.slice(0, 160))
    conferir(`${app}: ícones e imagens`, (await falhos()).length === 0, await falhos())
    await capturar(`semrede-${app}.png`)
    if (app === 'vscode') {
      await r.clicarNoTexto('[data-app=vscode] [role=treeitem]', 'package.json'); await r.esperar(500)
      conferir('vscode: arquivo local abre colorido', await avaliar(() => document.querySelectorAll('[data-app=vscode] [class*=hljs-]').length > 3))
    }
    if ((await janela(app))) await r.fechar(app)
  }
  await r.mandar('muda pro tema claro')
  conferir('tema troca', (await avaliar(() => document.documentElement.dataset.tema)) === 'light')
  await r.clicar(daBarra('fotos')); await assentar(); await r.esperar(1000)
  conferir('fotos avisa', /Não foi possível carregar as fotos/.test(await avaliar(() => document.querySelector('[data-app=fotos]')?.innerText ?? '')))
  await capturar('semrede-fotos.png')
  return r.resultado()
}
