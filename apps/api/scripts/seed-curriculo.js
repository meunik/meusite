/**
 * Popula (ou substitui) o currículo no MongoDB a partir de um JSON.
 *
 * Uso:  node scripts/seed-curriculo.js [caminho/para/curriculo.json]
 * Sem argumento, usa scripts/curriculo.seed.json.
 *
 * Lê MONGODB_URI de apps/api/.env.local (prioridade) ou apps/api/.env.
 * Se já existir um currículo, substitui o mais recente; senão, cria um.
 */
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');
const { MongoClient } = require('mongodb');

dotenv.config({ path: path.join(__dirname, '..', '.env.local') });
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const MONGODB_URI = process.env.MONGODB_URI;
const arquivo = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(__dirname, 'curriculo.seed.json');

if (!MONGODB_URI) {
  console.error('Defina MONGODB_URI em apps/api/.env(.local)');
  process.exit(1);
}
if (!fs.existsSync(arquivo)) {
  console.error(`Arquivo não encontrado: ${arquivo}`);
  process.exit(1);
}

const dados = JSON.parse(fs.readFileSync(arquivo, 'utf8'));

async function seed() {
  const client = new MongoClient(MONGODB_URI);
  try {
    await client.connect();
    const col = client.db().collection('curriculos');

    const existente = await col.find().sort({ createdAt: -1 }).limit(1).next();
    const agora = new Date();

    if (existente) {
      await col.updateOne(
        { _id: existente._id },
        { $set: { ...dados, updatedAt: agora } },
      );
      console.log(`Currículo atualizado (_id: ${existente._id}).`);
    } else {
      const r = await col.insertOne({ ...dados, createdAt: agora, updatedAt: agora });
      console.log(`Currículo criado (_id: ${r.insertedId}).`);
    }

    console.log(
      `  ${dados.experiencia?.length || 0} experiências, ` +
        `${dados.habilidades?.length || 0} categorias de habilidade, ` +
        `${dados.formacao?.length || 0} formações.`,
    );
  } finally {
    await client.close();
  }
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Erro no seed do currículo:', err);
    process.exit(1);
  });
