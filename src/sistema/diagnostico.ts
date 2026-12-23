/**
 * Erros e trabalho em andamento, publicados no `<html>` (`data-erros`, `data-ocupado`, `data-pronto`).
 * É por esses sinais que a ferramenta de captura sabe a hora de fotografar.
 */
export interface ErroRegistrado { mensagem: string; origem: string }

const erros: ErroRegistrado[] = []
let ocupados = 0
let prontoEm: number | null = null
let iniciado = false

function sinalizar(nome: 'erros' | 'ocupado' | 'pronto', valor: number) {
  if (typeof document !== 'undefined') document.documentElement.dataset[nome] = String(valor)
}

export function registrarErro(erro: unknown, origem: string): void {
  erros.push({ mensagem: erro instanceof Error ? erro.message : String(erro), origem })
  sinalizar('erros', erros.length)
}

/** Conta um trabalho assíncrono que muda a tela. Chame o que ela devolve quando ele acabar. */
export function ocupar(): () => void {
  let liberado = false
  sinalizar('ocupado', ++ocupados)
  return () => {
    if (liberado) return
    liberado = true
    sinalizar('ocupado', --ocupados)
  }
}

/** Fim do arranque: preferências aplicadas e janelas iniciais montadas. */
export function marcarPronto(): void {
  prontoEm ??= Math.round(performance.now())
  sinalizar('pronto', 1)
}

export function diagnostico(): { erros: readonly ErroRegistrado[]; prontoEm: number | null } {
  return { erros: [...erros], prontoEm }
}

/** Primeiro passo do arranque. Chamar de novo não faz nada. */
export function iniciarDiagnostico(): void {
  if (iniciado) return
  iniciado = true
  sinalizar('erros', erros.length)
  sinalizar('ocupado', ocupados)
  window.addEventListener('error', (evento) => registrarErro(evento.error ?? evento.message, 'window'))
  window.addEventListener('unhandledrejection', (evento) => registrarErro(evento.reason, 'promessa'))
}
