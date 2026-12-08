/* eslint-disable react-refresh/only-export-components */
import {
  useCallback,
  createContext,
  useContext,
  useMemo,
  useState,
} from 'react'

const CartContext = createContext(null)

function readSavedCart() {
  try {
    return JSON.parse(
      localStorage.getItem('ember-cart') || '[]',
    )
  } catch {
    localStorage.removeItem('ember-cart')
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readSavedCart)

  const saveItems = useCallback((newItems) => {
    localStorage.setItem(
      'ember-cart',
      JSON.stringify(newItems),
    )

    setItems(newItems)
  }, [])

  const addItem = useCallback((product) => {
    setItems((currentItems) => {
      const existingItem = currentItems.find((item) => item.id === product.id)
      const newItems = existingItem
        ? currentItems.map((item) => item.id === product.id ? { ...item, quantity: Math.min(item.quantity + 1, 20) } : item)
        : [...currentItems, { ...product, quantity: 1 }]
      localStorage.setItem('ember-cart', JSON.stringify(newItems))
      return newItems
    })
  }, [])

  const updateQuantity = useCallback((
    productId,
    quantity,
  ) => {
    if (quantity <= 0) {
      setItems((currentItems) => {
        const newItems = currentItems.filter((item) => item.id !== productId)
        localStorage.setItem('ember-cart', JSON.stringify(newItems))
        return newItems
      })
      return
    }

    setItems((currentItems) => {
      const newItems = currentItems.map((item) =>
        item.id === productId
          ? {
              ...item,
              quantity: Math.min(quantity, 20),
            }
          : item,
      )
      localStorage.setItem('ember-cart', JSON.stringify(newItems))
      return newItems
    })
  }, [])

  const removeItem = useCallback((productId) => {
    setItems((currentItems) => {
      const newItems = currentItems.filter((item) => item.id !== productId)
      localStorage.setItem('ember-cart', JSON.stringify(newItems))
      return newItems
    })
  }, [])

  const clearCart = useCallback(() => {
    saveItems([])
  }, [saveItems])

  const itemCount = items.reduce(
    (total, item) => total + item.quantity,
    0,
  )

  const subtotal = items.reduce(
    (total, item) =>
      total +
      Number(item.price) * item.quantity,
    0,
  )

  const value = useMemo(
    () => ({
      items,
      itemCount,
      subtotal,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [items, itemCount, subtotal, addItem, updateQuantity, removeItem, clearCart],
  )

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)

  if (!context) {
    throw new Error(
      'useCart must be used inside CartProvider',
    )
  }

  return context
}
