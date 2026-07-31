import axios from 'axios'

type ApiErrorBody = {
  message?: string
  error?: string
}

export function getApiErrorMessage(error: unknown) {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    return (
      error.response?.data?.message ??
      error.response?.data?.error ??
      error.message ??
      'Request failed'
    )
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Something went wrong'
}
