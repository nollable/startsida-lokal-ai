import { useState, type CSSProperties } from 'react'
import type { Background } from '../lib/background'

type Props = {
  background: Background
  url: string | undefined // saknas medan den stora bilden läses in
}

// Den egna bilden bakom allt. Miniatyren visas direkt och den stora tonas in ovanpå.
export function ImageBackground({ background, url }: Props) {
  const [ready, setReady] = useState<string | null>(null)
  const style = {
    objectPosition: `${background.x}% ${background.y}%`,
    '--blur': `${background.blur}px`,
  } as CSSProperties

  return (
    <div className="image-background" aria-hidden="true">
      <img className="image-background-thumb" src={background.thumb} alt="" style={style} />
      {url && (
        <img
          key={url}
          className={ready === url ? 'image-background-full is-ready' : 'image-background-full'}
          src={url}
          alt=""
          style={style}
          onLoad={() => setReady(url)}
        />
      )}
      <div className="image-background-dim" style={{ opacity: background.dim / 100 }} />
    </div>
  )
}
