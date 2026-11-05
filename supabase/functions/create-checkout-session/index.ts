import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.6'
import Stripe from 'npm:stripe@14.10.0'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient(),
})

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' } })
  }
  
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) throw new Error('Não autorizado')

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    )

    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) throw new Error('Não autorizado')

    const { organizationId, plan } = await req.json()
    if (!organizationId || plan !== 'premium') throw new Error('Parâmetros inválidos')

    const { data: member, error: memberError } = await supabase
      .from('organization_members')
      .select('role')
      .eq('organization_id', organizationId)
      .eq('user_id', user.id)
      .single()

    if (memberError || !member || member.role !== 'proprietario') {
      throw new Error('Apenas o proprietário pode fazer upgrade')
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const requestedLockToken = crypto.randomUUID()
    
    // Acquire Lock RPC
    const { data: lockData, error: lockError } = await supabaseAdmin.rpc('acquire_stripe_checkout_lock', {
      p_organization_id: organizationId,
      p_requested_lock_token: requestedLockToken
    })

    if (lockError || !lockData || lockData.length === 0) {
      throw new Error('Não foi possível iniciar o checkout no momento. Tente novamente.')
    }

    const { 
      lock_token: checkoutLockToken, 
      provider_customer_id, 
      provider_subscription_id, 
      pending_checkout_session_id,
      provider_status
    } = lockData[0]

    let customerId = provider_customer_id

    if (provider_subscription_id) {
      let stStatus = provider_status
      try {
        const existingSub = await stripe.subscriptions.retrieve(provider_subscription_id)
        stStatus = existingSub.status
      } catch {
        throw new Error('Não foi possível verificar sua assinatura atual. Tente novamente mais tarde.')
      }

      if (stStatus === 'active' || stStatus === 'trialing') {
        throw new Error('Esta organização já possui uma assinatura Premium ativa.')
      }
      if (stStatus === 'past_due') {
        throw new Error('Sua assinatura Premium atual está com pagamento pendente. Regularize-a pelo painel.')
      }
      if (stStatus === 'unpaid' || stStatus === 'paused') {
        throw new Error('Não é possível criar nova assinatura no momento devido a débitos anteriores.')
      }
      if (stStatus !== 'incomplete_expired' && stStatus !== 'canceled') {
        throw new Error('Uma tentativa de assinatura está em andamento. Aguarde ou cancele a fatura aberta.')
      }
    }

    if (pending_checkout_session_id) {
      let existingSession;
      try {
        existingSession = await stripe.checkout.sessions.retrieve(pending_checkout_session_id)
      } catch {
        // Caso C - Erro de rede/API: Não liberar o lock. Fail-closed seguro.
        throw new Error('Não foi possível verificar sua sessão de pagamento atual. Tente novamente em alguns instantes.')
      }

      // Caso A - Open
      if (existingSession.status === 'open') {
        return new Response(JSON.stringify({ url: existingSession.url }), {
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        })
      }
      
      // Caso B - Expired comprovadamente
      if (existingSession.status === 'expired') {
        const { error: releaseError } = await supabaseAdmin.rpc('release_stripe_checkout_lock', {
          p_organization_id: organizationId,
          p_checkout_lock_token: checkoutLockToken
        })
        if (releaseError) {
           throw new Error('Não foi possível iniciar uma nova sessão. Tente novamente em instantes.')
        }
        throw new Error('Sua sessão anterior foi encerrada. Você já pode iniciar um novo checkout.')
      }
      
      if (existingSession.status === 'complete') {
        throw new Error('Seu pagamento foi confirmado! Aguardando a liberação do plano.')
      }

      throw new Error('Sua sessão de checkout encontra-se em um estado inválido. Tente novamente mais tarde.')
    }

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { organization_id: organizationId }
      }, {
        idempotencyKey: `crmfut-customer-${organizationId}`
      })
      customerId = customer.id
    }

    const priceId = Deno.env.get('STRIPE_PREMIUM_PRICE_ID')
    if (!priceId) throw new Error('Preço não configurado no backend')

    const siteUrl = Deno.env.get('SITE_URL') ?? 'http://localhost:5173'

    // Stripe Checkout Session = 31 minutos
    // DB safety lock = 35 minutos
    const checkoutExpiresAt = Math.floor(Date.now() / 1000) + 31 * 60;

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      mode: 'subscription',
      success_url: `${siteUrl}/dashboard?checkout=success`,
      cancel_url: `${siteUrl}/dashboard?checkout=canceled`,
      expires_at: checkoutExpiresAt,
      metadata: {
        organization_id: organizationId,
        user_id: user.id
      },
      subscription_data: {
        metadata: {
          organization_id: organizationId
        }
      }
    }, {
      idempotencyKey: `crmfut-checkout-${organizationId}-${checkoutLockToken}`
    })

    const { error: saveError } = await supabaseAdmin.rpc('save_stripe_checkout_session', {
      p_organization_id: organizationId,
      p_checkout_lock_token: checkoutLockToken,
      p_provider_customer_id: customerId,
      p_pending_checkout_session_id: session.id
    })

    if (saveError) {
      throw new Error('Erro ao salvar o estado do checkout.')
    }

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    })

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    })
  }
})
