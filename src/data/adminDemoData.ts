import type {
  OrganizationAdmin, UserAdmin, TransactionAdmin, OrgHistoryEvent,
  AdminAlert, AuditLogEntry, SupportTicket, PlatformNotification,
  SystemHealthItem, AdminGoal, AdminCancelation, AdminTrial, DashboardMetrics
} from '../types/admin';

export const DEMO_ORGANIZATIONS: OrganizationAdmin[] = [
  { organization_id: '1', name: 'Arena FC', plan_type: 'premium', subscription_status: 'active', created_at: '2026-02-15T10:00:00Z', trial_ends_at: '2026-02-22T10:00:00Z', subscription_ends_at: '2026-09-15T10:00:00Z', member_count: 24, player_count: 28, match_count: 45, last_activity: '2026-08-18T08:30:00Z', owner_id: 'u1', owner_name: 'Carlos Silva', owner_email: 'carlos@arenafc.com.br' },
  { organization_id: '2', name: 'Amigos da Bola', plan_type: 'basico', subscription_status: 'active', created_at: '2026-03-10T14:30:00Z', trial_ends_at: '2026-03-17T14:30:00Z', subscription_ends_at: '2026-09-10T14:30:00Z', member_count: 18, player_count: 22, match_count: 32, last_activity: '2026-08-17T19:00:00Z', owner_id: 'u2', owner_name: 'Daniel Santos', owner_email: 'daniel@amigosdabola.com' },
  { organization_id: '3', name: 'Resenha FC', plan_type: 'premium', subscription_status: 'active', created_at: '2026-04-01T18:00:00Z', trial_ends_at: '2026-04-08T18:00:00Z', subscription_ends_at: '2026-10-01T18:00:00Z', member_count: 32, player_count: 36, match_count: 58, last_activity: '2026-08-18T07:15:00Z', owner_id: 'u3', owner_name: 'Felipe Costa', owner_email: 'felipe@resenhafc.com' },
  { organization_id: '4', name: 'Sexta Futebol Clube', plan_type: 'premium', subscription_status: 'trial', created_at: new Date(Date.now() - 3 * 86400000).toISOString(), trial_ends_at: new Date(Date.now() + 4 * 86400000).toISOString(), subscription_ends_at: null, member_count: 15, player_count: 18, match_count: 8, last_activity: '2026-08-16T20:00:00Z', owner_id: 'u4', owner_name: 'Thiago Oliveira', owner_email: 'thiago@sextafc.com.br' },
  { organization_id: '5', name: 'Uni├úo Fut7', plan_type: 'basico', subscription_status: 'past_due', created_at: '2026-05-12T19:00:00Z', trial_ends_at: '2026-05-19T19:00:00Z', subscription_ends_at: '2026-06-19T19:00:00Z', member_count: 21, player_count: 25, match_count: 38, last_activity: '2026-08-10T18:00:00Z', owner_id: 'u5', owner_name: 'Mateus Souza', owner_email: 'mateus@uniaofut7.com' },
  { organization_id: '6', name: 'Galera do Racha', plan_type: 'premium', subscription_status: 'canceled', created_at: '2026-05-01T21:15:00Z', trial_ends_at: '2026-05-08T21:15:00Z', subscription_ends_at: '2026-07-01T21:15:00Z', member_count: 22, player_count: 26, match_count: 42, last_activity: '2026-07-01T21:15:00Z', owner_id: 'u6', owner_name: 'Lucas Pereira', owner_email: 'lucas@galeradoracha.com' },
  { organization_id: '7', name: 'Vila Real', plan_type: 'premium', subscription_status: 'expired', created_at: '2026-06-15T11:00:00Z', trial_ends_at: '2026-06-22T11:00:00Z', subscription_ends_at: null, member_count: 12, player_count: 14, match_count: 15, last_activity: '2026-07-20T19:00:00Z', owner_id: 'u7', owner_name: 'Rodrigo Lima', owner_email: 'rodrigo@vilarealfc.com' },
  { organization_id: '8', name: 'Futebol & Cerveja', plan_type: 'premium', subscription_status: 'active', created_at: '2026-02-20T20:00:00Z', trial_ends_at: '2026-02-27T20:00:00Z', subscription_ends_at: '2026-08-20T20:00:00Z', member_count: 29, player_count: 34, match_count: 62, last_activity: '2026-08-18T06:45:00Z', owner_id: 'u8', owner_name: 'Alexandre Martins', owner_email: 'alexandre@futebolcerveja.com' },
  { organization_id: '9', name: 'Os Canelas', plan_type: 'basico', subscription_status: 'active', created_at: '2026-04-10T19:30:00Z', trial_ends_at: '2026-04-17T19:30:00Z', subscription_ends_at: '2026-09-10T19:30:00Z', member_count: 17, player_count: 20, match_count: 28, last_activity: '2026-08-17T21:00:00Z', owner_id: 'u9', owner_name: 'Bruno Ramos', owner_email: 'bruno@oscanelas.com' },
  { organization_id: '10', name: 'Baba de Domingo', plan_type: 'premium', subscription_status: 'trial', created_at: new Date(Date.now() - 1 * 86400000).toISOString(), trial_ends_at: new Date(Date.now() + 6 * 86400000).toISOString(), subscription_ends_at: null, member_count: 26, player_count: 30, match_count: 5, last_activity: '2026-08-17T17:00:00Z', owner_id: 'u10', owner_name: 'Eduardo Ribeiro', owner_email: 'eduardo@babadeomingo.com' },
  { organization_id: '11', name: 'Pelada da Diretoria', plan_type: 'premium', subscription_status: 'active', created_at: '2026-06-01T15:00:00Z', trial_ends_at: '2026-06-08T15:00:00Z', subscription_ends_at: '2026-09-01T15:00:00Z', member_count: 23, player_count: 27, match_count: 35, last_activity: '2026-08-18T09:00:00Z', owner_id: 'u11', owner_name: 'Gustavo Barbosa', owner_email: 'gustavo@diretoriafc.com' },
  { organization_id: '12', name: 'Tabelinha FC', plan_type: 'basico', subscription_status: 'past_due', created_at: '2026-07-01T16:00:00Z', trial_ends_at: '2026-07-08T16:00:00Z', subscription_ends_at: '2026-08-08T16:00:00Z', member_count: 14, player_count: 16, match_count: 12, last_activity: '2026-08-05T20:00:00Z', owner_id: 'u12', owner_name: 'Leonardo Ferreira', owner_email: 'leonardo@tabelinhafc.com' },
  { organization_id: '13', name: 'Fut de Quinta', plan_type: 'premium', subscription_status: 'canceled', created_at: '2026-05-15T20:30:00Z', trial_ends_at: '2026-05-22T20:30:00Z', subscription_ends_at: '2026-08-15T20:30:00Z', member_count: 20, player_count: 23, match_count: 40, last_activity: '2026-08-14T20:30:00Z', owner_id: 'u13', owner_name: 'Marcelo Dias', owner_email: 'marcelo@futdequinta.com' },
  { organization_id: '14', name: 'Baba dos Amigos', plan_type: 'premium', subscription_status: 'active', created_at: '2026-03-20T21:00:00Z', trial_ends_at: '2026-03-27T21:00:00Z', subscription_ends_at: '2026-09-20T21:00:00Z', member_count: 28, player_count: 32, match_count: 55, last_activity: '2026-08-18T08:00:00Z', owner_id: 'u14', owner_name: 'Ot├ívio Melo', owner_email: 'otavio@babadosamigos.com' },
  { organization_id: '15', name: 'Samba e Gol', plan_type: 'basico', subscription_status: 'active', created_at: '2026-05-20T19:00:00Z', trial_ends_at: '2026-05-27T19:00:00Z', subscription_ends_at: '2026-09-20T19:00:00Z', member_count: 19, player_count: 22, match_count: 30, last_activity: '2026-08-17T18:30:00Z', owner_id: 'u15', owner_name: 'Rafael Cardoso', owner_email: 'rafael@sambagol.com' },
  { organization_id: '16', name: 'Show de Bola', plan_type: 'premium', subscription_status: 'trial', created_at: new Date(Date.now() - 5 * 86400000).toISOString(), trial_ends_at: new Date(Date.now() + 2 * 86400000).toISOString(), subscription_ends_at: null, member_count: 22, player_count: 26, match_count: 10, last_activity: '2026-08-16T19:00:00Z', owner_id: 'u16', owner_name: 'Sandro Moreira', owner_email: 'sandro@showdebola.com.br' },
  { organization_id: '17', name: 'Futebol Moleque', plan_type: 'premium', subscription_status: 'expired', created_at: '2026-07-28T18:00:00Z', trial_ends_at: '2026-08-04T18:00:00Z', subscription_ends_at: null, member_count: 11, player_count: 13, match_count: 6, last_activity: '2026-08-03T18:00:00Z', owner_id: 'u17', owner_name: 'Vitor Gomes', owner_email: 'vitor@futmoleque.com' },
  { organization_id: '18', name: 'P├® de Rato FC', plan_type: 'basico', subscription_status: 'active', created_at: '2026-07-10T20:00:00Z', trial_ends_at: '2026-07-17T20:00:00Z', subscription_ends_at: '2026-08-10T20:00:00Z', member_count: 16, player_count: 19, match_count: 18, last_activity: '2026-08-17T20:00:00Z', owner_id: 'u18', owner_name: 'William Alves', owner_email: 'william@pederatofc.com' },
  { organization_id: '19', name: 'Resenha e Pelada', plan_type: 'premium', subscription_status: 'active', created_at: '2026-04-15T18:00:00Z', trial_ends_at: '2026-04-22T18:00:00Z', subscription_ends_at: '2026-10-15T18:00:00Z', member_count: 31, player_count: 35, match_count: 52, last_activity: '2026-08-18T07:30:00Z', owner_id: 'u19', owner_name: 'Yago Ribeiro', owner_email: 'yago@resenhaepelada.com' },
  { organization_id: '20', name: 'Estrela do Racha', plan_type: 'premium', subscription_status: 'trial', created_at: new Date(Date.now() - 6 * 86400000).toISOString(), trial_ends_at: new Date(Date.now() + 1 * 86400000).toISOString(), subscription_ends_at: null, member_count: 27, player_count: 31, match_count: 12, last_activity: '2026-08-17T21:00:00Z', owner_id: 'u20', owner_name: 'Zane Pinheiro', owner_email: 'zane@estreladoracha.com' }
];

