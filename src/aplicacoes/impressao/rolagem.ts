const FOLGA = 16

type Faixa = Pick<DOMRect, 'top' | 'bottom' | 'height'>

/**
 * Quanto rolar para o cartão aparecer inteiro; 0 se já está à vista. `altura` é a do painel sem transformação:
 * enquanto a janela cresce ao abrir ou restaurar, as medidas da tela vêm encolhidas, e a rolagem não.
 */
export function quantoRolar(cartao: Faixa, painel: Faixa, altura: number): number {
  const escala = painel.height / altura || 1
  if (cartao.top < painel.top) return (cartao.top - painel.top) / escala - FOLGA
  if (cartao.bottom > painel.bottom) return (cartao.bottom - painel.bottom) / escala + FOLGA
  return 0
}
