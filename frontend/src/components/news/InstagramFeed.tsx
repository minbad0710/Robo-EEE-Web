import { useEffect } from 'react'

// Elfsight Instagram feed ("Untitled Instagram Feed" in the Elfsight dashboard). The feed's look and which posts it
// shows are set in Elfsight, not here. To use another feed, change the app id below.
const ELFSIGHT_SCRIPT = 'https://elfsightcdn.com/platform.js'
const ELFSIGHT_APP_ID = '9dece75c-6e3c-487e-b9c6-5c357c695d09'

export default function InstagramFeed() {
  // Elfsight's script finds the widget <div> on the page and fills it in. Load it once, the first time the feed shows.
  useEffect(() => {
    if (document.querySelector(`script[src="${ELFSIGHT_SCRIPT}"]`)) return
    const script = document.createElement('script')
    script.src = ELFSIGHT_SCRIPT
    script.async = true
    document.body.appendChild(script)
  }, [])

  return (
    <section className="page-container py-[56px] md:py-[80px]">
      <div className={`elfsight-app-${ELFSIGHT_APP_ID}`} data-elfsight-app-lazy />
    </section>
  )
}
