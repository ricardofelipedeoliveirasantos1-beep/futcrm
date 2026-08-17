import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../store/AuthContext';
import { useOrganization } from '../store/OrganizationContext';

const CreateOrganization: React.FC = () => {
  const [orgName, setOrgName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const { signOut } = useAuth();
  const { refreshOrganizations, switchOrganization } = useOrganization();
  const navigate = useNavigate();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { data, error } = await supabase.rpc('create_organization', {
      org_name: orgName
    });

    if (error) {
      setError('Não foi possível criar a organização. ' + error.message);
      setLoading(false);
    } else if (data) {
      await refreshOrganizations();
      switchOrganization(data);
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col justify-center py-12 sm:px-6 lg:px-8 text-white relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[50%] -left-[10%] w-[40%] h-[40%] rounded-full bg-[#ccff00] blur-[150px] opacity-10"></div>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center">
        <h2 className="mt-6 text-3xl font-bold tracking-tight">
          Crie seu <span className="text-[#ccff00]">Racha</span>
        </h2>
        <p className="mt-2 text-sm text-gray-400">
          Você ainda não faz parte de nenhuma organização.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-[#111] py-8 px-4 shadow-xl shadow-black/50 sm:rounded-lg sm:px-10 border border-white/5">
          <form className="space-y-6" onSubmit={handleCreate}>
            {error && (
              <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-3 rounded text-sm text-center">
                {error}
              </div>
            )}
            
            <div>
              <label className="block text-sm font-medium text-gray-300">
                Nome do Racha
              </label>
              <div className="mt-1">
                <input
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="Ex: Fut7 Sexta"
                  className="block w-full rounded-md border-0 bg-white/5 py-2 px-3 text-white shadow-sm ring-1 ring-inset ring-white/10 focus:ring-2 focus:ring-inset focus:ring-[#ccff00] sm:text-sm sm:leading-6"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={loading || !orgName.trim()}
                className="flex w-full justify-center rounded-md bg-[#ccff00] py-2 px-3 text-sm font-semibold text-black shadow-sm hover:bg-[#b3e600] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ccff00] disabled:opacity-50"
              >
                {loading ? 'Criando...' : 'Criar'}
              </button>
            </div>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={signOut}
              className="text-sm font-medium text-gray-400 hover:text-white"
            >
              Sair da conta
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateOrganization;
