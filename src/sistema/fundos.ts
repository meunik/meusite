/**
 * Como os fundos se comportam, separado das cores: qualquer fundo funciona com qualquer tema.
 *
 * Um material é a aparência de uma superfície e mora em `estilos/materiais/`. Um fundo diz que material vai em cada parte:
 * `geral` na página toda (barra, menus, ícones e avisos), `janelas` quando elas são diferentes do resto, e `emUso`
 * quando a janela da frente é diferente das outras.
 *
 * Fundo novo com os materiais que já existem: uma linha em `fundos`. Material novo: um id aqui, um arquivo em
 * `estilos/materiais/` e um `@import` em `principal.css`.
 */
export const materiais = ['solido', 'liquidGlass', 'fosco', 'transparente', 'colorido', 'aero'] as const
export type IdMaterial = (typeof materiais)[number]

export const fundos = [
  { id: 'solido', nome: 'Sólido', resumo: 'Cor cheia', vidro: false, geral: 'solido' },
  { id: 'liquidGlass', nome: 'Liquid Glass', resumo: 'Tudo de vidro, com brilho', vidro: true, geral: 'liquidGlass' },
  { id: 'janelasDeVidro', nome: 'Janelas de vidro', resumo: 'Barra e menus normais', vidro: true, geral: 'solido', janelas: 'liquidGlass' },
  { id: 'barraDeVidro', nome: 'Barra de vidro', resumo: 'Janelas normais', vidro: true, geral: 'liquidGlass', janelas: 'solido' },
  { id: 'janelaEmFoco', nome: 'Janela em foco', resumo: 'Só as de trás são de vidro', vidro: true, geral: 'solido', janelas: 'liquidGlass', emUso: 'solido' },
  { id: 'aero', nome: 'Aero', resumo: 'Moldura de vidro, miolo cheio', vidro: true, geral: 'aero' },
  { id: 'fosco', nome: 'Fosco', resumo: 'Desfoque forte, sem brilho', vidro: true, geral: 'fosco' },
  { id: 'transparente', nome: 'Transparente', resumo: 'Quase sem desfoque', vidro: true, geral: 'transparente' },
  { id: 'vidroColorido', nome: 'Vidro colorido', resumo: 'Com a cor de destaque', vidro: true, geral: 'colorido' }
] as const satisfies readonly DefinicaoDeFundo[]

interface DefinicaoDeFundo {
  id: string
  nome: string
  resumo: string
  vidro: boolean
  geral: IdMaterial
  janelas?: IdMaterial
  emUso?: IdMaterial
}

/** O de quem não escolheu nenhum depende do sistema: ver `fundo` em `peles.ts`. */
export type IdFundo = (typeof fundos)[number]['id']

export function ehFundo(valor: unknown): valor is IdFundo {
  return fundos.some((fundo) => fundo.id === valor)
}

function definicaoDe(id: IdFundo): DefinicaoDeFundo {
  return fundos.find((fundo) => fundo.id === id) ?? fundos[0]
}

export function materialGeral(id: IdFundo): IdMaterial {
  return definicaoDe(id).geral
}

export function materialDaJanela(id: IdFundo, emUso: boolean): IdMaterial {
  const fundo = definicaoDe(id)
  const janelas = fundo.janelas ?? fundo.geral
  return emUso ? (fundo.emUso ?? janelas) : janelas
}
