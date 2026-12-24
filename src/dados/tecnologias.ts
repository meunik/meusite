import { DADOS } from '.'

/** Grafias que não saem só de pôr maiúscula no nome do ícone. */
const GRAFIAS = new Map([
  ['vscode', 'VS Code'],
  ['css3', 'CSS3'],
  ['json', 'JSON'],
  ['csharp', 'C#'],
  ['sqlite', 'SQLite']
])

const NOMES_DAS_HABILIDADES = new Map(
  DADOS.curriculo.habilidades
    .flatMap((categoria) => categoria.itens)
    .flatMap((item): [string, string][] => (item.icone ? [[item.icone, item.nome]] : []))
)

/** `'devicon:vuejs'` vira "Vue.js": nome da habilidade com o mesmo ícone, senão o do próprio ícone arrumado. */
export function nomeDaTecnologia(icone: string): string {
  const daHabilidade = NOMES_DAS_HABILIDADES.get(icone)
  if (daHabilidade) return daHabilidade
  const chave = (icone.split(':').pop() ?? '')
    .replace(/^file-type-(light-)?/, '')
    .replace(/-(icon|plain|original)$/, '')
  return GRAFIAS.get(chave) ?? chave.split('-').map((parte) => parte.charAt(0).toUpperCase() + parte.slice(1)).join(' ')
}