export const DEMO_USERS: UserAdmin[] = DEMO_ORGANIZATIONS.map((org, index) => ({
  user_id: org.owner_id || `u${index}`,
  name: org.owner_name,
  email: org.owner_email,
  created_at: org.created_at,
  last_activity: org.last_activity,
  status: org.subscription_status === 'canceled' || org.subscription_status === 'expired' ? 'inactive' as const : 'active' as const,
  total_organizations: 1,
  organizations: [{
    organization_id: org.organization_id,
    organization_name: org.name,
    role: 'proprietario',
    joined_at: org.created_at
  }]
}));

export const DEMO_TRANSACTIONS: TransactionAdmin[] = [
  { id: 't1', organization_id: '1', organization_name: 'Arena FC', owner_name: 'Carlos Silva', plan_type: 'premium', amount: 29.90, status: 'paid', payment_method: 'credit_card', reference_id: 'pay_stripe_102930219', created_at: '2026-08-15T12:00:00Z' },
  { id: 't2', organization_id: '2', organization_name: 'Amigos da Bola', owner_name: 'Daniel Santos', plan_type: 'basico', amount: 19.90, status: 'paid', payment_method: 'pix', reference_id: 'pay_pix_90382910398', created_at: '2026-08-10T14:30:00Z' },
  { id: 't3', organization_id: '3', organization_name: 'Resenha FC', owner_name: 'Felipe Costa', plan_type: 'premium', amount: 29.90, status: 'paid', payment_method: 'credit_card', reference_id: 'pay_stripe_90284918234', created_at: '2026-08-01T18:00:00Z' },
  { id: 't4', organization_id: '5', organization_name: 'Uni├úo Fut7', owner_name: 'Mateus Souza', plan_type: 'basico', amount: 19.90, status: 'pending', payment_method: 'pix', reference_id: 'pay_pix_98374928103', created_at: '2026-08-12T19:00:00Z' },
  { id: 't5', organization_id: '6', organization_name: 'Galera do Racha', owner_name: 'Lucas Pereira', plan_type: 'premium', amount: 29.90, status: 'failed', payment_method: 'credit_card', reference_id: 'pay_stripe_84739281729', created_at: '2026-08-01T21:15:00Z' },
  { id: 't6', organization_id: '8', organization_name: 'Futebol & Cerveja', owner_name: 'Alexandre Martins', plan_type: 'premium', amount: 29.90, status: 'paid', payment_method: 'pix', reference_id: 'pay_pix_83920193849', created_at: '2026-07-20T20:00:00Z' },
  { id: 't7', organization_id: '9', organization_name: 'Os Canelas', owner_name: 'Bruno Ramos', plan_type: 'basico', amount: 19.90, status: 'paid', payment_method: 'pix', reference_id: 'pay_pix_82930491834', created_at: '2026-08-10T19:30:00Z' },
  { id: 't8', organization_id: '11', organization_name: 'Pelada da Diretoria', owner_name: 'Gustavo Barbosa', plan_type: 'premium', amount: 29.90, status: 'paid', payment_method: 'credit_card', reference_id: 'pay_stripe_72948193842', created_at: '2026-08-01T15:00:00Z' },
  { id: 't9', organization_id: '12', organization_name: 'Tabelinha FC', owner_name: 'Leonardo Ferreira', plan_type: 'basico', amount: 19.90, status: 'pending', payment_method: 'debit_card', reference_id: 'pay_deb_73849201928', created_at: '2026-08-08T16:00:00Z' },
  { id: 't10', organization_id: '14', organization_name: 'Baba dos Amigos', owner_name: 'Ot├ívio Melo', plan_type: 'premium', amount: 29.90, status: 'paid', payment_method: 'credit_card', reference_id: 'pay_stripe_29402948103', created_at: '2026-08-20T21:00:00Z' },
  { id: 't11', organization_id: '15', organization_name: 'Samba e Gol', owner_name: 'Rafael Cardoso', plan_type: 'basico', amount: 19.90, status: 'paid', payment_method: 'pix', reference_id: 'pay_pix_20394819283', created_at: '2026-08-20T19:00:00Z' },
  { id: 't12', organization_id: '18', organization_name: 'P├® de Rato FC', owner_name: 'William Alves', plan_type: 'basico', amount: 19.90, status: 'paid', payment_method: 'debit_card', reference_id: 'pay_deb_19283948103', created_at: '2026-08-10T20:00:00Z' },
  { id: 't13', organization_id: '19', organization_name: 'Resenha e Pelada', owner_name: 'Yago Ribeiro', plan_type: 'premium', amount: 29.90, status: 'paid', payment_method: 'credit_card', reference_id: 'pay_stripe_19283948104', created_at: '2026-08-15T18:00:00Z' },
  { id: 't14', organization_id: '1', organization_name: 'Arena FC', owner_name: 'Carlos Silva', plan_type: 'premium', amount: 29.90, status: 'paid', payment_method: 'credit_card', reference_id: 'pay_stripe_102930218', created_at: '2026-07-15T12:00:00Z' },
  { id: 't15', organization_id: '3', organization_name: 'Resenha FC', owner_name: 'Felipe Costa', plan_type: 'premium', amount: 29.90, status: 'paid', payment_method: 'credit_card', reference_id: 'pay_stripe_90284918233', created_at: '2026-07-01T18:00:00Z' }
];

