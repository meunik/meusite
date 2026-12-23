import assert from 'node:assert/strict'
import { it } from 'vitest'
import { DADOS } from '@/dados'
import { PC } from '@/cerebro/conhecimento/dados'
import { nomeCurto } from '@/cerebro/conhecimento/empresas'
import { nomeDaTecnologia } from '@/dados/tecnologias'
import { B2, EMP, OFICIO, VIVA, tituloDe } from './apoio'
import { conversar } from './conversar'

/** Cada conversa que o QA reprovou na rodada 1, com variações. As mensagens são separadas por " -> ". */
const { cpu, memoriaRam, video } = PC
const falaDe = async (conversa: string) => (await conversar(conversa.split(' -> '))).ultimo.texto
const NEGA = /não consta|Não encontrei|Não é o que consta|(^|\n)Não[, ]/
const SEM_DADO = /Não tenho essa informação|Não achei uma resposta|Não entendi/
const NOMES = EMP.map(nomeCurto)
const SPDM = EMP[0]
/** A fala tira a marcação do texto: basta o começo, sem ela. */
const comeco = (texto: string) => texto.replace(/\*\*/g, '').trim().slice(0, 25)

function verifica(titulo: string, conversas: string[], confere: (texto: string) => void): void {
  for (const conversa of conversas)
    it(`${titulo}: ${conversa}`, async () => {
      const texto = await falaDe(conversa)
      try {
        confere(texto)
      } catch (erro) {
        throw new Error(`${conversa}\n${texto}`, { cause: erro })
      }
    })
}

/** Traz o dado, sem negar e sem dizer que não sabe. */
const traz = (...dados: string[]) => (texto: string) => {
  assert.doesNotMatch(texto, NEGA)
  assert.doesNotMatch(texto, SEM_DADO)
  for (const dado of dados) assert.ok(texto.includes(dado), dado)
}

/* ---------- 1. Não negar uma verdade ---------- */

const CHAMADO = ['cartorio', 'cartório', 'ofício', 'oficio de notas', '22º ofício de notas', '22 oficio']
verifica(
  'período do cartório',
  CHAMADO.flatMap((n) => [
    `ele trabalhou no ${n} até 2019, né?`,
    `ele trabalhou no ${n} de 2016 até 2019, certo?`,
    `ele trabalhou no ${n} em 2017?`,
    `em 2017 ele trabalhava no ${n}?`,
    `ele começou no ${n} em 2016, né?`,
    `quando ele começou no ${n}?`,
    `quando ele saiu do ${n}?`
  ]),
  traz(OFICIO.periodo)
)
verifica('cargo no cartório', CHAMADO.flatMap((n) => [`qual era o cargo dele no ${n}?`, `ele era auxiliar no ${n}?`]), traz(OFICIO.cargo))
verifica('ficha do cartório', ['me fala do cartorio', 'o que ele fazia no cartório?', 'ele trabalhou no catorio?', 'quais os empregos -> e no cartorio?'], traz(tituloDe(OFICIO)))
verifica('nome parecido mostra o dado', ['ele trabalhou na viva?', 'ele trabalhou na viva em 2021?'], traz(tituloDe(VIVA)))
verifica('nome parecido mostra o dado', ['ele trabalhou na sdpm?', 'ele trabalhou na spmd até hoje?'], traz(tituloDe(SPDM)))
verifica('data não vira nome', ['ele trabalhou com atendimento em 2017?', 'ele já trabalhou com atendimento em 2017, né?'], traz('Atendimento', nomeCurto(OFICIO)))
verifica('o que não é nome não é negado', ['ele trabalhou no exterior?', 'o que ele fazia na viva rio -> e na sequencia?', 'ele sabe docker? -> usou em 2020?', 'ele sabe docker? -> usa todo dia?'], (texto) =>
  assert.doesNotMatch(texto, NEGA)
)
verifica('empresa de fora continua sem constar', ['ele trabalhou no itau até 2019, né?', 'ele trabalhou no itau em 2020?', 'em 2020 ele trabalhou no itau?'], (texto) =>
  assert.ok(!NOMES.some((n) => texto.startsWith(n)) && !/^Sim/.test(texto) && NOMES.every((n) => texto.includes(n) || /2020/.test(texto)))
)

/* ---------- 2. Ficar no item de que se fala ---------- */

