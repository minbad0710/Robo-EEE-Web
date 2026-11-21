import { githubOrgUrl, openSourceForks, openSourceGroups } from '../../data/site'
import SocialIcon from '../SocialIcon'

const repoUrl = (repo: string) => `${githubOrgUrl}/${repo}`

// Technology page: the team's code on GitHub, in groups (data: openSourceGroups and openSourceForks in site.ts).
// Each card opens its repository; forks of other people's projects are only credited in a line underneath.
export default function OpenSource() {
  return (
    <section className="page-container py-[64px] md:py-[96px]">
      <h2 className="display-heading text-h2">Open Source</h2>

      {openSourceGroups.map((group) => (
        <div key={group.title} className="mt-[40px] md:mt-[48px]">
          <h3 className="display-heading text-h4">{group.title}</h3>
          <p className="mt-[8px] max-w-[640px] text-sm leading-relaxed text-body">{group.description}</p>
          <ul className="mt-[24px] grid gap-[16px] md:grid-cols-2 lg:grid-cols-3">
            {group.repos.map((item) => (
              <li key={item.repo} data-aos="fade-up">
                <a href={repoUrl(item.repo)} target="_blank" rel="noreferrer" className="repo-card">
                  <span className="repo-card__name">
                    <SocialIcon name="github" className="size-[16px] shrink-0" />
                    {item.repo}
                  </span>
                  <span className="repo-card__description">{item.description}</span>
                  <span className="repo-card__meta">
                    {[item.language, item.license && `${item.license} licence`, item.origin && `from ${item.origin}`]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}

      <p className="mt-[40px] max-w-[760px] text-sm leading-relaxed text-muted">
        We also keep forks of the projects we build on:{' '}
        {openSourceForks.map((fork, index) => (
          <span key={fork.upstream}>
            {index > 0 && (index === openSourceForks.length - 1 ? ' and ' : ', ')}
            {fork.label} (
            <a href={`https://github.com/${fork.upstream}`} target="_blank" rel="noreferrer" className="text-primary-dark underline-offset-4 hover:underline">
              {fork.upstream}
            </a>
            )
          </span>
        ))}
        .
      </p>

      <a href={githubOrgUrl} target="_blank" rel="noreferrer" className="btn btn--outline mt-[32px]">
        <SocialIcon name="github" className="size-[16px]" />
        All repositories on GitHub
      </a>
    </section>
  )
}
