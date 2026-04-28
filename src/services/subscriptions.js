import { supabase } from './supabase'
import { nextBillingDate } from '../lib/utils'

// --- MAPEADORES EXISTENTES ---

function mapRowToSubscription(row) {
  return {
    id: row.id,
    name: row.name,
    price: Number(row.price),
    cycle: row.cycle,
    category: row.category || '',
    billingDate: row.billing_date,
    status: row.status,
    color: row.color || '#4f98a3',
    notes: row.notes || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapSubscriptionToRow(subscription, userId) {
  const row = {
    name: subscription.name,
    price: Number(subscription.price),
    cycle: subscription.cycle,
    category: subscription.category || null,
    billing_date: subscription.billingDate,
    status: subscription.status || 'active',
    color: subscription.color || '#4f98a3',
    notes: subscription.notes || null,
  }

  if (userId) row.user_id = userId
  return row
}

// --- FUNCIONES EXISTENTES ---

export async function getSubscriptions() {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*')
    .order('billing_date', { ascending: true })

  if (error) throw error
  return (data || []).map(mapRowToSubscription)
}

export async function createSubscription(subscription, userId) {
  const payload = mapSubscriptionToRow(subscription, userId)
  const { data, error } = await supabase.from('subscriptions').insert(payload).select().single()
  if (error) throw error
  return mapRowToSubscription(data)
}

export async function updateSubscription(subscription) {
  const payload = {
    ...mapSubscriptionToRow(subscription),
    updated_at: new Date().toISOString(),
  }
  const { data, error } = await supabase
    .from('subscriptions')
    .update(payload)
    .eq('id', subscription.id)
    .select()
    .single()

  if (error) throw error
  return mapRowToSubscription(data)
}

export async function deleteSubscription(id) {
  const { error } = await supabase.from('subscriptions').delete().eq('id', id)
  if (error) throw error
  return true
}

// --- 🚀 NUEVAS FUNCIONES PARA EL TIMELINE ---

/**
 * Registra un pago y salta la fecha de la suscripción al siguiente ciclo.
 */
export async function confirmPayment(subscription, userId) {
  if (!userId) throw new Error("userId es requerido para confirmar pago");

  // 1. Insertar el registro en el historial (Timeline)
  const { error: paymentError } = await supabase
    .from('payments')
    .insert([{
      user_id: userId,
      subscription_id: subscription.id,
      subscription_name: subscription.name,
      amount: Number(subscription.price),
      category: subscription.category,
      paid_at: new Date().toISOString().split('T')[0]
    }])

  if (paymentError) throw paymentError

  // 2. Calcular la nueva fecha usando tu utility existente
  const nextDate = nextBillingDate(subscription.billingDate, subscription.cycle)

  // 3. Actualizar la suscripción con la nueva fecha
  const { data, error: updateError } = await supabase
    .from('subscriptions')
    .update({ 
      billing_date: nextDate,
      updated_at: new Date().toISOString() 
    })
    .eq('id', subscription.id)
    .select()
    .single()

  if (updateError) throw updateError

  return mapRowToSubscription(data)
}

/**
 * Obtiene todos los pagos registrados (El Timeline)
 */
export async function getPaymentHistory() {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .order('paid_at', { ascending: false })

  if (error) throw error
  
  // Mapeo simple para el historial
  return (data || []).map(row => ({
    id: row.id,
    subscriptionId: row.subscription_id,
    name: row.subscription_name,
    amount: Number(row.amount),
    category: row.category,
    paidAt: row.paid_at,
    createdAt: row.created_at
  }))
}