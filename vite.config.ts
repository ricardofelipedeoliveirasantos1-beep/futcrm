import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Carrega todas as variáveis de ambiente (incluindo .env.local sem prefixo VITE_)
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
      {
        name: 'dev-backend-test-mode',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if (req.url === '/__dev/activate-test-mode' && req.method === 'POST') {
              // 1. Validar origin/host para garantir que a requisição é local
              const host = req.headers.host || '';
              const isLocal =
                host.startsWith('localhost:') ||
                host.startsWith('127.0.0.1:') ||
                host.startsWith('[::1]:') ||
                host === 'localhost' ||
                host === '127.0.0.1' ||
                host === '::1';

              if (!isLocal) {
                res.statusCode = 403;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ success: false, error: 'Acesso negado: apenas ambiente local.' }));
                return;
              }

              // 2. Validar se a service role está configurada
              const supabaseUrl = env.VITE_SUPABASE_URL;
              const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;

              if (!serviceRoleKey || serviceRoleKey === 'YOUR_SERVICE_ROLE_KEY') {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({
                  success: false,
                  error: 'Configuração ausente: defina a chave SUPABASE_SERVICE_ROLE_KEY no arquivo .env.local do projeto.'
                }));
                return;
              }

              let body = '';
              req.on('data', chunk => {
                body += chunk;
              });

              req.on('end', async () => {
                try {
                  const { organizationId, plan } = JSON.parse(body);

                  if (!organizationId || (plan !== 'basico' && plan !== 'premium')) {
                    res.statusCode = 400;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({ success: false, error: 'Parâmetros inválidos no corpo da requisição.' }));
                    return;
                  }

                  // 3. Capturar o token Bearer
                  const authHeader = req.headers.authorization || '';
                  const token = authHeader.replace(/^Bearer\s+/i, '').trim();

                  if (!token) {
                    res.statusCode = 401;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({ success: false, error: 'Não autorizado: Token ausente.' }));
                    return;
                  }

                  // 4. Validar token com o Supabase Auth para obter o userId
                  const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
                    headers: {
                      'Authorization': `Bearer ${token}`,
                      'apikey': env.VITE_SUPABASE_ANON_KEY || ''
                    }
                  });

                  if (!authResponse.ok) {
                    res.statusCode = 401;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({ success: false, error: 'Token inválido ou sessão expirada no Supabase.' }));
                    return;
                  }

                  const userData = (await authResponse.json()) as any;
                  const userId = userData.id;

                  // 5. Validar se o usuário autenticado pertence à organização e tem papel admin/proprietario
                  const memberResponse = await fetch(
                    `${supabaseUrl}/rest/v1/organization_members?organization_id=eq.${organizationId}&user_id=eq.${userId}`,
                    {
                      headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey
                      }
                    }
                  );

                  if (!memberResponse.ok) {
                    res.statusCode = 403;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({ success: false, error: 'Erro ao verificar membros da organização.' }));
                    return;
                  }

                  const members = (await memberResponse.json()) as any;
                  if (members.length === 0) {
                    res.statusCode = 403;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({ success: false, error: 'Você não é membro desta organização.' }));
                    return;
                  }

                  const member = members[0];
                  if (member.role !== 'proprietario' && member.role !== 'administrador') {
                    res.statusCode = 403;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({ success: false, error: 'Apenas proprietários ou administradores podem ativar o Modo Teste.' }));
                    return;
                  }

                  // 6. Atualizar a organização no Supabase usando service_role (bypass RLS)
                  const trialEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

                  const orgUpdateResponse = await fetch(
                    `${supabaseUrl}/rest/v1/organizations?id=eq.${organizationId}`,
                    {
                      method: 'PATCH',
                      headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                      },
                      body: JSON.stringify({
                        subscription_status: 'trial',
                        trial_ends_at: trialEndsAt,
                        plan_type: plan
                      })
                    }
                  );

                  if (!orgUpdateResponse.ok) {
                    const orgErrText = await orgUpdateResponse.text();
                    throw new Error(`Erro ao atualizar organização no Supabase: ${orgErrText}`);
                  }

                  const orgs = (await orgUpdateResponse.json()) as any;
                  const updatedOrg = orgs[0];

                  // 7. Atualizar ou criar a assinatura no Supabase usando service_role
                  const subPatchResponse = await fetch(
                    `${supabaseUrl}/rest/v1/subscriptions?organization_id=eq.${organizationId}`,
                    {
                      method: 'PATCH',
                      headers: {
                        'Authorization': `Bearer ${serviceRoleKey}`,
                        'apikey': serviceRoleKey,
                        'Content-Type': 'application/json',
                        'Prefer': 'return=representation'
                      },
                      body: JSON.stringify({
                        status: 'trial',
                        current_period_end: trialEndsAt,
                        plan_type: plan
                      })
                    }
                  );

                  if (subPatchResponse.ok) {
                    const subs = await subPatchResponse.json() as any[];
                    if (!subs || subs.length === 0) {
                      // Se não havia registro em subscriptions, faz o POST
                      await fetch(
                        `${supabaseUrl}/rest/v1/subscriptions`,
                        {
                          method: 'POST',
                          headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'apikey': serviceRoleKey,
                            'Content-Type': 'application/json',
                            'Prefer': 'return=representation'
                          },
                          body: JSON.stringify({
                            organization_id: organizationId,
                            status: 'trial',
                            current_period_end: trialEndsAt,
                            plan_type: plan
                          })
                        }
                      );
                    }
                  }

                  // 8. Responder com a organização atualizada
                  res.statusCode = 200;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ success: true, organization: updatedOrg }));

                } catch (e: any) {
                  console.error('[DEV SERVER ERROR]', e);
                  res.statusCode = 500;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ success: false, error: e?.message || 'Internal Server Error' }));
                }
              });
            } else {
              next();
            }
          });
        }
      }
    ],
    server: {
      host: '0.0.0.0',
      port: 5173
    }
  }
})
