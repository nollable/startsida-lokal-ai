import { useEffect, useEffectEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'

type Props = {
  onFile: (file: File) => Promise<void> // kastar ett fel med en text som kan visas
}

// Släpp en bild var som helst på sidan för att använda den som bakgrund.
// Dialogerna sköter sina egna filer.
export function BackgroundDrop({ onFile }: Props) {
  const { t } = useTranslation()
  const [over, setOver] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDrop = useEffectEvent(async (file: File) => {
    try {
      await onFile(file)
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : t('error.imageUnreadable'))
    }
  })

  useEffect(() => {
    const accepts = (e: DragEvent) =>
      Boolean(e.dataTransfer?.types.includes('Files')) && !document.querySelector('dialog[open]')

    function onDragOver(e: DragEvent) {
      if (!accepts(e)) return
      e.preventDefault() // annars öppnar webbläsaren filen
      setOver(true)
    }
    function onDragLeave(e: DragEvent) {
      if (e.relatedTarget === null) setOver(false) // lämnade fönstret
    }
    function onDrop(e: DragEvent) {
      setOver(false)
      if (!accepts(e)) return
      e.preventDefault()
      const file = e.dataTransfer?.files[0]
      if (file) void handleDrop(file)
    }

    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [])

  // Felet försvinner av sig självt
  useEffect(() => {
    if (!error) return
    const timer = setTimeout(() => setError(null), 6000)
    return () => clearTimeout(timer)
  }, [error])

  return (
    <>
      {over && (
        <div className="background-drop">
          <span>
            <i className="fa-solid fa-image" aria-hidden="true"></i> {t('background.drop')}
          </span>
        </div>
      )}
      {error && (
        <p className="background-drop-error" role="alert">
          {error}
        </p>
      )}
    </>
  )
}
