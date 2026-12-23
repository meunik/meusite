import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { createSSRApp, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'

/** Desenha o componente e devolve o HTML sem os comentários que o Vue usa para se achar. */
export async function desenhar(componente: Component, props: Record<string, unknown>): Promise<string> {
  return (await renderToString(createSSRApp(componente, props))).replace(/<!--(?:\[|\]|)-->/g, '')
}

/** Nomes dos elementos que o HTML cria e atributos deles. Texto escapado não conta. */
export function elementos(html: string): { marcas: Set<string>; atributos: Set<string> } {
  const marcas = new Set<string>()
  const atributos = new Set<string>()
  for (const [, nome, resto] of html.matchAll(/<([a-z][\w-]*)((?:"[^"]*"|[^">])*)>/gi)) {
    marcas.add(nome.toLowerCase())
    for (const [, atributo] of resto.matchAll(/([^\s=">/]+)(?:="[^"]*")?/g)) atributos.add(atributo.toLowerCase())
  }
  return { marcas, atributos }
}

/** O `Util` do esboço, para comparar o resultado antigo com o novo. */
export function utilDoEsboco(): { mdInline(texto: string): string; mdBloco(texto: string): string } {
  const fonte = readFileSync(fileURLToPath(new URL('../../esboco/js/util.js', import.meta.url)), 'utf8')
  const pagina: Record<string, unknown> = { document: { documentElement: {} }, MutationObserver: class { observe() {} }, Node: class {}, URL }
  pagina.window = pagina
  vm.runInNewContext(fonte, pagina)
  return pagina.Util as ReturnType<typeof utilDoEsboco>
}