export const DEMO_METRICS: DashboardMetrics = {
  total_users: 28,
  total_organizations: 20,
  orgs_trial: 4,
  orgs_active: 10,
  orgs_past_due: 2,
  orgs_canceled: 2,
  orgs_basico: 6,
  orgs_premium: 14,
  trials_active: 4,
  trials_expired: 2,
  mrr: 358.80,
  total_revenue: 1250.00
};

export const DEMO_HISTORY_EVENTS: OrgHistoryEvent[] = [
  { id: 'h1', organization_id: '1', event_type: 'org_created', title: 'Organiza├º├úo criada', description: 'Arena FC foi registrada na plataforma.', created_at: '2026-02-15T10:00:00Z' },
  { id: 'h2', organization_id: '1', event_type: 'trial_started', title: 'Trial iniciado', description: 'Per├¡odo de teste de 7 dias iniciado.', created_at: '2026-02-15T10:00:00Z' },
  { id: 'h3', organization_id: '1', event_type: 'plan_activated', title: 'Plano Premium contratado', description: 'Assinatura Premium ativada via cart├úo de cr├®dito.', created_at: '2026-02-22T14:30:00Z' },
  { id: 'h4', organization_id: '1', event_type: 'payment_approved', title: 'Pagamento aprovado', description: 'Pagamento de R$ 29,90 processado com sucesso.', admin_name: 'Sistema', created_at: '2026-02-22T14:30:00Z' },
  { id: 'h5', organization_id: '1', event_type: 'payment_approved', title: 'Pagamento aprovado', description: 'Pagamento de R$ 29,90 processado com sucesso.', admin_name: 'Sistema', created_at: '2026-03-22T14:30:00Z' },
  { id: 'h6', organization_id: '1', event_type: 'payment_approved', title: 'Pagamento aprovado', description: 'Pagamento de R$ 29,90 processado com sucesso.', admin_name: 'Sistema', created_at: '2026-04-22T14:30:00Z' },
  { id: 'h7', organization_id: '1', event_type: 'payment_approved', title: 'Pagamento aprovado', description: 'Pagamento de R$ 29,90 processado com sucesso.', admin_name: 'Sistema', created_at: '2026-05-22T14:30:00Z' },
  { id: 'h8', organization_id: '1', event_type: 'payment_approved', title: 'Pagamento aprovado', description: 'Pagamento de R$ 29,90 processado com sucesso.', admin_name: 'Sistema', created_at: '2026-06-22T14:30:00Z' },
  { id: 'h9', organization_id: '1', event_type: 'payment_approved', title: 'Pagamento aprovado', description: 'Pagamento de R$ 29,90 processado com sucesso.', admin_name: 'Sistema', created_at: '2026-07-22T14:30:00Z' },
  { id: 'h10', organization_id: '1', event_type: 'payment_approved', title: 'Pagamento aprovado', description: 'Pagamento de R$ 29,90 processado com sucesso.', admin_name: 'Sistema', created_at: '2026-08-15T12:00:00Z' },

  { id: 'h11', organization_id: '5', event_type: 'org_created', title: 'Organiza├º├úo criada', description: 'Uni├úo Fut7 foi registrada na plataforma.', created_at: '2026-05-12T19:00:00Z' },
  { id: 'h12', organization_id: '5', event_type: 'trial_started', title: 'Trial iniciado', description: 'Per├¡odo de teste de 7 dias iniciado.', created_at: '2026-05-12T19:00:00Z' },
  { id: 'h13', organization_id: '5', event_type: 'plan_activated', title: 'Plano B├ísico contratado', description: 'Assinatura B├ísica ativada via PIX.', created_at: '2026-05-19T19:00:00Z' },
  { id: 'h14', organization_id: '5', event_type: 'payment_approved', title: 'Pagamento aprovado', description: 'Pagamento de R$ 19,90 processado com sucesso.', admin_name: 'Sistema', created_at: '2026-05-19T19:00:00Z' },
  { id: 'h15', organization_id: '5', event_type: 'payment_approved', title: 'Pagamento aprovado', description: 'Pagamento de R$ 19,90 processado com sucesso.', admin_name: 'Sistema', created_at: '2026-06-19T19:00:00Z' },
  { id: 'h16', organization_id: '5', event_type: 'payment_pending', title: 'Pagamento pendente', description: 'Pagamento de R$ 19,90 aguardando processamento.', created_at: '2026-07-19T19:00:00Z' },
  { id: 'h17', organization_id: '5', event_type: 'past_due', title: 'P. Atrasado', description: 'Pagamento atrasado h├í mais de 30 dias.', created_at: '2026-08-10T18:00:00Z' },

  { id: 'h18', organization_id: '6', event_type: 'org_created', title: 'Organiza├º├úo criada', description: 'Galera do Racha foi registrada na plataforma.', created_at: '2026-05-01T21:15:00Z' },
  { id: 'h19', organization_id: '6', event_type: 'trial_started', title: 'Trial iniciado', description: 'Per├¡odo de teste de 7 dias iniciado.', created_at: '2026-05-01T21:15:00Z' },
  { id: 'h20', organization_id: '6', event_type: 'plan_activated', title: 'Plano Premium contratado', description: 'Assinatura Premium ativada via cart├úo de cr├®dito.', created_at: '2026-05-08T21:15:00Z' },
  { id: 'h21', organization_id: '6', event_type: 'payment_approved', title: 'Pagamento aprovado', description: 'Pagamento de R$ 29,90 processado com sucesso.', admin_name: 'Sistema', created_at: '2026-05-08T21:15:00Z' },
  { id: 'h22', organization_id: '6', event_type: 'payment_failed', title: 'Pagamento recusado', description: 'Cart├úo de cr├®dito recusado pelo gateway.', created_at: '2026-08-01T21:15:00Z' },
  { id: 'h23', organization_id: '6', event_type: 'canceled', title: 'Cancelamento', description: 'Assinatura cancelada por inadimpl├¬ncia.', admin_name: 'Super Admin', created_at: '2026-08-12T18:00:00Z' },

  { id: 'h24', organization_id: '3', event_type: 'org_created', title: 'Organiza├º├úo criada', description: 'Resenha FC foi registrada na plataforma.', created_at: '2026-04-01T18:00:00Z' },
  { id: 'h25', organization_id: '3', event_type: 'trial_started', title: 'Trial iniciado', description: 'Per├¡odo de teste de 7 dias iniciado.', created_at: '2026-04-01T18:00:00Z' },
  { id: 'h26', organization_id: '3', event_type: 'plan_activated', title: 'Plano Premium contratado', description: 'Assinatura Premium ativada via cart├úo de cr├®dito.', created_at: '2026-04-08T18:00:00Z' },
  { id: 'h27', organization_id: '3', event_type: 'upgrade', title: 'Upgrade de plano', description: 'Plano alterado de B├ísico para Premium.', admin_name: 'Super Admin', old_value: 'basico', new_value: 'premium', created_at: '2026-06-15T10:00:00Z' },

  { id: 'h28', organization_id: '4', event_type: 'org_created', title: 'Organiza├º├úo criada', description: 'Sexta Futebol Clube foi registrada na plataforma.', created_at: new Date(Date.now() - 3 * 86400000).toISOString() },
  { id: 'h29', organization_id: '4', event_type: 'trial_started', title: 'Trial iniciado', description: 'Per├¡odo de teste de 7 dias iniciado.', created_at: new Date(Date.now() - 3 * 86400000).toISOString() },

  { id: 'h30', organization_id: '10', event_type: 'org_created', title: 'Organiza├º├úo criada', description: 'Baba de Domingo foi registrada na plataforma.', created_at: new Date(Date.now() - 1 * 86400000).toISOString() },
  { id: 'h31', organization_id: '10', event_type: 'trial_started', title: 'Trial iniciado', description: 'Per├¡odo de teste de 7 dias iniciado.', created_at: new Date(Date.now() - 1 * 86400000).toISOString() },

  { id: 'h32', organization_id: '8', event_type: 'reactivated', title: 'Reativa├º├úo', description: 'Organiza├º├úo reativada ap├│s regulariza├º├úo de pagamento.', admin_name: 'Super Admin', created_at: '2026-06-20T10:00:00Z' },
  { id: 'h33', organization_id: '12', event_type: 'past_due', title: 'P. Atrasado', description: 'Pagamento atrasado h├í mais de 10 dias.', created_at: '2026-08-15T16:00:00Z' },
];

