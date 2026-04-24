import { create } from 'zustand'
import {
  getSubscriptions,
  createSubscription,
  updateSubscription as updateSubscriptionService,
  deleteSubscription as deleteSubscriptionService,
} from '../services/subscriptions'

export const useStore = create((set, get) => ({
  subscriptions: [],
  categories: [
    'Entretenimiento',
    'Productividad',
    'Música',
    'Nube',
    'Deportes',
    'Noticias',
    'Educación',
    'Otros',
  ],
  currency: 'MXN',
  loadingSubscriptions: false,

  loadSubscriptions: async () => {
    set({ loadingSubscriptions: true })
    try {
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

  clearSubscriptions: () => set({ subscriptions: [] }),
}))