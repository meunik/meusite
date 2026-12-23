const http = require('http');

const HOST = 'localhost';
const PORT = 9101;
let authToken = null;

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

async function fazerLogin() {
  const res = await request('POST', '/api/auth/login', {
    email: 'admin@admin.com',
    senha: 'admin123',
  });

  if (res.status === 200 || res.status === 201) {
    authToken = res.data.accessToken;
    return true;
  }
  return false;
}

async function testarObterSetup() {
  console.log('\n🧪 Testando OBTER SETUP');
  console.log('━'.repeat(50));

  try {
    const res = await request('GET', '/api/setup');

    if (res.status === 200) {
      console.log('✅ Setup obtido com sucesso');
      console.log(`   CPU: ${res.data.cpu?.modelo || 'Não definido'}`);
      console.log(`   Placa-mãe: ${res.data.placaMae?.modelo || 'Não definido'}`);
      console.log(`   RAM: ${res.data.memoriaRam?.tamanho || 'Não definido'}`);
      console.log(`   Vídeo: ${res.data.video?.modelo || 'Não definido'}`);
      console.log(`   Armazenamento: ${res.data.armazenamento?.length || 0} dispositivo(s)`);
      console.log(`   Periféricos: ${res.data.perifericos?.length || 0} item(s)`);
      return true;
    } else {
      console.log(`❌ Falha ao obter setup (${res.status}):`, res.data);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return false;
  }
}

async function testarAtualizarSetup() {
  console.log('\n🧪 Testando ATUALIZAR SETUP');
  console.log('━'.repeat(50));

  if (!authToken) {
    console.log('❌ Token não disponível. Fazendo login...');
    await fazerLogin();
  }

  const setupAtualizado = {
    cpu: {
      marca: 'Intel',
      modelo: 'Core i7-12700K',
      nucleos: 12,
      threads: 20,
      frequencia: '3.6 GHz',
    },
    placaMae: {
      marca: 'ASUS',
      modelo: 'ROG STRIX Z690-E',
      chipset: 'Intel Z690',
    },
    memoriaRam: {
      marca: 'Corsair',
      modelo: 'Vengeance RGB Pro',
      tamanho: '32GB',
      tipo: 'DDR4',
      frequencia: '3200MHz',
    },
    video: {
      marca: 'NVIDIA',
      modelo: 'RTX 3080',
      vram: '10GB',
    },
    armazenamento: [
      {
        tipo: 'SSD NVMe',
        marca: 'Samsung',
        modelo: '980 Pro',
        capacidade: '1TB',
      },
      {
        tipo: 'HDD',
        marca: 'Seagate',
        modelo: 'Barracuda',
        capacidade: '4TB',
      },
    ],
    perifericos: [
      {
        tipo: 'Mouse',
        marca: 'Logitech',
        modelo: 'G Pro X Superlight',
      },
      {
        tipo: 'Teclado',
        marca: 'Keychron',
        modelo: 'K2',
      },
    ],
  };

  try {
    const res = await request('PUT', '/api/setup', setupAtualizado);

    if (res.status === 200) {
      console.log('✅ Setup atualizado com sucesso');
      console.log(`   CPU: ${res.data.cpu?.modelo}`);
      console.log(`   Placa-mãe: ${res.data.placaMae?.modelo}`);
      console.log(`   RAM: ${res.data.memoriaRam?.tamanho}`);
      console.log(`   Vídeo: ${res.data.video?.modelo}`);
      console.log(`   Armazenamento: ${res.data.armazenamento?.length || 0} dispositivo(s)`);
      console.log(`   Periféricos: ${res.data.perifericos?.length || 0} item(s)`);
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

async function testarAtualizarComponenteEspecifico() {
  console.log('\n🧪 Testando ATUALIZAR apenas a CPU');
  console.log('━'.repeat(50));

  if (!authToken) {
    console.log('❌ Token não disponível. Fazendo login...');
    await fazerLogin();
  }

  try {
    const res = await request('PUT', '/api/setup', {
      cpu: {
        marca: 'AMD',
        modelo: 'Ryzen 9 5950X',
        nucleos: 16,
        threads: 32,
        frequencia: '3.4 GHz',
      },
    });

    if (res.status === 200) {
      console.log('✅ CPU atualizada com sucesso');
      console.log(`   Nova CPU: ${res.data.cpu?.modelo}`);
      return true;
    } else {
      console.log(`❌ Falha ao atualizar CPU (${res.status}):`, res.data);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    return false;
  }
}

async function testarAtualizarSemAutenticacao() {
  console.log('\n🧪 Testando ATUALIZAR sem autenticação');
  console.log('━'.repeat(50));

  const tokenOriginal = authToken;
  authToken = null;

  try {
    const res = await request('PUT', '/api/setup', { tema: 'dark' });

    if (res.status === 401) {
      console.log('✅ Retornou 401 como esperado');
      console.log(`   Mensagem: ${res.data.message}`);
      authToken = tokenOriginal;
      return true;
    } else {
      console.log(`❌ Status inesperado (${res.status}):`, res.data);
      authToken = tokenOriginal;
      return false;
    }
  } catch (error) {
    console.log('❌ Erro:', error.message);
    authToken = tokenOriginal;
    return false;
  }
}

async function executarTodosOsTestes() {
  console.log('\n╔════════════════════════════════════════════════╗');
  console.log('║  TESTES DE SETUP - SUITE COMPLETA             ║');
  console.log('╚════════════════════════════════════════════════╝');

  const resultados = {
    total: 0,
    sucesso: 0,
    falha: 0,
  };

  // Login primeiro
  console.log('\n🔐 Fazendo login...');
  if (!(await fazerLogin())) {
    console.log('❌ Falha no login. Abortando testes.');
    return;
  }
  console.log('✅ Login realizado com sucesso');

  // Teste 1: Obter Setup
  resultados.total++;
  if (await testarObterSetup()) resultados.sucesso++;
  else resultados.falha++;

  // Teste 2: Atualizar Setup Completo
  resultados.total++;
  if (await testarAtualizarSetup()) resultados.sucesso++;
  else resultados.falha++;

  // Teste 3: Obter novamente para verificar
  resultados.total++;
  if (await testarObterSetup()) resultados.sucesso++;
  else resultados.falha++;

  // Teste 4: Atualizar apenas a CPU
  resultados.total++;
  if (await testarAtualizarComponenteEspecifico()) resultados.sucesso++;
  else resultados.falha++;

  // Teste 5: Atualizar sem autenticação
  resultados.total++;
  if (await testarAtualizarSemAutenticacao()) resultados.sucesso++;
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

module.exports = {
  testarObterSetup,
  testarAtualizarSetup,
  testarAtualizarComponenteEspecifico,
  testarAtualizarSemAutenticacao,
  executarTodosOsTestes,
};

if (require.main === module) {
  executarTodosOsTestes();
}
