import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.6'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })

const E164_BR = /^\+55[1-9]\d{10}$/
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const hash = async (code: string) => {
  const bytes = new TextEncoder().encode(code)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return json({}, 204)
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405)

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const twilioSid = Deno.env.get('TWILIO_ACCOUNT_SID')
    const twilioToken = Deno.env.get('TWILIO_AUTH_TOKEN')
    const twilioFrom = Deno.env.get('TWILIO_FROM')

    if (!supabaseUrl || !serviceKey) throw new Error('Configuração do servidor incompleta')
    if (!twilioSid || !twilioToken || !twilioFrom) {
      return json({ error: 'Envio de SMS indisponível. Contate o administrador.' }, 503)
    }

    const { email, phone } = await req.json()
    if (typeof email !== 'string' || !EMAIL.test(email.trim())) {
      return json({ error: 'E-mail inválido' }, 400)
    }
    if (typeof phone !== 'string' || !E164_BR.test(phone)) {
      return json({ error: 'Celular inválido. Use DDD + 9 dígitos.' }, 400)
    }

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })
    const cleanEmail = email.trim().toLowerCase()

    const { data: recent } = await admin
      .from('sms_verification_codes')
      .select('id, created_at')
      .eq('phone_e164', phone)
      .gte('created_at', new Date(Date.now() - 60_000).toISOString())
      .order('created_at', { ascending: false })
      .limit(1)

    if (recent && recent.length > 0) {
      return json({ error: 'Aguarde 60 segundos antes de reenviar o código.' }, 429)
    }

    const random = crypto.getRandomValues(new Uint32Array(1))[0] % 10000
    const code = String(random).padStart(4, '0')
    const codeHash = await hash(code)

    const { error: insertError } = await admin.from('sms_verification_codes').insert({
      email: cleanEmail,
      phone_e164: phone,
      code_hash: codeHash,
      expires_at: new Date(Date.now() + 5 * 60_000).toISOString(),
      attempts: 0,
      max_attempts: 5,
    })
    if (insertError) throw insertError

    const body = new URLSearchParams({
      To: phone,
      From: twilioFrom,
      Body: `Seu código FutCRM é ${code}. Expira em 5 minutos.`,
    })
    const smsResponse = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${btoa(`${twilioSid}:${twilioToken}`)}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body,
      }
    )

    if (!smsResponse.ok) {
      const detail = await smsResponse.text()
      console.error('[SEND_SMS] Falha no provedor:', detail)
      await admin.from('sms_verification_codes').delete().eq('code_hash', codeHash).eq('verified_at', null)
      return json({ error: 'Não foi possível enviar o SMS. Tente novamente.' }, 502)
    }

    return json({ ok: true, expiresInSeconds: 300 })
  } catch (error) {
    console.error('[SEND_SMS] Erro:', error)
    return json({ error: 'Não foi possível enviar o código agora.' }, 500)
  }
})
