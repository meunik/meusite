import type { Leitura, Parametros } from '../tipos'
import { mesmaTecnologia, podeConfirmar } from '../conhecimento/habilidades'
import { empresasCitadas } from '../leitura/empresas'
import { ressalvaDe } from '../leitura/ressalva'
import { tecnologiasCitadas } from '../leitura/tecnologias'
import { clausula } from '../texto/clausulas'
import { normalizar } from '../texto/normalizar'

/** '' libera o "Sim", e só sai quando a pergunta original, lida inteira, é "ele conhece X?" para este termo.
 * O parâmetro ressalva entra depois: pode tirar a confirmação, nunca conceder. */
export function ressalvaDoTermo(p: Parametros, leitura: Leitura | null): string {
  const pista = p.ressalva || ''
  if (!leitura) return pista || 'neutra'
  const lido = leitura.termos.find((x) => mesmaTecnologia(x.termo, p.termo))
  let daPergunta = 'neutra'
  if (lido) {
    // a leitura só marca ressalva em termo que dá para confirmar, ou dito junto da empresa
    const conferido =
      podeConfirmar(lido.termo) ||
      leitura.clausulas.some((c) => empresasCitadas(c).length && tecnologiasCitadas(c).some((tec) => mesmaTecnologia(tec, p.termo)))
    daPergunta = lido.ressalva || (conferido && leitura.inteira ? '' : 'neutra')
  } else if (tecnologiasCitadas(clausula(leitura.palavras)).some((tec) => mesmaTecnologia(tec, p.termo))) {
    daPergunta = ressalvaDe(leitura.palavras, leitura.empresas || [], [normalizar(p.termo)]) || 'neutra'
  }
  return daPergunta && daPergunta !== 'neutra' ? daPergunta : pista || daPergunta
}
