/** O highlight.js e as linguagens que usamos. Só entra por `import()`, em `realce.ts`: fica num pedaço próprio do build. */
import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import markdown from 'highlight.js/lib/languages/markdown'
import php from 'highlight.js/lib/languages/php'
import python from 'highlight.js/lib/languages/python'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'

const LINGUAGENS = { bash, css, javascript, json, markdown, php, python, sql, typescript, xml, yaml }
for (const [nome, definicao] of Object.entries(LINGUAGENS)) hljs.registerLanguage(nome, definicao)

export type LinguagemColorida = keyof typeof LINGUAGENS

/** Devolve HTML em que o único elemento é `<span class="hljs-...">`; o texto sai escapado pelo highlight.js. */
export function colorir(codigo: string, linguagem: LinguagemColorida): string {
  return hljs.highlight(codigo, { language: linguagem, ignoreIllegals: true }).value
}
