/**
 * Cria um usuário direto no banco (uso operacional / emergência).
 * Para o admin inicial prefira `npm run seed`.
 *
 * Uso: node scripts/criar-usuario.js <email> <senha> [nome] [--admin]
 * Lê MONGODB_URI do .env (não guarda credencial no código).
 * Não sobrescreve usuário existente.
 */
require('dotenv/config');
const { MongoClient } = require('mongodb');
const bcrypt = require('bcrypt');

const MONGODB_URI = process.env.MONGODB_URI;
const [, , email, senha, nomeArg] = process.argv;
const admin = process.argv.includes('--admin');
const nome = nomeArg && !nomeArg.startsWith('--') ? nomeArg : 'Usuário';

if (!MONGODB_URI) {
  console.error('Defina MONGODB_URI no .env');
  process.exit(1);
}
if (!email || !senha) {
  console.error('Uso: node scripts/criar-usuario.js <email> <senha> [nome] [--admin]');
  process.exit(1);
}

async function criarUsuario() {
  const client = new MongoClient(MONGODB_URI);

  try {
    await client.connect();
    const db = client.db();

    const existente = await db.collection('usuarios').findOne({ email });
    if (existente) {
      console.log(`Usuário ${email} já existe (_id: ${existente._id}). Nada feito.`);
      return;
    }

    const senhaCriptografada = await bcrypt.hash(senha, 10);
    const agora = new Date();

    const result = await db.collection('usuarios').insertOne({
      email,
      senha: senhaCriptografada,
      nome,
      admin,
      ativo: true,
      createdAt: agora,
      updatedAt: agora,
    });

    console.log('Usuário criado:');
    console.log(`   _id: ${result.insertedId}`);
    console.log(`   email: ${email}`);
    console.log(`   nome: ${nome}`);
    console.log(`   admin: ${admin}`);
  } finally {
    await client.close();
  }
}

criarUsuario()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Erro:', err);
    process.exit(1);
  });
