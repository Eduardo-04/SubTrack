import { supabase } from './supabase'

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

  if (userId) {
    row.user_id = userId
  }

  return row
}

export async function getSubscriptions() {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*')
    .order('billing_date', { ascending: true })

  if (error) throw error

  return (data || []).map(mapRowToSubscription)
}

export async function getSubscriptionById(id) {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error

  return mapRowToSubscription(data)
}

export async function createSubscription(subscription, userId) {
  const payload = mapSubscriptionToRow(subscription, userId)

  const { data, error } = await supabase
    .from('subscriptions')
    .insert(payload)
    .select()
    .single()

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
  const { error } = await supabase
    .from('subscriptions')
    .delete()
    .eq('id', id)

  if (error) throw error

  return true
}