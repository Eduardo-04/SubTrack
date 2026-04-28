import { create } from 'zustand'
import { supabase } from '../services/supabase' // Ajusta la ruta
import {
  getSubscriptions,
  createSubscription,
  updateSubscription as updateSubscriptionService,
  deleteSubscription as deleteSubscriptionService,
  confirmPayment as confirmPaymentService,
  getPaymentHistory as getPaymentHistoryService
} from '../services/subscriptions'

const DEFAULT_CATEGORIES = [
  'Entretenimiento',
  'Productividad',
  'Música',
  'Nube',
  'Deportes',
  'Noticias',
  'Educación',
  'Otros',
]

export const useStore = create((set, get) => ({
  // --- ESTADO ---
  subscriptions: [],
  payments: [],
  categories: DEFAULT_CATEGORIES,
  currency: 'MXN',
  userId: null,
  loadingSubscriptions: false,
  loadingPayments: false,

  // --- ACCIONES DE AUTENTICACIÓN ---
  setUserId: (userId) => set({ userId }),
  
  // ✅ NUEVA: Obtener userId automáticamente de Supabase
  getCurrentUserId: async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      set({ userId: user.id })
      return user.id
    }
    return null
  },

  // --- CARGA INICIAL ---
  loadSubscriptions: async () => {
    set({ loadingSubscriptions: true })
    try {
      // ✅ Auto-obtener userId si no existe
      let userId = get().userId
      if (!userId) {
        userId = await get().getCurrentUserId()
      }
      
      const data = await getSubscriptions()
      set({
        subscriptions: data,
        loadingSubscriptions: false,
      })
      return data
    } catch (error) {
      console.error('Error cargando suscripciones:', error)
      set({ loadingSubscriptions: false })
      throw error
    }
  },

  // --- ACCIONES DE SUSCRIPCIONES ---
  addSubscription: async (subscription, userId) => {
    const created = await createSubscription(subscription, userId)
    set((state) => ({
      subscriptions: [created, ...state.subscriptions],
    }))
    return created
  },

  updateSubscription: async (subscription) => {
    const updated = await updateSubscriptionService(subscription)
    set((state) => ({
      subscriptions: state.subscriptions.map((s) =>
        s.id === updated.id ? updated : s
      ),
    }))
    return updated
  },

  deleteSubscription: async (id) => {
    await deleteSubscriptionService(id)
    set((state) => ({
      subscriptions: state.subscriptions.filter((s) => s.id !== id),
    }))
  },

  // --- 🚀 ACCIONES DEL TIMELINE (PAGOS) ---
  
  confirmPayment: async (subscription, userId) => {
    // ✅ Si no se pasa userId, intentar obtenerlo automáticamente
    let currentUserId = userId || get().userId
    if (!currentUserId) {
      currentUserId = await get().getCurrentUserId()
    }
    
    if (!currentUserId) {
      throw new Error('Usuario no autenticado. No se puede confirmar el pago.')
    }
    
    try {
      const updatedSubscription = await confirmPaymentService(subscription, currentUserId)
      
      set((state) => ({
        subscriptions: state.subscriptions.map((s) =>
          s.id === updatedSubscription.id ? updatedSubscription : s
        )
      }))

      await get().fetchPaymentHistory()
      
      return updatedSubscription
    } catch (error) {
      console.error('Error al confirmar pago:', error)
      throw error
    }
  },

  fetchPaymentHistory: async () => {
    set({ loadingPayments: true })
    try {
      const data = await getPaymentHistoryService()
      set({ 
        payments: data, 
        loadingPayments: false 
      })
      return data
    } catch (error) {
      console.error('Error cargando historial de pagos:', error)
      set({ loadingPayments: false })
      throw error
    }
  },

  // --- GESTIÓN DE CATEGORÍAS Y PREFERENCIAS ---
  addCategory: (cat) =>
    set((state) => ({
      categories: state.categories.includes(cat)
        ? state.categories
        : [...state.categories, cat],
    })),

  removeCategory: (cat) =>
    set((state) => ({
      categories: state.categories.filter((c) => c !== cat),
    })),

  setCurrency: (currency) => set({ currency }),

  // --- LIMPIEZA ---
  clearSubscriptions: () => set({ subscriptions: [] }),

  clearAll: () => set({ 
    subscriptions: [],
    payments: [],
    categories: DEFAULT_CATEGORIES,
    currency: 'MXN',
    userId: null
  }),
}))