/** Sem a resposta do navegador nesse tempo, a volta foi gasta por um site embutido: tenta de novo. */
const PRAZO = 400
const TENTATIVAS = 5

interface Historico {
  /** Quantas camadas a entrada atual do histórico representa. */
  profundidade(): number
  empurrar(profundidade: number): void
  andar(passos: number): void
}

/**
 * Mantém o histórico do navegador com uma entrada por camada aberta (aplicativo, lista, página de dentro).
 * Assim o voltar do aparelho fecha a camada de cima, e só na tela inicial sai do site.
 */
export function criarRetorno(historico: Historico, camadas: () => number, fecharCamada: () => void) {
  let esperando: ReturnType<typeof setTimeout> | undefined
  let tentativas = 0

  function acertar(): void {
    if (esperando) return
    const abertas = camadas()
    const profundidade = historico.profundidade()
    for (let nivel = profundidade + 1; nivel <= abertas; nivel++) historico.empurrar(nivel)
    if (profundidade <= abertas) tentativas = 0
    // Fechou pela tela: as entradas que sobraram saem também.
    else if (tentativas++ < TENTATIVAS) {
      esperando = setTimeout(responder, PRAZO)
      historico.andar(abertas - profundidade)
    }
  }

  function responder(): void {
    clearTimeout(esperando)
    esperando = undefined
    acertar()
  }

  /** `popstate`: resposta ao que nós pedimos ou o voltar da pessoa. */
  function aoVoltar(): void {
    if (esperando) return responder()
    for (let sobra = camadas() - historico.profundidade(); sobra > 0; sobra--) fecharCamada()
    acertar()
  }

  return { acertar, aoVoltar, parar: () => clearTimeout(esperando) }
}
