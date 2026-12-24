// Peças dos roteiros de --passos. Só leem a tela, como um visitante: nada daqui usa `?teste=1`.

export const CAMPO = '[data-app="marcos-code"] [role=combobox]'
export const APPS = ['marcos-code', 'vscode', 'curriculo', 'fotos', 'impressao', 'configuracoes']
/** As que são páginas de Configurações: sem janela nem lugar na barra. */
export const PARTES = ['setup', 'projetos']

export const daBarra = (app) => `[data-barra-app="${app}"]`
/** A janela da aplicação, ou a de Configurações com ela à mostra. */
export const daJanela = (app) => `[data-janela]:is([data-app="${app}"], [data-parte="${app}"])`
export const controle = (app, acao) => `${daJanela(app)} [data-acao="${acao}"]`
const icone = (app) => `[aria-label="Aplicativos na área de trabalho"] [data-chave="${app}"] button`

export function criarRoteiro(pagina) {
  const { avaliar, clicar, digitar, esperar, teclar } = pagina
  const itens = []

  /** Anota uma conferência. O roteiro não para na primeira falha. */
  const conferir = (nome, certo, visto = null) => { itens.push({ nome, certo: Boolean(certo), visto }) }

  const resultado = (extra = {}) => ({
    certas: itens.filter(({ certo }) => certo).length,
    total: itens.length,
    falhas: itens.filter(({ certo }) => !certo),
    ...extra,
  })

  /** As janelas na tela: `{ app, ativa, minimizada, maximizada, x, y, largura, altura }`. */
  const janelas = () => avaliar(() => [...document.querySelectorAll('[data-janela]')]
    .filter((janela) => janela.dataset.fase !== 'fechando')
    .map((janela) => {
      const { x, y, width, height } = janela.getBoundingClientRect()
      const { app, parte, ativa, minimizada, maximizada } = janela.dataset
      return {
        app, parte, ativa: ativa === 'true', minimizada: minimizada === 'true', maximizada: maximizada === 'true',
        x: Math.round(x), y: Math.round(y), largura: Math.round(width), altura: Math.round(height),
      }
    }))
  const janela = async (app) => (await janelas()).find((aberta) => aberta.app === app || aberta.parte === app) ?? null

  /** Espera as animações de janela e de menu acabarem. */
  const assentar = async () => {
    await esperar(550)
    // Com o computador ocupado a janela demora a montar, e a animação dela passa dos 550.
    await esperar(() => [...document.querySelectorAll('[data-janela]')].every((janela) => janela.getAnimations().every(({ playState }) => playState !== 'running')))
  }

  const destravar = async (tecla = 'a') => {
    if (await avaliar(() => document.documentElement.dataset.bloqueio) === 'livre') return
    await teclar(tecla)
    await esperar(() => document.documentElement.dataset.bloqueio === 'livre')
    await assentar()
  }

  const quieto = () => esperar(() => document.documentElement.dataset.ocupado === '0' && !document.querySelector('[data-app="marcos-code"] .pisca-sem-parar'), { prazo: 15_000 })

  /** O último turno: o que se lê, as sugestões e as linhas de ação. */
  const ultimaResposta = () => avaliar(() => {
    const turno = [...document.querySelectorAll('[data-turno]')].at(-1)
    if (!turno) return null
    const limpo = (elemento) => elemento.innerText.replace(/\s+/g, ' ').trim()
    return {
      fala: limpo(turno.querySelector('[data-fala]') ?? { innerText: '' }),
      tudo: limpo(turno),
      sugestoes: [...turno.querySelectorAll('[aria-label="Sugestões"] button')].map(limpo),
    }
  })

  /** Traz o chat para a frente pela barra, como um visitante faria, e digita. */
  const mandar = async (frase) => {
    const chat = await janela('marcos-code')
    if (!chat?.ativa) { await clicar(daBarra('marcos-code')); await assentar() }
    const antes = await avaliar(() => [...document.querySelectorAll('[data-turno]')].at(-1)?.dataset.turno ?? null)
    await clicar(CAMPO)
    await digitar(frase)
    await teclar('Enter')
    if (frase === '/limpar') { await esperar(() => !document.querySelector('[data-turno]')); return null }
    await esperar(`[...document.querySelectorAll('[data-turno]')].at(-1)?.dataset.turno !== ${JSON.stringify(antes ?? undefined)}`)
    await esperar(80)
    await quieto()
    return ultimaResposta()
  }

  const fechar = async (app) => {
    if (!(await janela(app))) return
    if (!(await janela(app)).ativa) { await clicar(daBarra((await janela(app)).app)); await assentar() }
    await clicar(controle(app, 'fechar'))
    await assentar()
  }

  const foco = () => avaliar(() => {
    const { activeElement: e } = document
    return e === document.body || !e ? 'BODY' : `${e.tagName}|${e.getAttribute('aria-label') ?? e.innerText.slice(0, 40)}|${e.closest('[data-app]')?.dataset.app ?? ''}`
  })

  /** Nada pode rolar de lado, nem a página nem o corpo de uma janela. */
  const sobraLateral = () => avaliar(() => document.documentElement.scrollWidth - window.innerWidth)

  /** Clica no primeiro elemento cujo texto começa assim (`seletor` diz onde procurar). */
  const clicarNoTexto = async (seletor, texto) => {
    const achou = await avaliar(({ onde, qual }) => {
      document.querySelectorAll('[data-roteiro]').forEach((marcado) => marcado.removeAttribute('data-roteiro'))
      const visiveis = [...document.querySelectorAll(onde)].filter((elemento) => elemento.getClientRects().length)
      const primeiraLinha = (elemento) => elemento.innerText.trim().split('\n')[0]
      const alvo = visiveis.find((elemento) => primeiraLinha(elemento) === qual) ?? visiveis.find((elemento) => primeiraLinha(elemento).startsWith(qual))
      alvo?.setAttribute('data-roteiro', 'alvo')
      return Boolean(alvo)
    }, { onde: seletor, qual: texto })
    if (!achou) throw new Error(`Nada com o texto "${texto}" em ${seletor}`)
    await clicar('[data-roteiro=alvo]')
  }

  const ordem = (nome) => avaliar((lista) => [...document.querySelectorAll(`[aria-label="${lista}"] > [data-chave]`)].map((item) => item.dataset.chave), nome)

  return { ...pagina, conferir, resultado, janelas, janela, assentar, destravar, quieto, ultimaResposta, mandar, fechar, foco, sobraLateral, ordem, icone, clicarNoTexto }
}

