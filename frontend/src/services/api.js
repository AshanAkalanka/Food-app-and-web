import axios from 'axios'

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    'http://localhost:5184/api',
})

api.interceptors.request.use((config) => {
  try {
    const savedAuth = JSON.parse(
      localStorage.getItem('ember-auth') || 'null',
    )

    if (savedAuth?.token) {
      config.headers.Authorization =
        `Bearer ${savedAuth.token}`
    }
  } catch {
    localStorage.removeItem('ember-auth')
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('ember-auth')
      window.dispatchEvent(new Event('morning-mug-auth-expired'))
    }

    return Promise.reject(error)
  },
)

export default api
