import { useEffect, useRef } from 'react'
import { contactLinks } from '../../data/site'

// Elfsight Instagram feed ("Untitled Instagram Feed" in the Elfsight dashboard). The feed's look and which posts it
// shows are set in Elfsight, not here. To use another feed, change the app id below.
const ELFSIGHT_SCRIPT = 'https://elfsightcdn.com/platform.js'
const ELFSIGHT_APP_ID = '9dece75c-6e3c-487e-b9c6-5c357c695d09'
const instagramUrl = contactLinks.find((link) => link.icon === 'instagram')?.href ?? 'https://www.instagram.com/robo_at_eee/'

export default function InstagramFeed() {
  const hostRef = useRef<HTMLDivElement>(null)

  // Elfsight's script finds the widget <div> on the page and rebuilds it with the feed. That <div> is created here
  // rather than rendered by React: React never touches what's inside `host`, so it can't end up with a second feed
  // next to the one Elfsight built (which happened on hot reloads). The script is loaded once.
  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const widget = document.createElement('div')
    widget.className = `elfsight-app-${ELFSIGHT_APP_ID}`
    widget.setAttribute('data-elfsight-app-lazy', '')
    host.replaceChildren(widget)

    if (!document.querySelector(`script[src="${ELFSIGHT_SCRIPT}"]`)) {
      const script = document.createElement('script')
      script.src = ELFSIGHT_SCRIPT
      script.async = true
      document.body.appendChild(script)
    }
    return () => host.replaceChildren()
  }, [])

  return (
    <section className="page-container py-[56px] md:py-[80px]">
      {/* Always shown, so the section isn't empty while the widget loads (or if it can't load) */}
      <div className="mb-[32px] text-center md:mb-[40px]">
        <h2 className="display-heading text-h2">Don&rsquo;t Miss Our Latest Events</h2>
        <p className="mx-auto mt-[16px] max-w-[600px] leading-relaxed text-body">
          Competition runs, workshops and behind-the-scenes moments from the lab, posted first on{' '}
          <a href={instagramUrl} target="_blank" rel="noreferrer" className="font-medium text-primary-dark underline-offset-4 hover:underline">
            @robo_at_eee
          </a>
          .
        </p>
      </div>
      <div ref={hostRef} />
    </section>
  )
}
