import React from 'react';

interface PremiumGuardProps {
  children: React.ReactNode;
}

const PremiumGuard: React.FC<PremiumGuardProps> = ({ children }) => {
  return <>{children}</>;
};

export default PremiumGuard;
