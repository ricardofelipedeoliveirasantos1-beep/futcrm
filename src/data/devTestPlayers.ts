import type { Player } from '../types';

export const DEV_TEST_PLAYERS: Player[] = [
  // ==========================================
  // FUT7 — 4 POSIÇÕES OFICIAIS (Goleiro, Zagueiro, Meia, Atacante)
  // ==========================================
  // Goleiros (3) - ISENTOS (OFF)
  { id: 'dev-player-01', organization_id: 'demo-org-id', name: 'Bruno', position: 'Goleiro', category: 'mensalista', daily_value: 0, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-02', organization_id: 'demo-org-id', name: 'Carlos', position: 'Goleiro', category: 'mensalista', daily_value: 0, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-03', organization_id: 'demo-org-id', name: 'Daniel', position: 'Goleiro', category: 'mensalista', daily_value: 0, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  
  // Zagueiros (7)
  { id: 'dev-player-04', organization_id: 'demo-org-id', name: 'Eduardo', position: 'Zagueiro', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-05', organization_id: 'demo-org-id', name: 'Felipe', position: 'Zagueiro', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-06', organization_id: 'demo-org-id', name: 'Gabriel', position: 'Zagueiro', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-07', organization_id: 'demo-org-id', name: 'Henrique', position: 'Zagueiro', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-08', organization_id: 'demo-org-id', name: 'Igor', position: 'Zagueiro', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-09', organization_id: 'demo-org-id', name: 'João', position: 'Zagueiro', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-10', organization_id: 'demo-org-id', name: 'Lucas', position: 'Zagueiro', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  
  // Meias (8)
  { id: 'dev-player-11', organization_id: 'demo-org-id', name: 'Marcelo', position: 'Meia', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-12', organization_id: 'demo-org-id', name: 'Mateus', position: 'Meia', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-13', organization_id: 'demo-org-id', name: 'Nicolas', position: 'Meia', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-14', organization_id: 'demo-org-id', name: 'Paulo', position: 'Meia', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-15', organization_id: 'demo-org-id', name: 'Rafael', position: 'Meia', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-16', organization_id: 'demo-org-id', name: 'Renato', position: 'Meia', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-17', organization_id: 'demo-org-id', name: 'Rodrigo', position: 'Meia', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-18', organization_id: 'demo-org-id', name: 'Samuel', position: 'Meia', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  
  // Atacantes (6)
  { id: 'dev-player-19', organization_id: 'demo-org-id', name: 'Thiago', position: 'Atacante', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-20', organization_id: 'demo-org-id', name: 'Vinícius', position: 'Atacante', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-21', organization_id: 'demo-org-id', name: 'Wesley', position: 'Atacante', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-22', organization_id: 'demo-org-id', name: 'Anderson', position: 'Atacante', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-23', organization_id: 'demo-org-id', name: 'Diego', position: 'Atacante', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },
  { id: 'dev-player-24', organization_id: 'demo-org-id', name: 'Leandro', position: 'Atacante', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut7', created_at: new Date().toISOString() },

  // ==========================================
  // FUT5 — 4 POSIÇÕES OFICIAIS (Goleiro, Fixo (Zaga), Ala, Pivô)
  // ==========================================
  // Goleiros (3) - ISENTOS (OFF)
  { id: 'dev-f5-01', organization_id: 'demo-org-id', name: 'Tiago Gol', position: 'Goleiro', category: 'mensalista', daily_value: 0, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-02', organization_id: 'demo-org-id', name: 'Guilherme', position: 'Goleiro', category: 'mensalista', daily_value: 0, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-03', organization_id: 'demo-org-id', name: 'Murilo', position: 'Goleiro', category: 'mensalista', daily_value: 0, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  
  // Fixo (Zaga) (5)
  { id: 'dev-f5-04', organization_id: 'demo-org-id', name: 'Rodrigo Fixo', position: 'Fixo (Zaga)', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-05', organization_id: 'demo-org-id', name: 'Danilo', position: 'Fixo (Zaga)', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-06', organization_id: 'demo-org-id', name: 'Neto', position: 'Fixo (Zaga)', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-07', organization_id: 'demo-org-id', name: 'Ciço', position: 'Fixo (Zaga)', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-08', organization_id: 'demo-org-id', name: 'Marrom', position: 'Fixo (Zaga)', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },

  // Alas (7)
  { id: 'dev-f5-09', organization_id: 'demo-org-id', name: 'Falcão', position: 'Ala', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-10', organization_id: 'demo-org-id', name: 'Manoel Tobias', position: 'Ala', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-11', organization_id: 'demo-org-id', name: 'Leandro Lino', position: 'Ala', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-12', organization_id: 'demo-org-id', name: 'Bateria', position: 'Ala', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-13', organization_id: 'demo-org-id', name: 'Dyego', position: 'Ala', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-14', organization_id: 'demo-org-id', name: 'Gadeia', position: 'Ala', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-15', organization_id: 'demo-org-id', name: 'Marcênio', position: 'Ala', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },

  // Pivô (5)
  { id: 'dev-f5-16', organization_id: 'demo-org-id', name: 'Ferrão', position: 'Pivô', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-17', organization_id: 'demo-org-id', name: 'Pito', position: 'Pivô', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-18', organization_id: 'demo-org-id', name: 'Lenísio', position: 'Pivô', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-19', organization_id: 'demo-org-id', name: 'Betão', position: 'Pivô', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },
  { id: 'dev-f5-20', organization_id: 'demo-org-id', name: 'Rocha', position: 'Pivô', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut5', created_at: new Date().toISOString() },

  // ==========================================
  // FUT11 — 6 POSIÇÕES OFICIAIS (Goleiro, Zagueiro, Lateral, Volante, Meia, Atacante)
  // ==========================================
  // Goleiros (2) - ISENTOS (OFF)
  { id: 'dev-f11-01', organization_id: 'demo-org-id', name: 'Marcos', position: 'Goleiro', category: 'mensalista', daily_value: 0, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-02', organization_id: 'demo-org-id', name: 'Rogério', position: 'Goleiro', category: 'mensalista', daily_value: 0, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  
  // Zagueiros (4)
  { id: 'dev-f11-03', organization_id: 'demo-org-id', name: 'Lúcio', position: 'Zagueiro', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-04', organization_id: 'demo-org-id', name: 'Juan', position: 'Zagueiro', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-05', organization_id: 'demo-org-id', name: 'Aldair', position: 'Zagueiro', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-06', organization_id: 'demo-org-id', name: 'Roque Júnior', position: 'Zagueiro', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  
  // Laterais (4)
  { id: 'dev-f11-07', organization_id: 'demo-org-id', name: 'Cafu', position: 'Lateral', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-08', organization_id: 'demo-org-id', name: 'Roberto Carlos', position: 'Lateral', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-09', organization_id: 'demo-org-id', name: 'Jorginho', position: 'Lateral', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-10', organization_id: 'demo-org-id', name: 'Branco', position: 'Lateral', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  
  // Volantes (4)
  { id: 'dev-f11-11', organization_id: 'demo-org-id', name: 'Gilberto Silva', position: 'Volante', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-12', organization_id: 'demo-org-id', name: 'Casemiro', position: 'Volante', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-13', organization_id: 'demo-org-id', name: 'Dunga', position: 'Volante', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-14', organization_id: 'demo-org-id', name: 'Mauro Silva', position: 'Volante', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  
  // Meias (4)
  { id: 'dev-f11-15', organization_id: 'demo-org-id', name: 'Kaká', position: 'Meia', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-16', organization_id: 'demo-org-id', name: 'Ronaldinho', position: 'Meia', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-17', organization_id: 'demo-org-id', name: 'Rivaldo', position: 'Meia', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-18', organization_id: 'demo-org-id', name: 'Zico', position: 'Meia', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  
  // Atacantes (4)
  { id: 'dev-f11-19', organization_id: 'demo-org-id', name: 'Ronaldo Fenômeno', position: 'Atacante', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-20', organization_id: 'demo-org-id', name: 'Romário', position: 'Atacante', category: 'mensalista', daily_value: 50, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-21', organization_id: 'demo-org-id', name: 'Bebeto', position: 'Atacante', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
  { id: 'dev-f11-22', organization_id: 'demo-org-id', name: 'Adriano Imperador', position: 'Atacante', category: 'diarista', daily_value: 20.00, photo_url: null, game_format: 'Fut11', created_at: new Date().toISOString() },
] as Player[];
