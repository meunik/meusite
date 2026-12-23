/** Flexão de verdade, e não começo em comum: "migrei" é migração, "micros" não é microsserviços. */

const PLURAIS: [fim: RegExp, singular: string][] = [
  [/oes$/, 'ao'],
  [/ais$/, 'al'],
  [/eis$/, 'el'],
  [/ns$/, 'm'],
  [/([rz])es$/, '$1'],
  [/s$/, '']
]

function singular(palavra: string): string {
  const [fim, troca] = PLURAIS.find(([regra]) => palavra.length > 4 && regra.test(palavra)) ?? []
  return fim ? palavra.replace(fim, troca ?? '') : palavra
}

/** Os fins de verbo e do nome que sai dele: migrar, migrou, migrando, migrado, migração. */
const DE_VERBO =
  /(abilidade|amentos?|imentos?|acao|icao|aram|eram|iram|ando|endo|indo|avam|ava|ado|ada|ido|ida|ar|er|ir|ou|eu|iu|ei|ia)$/

const semFim = (palavra: string, fim: RegExp, minimo: number) => {
  const raiz = palavra.replace(fim, '')
  return raiz !== palavra && raiz.length >= minimo ? raiz : null
}

const doVerbo = (p: string) => semFim(p, DE_VERBO, 3)
const semGenero = (p: string) => semFim(p, /[ao]$/, 4)
/** "automatiza", "define". "Pública" não é "publicar". */
const noPresente = (p: string) => (/ic[ao]$/.test(p) ? null : semFim(p, /[aeo]$/, 4))

const iguais = (a: string | null, b: string | null) => a !== null && a === b

/** A mesma palavra em outro número, gênero ou tempo. */
export function mesmaPalavra(uma: string, outra: string): boolean {
  const [a, b] = [singular(uma), singular(outra)]
  return (
    uma === outra || a === b || iguais(semGenero(a), semGenero(b)) || iguais(doVerbo(a), doVerbo(b)) || iguais(noPresente(a), doVerbo(b)) || iguais(doVerbo(a), noPresente(b))
  )
}