const desmente = (certo: string, ...alheios: string[]) => (texto: string) => {
  assert.match(texto, /^Não é o que consta nos dados/)
  assert.doesNotMatch(texto, SEM_DADO)
  assert.ok(texto.includes(certo))
  for (const alheio of alheios) assert.ok(!texto.includes(alheio), alheio)
}
verifica('processador', ['é amd, né?', 'ele é amd?', 'ele é um ryzen, né?', 'é um i9?'].map((p) => `qual o processador -> ${p}`), desmente(cpu.nome, video.gpu.nome))
verifica('placa de vídeo', ['é nvidia, né?', 'é uma rtx 4070?'].map((p) => `qual a placa de video -> ${p}`), desmente(video.gpu.nome, cpu.nome))
verifica('memória', ['são 32gb, certo?', 'é 128gb?'].map((p) => `qual a memoria ram -> ${p}`), desmente(memoriaRam.quantidade))
verifica('modelo sem o nome da peça', ['ele tem uma rx 6700, né?'], desmente(video.gpu.nome))
verifica('memória, tipo', ['qual a memoria -> é ddr4?', 'qual a memoria -> qual a marca?'], traz(memoriaRam.detalhes))
verifica('marca da peça', ['qual a placa de video -> qual a marca dela?', 'qual a placa de video -> qual a marca?', 'qual a placa de video -> e o modelo?', 'qual a gpu -> qual o fabricante?'], traz(video.gpu.nome, video.gpu.fabricante))
verifica('marca do tablet', ['ele tem tablet? -> qual a marca?', 'ele tem tablet? -> é da apple?', 'ele tem tablet -> é samsung?'], traz('Galaxy Tab', 'Samsung'))
verifica('core 7 é o i7', ['o processador dele é um core 7?', 'ele tem um i7?', 'ele tem um i7, né?', 'ele tem um core i7, certo?', 'qual o processador -> é i7, certo?'], traz(cpu.nome))
verifica('monitores', ['é 144hz, né?', 'é da samsung?', 'o segundo é samsung?', 'qual a marca?'].map((p) => `qual o monitor dele -> ${p}`), traz(...video.monitores.map((m) => m.nome)))
verifica(
  'item em contexto, com a ressalva do que não se sabe',
  ['qual o monitor dele -> ele é curvo, né?', 'qual o teclado dele -> é mecânico?', 'ele tem tablet -> é um ipad, né?'],
  (texto) => {
    assert.match(texto, /^(Monitor|Teclado|Tablet): /)
    assert.doesNotMatch(texto, NEGA)
  }
)
verifica('pergunta sobre outra coisa sai do item', ['qual o processador -> qual o modelo do carro dele?', 'qual o processador -> ele é casado?'], (texto) => assert.ok(!texto.includes(cpu.nome)))

/* ---------- 3. Não dizer que não sabe o que está nos dados ---------- */

verifica(
  'atividades de cada emprego',
  [
    'me fala os empregos dele -> quais eram as atividades?',
    'onde ele ja trabalhou -> quais eram as responsabilidades dele',
    'quais os empregos dele -> quais eram as funções?',
    'quais os empregos dele -> detalha cada um',
    'quais os empregos dele -> pode detalhar?',
    'quais os empregos dele -> o que ele faiza nesses empregos'
  ],
  traz(...EMP.flatMap((e) => [comeco(e.descricao), nomeCurto(e)]))
)
verifica('xp', ['qto tempo de xp', 'quantos anos de xp ele tem', 'quanto tempo de experiencia ele tem'], traz('anos de experiência'))
verifica('ordinais', ['quais foram os empregos dele -> o terceiro -> e o quarto?', 'quais os empregos -> me fala do quarto', 'quais foram os empregos dele -> o primeiro -> e o ultimo'], traz(tituloDe(OFICIO)))
verifica('ordinais', ['quais foram os empregos dele -> o segundo -> e o terceiro?', 'quais os empregos -> o quarto -> e o terceiro?'], traz(tituloDe(B2)))
verifica('ponta da lista', ['quais os empregos dele -> qual o mais recente?', 'quais os empregos dele -> e o mais recente?'], traz(tituloDe(SPDM)))
verifica('períodos', ['quais os empregos dele -> em qual ele ficou mais tempo?'], traz(...EMP.map((e) => e.periodo)))
verifica('contagem', ['quais os empregos dele -> foram 6, certo?', 'quais os empregos dele -> foram 4, né?'], traz(...NOMES))
verifica(
  'formação',
  ['ele terminou?', 'ele se formou?', 'em que ano?', 'ele concluiu sistemas de informação?'].map((p) => `qual a formação dele -> ${p}`).concat('ele concluiu sistemas de informação?', 'ele terminou sistema de informacao?'),
  traz(...DADOS.curriculo.formacao.map((f) => f.curso))
)
verifica('curso incompleto não vira concluído', ['ele concluiu matemática?', 'qual a formação dele? -> ele é formado em matematica, né?'], (texto) => {
  assert.match(texto, /^Não é o que consta nos dados/)
  assert.match(texto, /incompleto/i)
})
verifica('o emprego lembrado', ['me fala da viva rio -> qual a formação dele? -> e lá, o que fazia?'], traz(comeco(VIVA.descricao)))
verifica('o emprego lembrado', ['quais os empregos -> me fala do segundo -> e as tecnologias desse?'], traz(...VIVA.stacks.map(nomeDaTecnologia)))
verifica('projeto pela posição', ['quais projetos -> quais tecnologias do primeiro?'], traz(DADOS.curriculo.projetos[0].nome, ...DADOS.curriculo.projetos[0].tecnologias.map(nomeDaTecnologia)))
verifica('outro ano', ['o que ele fazia na b2fly -> e em 2019? -> e em 2016?', 'quais os empregos -> e o de 2016?'], traz(nomeCurto(OFICIO)))
verifica('período do emprego lembrado', ['o que ele fazia na b2fly -> foi em 2015, né?'], traz(B2.periodo))
verifica('antes, com a ordem trocada', ['me fala da spdm -> e antes, o que ele fazia?'], traz(tituloDe(VIVA)))
verifica('o primeiro emprego', ['ele começou a trabalhar em 2010, certo?'], traz(tituloDe(OFICIO)))
verifica('nível do idioma', ['ele fala ingles? -> qual o nivel?'], traz(...DADOS.curriculo.idiomas.map((i) => i.nivel)))
verifica('memória do aparelho lembrado', ['ele tem macbook? -> tem 16gb, né?'], (texto) => assert.match(texto, /^Não é o que consta nos dados: .*8GB/))
verifica('memória do aparelho lembrado', ['ele tem macbook? -> tem 8gb, né?'], traz('8GB'))
verifica('desenvolvedor', ['ele é desenvolvedor full stack, né?', 'ele é dev fullstack?'], traz('Desenvolvedor Full Stack'))

