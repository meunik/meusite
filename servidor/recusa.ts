/** Um "não" com o motivo pronto para mostrar ao visitante. */
export class Recusa extends Error {
  constructor(readonly status: number, motivo: string) {
    super(motivo)
  }
}
