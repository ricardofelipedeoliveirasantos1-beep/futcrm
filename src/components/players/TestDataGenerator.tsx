import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import type { PlayerCategory, PlayerPosition } from '../../types';

interface TestDataGeneratorProps {
  organizationId: string;
  onSuccess: () => void;
}

interface TestPlayerDefinition {
  name: string;
  nickname: string;
  category: PlayerCategory;
  position: PlayerPosition;
  daily_value: number;
}

const TEST_PLAYERS: TestPlayerDefinition[] = [
  // MENSALISTAS (16)
  { name: 'Bruno Almeida', nickname: 'Bruno', category: 'mensalista', position: 'goleiro', daily_value: 0 },
  { name: 'Carlos Henrique', nickname: 'Carlinhos', category: 'mensalista', position: 'goleiro', daily_value: 0 },
  { name: 'Daniel Santos', nickname: 'Daniel', category: 'mensalista', position: 'goleiro', daily_value: 0 },
  { name: 'Eduardo Lima', nickname: 'Dudu', category: 'mensalista', position: 'zagueiro', daily_value: 0 },
  { name: 'Felipe Gomes', nickname: 'Felipe', category: 'mensalista', position: 'zagueiro', daily_value: 0 },
  { name: 'Gabriel Souza', nickname: 'Gabriel', category: 'mensalista', position: 'zagueiro', daily_value: 0 },
  { name: 'Henrique Alves', nickname: 'Henrique', category: 'mensalista', position: 'zagueiro', daily_value: 0 },
  { name: 'Igor Martins', nickname: 'Igor', category: 'mensalista', position: 'lateral', daily_value: 0 },
  { name: 'João Pedro', nickname: 'JP', category: 'mensalista', position: 'lateral', daily_value: 0 },
  { name: 'Lucas Rocha', nickname: 'Lucas', category: 'mensalista', position: 'lateral', daily_value: 0 },
  { name: 'Marcelo Silva', nickname: 'Marcelo', category: 'mensalista', position: 'volante', daily_value: 0 },
  { name: 'Mateus Oliveira', nickname: 'Mateus', category: 'mensalista', position: 'volante', daily_value: 0 },
  { name: 'Nicolas Ferreira', nickname: 'Nicolas', category: 'mensalista', position: 'volante', daily_value: 0 },
  { name: 'Paulo Henrique', nickname: 'PH', category: 'mensalista', position: 'meia', daily_value: 0 },
  { name: 'Rafael Costa', nickname: 'Rafa', category: 'mensalista', position: 'meia', daily_value: 0 },
  { name: 'Renato Barbosa', nickname: 'Renato', category: 'mensalista', position: 'meia', daily_value: 0 },
  
  // DIARISTAS (8)
  { name: 'Rodrigo Melo', nickname: 'Rodrigo', category: 'diarista', position: 'meia', daily_value: 15 },
  { name: 'Samuel Araújo', nickname: 'Samuel', category: 'diarista', position: 'ala', daily_value: 15 },
  { name: 'Thiago Nunes', nickname: 'Thiago', category: 'diarista', position: 'ala', daily_value: 20 },
  { name: 'Vinícius Ribeiro', nickname: 'Vini', category: 'diarista', position: 'ala', daily_value: 20 },
  { name: 'Wesley Carvalho', nickname: 'Wesley', category: 'diarista', position: 'atacante', daily_value: 15 },
  { name: 'Anderson Freitas', nickname: 'Anderson', category: 'diarista', position: 'atacante', daily_value: 20 },
  { name: 'Diego Correia', nickname: 'Diego', category: 'diarista', position: 'atacante', daily_value: 15 },
  { name: 'Leandro Moura', nickname: 'Leandro', category: 'diarista', position: 'atacante', daily_value: 20 }
];

