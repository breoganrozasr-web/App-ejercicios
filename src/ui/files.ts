import { isIOS } from './pwa'

/** Guarda un archivo en el móvil. */
export function download(name: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/** Menú de compartir del iPhone o, si no lo hay, archivo descargado. */
export async function shareOrDownload(name: string, content: string, type: string): Promise<'shared' | 'downloaded'> {
  const file = typeof File !== 'undefined' ? new File([content], name, { type }) : null
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (file && isIOS() && nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name })
      return 'shared'
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e
    }
  }
  download(name, content, type)
  return 'downloaded'
}
