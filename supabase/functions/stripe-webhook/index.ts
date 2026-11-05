import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.6'
import Stripe from 'npm:stripe@14.10.0'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient(),
})

const cryptoProvider = Stripe.createSubtleCryptoProvider()

function getSubscriptionPeriod(subscription: Stripe.Subscription) {
  const start = subscription.current_period_start
  const end = subscription.current_period_end

  if (typeof start !== 'number' || typeof end !== 'number' || start <= 0 || end <= start) {
    throw new Error('Período da assinatura Stripe inválido')
  }

  return { start, end }
}

function getInvoiceSubscriptionId(invoice: Stripe.Invoice): string | null {
  try {
    const modernSub = (invoice as any)?.parent?.subscription_details?.subscription;
    if (modernSub) {
      return typeof modernSub === 'string' ? modernSub : modernSub.id;
    }
    
    const legacySub = (invoice as any)?.subscription;
    if (legacySub) {
      return typeof legacySub === 'string' ? legacySub : legacySub.id;
    }

    const lines = (invoice as any)?.lines?.data;
    if (Array.isArray(lines)) {
      for (const line of lines) {
        const lineSub = line.subscription;
        if (lineSub) {
           return typeof lineSub === 'string' ? lineSub : lineSub.id;
        }
      }
    }
  } catch (err) {
    console.error('Erro ao extrair subscription da invoice', err);
  }
  return null;
}

function isStripeResourceMissing(error: unknown): boolean {
  if (error && typeof error === 'object') {
    const errObj = error as any;
    if (errObj.type === 'StripeInvalidRequestError' && errObj.code === 'resource_missing') {
      return true;
    }
    if (errObj.statusCode === 404) {
      return true;
    }
  }
  return false;
}

serve(async (req) => {
  const signature = req.headers.get('stripe-signature')
  if (!signature) return new Response('Missing stripe-signature header', { status: 400 })

  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')
  if (!webhookSecret) return new Response('Webhook secret not configured', { status: 500 })

  const body = await req.text() 
  let event: Stripe.Event

  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret, undefined, cryptoProvider)
  } catch (err: any) {
    return new Response(`Webhook signature verification failed: ${err.message}`, { status: 400 })
  }

  const allowedEvents = [
    'checkout.session.completed',
    'customer.subscription.created',
    'customer.subscription.updated',
    'customer.subscription.deleted',
    'invoice.paid',
    'invoice.payment_failed'
  ];

  if (!allowedEvents.includes(event.type)) {
    return new Response(JSON.stringify({ received: true, ignored: true, reason: 'unhandled event type' }), { status: 200 })
  }

  const supabaseAdmin = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  )

  try {
    let subscriptionId: string | null = null
    let customerId: string | null = null
    let organizationId: string | null = null
    let checkoutSessionId: string | null = null

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session
      checkoutSessionId = session.id
      subscriptionId = typeof session.subscription === 'string' ? session.subscription : (session.subscription as any)?.id || null
      customerId = typeof session.customer === 'string' ? session.customer : (session.customer as any)?.id || null
      organizationId = session.metadata?.organization_id || null
    } else if (event.type.startsWith('customer.subscription.')) {
      const obj = event.data.object as Stripe.Subscription
      subscriptionId = obj.id
      customerId = typeof obj.customer === 'string' ? obj.customer : (obj.customer as any)?.id || null
      organizationId = obj.metadata?.organization_id || null
    } else if (event.type.startsWith('invoice.')) {
      const obj = event.data.object as Stripe.Invoice
      subscriptionId = getInvoiceSubscriptionId(obj)
      customerId = typeof obj.customer === 'string' ? obj.customer : (obj.customer as any)?.id || null
    }

    if (!subscriptionId) {
       console.error(`Subscription ID não encontrado no payload para o evento: ${event.type}`);
       return new Response('Subscription ID not found for supported event', { status: 500 })
    }

    let subscription: Stripe.Subscription;
    try {
      subscription = await stripe.subscriptions.retrieve(subscriptionId)
    } catch (err: any) {
      if (event.type === 'customer.subscription.deleted' && isStripeResourceMissing(err)) {
         subscription = event.data.object as Stripe.Subscription;
         if (subscription.id !== subscriptionId) throw err;
      } else {
        console.error('Falha ao recuperar assinatura da Stripe:', err.message);
        return new Response('Internal error: could not retrieve subscription from Stripe', { status: 500 });
      }
    }
    
    customerId = typeof subscription.customer === 'string' ? subscription.customer : (subscription.customer as any)?.id || customerId
    organizationId = subscription.metadata?.organization_id || organizationId

    if (!organizationId) {
      const customer = await stripe.customers.retrieve(customerId as string)
      if (!customer.deleted) {
        organizationId = (customer as Stripe.Customer).metadata?.organization_id || null
      }
    }

    if (!organizationId) {
      const { data: subData, error: subErr } = await supabaseAdmin.from('subscriptions')
        .select('organization_id')
        .eq('provider_subscription_id', subscriptionId)
        .single()
      
      if (!subErr && subData) {
        organizationId = subData.organization_id || null
      }
    }

    if (!organizationId) {
      console.error(`Organization ID não encontrado para sub: ${subscriptionId}`)
      return new Response(JSON.stringify({ error: 'Organization ID not resolvable' }), { status: 400 })
    }

    const premiumPriceId = Deno.env.get('STRIPE_PREMIUM_PRICE_ID');
    if (!premiumPriceId) {
       console.error('STRIPE_PREMIUM_PRICE_ID não configurado');
       return new Response('Internal config error', { status: 500 })
    }

    const hasPremiumPrice = subscription.items.data.some(
      item => item.price.id === premiumPriceId
    );

    if (!hasPremiumPrice) {
      console.error(`Assinatura ${subscriptionId} não contém o Price Premium configurado (${premiumPriceId})`);
      return new Response('A assinatura recebida não corresponde ao Price Premium configurado.', { status: 400 })
    }
    
    const { start, end } = getSubscriptionPeriod(subscription);
    
    const current_period_start = new Date(start * 1000).toISOString();
    const current_period_end = new Date(end * 1000).toISOString();
    const stripe_created_at = new Date(event.created * 1000).toISOString();

    const { data: result, error } = await supabaseAdmin.rpc('process_stripe_subscription_event', {
      p_event_id: event.id,
      p_event_type: event.type,
      p_organization_id: organizationId,
      p_provider_customer_id: customerId,
      p_provider_subscription_id: subscriptionId,
      p_provider_status: subscription.status,
      p_current_period_start: current_period_start,
      p_current_period_end: current_period_end,
      p_cancel_at_period_end: subscription.cancel_at_period_end,
      p_stripe_created_at: stripe_created_at,
      p_checkout_session_id: checkoutSessionId
    })

    if (error) {
      console.error('Erro na RPC de sincronização:', error)
      return new Response(JSON.stringify({ error: error.message }), { status: 500 })
    }
    
    // Ignorar requisições stale deliberadamente, confirmando recebimento 200 para a Stripe parar de retentar.
    if (result === 'stale_subscription') {
      return new Response(JSON.stringify({ received: true, result }), { status: 200 })
    }

    return new Response(JSON.stringify({ received: true, result }), { status: 200 })
  } catch (error: any) {
    console.error('Webhook error:', error)
    return new Response(`Error processing webhook: ${error.message}`, { status: 500 })
  }
})
