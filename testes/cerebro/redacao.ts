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

/**
 * A tela de Aplicações virou a de Projetos, que mostra os dois. Troca só o nome dela (id, título e comando) e a frase
 * que dizia "abertas no navegador", falsa para o Salem, que é programa do Windows. O comando novo entra junto. Vale para o texto e para o JSON.
 */
export function comTelaDeProjetos(doEsboco: string): string {
  return comComandoDeArquivos(doEsboco)
    .replace(/"(app|alvo)":"( ?)(aplicacoes|APLICACOES)( ?)"/g, (_, chave, antes, id, depois) => `"${chave}":"${antes}${id === 'aplicacoes' ? 'projetos' : 'PROJETOS'}${depois}"`)
    .replaceAll('**Aplicações**', '**Projetos**')
    .replaceAll('Abrir Aplicações', 'Abrir Projetos')
    .replaceAll('Fechar Aplicações', 'Fechar Projetos')
    .replaceAll('/aplicacoes', '/projetos')
    .replaceAll('Abre as aplicações públicas', 'Abre os projetos e as aplicações')
    .replaceAll('"fotos","aplicacoes"', '"fotos","projetos"')
    .replaceAll('As aplicações públicas do Marcos, abertas no navegador:', 'As aplicações públicas do Marcos:')
}

/** O comando dos arquivos de 24 horas, que o esboço não tem, na lista e na ajuda. */
function comComandoDeArquivos(doEsboco: string): string {
  const [comando, descricao] = ['/arquivos', 'Lista os arquivos salvos no VSCode']
  return doEsboco
    .replace('["`/contato`",', `["\`${comando}\`","${descricao}"],["\`/contato\`",`)
    .replace('{"comando":"/contato",', `{"comando":"${comando}","descricao":"${descricao}","exemplo":"${comando}"},{"comando":"/contato",`)
}

/** A resposta do esboço com a redação nova. A do porte só diz se o assunto ficou sem ser reconhecido. */
export function comNovaRedacao(doEsboco: string, doPorte: string): string {
  const reescrita = comTelaDeProjetos(doEsboco)
    .replace(/"\*\*([^*"]+)\*\* não consta no currículo\."/g, '"Não encontrei \\"$1\\" com essas palavras no currículo."')
    .replaceAll('Sobre o resto da pergunta, não tenho essa informação.', 'Sobre o resto da pergunta, não achei a resposta nos dados.')
  return doPorte.includes(SEM_ASSUNTO) ? reescrita.replaceAll(OUTRO, SEM_ASSUNTO).replaceAll(FIRME, NAO_ACHEI) : reescrita
}