const TestDataGenerator: React.FC<TestDataGeneratorProps> = ({ organizationId, onSuccess }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  useEffect(() => {
    // Only show on localhost
    const hostname = window.location.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      setIsVisible(true);
    }
  }, []);

  const handleGenerate = async () => {
    if (!organizationId) {
      alert('Nenhuma organização selecionada!');
      return;
    }

    try {
      setIsGenerating(true);

      // 1. Fetch existing test data by name to avoid duplicates
      const { data: existingPlayers, error: fetchError } = await supabase
        .from('players')
        .select('name')
        .eq('organization_id', organizationId)
        .in('name', TEST_PLAYERS.map(p => p.name));

      if (fetchError) throw fetchError;

      const existingNames = new Set(existingPlayers?.map(p => p.name) || []);
      const playersToInsert = TEST_PLAYERS.filter(p => !existingNames.has(p.name));

      if (playersToInsert.length === 0) {
        alert('Todos os 24 jogadores de teste já existem na organização atual!');
        return;
      }

      // 2. Prepare bulk insert data
      const insertData = playersToInsert.map(p => ({
        organization_id: organizationId,
        name: p.name,
        nickname: p.nickname,
        category: p.category,
        position: p.position,
        daily_value: p.daily_value,
        photo_url: 'TEST_DATA' // Assinatura invisível para deleção segura depois
      }));

      // 3. Insert in bulk
      const { error: insertError } = await supabase
        .from('players')
        .insert(insertData);

      if (insertError) throw insertError;

      alert(`${playersToInsert.length} jogadores fictícios foram gerados com sucesso!`);
      onSuccess();
    } catch (err) {
      console.error('Erro ao gerar dados de teste:', err);
      alert('Erro ao gerar jogadores fictícios.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRemove = async () => {
    if (!organizationId) return;

    const confirmed = window.confirm('Deseja remover SOMENTE os jogadores fictícios criados para testes nesta organização? Jogadores reais não serão afetados.');
    if (!confirmed) return;

    try {
      setIsRemoving(true);

      // Apaga de forma totalmente segura pela nossa 'assinatura' no photo_url
      const { error: deleteError } = await supabase
        .from('players')
        .delete()
        .eq('organization_id', organizationId)
        .eq('photo_url', 'TEST_DATA');

      if (deleteError) throw deleteError;

      alert('Jogadores fictícios removidos com sucesso!');
      onSuccess();
    } catch (err) {
      console.error('Erro ao remover dados de teste:', err);
      alert('Erro ao remover jogadores fictícios.');
    } finally {
      setIsRemoving(false);
    }
  };

  if (!isVisible) return null;

  return (
    <div className="bg-orange-500/10 border border-orange-500/30 rounded-2xl p-4 mb-6">
      <div className="flex items-center gap-2 mb-3">
        <i className="fa-solid fa-flask text-orange-400"></i>
        <h3 className="text-orange-400 font-black text-sm uppercase tracking-wider">Modo Teste Local</h3>
      </div>
      <p className="text-xs text-orange-200/70 mb-4">
        Essa área aparece apenas em ambiente de desenvolvimento (localhost).
      </p>
      
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={handleGenerate}
          disabled={isGenerating || isRemoving}
          className="flex-1 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-2"
        >
          {isGenerating ? (
            <i className="fa-solid fa-circle-notch fa-spin"></i>
          ) : (
            <i className="fa-solid fa-users"></i>
          )}
          GERAR 24 JOGADORES DE TESTE
        </button>
        
        <button
          onClick={handleRemove}
          disabled={isGenerating || isRemoving}
          className="flex-1 bg-red-500/20 hover:bg-red-500/30 text-red-400 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-bold py-3 px-4 rounded-xl border border-red-500/30 transition-colors flex items-center justify-center gap-2"
        >
          {isRemoving ? (
            <i className="fa-solid fa-circle-notch fa-spin"></i>
          ) : (
            <i className="fa-solid fa-trash-can"></i>
          )}
          REMOVER JOGADORES DE TESTE
        </button>
      </div>
    </div>
  );
};

export default TestDataGenerator;