/** Repositórios guardados à mão e README simulado: o roteiro não gasta a cota de 60 chamadas por hora da API do GitHub. */
export async function comRepositorios(pagina) {
  const repo = (nome, linguagem, extensao, extra) => ({
    nome, descricao: 'Repositório de exemplo do roteiro', linguagem, extensao, nomeArquivo: `${nome}.${extensao}`,
    url: `https://github.com/meunik/${nome}`, estrelas: 1, forks: 0, atualizadoEm: null, arquivado: false, fork: false, ...extra,
  })
  const itens = [repo('painel', 'Vue', 'vue'), repo('robo', 'Python', 'py', { fork: true })]
  await pagina.avaliar((guardar) => { localStorage.setItem('desktop.github', JSON.stringify({ em: Date.now(), itens: guardar })) }, itens)
  await pagina.recarregar()
  await simularGithub(pagina)
}

/** `painel` tem README; `robo` responde 403 na primeira vez. Refaça depois de cada recarga. */
export const simularGithub = ({ avaliar }) => avaliar(() => {
  const deVerdade = window.fetch.bind(window)
  let recusas = 1
  window.fetch = (endereco, opcoes) => {
    const url = String(endereco)
    if (!url.startsWith('https://api.github.com/')) return deVerdade(endereco, opcoes)
    if (url.includes('/robo/') && recusas-- > 0) return Promise.resolve(new Response('', { status: 403 }))
    return Promise.resolve(new Response('# Exemplo\n\nREADME **simulado** pelo roteiro.\n\n- um\n- dois', { status: 200 }))
  }
})
