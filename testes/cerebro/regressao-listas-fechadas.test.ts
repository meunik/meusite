import assert from 'node:assert/strict'
import { it } from 'vitest'
import { DADOS } from '@/dados'
import { FERRAMENTAS } from '@/cerebro/catalogo'
import { Cerebro, abrir, app, c, cv, semRotulo } from './apoio'

/** Rodada 5c: C-23, valores de lista fechada escritos de outro jeito */
const imprimir = (parametros: object) => Cerebro.executar([c('imprimir_curriculo', parametros)], {})

it('secoes_pedidas com seção que existe não vira "Não existe a seção"', () => {
  for (const s of DADOS.secoesCurriculo)
    for (const nome of [
      s.id,
      s.nome,
      s.nome.toUpperCase(),
      ` ${s.nome.toLowerCase()} `,
      s.nome.replace(/s?$/, 's'),
      `Seção de ${s.nome}`
    ]) {
      const r = imprimir({ secoes_pedidas: [nome] })
      assert.doesNotMatch(Cerebro.falaEmTexto(r.fala), /Não existe/, nome)
      assert.deepEqual(r.chamadas, [c('imprimir_curriculo')], nome)
    }
  for (const nome of ['experiência', 'Experiências', 'formações', 'FORMACAO', 'skills', 'Projeto'])
    assert.doesNotMatch(Cerebro.falaEmTexto(imprimir({ secoes_pedidas: [nome] }).fala), /Não existe/, nome)
})

it('secoes_pedidas desconhecida continua listando as que existem', () => {
  const texto = Cerebro.falaEmTexto(imprimir({ secoes_pedidas: ['Experiência', 'hobbies'] }).fala)
  assert.match(texto, /^Não existe a seção Hobbies na impressão\. As que existem são/)
  for (const s of DADOS.secoesCurriculo) assert.ok(texto.includes(s.nome))
  for (const nome of ['constructor', '__proto__', '']) imprimir({ secoes_pedidas: [nome] })
})

it('layout, modelo_pedido e ocultar aceitam rótulo, caixa, acento e plural', () => {
  for (const l of DADOS.layoutsImpressao)
    for (const nome of [l.id, l.nome, l.nome.toUpperCase(), l.nome.toLowerCase(), `modelo ${l.nome}`]) {
      for (const campo of ['layout', 'modelo_pedido']) {
        const r = imprimir({ [campo]: nome })
        assert.deepEqual(semRotulo(r.acoes), [abrir('impressao', { layout: l.id, ocultar: [] })], `${campo}: ${nome}`)
        assert.doesNotMatch(Cerebro.falaEmTexto(r.fala), /Não tenho o modelo/)
      }
    }
  assert.deepEqual(imprimir({ ocultar: ['Projetos', 'projeto', 'Formação', 'IDIOMAS'] }).chamadas, [
    c('imprimir_curriculo', { ocultar: ['projetos', 'formacao', 'idiomas'] })
  ])
  assert.match(Cerebro.falaEmTexto(imprimir({ modelo_pedido: 'gamer' }).fala), /^Não tenho o modelo Gamer/)
  assert.deepEqual(imprimir({ layout: 'gamer' }).chamadas, [c('nao_entendi')])
  assert.deepEqual(imprimir({ ocultar: ['hobbies'] }).chamadas, [c('nao_entendi')])
})

it('todo valor de lista fechada do catálogo volta para ele mesmo, exato ou escrito de outro jeito', () => {
  for (const f of FERRAMENTAS)
    for (const [campo, regra] of Object.entries(f.parametros.properties)) {
      const opcoes = regra.enum || regra.items?.enum
      if (!opcoes) continue
      const base = Object.fromEntries(
        f.parametros.required.map((k) => {
          const r = f.parametros.properties[k]
          return [k, r.enum ? r.enum[0] : r.type === 'array' ? [r.items?.enum?.[0]] : 'php']
        })
      )
      const passar = (valor: string) => Cerebro.executar([c(f.nome, { ...base, [campo]: regra.enum ? valor : [valor] })], {}).chamadas[0]
      for (const valor of opcoes)
        for (const escrito of [valor, valor.toUpperCase(), valor.replace(/[_-]/g, ' '), ` ${valor} `]) {
          const esperado = c(f.nome, { ...base, [campo]: regra.enum ? valor : [valor] })
          assert.deepEqual(passar(escrito), esperado, `${f.nome}.${campo}: ${escrito}`)
        }
      for (const errado of ['xyz', '', 'constructor'])
        assert.equal(passar(errado).ferramenta, 'nao_entendi', `${f.nome}.${campo}: ${errado}`)
    }
})

it('rótulo da tela vale como id do app', () => {
  for (const [nome, id] of [
    ['Meu Setup', 'setup'],
    ['Configurações', 'configuracoes'],
    ['Currículo', 'curriculo'],
    ['Imprimir currículo', 'impressao'],
    ['VS Code', 'vscode']
  ]) {
    assert.deepEqual(Cerebro.executar([c('abrir_app', { app: nome })], {}).chamadas, [app(id)], nome)
  }
  assert.deepEqual(Cerebro.executar([c('consultar_curriculo', { topico: 'Formação' })], {}).chamadas, [cv('formacao')])
})
