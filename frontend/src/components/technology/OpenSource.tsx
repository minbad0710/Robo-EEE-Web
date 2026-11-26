import { softwarePortal } from '../../data/site'

// Technology page: points to the team's software release portal, which lists and documents all the public code
// (data: softwarePortal in site.ts)
export default function OpenSource() {
  return (
    <section className="page-container py-[64px] md:py-[96px]">
      <h2 className="display-heading text-h2">Open Source</h2>
      <p className="mt-[16px] max-w-[720px] leading-relaxed text-body">{softwarePortal.intro}</p>
      <a href={softwarePortal.url} target="_blank" rel="noreferrer" className="btn btn--primary mt-[28px]">
        Visit our Software Release Portal <span aria-hidden="true">↗</span>
      </a>
    </section>
  )
}
