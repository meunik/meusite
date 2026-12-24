/** Pixels por milissegundo. */
export interface Velocidade { vx: number; vy: number }

/** Só conta o fim do movimento. */
const JANELA = 100
/** Dedo parado este tempo antes de soltar: não é mais um lance. */
const PAUSA = 160

/**
 * A velocidade do dedo ao soltar, que separa o lance do arraste. `em` é a hora do próprio toque, não a da página: num
 * celular ocupado o aviso do toque chega tarde, e o lance pareceria um dedo parado.
 */
export function criarVelocimetro() {
  let pontos: { dx: number; dy: number; em: number }[] = []
  let fim = 0
  return {
    zerar() { pontos = [] },
    /** Chamar também ao soltar: é a diferença entre o último movimento e esse instante que mostra a pausa. */
    anotar(dx: number, dy: number, em: number) {
      fim = em
      const ultimo = pontos.at(-1)
      if (ultimo?.dx === dx && ultimo.dy === dy) return
      pontos = [...pontos.filter((ponto) => em - ponto.em <= JANELA), { dx, dy, em }]
    },
    ler(): Velocidade {
      const [primeiro, ultimo] = [pontos[0], pontos.at(-1)]
      if (!ultimo || ultimo.em === primeiro.em || fim - ultimo.em > PAUSA) return { vx: 0, vy: 0 }
      const tempo = ultimo.em - primeiro.em
      return { vx: (ultimo.dx - primeiro.dx) / tempo, vy: (ultimo.dy - primeiro.dy) / tempo }
    }
  }
}
