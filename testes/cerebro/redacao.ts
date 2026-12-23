/**
 * Mudança de propósito na redação da negação (T-216, rodada 6, aceite do CMO). O motivo é um só: "não consta" e "não
 * tenho essa informação" afirmavam que o dado falta também quando o chat só não achou a resposta, e negavam o que o
 * currículo traz com outro nome.
 *
 * Em vez de tirar da paridade as frases atingidas, a fala do esboço é reescrita com a redação nova e comparada palavra
 * por palavra: se mais alguma coisa mudar, a paridade acusa.
 */
const SEM_ASSUNTO = '{"ferramenta":"sem_informacao","parametros":{}}'
const OUTRO = '{"ferramenta":"sem_informacao","parametros":{"assunto":"outro"}}'

const FIRME =
  '{"tipo":"texto","texto":"Não tenho essa informação nos dados do Marcos."},{"tipo":"texto","texto":"Sei responder sobre currículo, experiência, habilidades, contato, setup e aplicações."}'
const NAO_ACHEI =
  '{"tipo":"texto","texto":"Não achei uma resposta para isso nos dados do Marcos. Tente perguntar de outro jeito, ou abra o currículo."}'

/** A resposta do esboço com a redação nova. A do porte só diz se o assunto ficou sem ser reconhecido. */
export function comNovaRedacao(doEsboco: string, doPorte: string): string {
  const reescrita = doEsboco
    .replace(/"\*\*([^*"]+)\*\* não consta no currículo\."/g, '"Não encontrei \\"$1\\" com essas palavras no currículo."')
    .replaceAll('Sobre o resto da pergunta, não tenho essa informação.', 'Sobre o resto da pergunta, não achei a resposta nos dados.')
  return doPorte.includes(SEM_ASSUNTO) ? reescrita.replaceAll(OUTRO, SEM_ASSUNTO).replaceAll(FIRME, NAO_ACHEI) : reescrita
}
