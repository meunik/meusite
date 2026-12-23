/* dados.test.mjs: DADOS é cópia fiel dos JSON de src/dados/json/ (T-002).
   Uso: node esboco/testes/dados.test.mjs */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const pastaJson = path.resolve(aqui, '../../src/dados/json');

globalThis.window = globalThis;
vm.runInThisContext(fs.readFileSync(path.resolve(aqui, '../js/dados.js'), 'utf8'), { filename: 'dados.js' });
const { DADOS } = globalThis;

let falhas = 0;
let total = 0;
function caso(nome, verificar) {
  total++;
  try {
    verificar();
    console.log(`ok ${nome}`);
  } catch (erro) {
    falhas++;
    console.log(`FALHOU ${nome}\n  ${erro.message}`);
  }
}

if (fs.existsSync(pastaJson)) {
  for (const [chave, arquivo] of [['curriculo', 'curriculo'], ['setup', 'setup'], ['aplicacoes', 'aplicacoes']]) {
    const original = JSON.parse(fs.readFileSync(path.join(pastaJson, `${arquivo}.json`), 'utf8'));
    caso(`${chave} igual a ${arquivo}.json`, () => assert.deepStrictEqual(DADOS[chave], original));
    // o texto do JSON também compara a ordem das chaves
    caso(`${chave} com as chaves na mesma ordem`, () => assert.equal(JSON.stringify(DADOS[chave]), JSON.stringify(original)));
  }
} else {
  console.log(`aviso: ${pastaJson} não existe; a comparação com os JSON foi pulada`);
}

caso('github bate com o currículo', () => {
  assert.equal(DADOS.github.usuario, DADOS.curriculo.informacoesPessoais.arroba);
  assert.equal(DADOS.github.perfil, DADOS.curriculo.links.find((l) => l.tipo === 'github').url);
});
caso('6 modelos de impressão e o padrão é um deles', () => {
  assert.equal(DADOS.layoutsImpressao.length, 6);
  assert.ok(DADOS.layoutsImpressao.some((l) => l.id === DADOS.layoutPadrao));
});
caso('toda seção de impressão existe no currículo', () => {
  for (const { id } of DADOS.secoesCurriculo) {
    assert.ok(id === 'resumo' ? DADOS.curriculo.informacoesPessoais.resumo : DADOS.curriculo[id], id);
  }
});
caso('congelado até o fundo', () => {
  const conferir = (valor, caminho) => {
    if (!valor || typeof valor !== 'object') return;
    assert.ok(Object.isFrozen(valor), caminho);
    for (const chave of Object.keys(valor)) conferir(valor[chave], `${caminho}.${chave}`);
  };
  conferir(DADOS, 'DADOS');
});

console.log(`\n${total - falhas} de ${total} passaram`);
process.exitCode = falhas ? 1 : 0;
