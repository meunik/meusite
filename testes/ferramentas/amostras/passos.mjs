export default async ({ clicar, digitar, teclar, arrastar, soltar, esperar, avaliar, capturar }) => {
  await clicar('#campo')
  await digitar('Olá, ação é útil 😀')
  const valor = await avaliar(() => document.querySelector('#campo').value)
  await teclar('Shift+ArrowLeft', { vezes: 2 })
  const selecao = await avaliar('getSelection().toString()')

  await arrastar('#mouse', { dx: 300, dy: 100 }, { soltar: false })
  await capturar('passos-meio.png')
  await soltar()
  await arrastar('#dedo', { x: 540, y: 330 }, { toque: true })
  await clicar('#botao', { vezes: 2 })
  await clicar('#botao', { botao: 'direito' })
  await clicar('#botao', { toque: true })
  await esperar(() => registro.length === 7)
  return { valor, selecao, registro: await avaliar('registro') }
}
