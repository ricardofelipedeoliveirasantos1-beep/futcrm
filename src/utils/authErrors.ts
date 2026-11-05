export const getAuthErrorMessage = (error: any): string => {
  if (!error) return 'Não foi possível concluir esta operação. Tente novamente.';

  const message = error?.message?.toLowerCase() || '';
  const code = error?.code || error?.status || '';

  // rate limit
  if (message.includes('for security purposes') || message.includes('rate limit') || code === 429) {
    return 'Muitas tentativas foram realizadas. Aguarde um pouco e tente novamente.';
  }

  // user exists
  if (message.includes('already registered') || message.includes('user already exists')) {
    return 'Este e-mail já possui uma conta no FutCRM.';
  }

  // login failed
  if (message.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos.';
  }

  // email not confirmed
  if (message.includes('email not confirmed')) {
    return 'Confirme seu e-mail antes de entrar.';
  }

  // invalid email
  if (message.includes('invalid email') || message.includes('valid email')) {
    return 'Digite um endereço de e-mail válido.';
  }

  // weak password
  if (message.includes('password should be') || message.includes('weak password')) {
    return 'A senha informada não atende aos requisitos de segurança (mínimo de 6 caracteres).';
  }

  // token/link expired
  if (message.includes('otp expired') || message.includes('token expired') || message.includes('link expired')) {
    return 'Este link de confirmação expirou. Solicite um novo e-mail.';
  }

  // invalid token
  if (message.includes('invalid otp') || message.includes('invalid token') || message.includes('token has expired or is invalid') || message.includes('invalid refresh token')) {
    return 'Este link de confirmação é inválido ou já foi utilizado.';
  }

  // session missing
  if (message.includes('auth session missing')) {
    return 'Sua sessão não está disponível. Entre novamente para continuar.';
  }

  // network error
  if (message.includes('failed to fetch') || message.includes('network error') || message.includes('network')) {
    return 'Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.';
  }

  // default
  return 'Não foi possível concluir esta operação. Tente novamente.';
};
