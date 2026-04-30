import { useEffect, useMemo, useState } from 'react'
import { useStore } from '../store/useStore'
import { formatDate, formatCurrency } from '../lib/utils'
import { 
  Clock, CreditCard, ArrowDownRight, Calendar as CalendarIcon, 
  CheckCircle, TrendingUp, Wallet, Filter, ChevronDown, 
  PieChart, BarChart3, Download, Share2, Award, 
  Zap, Target, Percent, DollarSign, Calendar, 
  Sparkles, X, Link as LinkIcon
} from 'lucide-react'

const APP_URL = 'https://subtrack.gincode.net/'
const APP_NAME = 'SubTrack'

export default function Timeline() {
  const { payments, fetchPaymentHistory, loadingPayments, currency } = useStore()
  const [filterCategory, setFilterCategory] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [viewMode, setViewMode] = useState('list') // list, chart, stats
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [showInsights, setShowInsights] = useState(true)

  useEffect(() => {
    fetchPaymentHistory()
  }, [fetchPaymentHistory])

  // Obtener años disponibles
  const availableYears = useMemo(() => {
    const years = new Set(payments.map(p => new Date(p.paidAt).getFullYear()))
    return Array.from(years).sort((a, b) => b - a)
  }, [payments])

  // Obtener categorías únicas
  const categories = useMemo(() => {
    const cats = new Set(payments.map(p => p.category).filter(Boolean))
    return Array.from(cats)
  }, [payments])

  // Filtrar pagos por categoría y año
  const filteredPayments = useMemo(() => {
    let filtered = payments
    if (filterCategory) filtered = filtered.filter(p => p.category === filterCategory)
    filtered = filtered.filter(p => new Date(p.paidAt).getFullYear() === selectedYear)
    return filtered
  }, [payments, filterCategory, selectedYear])

  // Calcular estadísticas generales
  const stats = useMemo(() => {
    const total = filteredPayments.reduce((sum, p) => sum + p.amount, 0)
    const average = total / (filteredPayments.length || 1)
    const currentMonth = new Date().getMonth()
    const currentYear = new Date().getFullYear()
    const thisMonthTotal = filteredPayments.filter(p => {
      const date = new Date(p.paidAt)
      return date.getMonth() === currentMonth && date.getFullYear() === currentYear
    }).reduce((sum, p) => sum + p.amount, 0)
    
    // Categoría más gastada
    const categorySpending = {}
    filteredPayments.forEach(p => {
      const cat = p.category || 'Sin categoría'
      categorySpending[cat] = (categorySpending[cat] || 0) + p.amount
    })
    const topCategory = Object.entries(categorySpending).sort((a, b) => b[1] - a[1])[0]
    
    // Servicio más caro
    const serviceSpending = {}
    filteredPayments.forEach(p => {
      serviceSpending[p.name] = (serviceSpending[p.name] || 0) + p.amount
    })
    const topService = Object.entries(serviceSpending).sort((a, b) => b[1] - a[1])[0]
    
    return { 
      total, average, thisMonthTotal, 
      count: filteredPayments.length,
      topCategory: topCategory ? { name: topCategory[0], amount: topCategory[1] } : null,
      topService: topService ? { name: topService[0], amount: topService[1] } : null
    }
  }, [filteredPayments])

  // Datos para gráfica de gastos por mes
  const monthlyData = useMemo(() => {
    const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
    const data = months.map((month, index) => {
      const total = filteredPayments.filter(p => {
        const date = new Date(p.paidAt)
        return date.getMonth() === index && date.getFullYear() === selectedYear
      }).reduce((sum, p) => sum + p.amount, 0)
      return { month, total, index }
    })
    const maxTotal = Math.max(...data.map(d => d.total), 1)
    return { data, maxTotal }
  }, [filteredPayments, selectedYear])

  // Datos para gráfica de categorías
  const categoryData = useMemo(() => {
    const cats = {}
    filteredPayments.forEach(p => {
      const cat = p.category || 'Sin categoría'
      cats[cat] = (cats[cat] || 0) + p.amount
    })
    const sorted = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 5)
    const maxAmount = Math.max(...sorted.map(([, amount]) => amount), 1)
    return { data: sorted, maxAmount }
  }, [filteredPayments])

  // Insights inteligentes
  const insights = useMemo(() => {
    const insightsList = []
    
    if (stats.count > 0) {
      insightsList.push({
        icon: <Target size={16} />,
        text: `Has realizado ${stats.count} pagos en ${selectedYear}`,
        color: '#6366f1'
      })
      
      if (stats.topCategory) {
        insightsList.push({
          icon: <PieChart size={16} />,
          text: `Tu categoría más gastada es "${stats.topCategory.name}" con ${formatCurrency(stats.topCategory.amount, currency)}`,
          color: '#10b981'
        })
      }
      
      if (stats.topService) {
        insightsList.push({
          icon: <Award size={16} />,
          text: `Tu suscripción más cara es "${stats.topService.name}" con ${formatCurrency(stats.topService.amount, currency)}`,
          color: '#f59e0b'
        })
      }
      
      // Comparación con mes anterior
      const currentMonth = new Date().getMonth()
      const currentMonthTotal = monthlyData.data[currentMonth]?.total || 0
      const previousMonthTotal = monthlyData.data[currentMonth - 1]?.total || 0
      if (previousMonthTotal > 0) {
        const diff = ((currentMonthTotal - previousMonthTotal) / previousMonthTotal * 100).toFixed(0)
        if (parseFloat(diff) !== 0) {
          insightsList.push({
            icon: parseFloat(diff) > 0 ? <TrendingUp size={16} /> : <Zap size={16} />,
            text: `Este mes gastaste ${Math.abs(diff)}% ${parseFloat(diff) > 0 ? 'más' : 'menos'} que el mes anterior`,
            color: parseFloat(diff) > 0 ? '#ef4444' : '#10b981'
          })
        }
      }
    }
    
    return insightsList
  }, [stats, monthlyData, selectedYear, currency])

  // Agrupar pagos por mes y año
  const groupedPayments = useMemo(() => {
    const groups = {}
    filteredPayments.forEach(p => {
      const date = new Date(p.paidAt + 'T00:00:00')
      const monthYear = date.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' })
      if (!groups[monthYear]) groups[monthYear] = []
      groups[monthYear].push(p)
    })
    return Object.entries(groups)
  }, [filteredPayments])

  // Exportar datos a CSV con crédito
  const exportToCSV = () => {
    const headers = ['Fecha', 'Suscripción', 'Categoría', 'Monto', 'Moneda']
    const rows = filteredPayments.map(p => [
      formatDate(p.paidAt),
      p.name,
      p.category || 'Sin categoría',
      p.amount,
      currency
    ])
    
    // Agregar filas de crédito al final
    const creditRows = [
      ['', '', '', '', ''],
      ['', '', `Exportado con ${APP_NAME} - ${APP_URL}`, '', '']
    ]
    
    const csvContent = [headers, ...rows, ...creditRows].map(row => row.join(',')).join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.href = url
    link.setAttribute('download', `historial_pagos_${selectedYear}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Compartir resumen con link
  const shareSummary = async () => {
    const summary = `📊 *Resumen de pagos ${selectedYear}* 📊\n\n` +
      `💰 Total gastado: ${formatCurrency(stats.total, currency)}\n` +
      `📦 Total pagos: ${stats.count}\n` +
      `⭐ Promedio: ${formatCurrency(stats.average, currency)}\n` +
      `🏆 Categoría top: ${stats.topCategory?.name || 'N/A'}\n\n` +
      `📅 Este mes: ${formatCurrency(stats.thisMonthTotal, currency)}\n\n` +
      `📱 Gestiona tus suscripciones con ${APP_NAME}\n` +
      `🔗 ${APP_URL}`
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Mi resumen de suscripciones - ${APP_NAME}`,
          text: summary,
          url: APP_URL
        })
      } catch (err) {
        console.log('Error al compartir:', err)
        await navigator.clipboard.writeText(summary)
        alert('✅ Resumen copiado al portapapeles')
      }
    } else {
      await navigator.clipboard.writeText(summary)
      alert('✅ Resumen copiado al portapapeles')
    }
  }

  // Copiar link de la app
  const copyAppLink = async () => {
    await navigator.clipboard.writeText(APP_URL)
    alert('✅ Link de SubTrack copiado al portapapeles')
  }

  if (loadingPayments && payments.length === 0) {
    return (
      <div style={{ 
        display: 'flex', 
        height: '60vh', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center',
        color: 'var(--color-text-muted)',
        gap: '1rem'
      }}>
        <Clock size={32} style={{ animation: 'spin 1s linear infinite' }} />
        <p>Cargando historial de pagos...</p>
        <style>{`
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    )
  }

  return (
    <div style={{ padding: '1.5rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <header style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ 
              fontSize: '1.5rem', 
              fontWeight: 800, 
              color: 'var(--color-text)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <Clock size={24} style={{ color: 'var(--color-primary)' }} />
              Historial de Pagos
            </h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
              Analiza y gestiona todos tus pagos confirmados
            </p>
          </div>
          
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {/* Selector de año */}
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              style={{
                padding: '0.5rem 0.75rem',
                background: 'var(--color-surface)',
                border: '1px solid var(--color-divider)',
                borderRadius: '0.5rem',
                color: 'var(--color-text)',
                fontSize: '0.875rem',
                cursor: 'pointer'
              }}
            >
              {availableYears.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>

            {/* Botones de vista */}
            <div style={{ display: 'flex', background: 'var(--color-surface)', borderRadius: '0.5rem', border: '1px solid var(--color-divider)', overflow: 'hidden' }}>
              <button
                onClick={() => setViewMode('list')}
                style={{
                  padding: '0.5rem 0.75rem',
                  background: viewMode === 'list' ? 'var(--color-primary)' : 'transparent',
                  color: viewMode === 'list' ? 'white' : 'var(--color-text-muted)',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  transition: 'all 0.2s'
                }}
              >
                Lista
              </button>
              <button
                onClick={() => setViewMode('chart')}
                style={{
                  padding: '0.5rem 0.75rem',
                  background: viewMode === 'chart' ? 'var(--color-primary)' : 'transparent',
                  color: viewMode === 'chart' ? 'white' : 'var(--color-text-muted)',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  transition: 'all 0.2s'
                }}
              >
                Gráficas
              </button>
              <button
                onClick={() => setViewMode('stats')}
                style={{
                  padding: '0.5rem 0.75rem',
                  background: viewMode === 'stats' ? 'var(--color-primary)' : 'transparent',
                  color: viewMode === 'stats' ? 'white' : 'var(--color-text-muted)',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  transition: 'all 0.2s'
                }}
              >
                Estadísticas
              </button>
            </div>

            {/* Botones de acción */}
            <button
              onClick={exportToCSV}
              style={{
                padding: '0.5rem 0.75rem',
                background: 'var(--color-surface)',
                border: '1px solid var(--color-divider)',
                borderRadius: '0.5rem',
                color: 'var(--color-text-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.75rem'
              }}
              title="Exportar a CSV"
            >
              <Download size={14} />
              Exportar
            </button>
            
            <button
              onClick={shareSummary}
              style={{
                padding: '0.5rem 0.75rem',
                background: 'var(--color-surface)',
                border: '1px solid var(--color-divider)',
                borderRadius: '0.5rem',
                color: 'var(--color-text-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.75rem'
              }}
              title="Compartir resumen"
            >
              <Share2 size={14} />
              Compartir
            </button>

            <button
              onClick={copyAppLink}
              style={{
                padding: '0.5rem 0.75rem',
                background: 'var(--color-surface)',
                border: '1px solid var(--color-divider)',
                borderRadius: '0.5rem',
                color: 'var(--color-text-muted)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.75rem'
              }}
              title="Copiar link de SubTrack"
            >
              <LinkIcon size={14} />
              Link
            </button>

            {/* Botón filtro */}
            {categories.length > 0 && (
              <button
                onClick={() => setShowFilters(!showFilters)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.5rem 0.75rem',
                  background: filterCategory ? 'var(--color-primary)' : 'var(--color-surface)',
                  border: '1px solid var(--color-divider)',
                  borderRadius: '0.5rem',
                  color: filterCategory ? 'white' : 'var(--color-text-muted)',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <Filter size={14} />
                {filterCategory ? filterCategory : 'Filtrar'}
                {filterCategory && (
                  <X size={12} onClick={(e) => {
                    e.stopPropagation()
                    setFilterCategory('')
                  }} />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Filtros expandidos */}
        {showFilters && (
          <div style={{
            marginTop: '1rem',
            padding: '1rem',
            background: 'var(--color-surface)',
            border: '1px solid var(--color-divider)',
            borderRadius: '0.75rem',
          }}>
            <label style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginBottom: '0.5rem', display: 'block' }}>
              Filtrar por categoría
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <button
                onClick={() => setFilterCategory('')}
                style={{
                  padding: '0.25rem 0.75rem',
                  background: !filterCategory ? 'var(--color-primary)' : 'var(--color-surface-2)',
                  border: '1px solid var(--color-divider)',
                  borderRadius: '2rem',
                  fontSize: '0.75rem',
                  color: !filterCategory ? 'white' : 'var(--color-text)',
                  cursor: 'pointer'
                }}
              >
                Todas
              </button>
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setFilterCategory(cat)}
                  style={{
                    padding: '0.25rem 0.75rem',
                    background: filterCategory === cat ? 'var(--color-primary)' : 'var(--color-surface-2)',
                    border: '1px solid var(--color-divider)',
                    borderRadius: '2rem',
                    fontSize: '0.75rem',
                    color: filterCategory === cat ? 'white' : 'var(--color-text)',
                    cursor: 'pointer'
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* Insights Banner */}
      {showInsights && insights.length > 0 && (
        <div style={{
          background: 'linear-gradient(135deg, color-mix(in oklch, var(--color-primary) 15%, var(--color-surface)) 0%, color-mix(in oklch, var(--color-primary) 8%, var(--color-surface)) 100%)',
          border: '1px solid color-mix(in oklch, var(--color-primary) 20%, transparent)',
          borderRadius: '1rem',
          padding: '1rem',
          marginBottom: '1.5rem',
          position: 'relative'
        }}>
          <button
            onClick={() => setShowInsights(false)}
            style={{
              position: 'absolute',
              top: '0.5rem',
              right: '0.5rem',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--color-text-muted)'
            }}
          >
            <X size={14} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
            <Sparkles size={16} style={{ color: 'var(--color-primary)' }} />
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-primary)', textTransform: 'uppercase' }}>
              Insights Inteligentes
            </span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            {insights.map((insight, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--color-text)' }}>
                <span style={{ color: insight.color }}>{insight.icon}</span>
                <span>{insight.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Stats Cards */}
      {filteredPayments.length > 0 && viewMode !== 'stats' && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem'
        }}>
          <div style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-divider)',
            borderRadius: '1rem',
            padding: '1rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <Wallet size={16} style={{ color: 'var(--color-primary)' }} />
              <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Total gastado</span>
            </div>
            <p style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-text)' }}>
              {formatCurrency(stats.total, currency)}
            </p>
            <p style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>{stats.count} pagos</p>
          </div>

          <div style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-divider)',
            borderRadius: '1rem',
            padding: '1rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <Target size={16} style={{ color: 'var(--color-primary)' }} />
              <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Promedio por pago</span>
            </div>
            <p style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-text)' }}>
              {formatCurrency(stats.average, currency)}
            </p>
          </div>

          <div style={{
            background: 'color-mix(in oklch, var(--color-primary) 10%, var(--color-surface))',
            border: '1px solid color-mix(in oklch, var(--color-primary) 20%, transparent)',
            borderRadius: '1rem',
            padding: '1rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <Calendar size={16} style={{ color: 'var(--color-primary)' }} />
              <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Este mes</span>
            </div>
            <p style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--color-text)' }}>
              {formatCurrency(stats.thisMonthTotal, currency)}
            </p>
          </div>

          {stats.topCategory && (
            <div style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-divider)',
              borderRadius: '1rem',
              padding: '1rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <PieChart size={16} style={{ color: '#10b981' }} />
                <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Top categoría</span>
              </div>
              <p style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-text)' }}>
                {stats.topCategory.name}
              </p>
              <p style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                {formatCurrency(stats.topCategory.amount, currency)}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Vista de Gráficas */}
      {viewMode === 'chart' && filteredPayments.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2rem' }}>
          {/* Gráfica de barras - Gastos por mes */}
          <div style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-divider)',
            borderRadius: '1rem',
            padding: '1.5rem'
          }}>
            <h3 style={{ fontSize: '0.875rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BarChart3 size={16} style={{ color: 'var(--color-primary)' }} />
              Gastos mensuales - {selectedYear}
            </h3>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem', height: '200px' }}>
              {monthlyData.data.map((item, idx) => {
                const height = (item.total / monthlyData.maxTotal) * 180
                return (
                  <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{
                      width: '100%',
                      height: `${height}px`,
                      background: `linear-gradient(180deg, var(--color-primary) 0%, color-mix(in oklch, var(--color-primary) 50%, transparent) 100%)`,
                      borderRadius: '0.5rem',
                      transition: 'height 0.3s ease',
                      cursor: 'pointer',
                      position: 'relative'
                    }}>
                      {item.total > 0 && (
                        <div style={{
                          position: 'absolute',
                          top: '-1.25rem',
                          left: '50%',
                          transform: 'translateX(-50%)',
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          color: 'var(--color-primary)',
                          whiteSpace: 'nowrap'
                        }}>
                          {formatCurrency(item.total, currency)}
                        </div>
                      )}
                    </div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>{item.month}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Gráfica de categorías */}
          <div style={{
            background: 'var(--color-surface)',
            border: '1px solid var(--color-divider)',
            borderRadius: '1rem',
            padding: '1.5rem'
          }}>
            <h3 style={{ fontSize: '0.875rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <PieChart size={16} style={{ color: 'var(--color-primary)' }} />
              Gastos por categoría
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {categoryData.data.map(([cat, amount], idx) => {
                const percentage = (amount / stats.total) * 100
                const colors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6']
                return (
                  <div key={idx}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                      <span style={{ color: 'var(--color-text)' }}>{cat}</span>
                      <span style={{ color: 'var(--color-text-muted)' }}>
                        {formatCurrency(amount, currency)} ({percentage.toFixed(1)}%)
                      </span>
                    </div>
                    <div style={{
                      height: '8px',
                      background: 'var(--color-surface-2)',
                      borderRadius: '0.5rem',
                      overflow: 'hidden'
                    }}>
                      <div style={{
                        width: `${percentage}%`,
                        height: '100%',
                        background: colors[idx % colors.length],
                        borderRadius: '0.5rem',
                        transition: 'width 0.5s ease'
                      }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Vista de Estadísticas Detalladas */}
      {viewMode === 'stats' && filteredPayments.length > 0 && (
        <div style={{
          background: 'var(--color-surface)',
          border: '1px solid var(--color-divider)',
          borderRadius: '1rem',
          padding: '1.5rem',
          marginBottom: '2rem'
        }}>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp size={16} style={{ color: 'var(--color-primary)' }} />
            Estadísticas Detalladas - {selectedYear}
          </h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ padding: '0.75rem', background: 'var(--color-surface-2)', borderRadius: '0.75rem' }}>
              <p style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Gasto mensual promedio</p>
              <p style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text)' }}>
                {formatCurrency(stats.total / 12, currency)}
              </p>
            </div>
            <div style={{ padding: '0.75rem', background: 'var(--color-surface-2)', borderRadius: '0.75rem' }}>
              <p style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Pagos más frecuente</p>
              <p style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-text)' }}>
                {monthlyData.data.reduce((max, curr) => curr.total > max.total ? curr : max, { month: '', total: 0 }).month || 'N/A'}
              </p>
            </div>
            <div style={{ padding: '0.75rem', background: 'var(--color-surface-2)', borderRadius: '0.75rem' }}>
              <p style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Total de servicios</p>
              <p style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text)' }}>
                {new Set(filteredPayments.map(p => p.name)).size}
              </p>
            </div>
            <div style={{ padding: '0.75rem', background: 'var(--color-surface-2)', borderRadius: '0.75rem' }}>
              <p style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', marginBottom: '0.25rem' }}>Mayor pago único</p>
              <p style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-text)' }}>
                {formatCurrency(Math.max(...filteredPayments.map(p => p.amount), 0), currency)}
              </p>
            </div>
          </div>

          {/* Top 5 servicios más caros */}
          <div>
            <h4 style={{ fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--color-text-muted)' }}>
              Top 5 servicios con mayor gasto
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {Object.entries(
                filteredPayments.reduce((acc, p) => {
                  acc[p.name] = (acc[p.name] || 0) + p.amount
                  return acc
                }, {})
              )
                .sort((a, b) => b[1] - a[1])
                .slice(0, 5)
                .map(([name, amount], idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid var(--color-divider)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--color-primary)' }}>#{idx + 1}</span>
                      <span style={{ fontSize: '0.875rem', color: 'var(--color-text)' }}>{name}</span>
                    </div>
                    <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)' }}>
                      {formatCurrency(amount, currency)}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Lista de pagos */}
      {viewMode === 'list' && (
        <>
          {!filteredPayments.length ? (
            <div style={{
              background: 'var(--color-surface)',
              border: '2px dashed var(--color-divider)',
              borderRadius: '1.5rem',
              padding: '3rem',
              textAlign: 'center'
            }}>
              <div style={{
                width: 64,
                height: 64,
                background: 'var(--color-surface-2)',
                borderRadius: '2rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem'
              }}>
                <CreditCard size={32} style={{ color: 'var(--color-text-muted)' }} />
              </div>
              <h3 style={{ color: 'var(--color-text)', fontWeight: 600, marginBottom: '0.25rem' }}>
                {filterCategory ? 'No hay pagos en esta categoría' : 'Aún no hay registros'}
              </h3>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
                {filterCategory 
                  ? 'Prueba con otra categoría o limpia el filtro'
                  : 'Confirma tu primer pago desde el Dashboard para verlo aquí'}
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              {groupedPayments.map(([month, items]) => (
                <section key={month}>
                  {/* Separador de Mes */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                    <h2 style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                      color: 'var(--color-primary)',
                      background: 'color-mix(in oklch, var(--color-primary) 10%, transparent)',
                      padding: '0.25rem 0.75rem',
                      borderRadius: '2rem'
                    }}>
                      {month}
                    </h2>
                    <div style={{ height: '1px', flex: 1, background: 'var(--color-divider)' }} />
                  </div>

                  {/* Lista de Movimientos */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {items.map((payment) => (
                      <div 
                        key={payment.id} 
                        style={{
                          background: 'var(--color-surface)',
                          border: '1px solid var(--color-divider)',
                          borderRadius: '1rem',
                          padding: '1rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '1rem',
                          transition: 'all 0.2s',
                          cursor: 'default',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateX(4px)'
                          e.currentTarget.style.borderColor = 'var(--color-primary)'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateX(0)'
                          e.currentTarget.style.borderColor = 'var(--color-divider)'
                        }}
                      >
                        {/* Icono */}
                        <div style={{
                          width: 44,
                          height: 44,
                          borderRadius: '0.75rem',
                          background: 'color-mix(in oklch, var(--color-primary) 10%, var(--color-surface-2))',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}>
                          <ArrowDownRight size={20} style={{ color: 'var(--color-primary)' }} />
                        </div>

                        {/* Info */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{
                            fontSize: '0.9375rem',
                            fontWeight: 700,
                            color: 'var(--color-text)',
                            margin: 0,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap'
                          }}>
                            {payment.name}
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                            <CalendarIcon size={12} style={{ color: 'var(--color-text-muted)' }} />
                            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                              {formatDate(payment.paidAt)}
                            </span>
                            {payment.category && (
                              <>
                                <span style={{ width: 3, height: 3, borderRadius: '50%', background: 'var(--color-text-muted)' }} />
                                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                                  {payment.category}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Monto y estado */}
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <p style={{
                            fontSize: '1rem',
                            fontWeight: 800,
                            color: 'var(--color-text)',
                            margin: 0
                          }}>
                            -{formatCurrency(payment.amount, currency)}
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.25rem', justifyContent: 'flex-end' }}>
                            <CheckCircle size={10} style={{ color: '#10b981' }} />
                            <span style={{ fontSize: '0.65rem', fontWeight: 600, color: '#10b981', textTransform: 'uppercase' }}>
                              Confirmado
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      {/* Footer con crédito */}
      <div style={{
        marginTop: '2rem',
        paddingTop: '1rem',
        borderTop: '1px solid var(--color-divider)',
        textAlign: 'center',
        fontSize: '0.7rem',
        color: 'var(--color-text-muted)'
      }}>
        <p>
          Gestionado con <strong style={{ color: 'var(--color-primary)' }}>{APP_NAME}</strong> •{' '}
          <a 
            href={APP_URL} 
            target="_blank" 
            rel="noopener noreferrer"
            style={{ color: 'var(--color-primary)', textDecoration: 'none' }}
          >
            {APP_URL}
          </a>
        </p>
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}