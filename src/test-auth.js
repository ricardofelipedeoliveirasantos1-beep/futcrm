import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 1 & 2. Parse .env manually
const envContent = fs.readFileSync(path.join(__dirname, '../.env'), 'utf-8');
let url = '';
let key = '';

envContent.split('\n').forEach(line => {
  if (line.startsWith('VITE_SUPABASE_URL=')) url = line.substring('VITE_SUPABASE_URL='.length).trim();
  if (line.startsWith('VITE_SUPABASE_ANON_KEY=')) key = line.substring('VITE_SUPABASE_ANON_KEY='.length).trim();
});

if (!url || !key) {
  console.error("ERRO: VITE_SUPABASE_URL ou VITE_SUPABASE_ANON_KEY não encontradas.");
  process.exit(1);
}

const supabase = createClient(url, key);

async function runTests() {
  console.log("3. Testando conexão...");
  const { error: pingError } = await supabase.from('profiles').select('id').limit(1);
  if (pingError) {
    console.error("FALHA NA CONEXÃO:", pingError.message);
    process.exit(1);
  }
  console.log("Conexão OK.");

  const email1 = `test1_${Date.now()}@example.com`;
  const pass = 'senhaSegura123';
  const email2 = `test2_${Date.now()}@example.com`;

  console.log(`4. Testando cadastro para ${email1}...`);
  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email: email1,
    password: pass,
    options: { data: { full_name: 'Usuário Teste 1' } }
  });

  if (signUpError) {
    console.error("FALHA NO CADASTRO:", signUpError.message);
    process.exit(1);
  }
  const user1 = signUpData.user;
  console.log("Cadastro OK.");

  console.log("5. Verificando Profile automático...");
  const { data: profile, error: profileError } = await supabase.from('profiles').select('*').eq('id', user1.id).single();
  if (profileError || !profile) {
    console.error("FALHA PROFILE:", profileError?.message || "Profile não encontrado.");
    process.exit(1);
  }
  if (profile.full_name !== 'Usuário Teste 1') {
    console.error("FALHA PROFILE: Nome incorreto.", profile.full_name);
    process.exit(1);
  }
  console.log("Profile OK.");

  console.log("6. Testando Login...");
  const { data: _signInData, error: signInError } = await supabase.auth.signInWithPassword({
    email: email1,
    password: pass,
  });
  if (signInError) {
    console.error("FALHA LOGIN:", signInError.message);
    process.exit(1);
  }
  console.log("Login OK.");

  console.log("7. Testando Sessão...");
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !sessionData.session) {
    console.error("FALHA SESSÃO:", sessionError?.message || "Sessão nula.");
    process.exit(1);
  }
  console.log("Sessão OK.");

  console.log("8. Verificando Usuário sem Organização...");
  const { data: orgs, error: orgsError } = await supabase.from('organization_members').select('*');
  if (orgsError) {
    console.error("FALHA BUSCA ORGS:", orgsError.message);
    process.exit(1);
  }
  if (orgs.length !== 0) {
    console.error("FALHA ORGS INICIAIS: Usuário já possui organização.");
    process.exit(1);
  }
  console.log("Zero organizações OK.");

  console.log("9. Testando RPC create_organization...");
  const orgName = "Racha do Teste 1";
  const { data: createData, error: createError } = await supabase.rpc('create_organization', { org_name: orgName });
  if (createError) {
    console.error("FALHA RPC:", createError.message);
    process.exit(1);
  }
  const newOrgId = createData;
  console.log("RPC OK.");

  console.log("10. Confirmando organization_members...");
  const { data: newOrgs, error: newOrgsError } = await supabase.from('organization_members').select('*');
  if (newOrgsError || newOrgs.length !== 1 || newOrgs[0].role !== 'proprietario' || newOrgs[0].organization_id !== newOrgId) {
    console.error("FALHA MEMBERSHIP:", newOrgsError?.message || newOrgs);
    process.exit(1);
  }
  console.log("Membership OK.");

  console.log("11. Confirmando settings...");
  const { data: settings, error: settingsError } = await supabase.from('settings').select('*').eq('organization_id', newOrgId);
  if (settingsError || settings.length !== 1) {
    console.error("FALHA SETTINGS:", settingsError?.message || settings);
    process.exit(1);
  }
  console.log("Settings OK.");

  console.log("14. Testando Logout...");
  await supabase.auth.signOut();
  console.log("Logout OK.");

  console.log("15. Testando Isolamento RLS...");
  console.log(`Cadastrando usuário 2: ${email2}`);
  await supabase.auth.signUp({
    email: email2,
    password: pass,
    options: { data: { full_name: 'Usuário Teste 2' } }
  });

  const { error: signIn2Error } = await supabase.auth.signInWithPassword({
    email: email2,
    password: pass,
  });
  if (signIn2Error) {
    console.error("FALHA LOGIN 2:", signIn2Error.message);
    process.exit(1);
  }

  // Com usuário 2, tentar ler a org 1
  const { data: leakOrg, error: leakOrgError } = await supabase.from('organizations').select('*').eq('id', newOrgId);
  if (leakOrgError) {
    console.error("FALHA RLS ORG:", leakOrgError.message);
    process.exit(1);
  }
  if (leakOrg.length > 0) {
    console.error("VULNERABILIDADE RLS: Usuário 2 leu a org do usuário 1.");
    process.exit(1);
  }

  const { data: leakMem } = await supabase.from('organization_members').select('*').eq('organization_id', newOrgId);
  if (leakMem && leakMem.length > 0) {
    console.error("VULNERABILIDADE RLS: Usuário 2 leu membros do usuário 1.");
    process.exit(1);
  }

  const { data: leakSet } = await supabase.from('settings').select('*').eq('organization_id', newOrgId);
  if (leakSet && leakSet.length > 0) {
    console.error("VULNERABILIDADE RLS: Usuário 2 leu settings do usuário 1.");
    process.exit(1);
  }
  console.log("RLS Isolamento OK.");

  console.log("SUCESSO TOTAL.");
}

runTests().catch(console.error);
