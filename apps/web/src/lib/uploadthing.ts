import { genUploader } from 'uploadthing/client'

import { env } from '@/lib/env'

export const { uploadFiles: uploadFilesDirectly } = genUploader({
  url: new URL('/api/uploadthing', env.apiUrl),
  fetch: (input, init) => {
    const requestUrl =
      typeof input === 'string' || input instanceof URL
        ? new URL(input)
        : new URL(input.url)
    const apiUrl = new URL(env.apiUrl)
    const currentCredentials =
      init && 'credentials' in init ? init.credentials : undefined

    return fetch(input, {
      ...init,
      credentials:
        requestUrl.origin === apiUrl.origin ? 'include' : currentCredentials,
    })
  },
})
