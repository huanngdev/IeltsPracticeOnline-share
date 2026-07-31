import axios from 'axios'

import { env } from '@/lib/env'

export const api = axios.create({
  baseURL: env.apiUrl,
  timeout: 30_000,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      return Promise.reject(error)
    }

    return Promise.reject(new Error('Unexpected API error'))
  },
)
