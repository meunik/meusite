export const sombra = 'shadow-[0_0_0_2px_var(--foco)] p-2' // espera: borda
export const ler = (texto: string) => JSON.parse(texto) as any // espera: any
export const classe = (sim: boolean) => `p-2 ${sim ? 'text-black' : ''}` // espera: cor
