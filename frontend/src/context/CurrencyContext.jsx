/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo } from 'react'

const CurrencyContext = createContext(null)

export const formatLKR = (amount) => {
  const numericAmount = Number(amount) || 0
  return `Rs. ${new Intl.NumberFormat('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numericAmount)}`
}

export function CurrencyProvider({ children }) {
  const formatCurrency = useCallback((amount) => formatLKR(amount), [])

  const value = useMemo(() => ({
    currency: 'LKR',
    setCurrency: () => {},
    formatCurrency,
    usdToLkrRate: 1,
  }), [formatCurrency])

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>
}

export function useCurrency() {
  const context = useContext(CurrencyContext)
  if (!context) throw new Error('useCurrency must be used inside CurrencyProvider')
  return context
}

