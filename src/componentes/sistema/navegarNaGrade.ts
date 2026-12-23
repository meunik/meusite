/**
 * Índice para onde a tecla leva numa grade de `total` itens em `colunas`; nulo se a tecla não anda.
 * Nas pontas dá a volta; para baixo, quando a última linha é curta, para no último item.
 */
export function navegarNaGrade(tecla: string, atual: number, total: number, colunas: number): number | null {
  if (total === 0) return null
  switch (tecla) {
    case 'ArrowRight': return (atual + 1) % total
    case 'ArrowLeft': return (atual - 1 + total) % total
    case 'ArrowDown': {
      if (atual + colunas < total) return atual + colunas
      const naUltimaLinha = Math.floor(atual / colunas) === Math.floor((total - 1) / colunas)
      return naUltimaLinha ? atual % colunas : total - 1
    }
    case 'ArrowUp': {
      if (atual >= colunas) return atual - colunas
      const ultimaLinha = Math.floor((total - 1) / colunas) * colunas
      return Math.min(ultimaLinha + atual, total - 1)
    }
    case 'Home': return 0
    case 'End': return total - 1
    default: return null
  }
}
