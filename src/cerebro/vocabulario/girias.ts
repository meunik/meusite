import { emPalavras } from '../texto/listas'
import { tabela } from '../texto/normalizar'

/** Como se escreve no chat e a palavra que o resto do cérebro conhece. É o único lugar onde gíria vira português:
 * uma abreviação nova entra aqui, e não em regra por frase. O acento importa ("é" não é "e"). */
const ESCRITAS: Record<string, string> = {
  voce: 'vc vcs voces ce tu',
  que: 'q',
  'o que': 'oq oque',
  'por que': 'pq prq porq pke pork',
  cade: 'kd kade',
  é: 'eh',
  esta: 'ta tah',
  estava: 'tava',
  hoje: 'hj oje',
  agora: 'agr',
  depois: 'dps dpois',
  antes: 'atnes ants',
  'me mostra': 'mostrame',
  tambem: 'tb tbm tmb tbem tambm',
  nao: 'n naum nn',
  muito: 'mt mto mta mtos mtas mui',
  quem: 'qm kem',
  qual: 'ql qal',
  quais: 'qais',
  onde: 'ond aonde adonde',
  quando: 'qnd qdo qndo',
  quanto: 'qnt qto qnto',
  quanta: 'qta qnta',
  quantos: 'qts qtos qntos',
  quantas: 'qtas qntas',
  comigo: 'cmg',
  de: 'd',
  para: 'p',
  tudo: 'td tdo',
  fazer: 'fzr fze',
  faz: 'fz',
  falar: 'flr',
  sobre: 'sbr',
  quero: 'qro kero',
  verdade: 'vdd',
  ne: 'neh nehh',
  ok: 'okay oks',
  oi: 'oie oiee oin',
  'e ai': 'eae iae eaew',
  beleza: 'blza bele belezinha',
  obrigado: 'obg obgd obgda obrigadao brigadinho brigadao agradecido agradecida',
  valeu: 'tmj vlww',
  falou: 'flw flws',
  tchau: 'bjs bjos tchauzinho xau',
  'por favor': 'pls plz pfvor plmds',
  curriculo: 'curric',
  mensagem: 'msg',
  contato: 'ctt',
  instagram: 'ig',
  computador: 'compu',
  experiencia: 'exp xp',
  trabalho: 'trampo trab trabaio',
  trabalhos: 'trampos',
  trabalha: 'trampa trabaia',
  trabalhava: 'trampava',
  trabalhou: 'trampou',
  trabalhar: 'trampar',
  trabalhando: 'trampando',
  faculdade: 'facul',
  manja: 'saca',
  bom: 'brabo'
}

export const GIRIAS = tabela<string>({})
for (const [certa, escritas] of Object.entries(ESCRITAS)) {
  for (const escrita of escritas.split(' ')) GIRIAS[escrita] = certa
}

/** Palavras curtas que valem a correção de uma letra. A lista é fechada, e sem nome de tecnologia, empresa ou aparelho,
 * porque palavra de 5 letras tem vizinhas demais. As de 6 letras ou mais usam o vocabulário inteiro. */
export const CURTAS_CORRIGIVEIS = emPalavras(
  'cargo curso formou estudo estuda ingles idioma lingua email cidade idade perfil resumo modelo mouse placa video setup audio fotos papel codigo salario empresa emprego quando quanto quais quero mostra fecha troca abrir agora tempo chefe atual fazia cartorio'
)

/** Português de verdade, a uma letra de uma palavra conhecida: fica como está. */
export const NAO_CORRIGIR = emPalavras(
  'largo carga curto curta custo quase ficha flecha mecha troco broca trova sobra pobre cobre nobre house praca plana placar vidro setor fatos votos motos focos abril anual atuar campo temos chega cheia chefa bairro farol quadro conto canto santo curvo curva carro vazia segundo segunda terceiro terceira quarto quarta quinto quinta sexto sexta cartorio tabelionato pagava'
)
