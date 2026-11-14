import { applyUrl } from '../../data/site'

// Join Us — call to action under the page intro
export default function ApplyCta() {
  const external = applyUrl.startsWith('http')
  return (
    <div className="mt-[32px] md:mt-[40px]">
      <p className="font-display text-base font-bold text-ink md:text-h4">Ready to compete globally?</p>
      <div className="mt-[16px]">
        <a href={applyUrl} className="btn btn--primary px-[28px]" {...(external && { target: '_blank', rel: 'noreferrer' })}>
          Apply to Team Robo Now
        </a>
      </div>
    </div>
  )
}
