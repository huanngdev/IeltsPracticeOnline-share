import { useEffect } from 'react'

const appName = 'IELTS Practice'

type DocumentTitleProps = {
  title: string
}

export function DocumentTitle({ title }: DocumentTitleProps) {
  useEffect(() => {
    document.title = title === appName ? appName : `${title} | ${appName}`
  }, [title])

  return null
}
