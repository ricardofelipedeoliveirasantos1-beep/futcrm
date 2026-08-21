import type { Player } from '../types';

export const DEV_TEST_PLAYERS: Player[] = [
  // Goleiros - 3 (Mensalistas)
  { id: 'dev-player-01', organization_id: 'dev-org', name: 'Bruno', position: 'Goleiro', category: 'Mensalista', created_at: new Date().toISOString() },
  { id: 'dev-player-02', organization_id: 'dev-org', name: 'Carlos', position: 'Goleiro', category: 'Mensalista', created_at: new Date().toISOString() },
  { id: 'dev-player-03', organization_id: 'dev-org', name: 'Daniel', position: 'Goleiro', category: 'Mensalista', created_at: new Date().toISOString() },
  
  // Zagueiros - 4 (Mensalistas)
  { id: 'dev-player-04', organization_id: 'dev-org', name: 'Eduardo', position: 'Zagueiro', category: 'Mensalista', created_at: new Date().toISOString() },
  { id: 'dev-player-05', organization_id: 'dev-org', name: 'Felipe', position: 'Zagueiro', category: 'Mensalista', created_at: new Date().toISOString() },
  { id: 'dev-player-06', organization_id: 'dev-org', name: 'Gabriel', position: 'Zagueiro', category: 'Mensalista', created_at: new Date().toISOString() },
  { id: 'dev-player-07', organization_id: 'dev-org', name: 'Henrique', position: 'Zagueiro', category: 'Mensalista', created_at: new Date().toISOString() },
  
  // Laterais - 3 (Mensalistas)
  { id: 'dev-player-08', organization_id: 'dev-org', name: 'Igor', position: 'Lateral', category: 'Mensalista', created_at: new Date().toISOString() },
  { id: 'dev-player-09', organization_id: 'dev-org', name: 'João', position: 'Lateral', category: 'Mensalista', created_at: new Date().toISOString() },
  { id: 'dev-player-10', organization_id: 'dev-org', name: 'Lucas', position: 'Lateral', category: 'Mensalista', created_at: new Date().toISOString() },
  
  // Volantes - 3 (Mensalistas)
  { id: 'dev-player-11', organization_id: 'dev-org', name: 'Marcelo', position: 'Volante', category: 'Mensalista', created_at: new Date().toISOString() },
  { id: 'dev-player-12', organization_id: 'dev-org', name: 'Mateus', position: 'Volante', category: 'Mensalista', created_at: new Date().toISOString() },
  { id: 'dev-player-13', organization_id: 'dev-org', name: 'Nicolas', position: 'Volante', category: 'Mensalista', created_at: new Date().toISOString() },
  
  // Meias - 4 (Mensalistas 3, Diaristas 1)
  { id: 'dev-player-14', organization_id: 'dev-org', name: 'Paulo', position: 'Meia', category: 'Mensalista', created_at: new Date().toISOString() },
  { id: 'dev-player-15', organization_id: 'dev-org', name: 'Rafael', position: 'Meia', category: 'Mensalista', created_at: new Date().toISOString() },
  { id: 'dev-player-16', organization_id: 'dev-org', name: 'Renato', position: 'Meia', category: 'Mensalista', created_at: new Date().toISOString() },
  { id: 'dev-player-17', organization_id: 'dev-org', name: 'Rodrigo', position: 'Meia', category: 'Diarista', daily_value: 15.00, created_at: new Date().toISOString() },
  
  // Alas - 3 (Diaristas)
  { id: 'dev-player-18', organization_id: 'dev-org', name: 'Samuel', position: 'Ala', category: 'Diarista', daily_value: 20.00, created_at: new Date().toISOString() },
  { id: 'dev-player-19', organization_id: 'dev-org', name: 'Thiago', position: 'Ala', category: 'Diarista', daily_value: 20.00, created_at: new Date().toISOString() },
  { id: 'dev-player-20', organization_id: 'dev-org', name: 'Vinícius', position: 'Ala', category: 'Diarista', daily_value: 15.00, created_at: new Date().toISOString() },
  
  // Atacantes - 4 (Diaristas)
  { id: 'dev-player-21', organization_id: 'dev-org', name: 'Wesley', position: 'Atacante', category: 'Diarista', daily_value: 20.00, created_at: new Date().toISOString() },
  { id: 'dev-player-22', organization_id: 'dev-org', name: 'Anderson', position: 'Atacante', category: 'Diarista', daily_value: 25.00, created_at: new Date().toISOString() },
  { id: 'dev-player-23', organization_id: 'dev-org', name: 'Diego', position: 'Atacante', category: 'Diarista', daily_value: 15.00, created_at: new Date().toISOString() },
  { id: 'dev-player-24', organization_id: 'dev-org', name: 'Leandro', position: 'Atacante', category: 'Diarista', daily_value: 20.00, created_at: new Date().toISOString() },
] as Player[];
