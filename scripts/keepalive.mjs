// Mantém o Supabase do FargusThreads acordado (usado pelo robô do GitHub todo dia).
// O plano grátis pausa o projeto quando ele passa uns dias sem uso, e só uma
// consulta leve a cada 3 dias não bastou. Agora o robô roda todo dia e passa
// por várias partes do Supabase: banco (tabela e função), login e arquivos.
// Também dá para rodar na mão: node scripts/keepalive.mjs
import { SUPABASE_URL, SUPABASE_KEY } from '../src/config.js';

if (SUPABASE_URL.includes('SEU-PROJETO') || SUPABASE_KEY.startsWith('COLE-AQUI')) {
  console.log('src/config.js ainda não foi configurado. Nada a fazer.');
  process.exit(0);
}

const base = SUPABASE_URL.replace(/\/$/, '');
const headers = { apikey: SUPABASE_KEY, 'content-type': 'application/json' };

const consultas = [
  // Lê uma linha de uma tabela de verdade (sem login volta vazio, mas o banco trabalha)
  ['tabela players', () => fetch(`${base}/rest/v1/players?select=id&limit=1`, { headers })],
  // A função que o robô já usava
  ['função ping', () => fetch(`${base}/rest/v1/rpc/ping`, { method: 'POST', headers, body: '{}' })],
  // Serviço de login
  ['login', () => fetch(`${base}/auth/v1/settings`, { headers })],
  // Serviço de arquivos
  ['arquivos', () => fetch(`${base}/storage/v1/bucket/midia`, { headers })],
];

let falhas = 0;
for (const [nome, chamar] of consultas) {
  try {
    const res = await chamar();
    // 4xx de permissão também mostra que o serviço está de pé e foi usado
    const ok = res.status < 500;
    if (!ok) falhas++;
    console.log(`${ok ? 'ok  ' : 'ERRO'} ${nome}: ${res.status}`);
  } catch (err) {
    falhas++;
    console.log(`ERRO ${nome}: ${err.message}`);
  }
}

console.log(`Rodou em ${new Date().toISOString()}`);
if (falhas > 0) process.exit(1);
