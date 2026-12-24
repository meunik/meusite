// `localStorage` com lixo e, depois, bloqueado: a página abre com os valores padrão.
// Uso: captura.mjs "github=falha" <saida.png> --animado --passos=ferramentas/roteiros/guardado-com-lixo.mjs
import { criarRoteiro } from './comum.mjs'

const CHAVES = ['tema', 'fundo', 'papel', 'pele', 'ordem.barra', 'ordem.icones', 'vscode.abas', 'vscode.largura', 'vscode.alturaEditores', 'vscode.recentes', 'github']
const LIXOS = ['{quebrado', 'null', '"__proto__"', '-1e999', '[null,{"id":{}},["x"],"constructor"]', '{"em":"ontem","itens":[{"nome":"<img src=x onerror=alert(1)>"}],"abas":7}']

export default async (pagina) => {
  const r = criarRoteiro(pagina)
  const { conferir, avaliar } = r
  const usar = async (caso) => {
    await r.destravar('Enter')
    const { tema, fundo, papel } = await avaliar(() => ({ ...document.documentElement.dataset }))
    conferir(`${caso}: tema, fundo e papel padrão`, tema === 'seilaColor' && ['fosco', 'liquidGlass', 'janelasDeVidro'].includes(fundo) && papel === 'aurora', [tema, fundo, papel])
    conferir(`${caso}: conversa e abre o VSCode`, /Abri VSCode/.test((await r.mandar('abre o vscode')).fala))
    await r.assentar()
    conferir(`${caso}: VSCode inteiro`, /Olá, sou Marcos/.test(await avaliar(() => document.querySelector('[data-app=vscode]').innerText)))
    conferir(`${caso}: barra com os fixos`, (await r.ordem('Aplicativos na barra')).length >= 5, await r.ordem('Aplicativos na barra'))
  }
  for (const lixo of LIXOS) {
    await avaliar(({ chaves, valor }) => chaves.forEach((chave) => localStorage.setItem(`desktop.${chave}`, valor)), { chaves: CHAVES, valor: lixo })
    await r.recarregar()
    await usar(lixo.slice(0, 24))
  }
  return r.resultado()
}