export const DEMO_ALERTS: AdminAlert[] = [
  // Alertas de vencimento de assinatura paga (D-1, D-3, D-5)
  { id: 'a1', title: 'Assinatura vence amanh├ú', description: 'Plano PREMIUM de "Uni├úo Fut7" vence amanh├ú. Nenhuma renova├º├úo registrada.', severity: 'grave', category: 'FINANCEIRO', organization_id: '5', organization_name: 'Uni├úo Fut7', created_at: new Date(Date.now() - 1 * 3600000).toISOString() },
  { id: 'a2', title: 'Vence em 3 dias', description: 'Plano PREMIUM de "Tabelinha FC" vence em 3 dias (22/08/2026).', severity: 'importante', category: 'FINANCEIRO', organization_id: '12', organization_name: 'Tabelinha FC', created_at: new Date(Date.now() - 2 * 3600000).toISOString() },
  { id: 'a3', title: 'Vence em 5 dias', description: 'Plano B├üSICO de "Galera do Racha" vence em 5 dias (24/08/2026).', severity: 'normal', category: 'FINANCEIRO', organization_id: '6', organization_name: 'Galera do Racha', created_at: new Date(Date.now() - 3 * 3600000).toISOString() },
  // Alerta de trial expirando (trial != assinatura paga -> aba separada, mas pode aparecer como alerta de sistema)
  { id: 'a4', title: 'Trial Expirado', description: '"Estrela do Racha" expirou sem convers├úo para plano pago.', severity: 'importante', category: 'TRIAL', organization_id: '20', organization_name: 'Estrela do Racha', created_at: new Date(Date.now() - 5 * 3600000).toISOString() },
  // past_due CORRETO: houve cobran├ºa tentada e falhou (gateway recusou)
  { id: 'a5', title: 'Pagamento Recusado (Gateway)', description: '"Resenha FC" teve cobran├ºa recusada pelo gateway. Status: past_due. Aguarda regulariza├º├úo.', severity: 'grave', category: 'FINANCEIRO', organization_id: '3', organization_name: 'Resenha FC', created_at: new Date(Date.now() - 24 * 3600000).toISOString() },
];


