// Links diretos, inclusive valores inválidos e os limites de mensagens.
// Uso: captura.mjs "github=falha" <saida.png> --animado --passos=ferramentas/roteiros/links.mjs
import { criarRoteiro } from './comum.mjs'

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, avaliar } = r
  const origem = await avaliar(() => location.origin)
  const visitar = async (busca, livre = true) => { await r.abrir(`${origem}/?github=falha&${busca}${livre ? '&bloqueio=0&rapido=1' : ''}`); await r.esperar(250); if (livre) await r.quieto(); return (await r.janelas()).map(({ app }) => app).join() }
  const html = () => avaliar(() => ({ ...document.documentElement.dataset }))
  const texto = (app) => avaliar((id) => document.querySelector(`[data-app="${id}"]`)?.innerText ?? '', app)

  conferir('abrir com id e apelido', (await visitar('abrir=curriculo,code')) === 'marcos-code,curriculo,vscode', await r.janelas())
  conferir('abrir inexistente é ignorado', (await visitar('abrir=naoexiste,setup,__proto__')) === 'marcos-code,configuracoes', await r.janelas())
  conferir('semchat', (await visitar('semchat=1&abrir=setup')) === 'configuracoes' && Boolean(await r.janela('setup')))
  conferir('max', await visitar('abrir=setup&max=1') && (await r.janela('setup')).maximizada)
  await visitar('tema=light&fundo=liquidGlass&papel=aurora&so=macos'); const visual = await html()
  conferir('tema, fundo, papel e so', visual.tema === 'light' && visual.fundo === 'liquidGlass' && visual.papel === 'aurora' && visual.so === 'macos', visual)
  await visitar('tema=x&fundo=x&papel=../a&so=constructor'); const padrao = await html()
  conferir('valores inválidos caem no padrão, e o link anterior não ficou guardado', padrao.tema === 'seilaColor' && ['fosco', 'liquidGlass', 'janelasDeVidro'].includes(padrao.fundo) && padrao.papel === 'aurora' && ['windows', 'macos', 'linux'].includes(padrao.so), padrao)
  await visitar('abrir=vscode&vscode.arquivo=Setup.json')
  conferir('vscode.arquivo', (await r.ordem('Arquivos abertos')).includes('Setup.json'), await r.ordem('Arquivos abertos'))
  await visitar('abrir=impressao&impressao.layout=minimalista&impressao.ocultar=projetos,idiomas')
  conferir('impressao.layout e ocultar', /Minimalista, sem Projetos/.test(await texto('impressao')), (await texto('impressao')).slice(-200))
  for (const [aba, titulo] of [['tema', 'Cores do tema'], ['fundo', 'Fundo das janelas'], ['papel', 'Papel de parede'], ['sistema', 'Sistema'], ['setup', 'Meu Setup'], ['projetos', 'Projetos']]) {
    await visitar(`abrir=configuracoes&configuracoes.aba=${aba}`); await r.esperar(400)
    conferir(`configuracoes.aba=${aba}`, await avaliar((nome) => { const alvo = [...document.querySelectorAll('[data-app=configuracoes] h2')].find((e) => e.innerText.trim() === nome); if (!alvo) return false; const { top } = alvo.getBoundingClientRect(); return top > 0 && top < innerHeight - 60 }, titulo))
  }
  await visitar('abrir=aplicacoes')
  conferir('o nome antigo ainda abre Projetos', Boolean(await r.janela('projetos')))
  await visitar('abrir=setup&setup.destaque=gpu'); await r.esperar(400)
  conferir('setup.destaque', await avaliar(() => /Radeon/.test(document.querySelector('[data-parte=setup] [data-destacada]')?.innerText ?? '')))
  await visitar('abrir=curriculo&curriculo.secao=formacao'); await r.esperar(600)
  conferir('curriculo.secao', await avaliar(() => { const alvo = [...document.querySelectorAll('[data-app=curriculo] h2, [data-app=curriculo] h3')].find((e) => /Formação/.test(e.innerText)); const janela = document.querySelector('[data-app=curriculo]').getBoundingClientRect(); const { top } = alvo.getBoundingClientRect(); return top > janela.top && top < janela.bottom }))
  await visitar('cmd=onde+ele+trabalha+hoje%3F&cmd=abre+o+setup')
  conferir('cmd responde e abre', await avaliar(() => document.querySelectorAll('[data-turno]').length) === 2 && Boolean(await r.janela('setup')), await r.janelas())
  await visitar(Array.from({ length: 12 }, (_, i) => `cmd=oi+${i}`).join('&'))
  conferir('cmd: só dez, com aviso', await avaliar(() => document.querySelectorAll('[data-turno]').length === 10 && /12 mensagens/.test(document.body.innerText)))
  await visitar(`cmd=${'a'.repeat(700)}`)
  conferir('cmd: corta em 600, com aviso', await avaliar(() => /600 caracteres/.test(document.body.innerText)))
  await visitar('cmd=%3Cimg+src%3Dx+onerror%3Dwindow.furo%3D1%3E')
  conferir('cmd: marcação vira texto', await avaliar(() => !window.furo && !document.querySelector('[data-turno] img')))
  await visitar('cmd=quem+é+o+marcos', false)
  conferir('cmd espera destravar', await avaliar(() => !document.querySelector('[data-turno]')))
  await r.destravar('Enter'); await r.esperar(300); await r.quieto()
  conferir('cmd sai ao destravar', Boolean((await r.ultimaResposta())?.fala))
  await visitar('abrir=setup&teste=1')
  return r.resultado()
}
