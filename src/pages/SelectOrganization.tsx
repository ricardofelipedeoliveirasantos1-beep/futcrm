import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrganization } from '../store/OrganizationContext';
import { useAuth } from '../store/AuthContext';

const SelectOrganization: React.FC = () => {
  const { organizations, switchOrganization } = useOrganization();
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleSelect = (orgId: string) => {
    switchOrganization(orgId);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col justify-center py-12 sm:px-6 lg:px-8 text-white relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute bottom-[10%] right-[10%] w-[40%] h-[40%] rounded-full bg-[#ccff00] blur-[150px] opacity-10"></div>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center">
        <h2 className="mt-6 text-3xl font-bold tracking-tight">
          Escolha a <span className="text-[#ccff00]">Organização</span>
        </h2>
        <p className="mt-2 text-sm text-gray-400">
          Você participa de múltiplos rachas. Qual deseja acessar agora?
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-[#111] py-8 px-4 shadow-xl shadow-black/50 sm:rounded-lg sm:px-10 border border-white/5">
          <div className="space-y-4">
            {organizations.map((membership) => (
              <button
                key={membership.organization_id}
                onClick={() => handleSelect(membership.organization_id)}
                className="w-full flex items-center justify-between p-4 rounded-lg border border-white/10 hover:border-[#ccff00] hover:bg-white/5 transition-colors group text-left"
              >
                <div>
                  <h3 className="text-lg font-semibold text-white group-hover:text-[#ccff00]">
                    {membership.organization.name}
                  </h3>
                  <p className="text-sm text-gray-400 capitalize">
                    {membership.role}
                  </p>
                </div>
                <div className="text-[#ccff00] opacity-0 group-hover:opacity-100 transition-opacity">
                  &rarr;
                </div>
              </button>
            ))}
          </div>

          <div className="mt-8 text-center flex justify-between items-center text-sm">
             <button
              onClick={() => navigate('/create-org')}
              className="font-medium text-[#ccff00] hover:text-[#b3e600]"
            >
              Criar novo racha
            </button>
            <button
              onClick={signOut}
              className="font-medium text-gray-400 hover:text-white"
            >
              Sair da conta
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SelectOrganization;