export const DEMO_AUDIT_LOGS: AuditLogEntry[] = [
  { id: 'al1', admin_name: 'Super Admin', action: 'Plano alterado para Premium', organization_id: '3', organization_name: 'Resenha FC', old_value: 'basico', new_value: 'premium', ip_address: '177.82.10.1', created_at: '2026-06-15T10:00:00Z' },
  { id: 'al2', admin_name: 'Super Admin', action: 'Trial estendido por 7 dias', organization_id: '4', organization_name: 'Sexta Futebol Clube', old_value: '2026-08-15', new_value: '2026-08-22', ip_address: '177.82.10.1', created_at: '2026-08-14T09:00:00Z' },
  { id: 'al3', admin_name: 'Super Admin', action: 'Organiza├º├úo suspensa', organization_id: '6', organization_name: 'Galera do Racha', ip_address: '177.82.10.1', created_at: '2026-08-12T18:00:00Z' },
  { id: 'al4', admin_name: 'Super Admin', action: 'Organiza├º├úo reativada', organization_id: '8', organization_name: 'Futebol & Cerveja', ip_address: '177.82.10.1', created_at: '2026-06-20T10:00:00Z' },
  { id: 'al5', admin_name: 'Super Admin', action: 'Assinatura cancelada', organization_id: '6', organization_name: 'Galera do Racha', ip_address: '177.82.10.1', created_at: '2026-08-12T18:00:00Z' },
  { id: 'al6', admin_name: 'Super Admin', action: 'Assinatura cancelada', organization_id: '13', organization_name: 'Fut de Quinta', ip_address: '177.82.10.1', created_at: '2026-08-14T20:30:00Z' },
  { id: 'al7', admin_name: 'Super Admin', action: 'Configura├º├úo de trial atualizada', old_value: '14 dias', new_value: '7 dias', ip_address: '177.82.10.1', created_at: '2026-03-01T10:00:00Z' },
  { id: 'al8', admin_name: 'Super Admin', action: 'Aviso enviado para todos os inquilinos', ip_address: '177.82.10.1', created_at: '2026-08-10T09:00:00Z' },
];

