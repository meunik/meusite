const http = require('http');

const HOST = 'localhost';
const PORT = 9101;
let authToken = null;
let userId = null;

function request(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: HOST,
      port: PORT,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
      },
    };

    if (authToken) {
      options.headers['Authorization'] = `Bearer ${authToken}`;
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const parsed = body ? JSON.parse(body) : {};
          resolve({ status: res.statusCode, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, data: body });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function testarLogin() {
  console.log('\n🧪 Testando LOGIN');
  console.log('━'.repeat(50));
  
  try {
    const res = await request('POST', '/api/auth/login', {
      email: 'admin@admin.com',
      senha: 'admin123',
    });

    if (res.status === 200 || res.status === 201) {
      authToken = res.data.accessToken;
      userId = res.data.usuario.id;
      console.log('✅ Login bem-sucedido');
      console.log(`   Token: ${authToken.substring(0, 30)}...`);
      console.log(`   Usuário: ${res.data.usuario.nome} (${res.data.usuario.email})`);
      console.log(`   Admin: ${res.data.usuario.admin ? 'Sim' : 'Não'}`);
      return true;
    } else {
      console.log(`❌ Falha no login (${res.status}):`, res.data);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return false;
  }
}

async function testarLoginInvalido() {
  console.log('\n🧪 Testando LOGIN com credenciais inválidas');
  console.log('━'.repeat(50));
  
  try {
    const res = await request('POST', '/api/auth/login', {
      email: 'invalido@test.com',
      senha: 'senhaerrada',
    });

    if (res.status === 401) {
      console.log('✅ Retornou 401 como esperado');
      console.log(`   Mensagem: ${res.data.message}`);
      return true;
    } else {
      console.log(`❌ Status inesperado (${res.status}):`, res.data);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return false;
  }
}

async function testarObterPerfil() {
  console.log('\n🧪 Testando OBTER PERFIL');
  console.log('━'.repeat(50));
  
  if (!authToken) {
    console.log('❌ Token não disponível. Execute o teste de login primeiro.');
    return false;
  }

  try {
    const res = await request('GET', '/api/auth/perfil');

    if (res.status === 200) {
      console.log('✅ Perfil obtido com sucesso');
      console.log(`   Nome: ${res.data.nome}`);
      console.log(`   Email: ${res.data.email}`);
      console.log(`   Admin: ${res.data.admin ? 'Sim' : 'Não'}`);
      return true;
    } else {
      console.log(`❌ Falha ao obter perfil (${res.status}):`, res.data);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return false;
  }
}

async function testarRegistrarUsuario() {
  console.log('\n🧪 Testando REGISTRAR USUÁRIO');
  console.log('━'.repeat(50));
  
  if (!authToken) {
    console.log('❌ Token não disponível. Execute o teste de login primeiro.');
    return false;
  }

  const novoUsuario = {
    email: `teste_${Date.now()}@test.com`,
    senha: 'senha123',
    nome: 'Usuário de Teste',
    admin: false,
  };

  try {
    const res = await request('POST', '/api/auth/registrar', novoUsuario);

    if (res.status === 201) {
      console.log('✅ Usuário registrado com sucesso');
      console.log(`   ID: ${res.data.id}`);
      console.log(`   Nome: ${res.data.nome}`);
      console.log(`   Email: ${res.data.email}`);
      return res.data.id;
    } else {
      console.log(`❌ Falha ao registrar (${res.status}):`, res.data);
      return null;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return null;
  }
}

async function testarListarUsuarios() {
  console.log('\n🧪 Testando LISTAR USUÁRIOS');
  console.log('━'.repeat(50));
  
  if (!authToken) {
    console.log('❌ Token não disponível. Execute o teste de login primeiro.');
    return false;
  }

  try {
    const res = await request('GET', '/api/auth/usuarios');

    if (res.status === 200) {
      console.log('✅ Usuários listados com sucesso');
      console.log(`   Total: ${res.data.length} usuário(s)`);
      res.data.forEach((u, i) => {
        console.log(`   ${i + 1}. ${u.nome} (${u.email}) - Admin: ${u.admin ? 'Sim' : 'Não'}`);
      });
      return true;
    } else {
      console.log(`❌ Falha ao listar (${res.status}):`, res.data);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return false;
  }
}

async function testarAtualizarUsuario(usuarioId) {
  console.log('\n🧪 Testando ATUALIZAR USUÁRIO');
  console.log('━'.repeat(50));
  
  if (!authToken) {
    console.log('❌ Token não disponível. Execute o teste de login primeiro.');
    return false;
  }

  if (!usuarioId) {
    console.log('❌ ID do usuário não fornecido.');
    return false;
  }

  try {
    const res = await request('PUT', `/api/auth/usuarios/${usuarioId}`, {
      nome: 'Usuário Atualizado',
      ativo: true,
    });

    if (res.status === 200) {
      console.log('✅ Usuário atualizado com sucesso');
      console.log(`   Nome: ${res.data.nome}`);
      console.log(`   Ativo: ${res.data.ativo ? 'Sim' : 'Não'}`);
      return true;
    } else {
      console.log(`❌ Falha ao atualizar (${res.status}):`, res.data);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return false;
  }
}

async function testarExcluirUsuario(usuarioId) {
  console.log('\n🧪 Testando EXCLUIR USUÁRIO');
  console.log('━'.repeat(50));
  
  if (!authToken) {
    console.log('❌ Token não disponível. Execute o teste de login primeiro.');
    return false;
  }

  if (!usuarioId) {
    console.log('❌ ID do usuário não fornecido.');
    return false;
  }

  try {
    const res = await request('DELETE', `/api/auth/usuarios/${usuarioId}`);

    if (res.status === 200) {
      console.log('✅ Usuário excluído com sucesso');
      console.log(`   Mensagem: ${res.data.message}`);
      return true;
    } else {
      console.log(`❌ Falha ao excluir (${res.status}):`, res.data);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return false;
  }
}

async function testarAlterarSenha() {
  console.log('\n🧪 Testando ALTERAR SENHA');
  console.log('━'.repeat(50));
  
  if (!authToken) {
    console.log('❌ Token não disponível. Execute o teste de login primeiro.');
    return false;
  }

  try {
    const res = await request('PUT', '/api/auth/alterar-senha', {
      senhaAtual: 'admin123',
      novaSenha: 'admin123', // Mesma senha para não afetar outros testes
    });

    if (res.status === 200) {
      console.log('✅ Senha alterada com sucesso');
      console.log(`   Mensagem: ${res.data.message}`);
      return true;
    } else {
      console.log(`❌ Falha ao alterar senha (${res.status}):`, res.data);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return false;
  }
}

async function executarTodosOsTestes() {
  console.log('\n╔════════════════════════════════════════════════╗');
  console.log('║  TESTES DE AUTENTICAÇÃO - SUITE COMPLETA      ║');
  console.log('╚════════════════════════════════════════════════╝');

  const resultados = {
    total: 0,
    sucesso: 0,
    falha: 0,
  };

  // Teste 1: Login
  resultados.total++;
  if (await testarLogin()) resultados.sucesso++;
  else resultados.falha++;

  // Teste 2: Login Inválido
  resultados.total++;
  if (await testarLoginInvalido()) resultados.sucesso++;
  else resultados.falha++;

  // Teste 3: Obter Perfil
  resultados.total++;
  if (await testarObterPerfil()) resultados.sucesso++;
  else resultados.falha++;

  // Teste 4: Listar Usuários
  resultados.total++;
  if (await testarListarUsuarios()) resultados.sucesso++;
  else resultados.falha++;

  // Teste 5: Registrar Usuário
  resultados.total++;
  const novoUserId = await testarRegistrarUsuario();
  if (novoUserId) resultados.sucesso++;
  else resultados.falha++;

  // Teste 6: Atualizar Usuário
  if (novoUserId) {
    resultados.total++;
    if (await testarAtualizarUsuario(novoUserId)) resultados.sucesso++;
    else resultados.falha++;
  }

  // Teste 7: Excluir Usuário
  if (novoUserId) {
    resultados.total++;
    if (await testarExcluirUsuario(novoUserId)) resultados.sucesso++;
    else resultados.falha++;
  }

  // Teste 8: Alterar Senha
  resultados.total++;
  if (await testarAlterarSenha()) resultados.sucesso++;
  else resultados.falha++;

  // Resumo
  console.log('\n╔════════════════════════════════════════════════╗');
  console.log('║  RESUMO DOS TESTES                            ║');
  console.log('╚════════════════════════════════════════════════╝');
  console.log(`Total de testes: ${resultados.total}`);
  console.log(`✅ Sucesso: ${resultados.sucesso}`);
  console.log(`❌ Falha: ${resultados.falha}`);
  console.log(`Taxa de sucesso: ${((resultados.sucesso / resultados.total) * 100).toFixed(1)}%`);
  console.log('');

  return resultados;
}

// Exportar funções
module.exports = {
  testarLogin,
  testarLoginInvalido,
  testarObterPerfil,
  testarRegistrarUsuario,
  testarListarUsuarios,
  testarAtualizarUsuario,
  testarExcluirUsuario,
  testarAlterarSenha,
  executarTodosOsTestes,
};

// Se executado diretamente
if (require.main === module) {
  executarTodosOsTestes();
}
