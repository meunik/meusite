// Impressão: cartão marcado, prévia, folha do papel e caixas de seção são sempre a mesma escolha, venha do clique, do chat ou do link.
// Uso: captura.mjs "github=falha" <saida.png> --animado --passos=ferramentas/roteiros/impressao.mjs   (vale também em 390 844)
import { controle, criarRoteiro, daBarra } from './comum.mjs'

const SECOES = ['Resumo', 'Habilidades', 'Experiência', 'Formação', 'Projetos', 'Idiomas']

/** Lê cada lugar da tela por si, sem perguntar à aplicação. */
const lerTela = () => {
  const janela = document.querySelector('[data-app=impressao]')
  const titulo = (cartao) => cartao?.innerText.trim().split('\n')[0] ?? null
  const cartoes = [...janela.querySelectorAll('[role=radio]')]
  const marcados = cartoes.filter((cartao) => cartao.getAttribute('aria-checked') === 'true')
  const focado = document.activeElement?.matches('[role=radio]') ? titulo(document.activeElement) : null
  let rolagem = marcados[0]?.parentElement
  while (rolagem && !/auto|scroll/.test(getComputedStyle(rolagem).overflowY)) rolagem = rolagem.parentElement
  const cartao = marcados[0]?.getBoundingClientRect()
  const vista = rolagem?.getBoundingClientRect()
  const folhas = [...document.querySelectorAll('.fi-folha')].map((folha) => [...folha.classList].find((classe) => classe !== 'fi-folha' && classe.startsWith('fi-')))
  // A cor é só do escolhido: o mouse, parado onde estava o campo do chat, não pode tingir outro cartão.
  const tingidos = cartoes.filter((item) => {
    const [r, g, b] = getComputedStyle(item).backgroundColor.match(/[\d.]+/g).map(Number)
    return Math.max(r, g, b) - Math.min(r, g, b) > 12
  }).map(titulo)
  const papel = document.querySelector('#impressao').textContent
  return {
    marcados: marcados.map(titulo), tingidos, focado, folhas: [...new Set(folhas)], quantasFolhas: folhas.length,
    descricao: janela.innerText.match(/^(.+), (?:sem .+|com todas as seções)$/m)?.[0] ?? null,
    ligadas: [...janela.querySelectorAll('input[type=checkbox]')].filter((caixa) => caixa.checked).map((caixa) => caixa.closest('label')?.innerText.trim()),
    visivel: Boolean(cartao && vista) && cartao.top >= vista.top - 1 && cartao.bottom <= vista.bottom + 1,
    projetos: /SeilaColor/.test(papel), idiomas: /Intermediário/.test(papel),
  }
}

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, avaliar, assentar, janela, capturar } = r
  await r.destravar('Enter')

  /** `modelo` pelo nome; `fora` são as seções escondidas. */
  const conferirTudo = async (passo, modelo, fora = []) => {
    await assentar(); await r.esperar(200)
    const tela = await avaliar(lerTela)
    const descricao = fora.length ? `${modelo}, sem ${fora.join(', ')}` : `${modelo}, com todas as seções`
    const certo = tela.marcados.join() === modelo && tela.tingidos.join() === modelo && [null, modelo].includes(tela.focado) && tela.descricao === descricao
      && tela.folhas.length === 1 && tela.quantasFolhas === 2 // a prévia e a do papel
      && tela.ligadas.join() === SECOES.filter((nome) => !fora.includes(nome)).join()
      && tela.projetos !== fora.includes('Projetos') && tela.idiomas !== fora.includes('Idiomas')
    conferir(`${passo}: tudo em ${modelo}`, certo, tela)
    conferir(`${passo}: o cartão escolhido está à vista`, tela.visivel, tela)
    return tela.folhas[0]
  }

  const vistos = []
  await r.mandar('imprime no modelo moderno'); vistos.push(await conferirTudo('chat abre', 'Moderno')); await capturar('impressao-1-moderno.png')
  await r.mandar('agora no compacto'); vistos.push(await conferirTudo('chat, com a janela aberta', 'Compacto')); await capturar('impressao-2-compacto.png')
  await r.mandar('imprime no modelo minimalista'); vistos.push(await conferirTudo('chat, de volta para o fim', 'Minimalista')); await capturar('impressao-3-minimalista.png')
  conferir('a folha mudou nas três vezes', new Set(vistos).size === 3, vistos)

  // Clique e depois chat: o cartão clicado guarda o foco, e é ele que não pode parecer o escolhido.
  if (!(await janela('impressao')).ativa) { await r.clicar(daBarra('impressao')); await assentar() }
  await r.clicarNoTexto('[data-app=impressao] [role=radio]', 'Duas colunas'); await conferirTudo('clique', 'Duas colunas')
  await r.mandar('imprime no modelo clássico'); await conferirTudo('chat depois do clique', 'Clássico'); await capturar('impressao-4-classico.png')

  // Seções, com a janela aberta: o chat esconde, a caixa mostra de novo, o chat esconde outra.
  await r.mandar('tira os projetos'); await conferirTudo('chat esconde Projetos', 'Clássico', ['Projetos'])
  await r.clicarNoTexto('[data-app=impressao] label', 'Projetos'); await conferirTudo('caixa mostra Projetos', 'Clássico')
  await r.mandar('imprime o currículo no modelo moderno sem idiomas'); await conferirTudo('chat troca os dois', 'Moderno', ['Idiomas']); await capturar('impressao-5-sem-idiomas.png')

  // Minimizada, a janela volta crescendo: a rolagem até o cartão não pode errar a conta.
  await r.clicar(controle('impressao', 'minimizar')); await assentar()
  await r.mandar('imprime no modelo compacto'); const tela = await avaliar(lerTela)
  await conferirTudo('chat restaura a minimizada', 'Compacto', tela.ligadas.includes('Idiomas') ? [] : ['Idiomas'])

  const origem = await avaliar(() => `${location.origin}/?github=falha&bloqueio=0&so=${document.documentElement.dataset.so}`)
  await r.abrir(`${origem}&abrir=impressao&impressao.layout=minimalista&impressao.ocultar=projetos,idiomas`)
  await conferirTudo('link', 'Minimalista', ['Projetos', 'Idiomas'])
  return r.resultado()
}
