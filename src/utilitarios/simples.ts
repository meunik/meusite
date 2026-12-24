/** Sem acento, sem maiúscula e sem espaço nas pontas: é assim que as buscas da página comparam. */
export const simples = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
