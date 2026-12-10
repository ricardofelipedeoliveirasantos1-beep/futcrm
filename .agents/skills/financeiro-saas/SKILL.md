---
name: financeiro-saas
description: Controle de fluxo de caixa do racha (entradas, saídas, mensalistas/diaristas) e criação de cards e regras de assinatura do Plano Pro.
---

# Regras Financeiras e Plano Pro

1. **Regra Obrigatória de Preço (Perguntar Antes):** Nunca invente, assuma ou deixe fixo um valor de assinatura ou dias de teste grátis. Sempre que for criar ou editar qualquer card, tela, modal ou texto comercial do Plano Pro, **pare e pergunte ao usuário qual valor (ex: R$ 49,99) e quantos dias grátis ele deseja exibir** antes de gerar o código.
2. **Layout Premium:** Mantenha o padrão visual premium do projeto nos cards de assinatura (fundo escuro, bordas douradas/âmbar sutis, destaque no preço, lista de benefícios com checkmarks verdes e botão de ação amarelo vibrante).
3. **Valor Centralizado:** Assim que o usuário informar o valor, salve-o em uma constante centralizada (ex: `PLAN_CONFIG`) para que seja fácil alterar novamente no futuro.
4. **Caixa do Racha:** Calcule saldo atual = (Total de mensalidades e diárias pagas) - (Despesas como aluguel do campo, bolas, coletes). Exiba claramente quem está "Pago" ou "Pendente".
