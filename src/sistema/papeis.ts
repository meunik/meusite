/**
 * Papéis de parede. Papel novo: uma linha aqui e o desenho em `estilos/papeis.css`, só com tokens.
 * `testes/estilos/papeis.test.ts` confere se o nome dos ícones continua legível por cima dele.
 */
export const papeis = [
  { id: 'grade', nome: 'Grade' },
  { id: 'ondas', nome: 'Ondas' },
  { id: 'liso', nome: 'Liso' },
  { id: 'aurora', nome: 'Aurora' },
  { id: 'montanhas', nome: 'Montanhas' },
  { id: 'horizonte', nome: 'Horizonte' },
  { id: 'constelacao', nome: 'Constelação' },
  { id: 'codigo', nome: 'Código' },
  { id: 'circuito', nome: 'Circuito' }
] as const satisfies readonly { id: string; nome: string }[]

export type IdPapel = (typeof papeis)[number]['id']
export const PAPEL_PADRAO: IdPapel = 'aurora'

export function ehPapel(valor: unknown): valor is IdPapel {
  return papeis.some((papel) => papel.id === valor)
}