/* ---------- 4. Tecnologia em um emprego: o que os dados decidem, a fala diz ---------- */

const usada = (e: (typeof EMP)[number], nome: string) => e.stacks.some((s) => nomeDaTecnologia(s) === nome)
for (const tecnologia of ['React Native', 'Docker', 'Python', 'Lumen', 'Figma', 'TypeScript', 'Laravel']) {
  for (const e of EMP) {
    const nome = nomeCurto(e)
    const perguntas = [`usou na ${nome}, né?`, `ele usava isso na ${nome}?`, `então ele usou na ${nome}, certo?`, `e na ${nome}? -> então ele usou lá, né?`]
    verifica('tecnologia no emprego', perguntas.map((p) => `ele sabe ${tecnologia}? -> ${p}`), (texto) => {
      if (usada(e, tecnologia)) assert.match(texto, new RegExp(`(Sim|consta).*${tecnologia}.*nas tecnologias da experiência ${nome}`, 'i'))
      else assert.ok(texto.startsWith(`${tecnologia} não aparece na experiência ${nome}`))
    })
  }
}
verifica('com o resto da pergunta', ['ele sabe react native? -> usou na b2fly pra publicar os apps, né?'], (texto) => {
  assert.match(texto, /^React Native não aparece na experiência B2Fly/)
  assert.match(texto, /Sobre o resto da pergunta, não achei a resposta/)
})
verifica('do emprego para a tecnologia', ['o que ele fazia na viva rio -> usava docker, né?'], (texto) => assert.match(texto, /^Docker não aparece na experiência Viva Rio/))
verifica('na ponta', ['ele sabe laravel? -> em quais empregos? -> e o mais recente?'], (texto) => assert.match(texto, /^Sim, Laravel aparece nas tecnologias da experiência SPDM/))

/* ---------- Outras ---------- */

verifica('sem dado mesmo', ['quanto a spdm paga', 'qual o cnpj da b2fly', 'qual o site do cartorio?'], (texto) => assert.match(texto, /^Não tenho essa informação/))
verifica('sem sentido', ['banana azul voadora'], (texto) => assert.match(texto, /^Não entendi/))

it('varredura: nenhum período, cargo ou empresa dos dados é negado', async () => {
  for (const e of EMP) {
    const [inicio, fim] = [...e.periodo.matchAll(/(\d{4})/g)].map((m) => m[1])
    const nomes = e === OFICIO ? [nomeCurto(e), ...CHAMADO] : [nomeCurto(e), nomeCurto(e).toLowerCase()]
    for (const n of nomes) {
      const frases = [
        `ele trabalhou na ${n} desde ${inicio}, né?`,
        `ele entrou na ${n} em ${inicio}, certo?`,
        `em ${inicio} ele estava na ${n}?`,
        `ele trabalhou como ${e.cargo.split(' / ')[0]} na ${n}, né?`,
        ...(fim ? [`ele saiu da ${n} em ${fim}, né?`, `ele trabalhou na ${n} de ${inicio} a ${fim}, né?`, `ele ficou na ${n} até ${fim}?`] : [])
      ]
      for (const frase of frases) {
        const texto = await falaDe(frase)
        assert.doesNotMatch(texto, NEGA, `${frase}\n${texto}`)
        assert.ok(texto.includes(nomeCurto(e)) || texto.includes(e.periodo), `${frase}\n${texto}`)
      }
    }
  }
})
