import type { ChamadaInterna, Empresa, Ordem, Parametros, Registro } from '../tipos'
import { nomeCurto } from '../conhecimento/empresas'
import { unicos } from '../texto/listas'

export const LIMITE_TEXTO = 600

export const LIMITE_CHAMADAS = 3

export function chamada(ferramenta: string, parametros?: Parametros): ChamadaInterna {
  return { ferramenta, parametros: parametros || {} }
}

/** Com assunto, o dado comprovadamente não existe (`outro`: é conhecido, mas não tem nome próprio). Sem assunto, ninguém
 * soube responder: a fala diz que o chat não achou, e não que o dado falta. */
export function semInfo(assunto?: string): ChamadaInterna[] {
  return [chamada('sem_informacao', assunto ? { assunto } : {})]
}

export function curriculo(topico: string): ChamadaInterna {
  return chamada('consultar_curriculo', { topico })
}

export function verificar(termos: string[]): ChamadaInterna[] {
  return termos.map((t) => chamada('verificar_habilidade', { termo: t }))
}

export function pedirSetup(itens: string[], registros: Registro[], atributos: string[]): ChamadaInterna {
  const parametros: Parametros = { itens }
  if (registros.length) parametros.aparelhos = unicos(registros.map((r) => r.nome))
  if (atributos.length) parametros.atributos = unicos(atributos)
  return chamada('consultar_setup', parametros)
}

export function pedeOrdem(ch: ChamadaInterna): boolean {
  return ch.ferramenta === 'consultar_curriculo' && !!ch.parametros.ordem
}

export function chamadaDeOrdem(ordem: Ordem, empresa?: string): ChamadaInterna {
  const parametros: Parametros = { topico: 'experiencia', ordem }
  if (empresa) parametros.empresa = empresa
  return chamada('consultar_curriculo', parametros)
}

export function comPremissa(ch: ChamadaInterna, empresa: Empresa): ChamadaInterna {
  ch.parametros.premissa = nomeCurto(empresa.exp)
  return ch
}

export function semPremissa(ch: ChamadaInterna): ChamadaInterna {
  const parametros = { ...ch.parametros }
  delete parametros.premissa
  return chamada(ch.ferramenta, parametros)
}
