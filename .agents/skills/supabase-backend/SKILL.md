---
name: supabase-backend
description: Gerencia autenticação, banco de dados PostgreSQL, permissões (RLS) e integração com Supabase no projeto FUTCRM.
---

# Regras de Banco de Dados e Login

1. Nunca use dados fictícios (mock) se o banco já estiver conectado; sempre busque e salve direto nas tabelas reais.
2. Garanta que o botão "ENTRAR" leve a um fluxo de login funcional (e-mail/senha ou Magic Link) e proteja as rotas internas.
3. Crie políticas de segurança (RLS) separando o que é privado do organizador (Caixa/Financeiro) do que é público (Link público para atletas visualizarem times e artilharia).
4. Sempre trate erros de conexão e exiba mensagens claras em português para o usuário.