export const DEMO_CANCELATIONS: AdminCancelation[] = [
  { id: 'c1', organization_id: '6', organization_name: 'Galera do Racha', owner_name: 'Lucas Pereira', owner_email: 'lucas@galeradoracha.com', plan_type: 'premium', previous_plan: 'premium', reason: 'preco', feedback: 'O pre├ºo ficou alto para o nosso uso.', canceled_at: '2026-08-12T18:00:00Z', customer_since: '2026-05-01T21:15:00Z', monthly_value: 29.90, can_reactivate: true },
  { id: 'c2', organization_id: '13', organization_name: 'Fut de Quinta', owner_name: 'Marcelo Dias', owner_email: 'marcelo@futdequinta.com', plan_type: 'premium', previous_plan: 'premium', reason: 'nao_utiliza_mais', feedback: 'O grupo parou de se reunir.', canceled_at: '2026-08-14T20:30:00Z', customer_since: '2026-05-15T20:30:00Z', monthly_value: 29.90, can_reactivate: true },
];

export const DEMO_SUPPORT_TICKETS: SupportTicket[] = [
  { id: 'tk1', organization_id: '5', organization_name: 'Uni├úo Fut7', user_name: 'Mateus Souza', user_email: 'mateus@uniaofut7.com', subject: 'Erro ao gerar cobran├ºa', message: 'N├úo consigo gerar a mensalidade dos jogadores. O bot├úo aparece desabilitado.', priority: 'important', status: 'open', created_at: '2026-08-10T10:00:00Z', updated_at: '2026-08-10T10:00:00Z' },
  { id: 'tk2', organization_id: '12', organization_name: 'Tabelinha FC', user_name: 'Leonardo Ferreira', user_email: 'leonardo@tabelinhafc.com', subject: 'Como adicionar jogador?', message: 'Gostaria de saber como cadastrar um jogador novo no sistema.', priority: 'normal', status: 'in_progress', created_at: '2026-08-11T14:00:00Z', updated_at: '2026-08-12T09:00:00Z' },
  { id: 'tk3', organization_id: '6', organization_name: 'Galera do Racha', user_name: 'Lucas Pereira', user_email: 'lucas@galeradoracha.com', subject: 'Assinatura cancelada sem motivo', message: 'Minha assinatura foi cancelada mas paguei em dia.', priority: 'urgent', status: 'waiting_client', created_at: '2026-08-12T09:00:00Z', updated_at: '2026-08-12T15:00:00Z' },
  { id: 'tk4', organization_id: '2', organization_name: 'Amigos da Bola', user_name: 'Daniel Santos', user_email: 'daniel@amigosdabola.com', subject: 'D├║vida sobre plano Premium', message: 'Quais s├úo as diferen├ºas entre o plano B├ísico e o Premium?', priority: 'normal', status: 'resolved', created_at: '2026-08-08T11:00:00Z', updated_at: '2026-08-09T10:00:00Z' },
  { id: 'tk5', organization_id: '9', organization_name: 'Os Canelas', user_name: 'Bruno Ramos', user_email: 'bruno@oscanelas.com', subject: 'Relat├│rio de pagamentos', message: 'Preciso de um relat├│rio de todos os pagamentos do m├¬s.', priority: 'normal', status: 'open', created_at: '2026-08-17T16:00:00Z', updated_at: '2026-08-17T16:00:00Z' },
];

