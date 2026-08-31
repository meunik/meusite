/**
 * Lista todos os usuários do banco (diagnóstico operacional).
 * Uso: node scripts/verificar-usuarios.js
 * Lê MONGODB_URI do .env (não guarda credencial no código).
 */
require('dotenv/config');
const { MongoClient } = require('mongodb');

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error('Defina MONGODB_URI no .env');
  process.exit(1);
}

async function verificarUsuarios() {
  const client = new MongoClient(MONGODB_URI);

  try {
    await client.connect();
    const db = client.db();

    console.log('\nVERIFICANDO USUÁRIOS NO BANCO');
    console.log('='.repeat(70));

    const usuarios = await db.collection('usuarios').find().toArray();

    console.log(`\nTotal de usuários: ${usuarios.length}\n`);

    usuarios.forEach((usuario, index) => {
      console.log(`Usuário ${index + 1}:`);
      console.log(`   _id: ${usuario._id}`);
      console.log(`   email: ${usuario.email}`);
      console.log(`   nome: ${usuario.nome}`);
      console.log(`   admin: ${usuario.admin}`);
      console.log(`   ativo: ${usuario.ativo}`);
      console.log(`   createdAt: ${usuario.createdAt}`);
      console.log(`   updatedAt: ${usuario.updatedAt}`);
      console.log('');
    });
  } finally {
    await client.close();
  }
}

verificarUsuarios()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Erro:', err);
    process.exit(1);
  });
