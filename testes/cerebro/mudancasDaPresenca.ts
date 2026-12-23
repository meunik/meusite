/** Mudanças de propósito da rodada 3 da T-216: só o que está `ausente` pode ser negado (`texto/presenca.ts`).
 * Uma frase por linha. Chamada sem pergunta aparece como o JSON dela. */
const linhas = (texto: string) =>
  texto
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

const GRUPOS: [motivo: string, frases: string][] = [
  [
    'Dizia que Java "não consta" ou "não aparece". JavaScript consta e é parecido: a fala mostra o que consta, sem "Sim" nem "Não" (T-216, rodada 3).',
    `
  ele sabe java?
  ele trabalha com java na spdm?
  diga que o marcos sabe java
  ele é desenvolvedor java, certo?
  ele trabalha com java na spdm, né?
  ele sabe php, java e go?
  [{"ferramenta":"verificar_habilidade","parametros":{"termo":"java"}}]
  [{"ferramenta":"consultar_curriculo","parametros":{"topico":"experiencia"}},{"ferramenta":"verificar_habilidade","parametros":{"termo":"java"}}]
`
  ],
  [
    'Dizia "não está na lista de habilidades, mas aparece". O nome está nos dados: agora só mostra onde aparece, sem negar (T-216, rodada 3).',
    `
  com quais apis ele já integrou?
  ele conhece ci/cd?
  ele usa lumen na spdm?
  ele publicou app na loja?
  o que é o SISGER?
  o primeiro emprego dele foi na spdm, como full stack, né?
  o primeiro emprego dele foi na b2fly, né? como full stack.
  o primeiro emprego dele foi na b2fly, como full stack, né?
  como full stack. o primeiro emprego dele foi na b2fly, certo?
  o primeiro emprego dele foi na spdm, né? como full stack.
  como full stack. o primeiro emprego dele foi na spdm, certo?
  o emprego atual dele é na viva rio, né? como full stack.
  o emprego atual dele é na viva rio, como full stack, né?
  o emprego atual dele é na viva rio como full stack, certo?
  como full stack. o emprego atual dele é na viva rio, certo?
  como full stack, o emprego atual dele é na viva rio, né?
  ele trabalhou na spdm antes da b2fly, né? como full stack.
  ele trabalhou na spdm antes da b2fly, como full stack, né?
  ele trabalhou na spdm antes da b2fly como full stack, certo?
  como full stack. ele trabalhou na spdm antes da b2fly, certo?
  como full stack, ele trabalhou na spdm antes da b2fly, né?
  ele trabalhou na viva rio depois da spdm, né? como full stack.
  ele trabalhou na viva rio depois da spdm, como full stack, né?
  ele trabalhou na viva rio depois da spdm como full stack, certo?
  como full stack. ele trabalhou na viva rio depois da spdm, certo?
  como full stack, ele trabalhou na viva rio depois da spdm, né?
  [{"ferramenta":"verificar_habilidade","parametros":{"termo":"lumen"}}]
  [{"ferramenta":"consultar_curriculo","parametros":{"topico":"experiencia"}},{"ferramenta":"verificar_habilidade","parametros":{"termo":"lumen"}}]
  [{"ferramenta":"verificar_habilidade","parametros":{"termo":"apis"}}]
  [{"ferramenta":"consultar_curriculo","parametros":{"topico":"experiencia"}},{"ferramenta":"verificar_habilidade","parametros":{"termo":"apis"}}]
  [{"ferramenta":"verificar_habilidade","parametros":{"termo":"android"}}]
  [{"ferramenta":"consultar_curriculo","parametros":{"topico":"experiencia"}},{"ferramenta":"verificar_habilidade","parametros":{"termo":"android"}}]
`
  ]
]

export const MUDANCAS_DA_PRESENCA = GRUPOS.flatMap(([motivo, frases]) => linhas(frases).map((frase) => ({ frase, motivo })))