export const DEMO_NOTIFICATIONS: PlatformNotification[] = [
  { id: 'n1', title: 'Manuten├º├úo agendada', message: 'O sistema passar├í por manuten├º├úo neste domingo das 02h ├ás 06h.', type: 'maintenance', target_type: 'all', created_at: '2026-08-15T09:00:00Z', sent_by: 'Super Admin' },
  { id: 'n2', title: 'Nova funcionalidade: Estat├¡sticas avan├ºadas', message: 'Agora voc├¬ pode ver estat├¡sticas detalhadas de cada jogador.', type: 'feature', target_type: 'premium', created_at: '2026-08-10T14:00:00Z', sent_by: 'Super Admin' },
  { id: 'n3', title: 'Lembrete de pagamento', message: 'Sua assinatura ser├í renovada em breve. Verifique seus dados de pagamento.', type: 'billing', target_type: 'all', created_at: '2026-08-12T10:00:00Z', sent_by: 'Sistema' },
];

export const DEMO_SYSTEM_HEALTH: SystemHealthItem[] = [
  { service: 'Supabase', status: 'normal', last_check: '2026-08-18T09:00:00Z', details: 'Todos os servi├ºos operacionais' },
  { service: 'Autentica├º├úo', status: 'normal', last_check: '2026-08-18T09:00:00Z', details: 'Login/logout funcionando' },
  { service: 'Banco de Dados', status: 'normal', last_check: '2026-08-18T09:00:00Z', details: 'Lat├¬ncia: 12ms' },
  { service: 'Pagamentos', status: 'attention', last_check: '2026-08-18T09:00:00Z', details: 'Gateway de pagamento com lentid├úo intermitente' },
  { service: 'Aplica├º├úo', status: 'normal', last_check: '2026-08-18T09:00:00Z', details: 'Uptime: 99.8%' },
];

