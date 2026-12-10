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
  if (req.method !== 'POST') return json({ error: 'MÃ©todo nÃ£o permitido' }, 405)

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !serviceKey) throw new Error('ConfiguraÃ§Ã£o do servidor incompleta')

    const { userId, email, phone, code } = await req.json()
    if (typeof userId !== 'string' || !/^[0-9a-f-]{36}$/i.test(userId)) {
      return json({ error: 'UsuÃ¡rio invÃ¡lido' }, 400)
    }
    if (typeof email !== 'string' || !EMAIL.test(email.trim())) {
      return json({ error: 'E-mail invÃ¡lido' }, 400)
    }
    if (typeof phone !== 'string' || !E164_BR.test(phone)) {
      return json({ error: 'Celular invÃ¡lido' }, 400)
    }
    if (typeof code !== 'string' || !/^\d{4}$/.test(code)) {
      return json({ error: 'Digite os 4 dÃ­gitos recebidos por SMS.' }, 400)
    }

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })
    const cleanEmail = email.trim().toLowerCase()

    const { data: userData, error: userError } = await admin.auth.admin.getUserById(userId)
    if (userError || !userData?.user) {
      return json({ error: 'UsuÃ¡rio nÃ£o encontrado' }, 404)
    }
    const user = userData.user
    if (user.email?.toLowerCase() !== cleanEmail || user.phone !== phone) {
      return json({ error: 'Dados de verificaÃ§Ã£o divergentes' }, 403)
    }

    const { data: record, error: recordError } = await admin
      .from('sms_verification_codes')
      .select('*')
      .eq('email', cleanEmail)
      .eq('phone_e164', phone)
      .is('verified_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (recordError) throw recordError
    if (!record) {
      return json({ error: 'Nenhum cÃ³digo pendente. Solicite um novo.' }, 400)
    }
    if (new Date(record.expires_at).getTime() < Date.now()) {
      return json({ error: 'CÃ³digo expirado. Solicite um novo.' }, 400)
    }
    if (record.attempts >= record.max_attempts) {
      return json({ error: 'Muitas tentativas. Solicite um novo cÃ³digo.' }, 429)
    }

    const providedHash = await hash(code)
    if (providedHash !== record.code_hash) {
      await admin
        .from('sms_verification_codes')
        .update({ attempts: record.attempts + 1 })
        .eq('id', record.id)
      const remaining = Math.max(0, record.max_attempts - record.attempts - 1)
      return json({ error: `CÃ³digo incorreto. Restam ${remaining} tentativas.` }, 400)
    }

    await admin
      .from('sms_verification_codes')
      .update({ verified_at: new Date().toISOString(), user_id: userId })
      .eq('id', record.id)

    const confirmedAt = new Date().toISOString()
    await admin.auth.admin.updateUserById(userId, {
      phone,
      phone_confirmed_at: confirmedAt,
      email_confirmed_at: confirmedAt,
      user_metadata: { ...(user.user_metadata ?? {}), verification_method: 'sms', phone_verified: true, email_verified: true },
    } as never)

    return json({ ok: true })
  } catch (error) {
    console.error('[VERIFY_SMS] Erro:', error)
    return json({ error: 'NÃ£o foi possÃ­vel validar o cÃ³digo agora.' }, 500)
  }
})
