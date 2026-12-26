import { gravar, ler } from '@/utilitarios/armazenar'
import { criarCena } from './cena'
import { avancar, criarJogo, pular, type Jogo } from './jogo'
import { abrirCortina, fecharCortina } from './saida'

/**
 * A abertura da página, já desenhada pelo index.html (ver `ferramentas/plugin-abertura.ts`), e o minigame dentro dela.
 * Este arquivo chega antes do site: não pode depender do Vue nem dos estilos.
 */

/** O menor tempo na tela: entrar devagar e o personagem pular o bug uma vez. */
const MINIMO = 2800
/** A saída inteira, como está em `abertura.css`. */
const SAIDA = 1500
/** Apertar espaço com a saída ainda no começo a desfaz: quem acabou de ler o convite não perde a vez. */
const DA_PARA_VOLTAR = 900
/** Quem bateu ainda está apertando: por este tempo o espaço não recomeça o jogo. */
const RESPIRO = 500
const RECORDE = 'recorde-do-bug'
const ehRecorde = (valor: unknown): valor is number => Number.isInteger(valor) && Number(valor) >= 0


export interface Abertura {
  /** O site está montado por baixo: sai assim que puder. Com um jogo em andamento, espera a pessoa. */
  pronta(): void
  falhou(): void
}

export function iniciarAbertura(): Abertura {
  const raiz = document.documentElement
  const tela = document.getElementById('abertura')
  const site = document.getElementById('app')
  if (!tela || !site || raiz.dataset.abertura !== 'aberta') {
    tela?.remove()
    return { pronta() {}, falhou() {} }
  }

  const parte = (nome: string) => tela.querySelector<HTMLElement>(`[data-ab="${nome}"]`)!
  const escrever = (nome: string, texto: string) => { parte(nome).textContent = texto }
  const cena = criarCena(parte('cena'))
  const surgiu = performance.getEntriesByName('abertura')[0]?.startTime ?? 0
  let recorde = ler(RECORDE, ehRecorde, 0)
  let jogo: Jogo | null = null
  let quadro = 0
  let anterior = 0
  let bateuEm = 0
  let saiuEm = 0
  let montada = false
  let relogio: ReturnType<typeof setTimeout> | undefined

  function mostrarPontos(): void {
    escrever('pontos', String(jogo?.pulados ?? 0))
    escrever('recorde', recorde ? `recorde ${recorde}` : '')
  }

  function bater(): void {
    if (!jogo) return
    bateuEm = performance.now()
    const novo = jogo.pulados > recorde
    if (novo) gravar(RECORDE, (recorde = jogo.pulados))
    tela!.dataset.jogo = 'fim'
    const situacao = novo ? 'novo recorde!' : recorde ? `recorde ${recorde}` : ''
    const contados = jogo.pulados === 1 ? 'bug pulado' : 'bugs pulados'
    escrever('pontos', String(jogo.pulados))
    escrever('recorde', [contados, situacao].filter(Boolean).join(', '))
    escrever('aviso', `Fim de jogo: ${jogo.pulados} ${contados}`)
  }

  function rodar(agora: number): void {
    if (!jogo) return
    const antes = jogo.pulados
    avancar(jogo, Math.max(0, agora - anterior) / 1000, cena.borda())
    anterior = agora
    cena.desenhar(jogo)
    if (jogo.pulados !== antes) mostrarPontos()
    if (jogo.acabou) bater()
    else quadro = requestAnimationFrame(rodar)
  }

  function jogar(): void {
    clearTimeout(relogio)
    raiz.dataset.abertura = 'aberta'
    site!.inert = true
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    jogo = criarJogo(jogo ? undefined : cena.assumir())
    tela!.dataset.jogo = 'jogando'
    escrever('aviso', 'Jogo começou. Espaço pula.')
    mostrarPontos()
    cancelAnimationFrame(quadro)
    anterior = performance.now()
    quadro = requestAnimationFrame(rodar)
  }

  function sair(): void {
    if (!montada || raiz.dataset.abertura !== 'aberta') return
    cancelAnimationFrame(quadro)
    saiuEm = performance.now()
    raiz.dataset.abertura = 'saindo'
    site!.inert = false
    fecharCortina()
    relogio = setTimeout(acabar, SAIDA)
  }

  function acabar(): void {
    raiz.dataset.abertura = 'fechada'
    window.removeEventListener('keydown', aoApertar, true)
    window.removeEventListener('resize', cena.medir)
    tela!.remove()
  }

  /** Espaço, toque ou clique na cena: o que ele faz depende do momento. */
  function agir(): void {
    if (tela!.dataset.jogo === 'falha') return
    if (raiz.dataset.abertura === 'saindo') {
      if (!jogo && performance.now() - saiuEm < DA_PARA_VOLTAR) jogar()
    } else if (!jogo) jogar()
    else if (!jogo.acabou) pular(jogo)
    else if (performance.now() - bateuEm > RESPIRO) jogar()
  }

  /** Nenhuma tecla passa para o site, que ainda está coberto. Atalho e Tab seguem com o navegador. */
  function aoApertar(evento: KeyboardEvent): void {
    evento.stopImmediatePropagation()
    if (evento.ctrlKey || evento.metaKey || evento.altKey) return
    if (evento.target instanceof HTMLButtonElement && (evento.key === 'Enter' || evento.key === ' ')) return
    const pula = evento.key === ' ' || evento.key === 'ArrowUp'
    const entra = evento.key === 'Enter' || evento.key === 'Escape'
    if (!pula && !entra) return
    evento.preventDefault()
    if (evento.repeat) return
    if (pula) agir()
    else if (jogo) sair()
  }

  abrirCortina()
  site.inert = true
  window.addEventListener('keydown', aoApertar, true)
  window.addEventListener('resize', cena.medir)
  // `pointerdown`, e não `click`: o pulo sai na hora. Fora do jogo só o convite responde, para um clique à toa não começar nada.
  tela.addEventListener('pointerdown', (evento) => {
    if (jogo && !jogo.acabou && !(evento.target as Element).closest('button')) agir()
  })
  parte('jogar').addEventListener('click', agir)
  parte('de-novo').addEventListener('click', jogar)
  parte('entrar').addEventListener('click', sair)
  tela.dataset.podeJogar = ''

  return {
    pronta() {
      montada = true
      tela.dataset.pronta = ''
      if (!jogo) relogio = setTimeout(sair, Math.max(0, surgiu + MINIMO - performance.now()))
    },
    falhou() {
      cancelAnimationFrame(quadro)
      tela.dataset.jogo = 'falha'
      escrever('aviso', 'Não foi possível carregar a página')
    }
  }
}