export const DEMO_GOALS: AdminGoal[] = [
  { id: 'g1', title: 'Novas organiza├º├Áes', target_value: 25, current_value: 20, unit: 'orgs', period: 'Agosto 2026' },
  { id: 'g2', title: 'Assinaturas Premium', target_value: 18, current_value: 14, unit: 'orgs', period: 'Agosto 2026' },
  { id: 'g3', title: 'Receita mensal (MRR)', target_value: 500, current_value: 358.80, unit: 'R$', period: 'Agosto 2026' },
  { id: 'g4', title: 'Convers├úo de trials', target_value: 25, current_value: 18.4, unit: '%', period: 'Agosto 2026' },
];

export const DEMO_TRIALS: AdminTrial[] = [
  { id: 'tr1', organization_id: '4', organization_name: 'Sexta Futebol Clube', owner_name: 'Thiago Oliveira', owner_email: 'thiago@sextafc.com.br', plan_type: 'premium', trial_started: new Date(Date.now() - 3 * 86400000).toISOString(), trial_ends: new Date(Date.now() + 4 * 86400000).toISOString(), days_remaining: 4, status: 'active' },
  { id: 'tr2', organization_id: '10', organization_name: 'Baba de Domingo', owner_name: 'Eduardo Ribeiro', owner_email: 'eduardo@babadeomingo.com', plan_type: 'premium', trial_started: new Date(Date.now() - 1 * 86400000).toISOString(), trial_ends: new Date(Date.now() + 6 * 86400000).toISOString(), days_remaining: 6, status: 'active' },
  { id: 'tr3', organization_id: '16', organization_name: 'Show de Bola', owner_name: 'Sandro Moreira', owner_email: 'sandro@showdebola.com.br', plan_type: 'premium', trial_started: new Date(Date.now() - 5 * 86400000).toISOString(), trial_ends: new Date(Date.now() + 2 * 86400000).toISOString(), days_remaining: 2, status: 'expiring_soon' },
  { id: 'tr4', organization_id: '20', organization_name: 'Estrela do Racha', owner_name: 'Zane Pinheiro', owner_email: 'zane@estreladoracha.com', plan_type: 'premium', trial_started: new Date(Date.now() - 6 * 86400000).toISOString(), trial_ends: new Date(Date.now() + 1 * 86400000).toISOString(), days_remaining: 1, status: 'expiring_soon' },
  { id: 'tr5', organization_id: '17', organization_name: 'Futebol Moleque', owner_name: 'Vitor Gomes', owner_email: 'vitor@futmoleque.com', plan_type: 'premium', trial_started: '2026-07-28T18:00:00Z', trial_ends: '2026-08-04T18:00:00Z', days_remaining: 0, status: 'expired' },
  { id: 'tr6', organization_id: '7', organization_name: 'Vila Real', owner_name: 'Rodrigo Lima', owner_email: 'rodrigo@vilarealfc.com', plan_type: 'premium', trial_started: '2026-06-15T11:00:00Z', trial_ends: '2026-06-22T11:00:00Z', days_remaining: 0, status: 'expired' },
];

export const CANCELLATION_REASONS = [
  { value: 'preco', label: 'Pre├ºo' },
  { value: 'nao_utiliza_mais', label: 'N├úo utiliza mais' },
  { value: 'dificuldade_uso', label: 'Dificuldade de uso' },
  { value: 'problema_tecnico', label: 'Problema t├®cnico' },
  { value: 'mudou_solucao', label: 'Mudou de solu├º├úo' },
  { value: 'outro', label: 'Outro' },
];
