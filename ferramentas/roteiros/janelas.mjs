// As 8 aplicações, uma a uma: abrir pelo ícone, maximizar, restaurar, minimizar, voltar pela barra e fechar.
// Uso: captura.mjs "github=falha" <saida.png> --animado --so=macos --passos=ferramentas/roteiros/janelas.mjs
import { APPS, controle, criarRoteiro, daBarra } from './comum.mjs'

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, clicar, janela, assentar, capturar } = r

  await capturar('01-bloqueio.png')
  await r.destravar()
  conferir('destravar: chat à frente, com o campo em foco', (await r.foco()).startsWith('INPUT|Mensagem'), await r.foco())
  conferir('a tecla que destrava não vai para o campo', await pagina.avaliar(() => document.activeElement.value) === '')
  await capturar('02-destravada.png')
  await r.fechar('marcos-code')

  for (const app of APPS) {
    await clicar(r.icone(app)); await assentar()
    const aberta = await janela(app)
    conferir(`ícone abre ${app}`, aberta?.ativa, aberta)
    await pagina.esperar(500)
    await capturar(`10-${app}.png`)
    conferir(`${app}: foco dentro da janela`, (await r.foco()).endsWith(`|${app}`), await r.foco())

    await clicar(controle(app, 'maximizar')); await assentar()
    const cheia = await janela(app)
    conferir(`${app}: maximiza`, cheia.maximizada && cheia.largura > aberta.largura, cheia)
    await clicar(controle(app, 'maximizar')); await assentar()
    const volta = await janela(app)
    conferir(`${app}: restaura na mesma medida`, ['x', 'y', 'largura', 'altura'].every((m) => Math.abs(volta[m] - aberta[m]) <= 1), [aberta, volta])

    await clicar(controle(app, 'minimizar')); await assentar()
    conferir(`${app}: minimiza`, (await janela(app)).minimizada)
    await clicar(daBarra(app)); await assentar()
    conferir(`${app}: volta pela barra`, !(await janela(app)).minimizada && (await janela(app)).ativa)
    await clicar(controle(app, 'fechar')); await assentar()
    conferir(`${app}: fecha`, !(await janela(app)))
    conferir(`${app}: foco não se perde ao fechar`, (await r.foco()) !== 'BODY', await r.foco())
  }

  conferir('sem rolagem lateral', (await r.sobraLateral()) <= 0, await r.sobraLateral())
  return r.resultado()
}
