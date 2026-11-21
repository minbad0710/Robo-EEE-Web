import inhousePoster from '../../assets/technology/inhouse-poster.webp'
import jackalPoster from '../../assets/technology/jackal-poster.webp'
import r1Poster from '../../assets/technology/r1-poster.webp'
import { clearpathJackal, galaxeaR1, inhouseRobot, type RobotModel } from '../../data/robots'
import { platforms } from '../../data/site'
import RobotViewer from '../robot/RobotViewer'

// `stage` sizes the 3D view: 'tall' (default) for a standing robot, 'wide' (4:3) for a low, wide one
type Visual = { src: string; alt: string; model?: RobotModel; stage?: 'tall' | 'wide' }

// Picture for each robot in `platforms`, by name; a robot not listed here has no picture yet (the text then takes
// the full width). `model` shows an interactive 3D model instead, with `src` as its poster and fallback: a render of
// the model itself (yarn render:posters, tools/render-posters.mjs). The pictures deployment-1.webp (Jackal),
// deployment-2.webp (R1) and deployment-3.webp (in-house robot) aren't used at the moment.
const visuals: Record<string, Visual> = {
  'In-House Built Robot': { src: inhousePoster, alt: 'Team Robo@EEE in-house mobile manipulator with two arms on a linear lifter', model: inhouseRobot },
  'Galaxea R1': { src: r1Poster, alt: 'Galaxea R1 dual-arm mobile humanoid robot', model: galaxeaR1 },
  'Clearpath Jackal': { src: jackalPoster, alt: 'Clearpath Jackal four-wheeled outdoor robot', model: clearpathJackal, stage: 'wide' },
}

export default function Deployments() {
  return (
    // The page's second section, so it gets the grey band (see components.css); its rows alternate inside it
    <section>
      <div className="page-container">
        {/*
          One open showcase per robot, no boxes: text on one side, picture on the other, swapping sides each time
          from lg. Below lg the text comes first, the picture underneath. Rows alternate grey band / page colour
          (.showcase-row), so their padding does the spacing.
        */}
        <div>
          {platforms.map((platform, index) => {
            const visual = visuals[platform.name]
            const flipped = index % 2 === 1
            return (
              <article key={platform.name} className="showcase-row grid items-center gap-[32px] lg:grid-cols-2 lg:gap-[72px]">
                {visual && (
                  <div className={flipped ? 'order-2 lg:order-first' : 'order-2'} data-aos={flipped ? 'fade-right' : 'fade-left'}>
                    {visual.model ? (
                      <div className={`showcase-model ${visual.stage === 'wide' ? 'showcase-model--wide' : ''}`}>
                        <RobotViewer model={visual.model} fallbackImage={visual} />
                      </div>
                    ) : (
                      <div className="showcase-photo">
                        <img src={visual.src} alt={visual.alt} loading="lazy" />
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <p className="eyebrow eyebrow--accent">{platform.label}</p>
                  <h2 className="display-heading mt-[12px] text-h2 leading-[1.15]">{platform.name}</h2>
                  <p className="mt-[20px] max-w-[520px] text-base leading-relaxed text-body md:text-lead">{platform.description}</p>
                  {platform.highlights && (
                    <dl className="mt-[28px] flex max-w-[560px] flex-col gap-[18px]">
                      {platform.highlights.map((highlight) => (
                        <div key={highlight.title} className="platform-highlight">
                          <dt className="platform-highlight__title">{highlight.title}</dt>
                          <dd className="mt-[4px] text-sm leading-relaxed text-body">{highlight.text}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {/* Each spec line ("Jetson AGX Orin · High-torque 4WD") becomes one chip per item */}
                  <ul className="mt-[28px] flex max-w-[560px] flex-wrap gap-[10px]">
                    {platform.specs
                      .flatMap((line) => line.split(' · '))
                      .map((spec) => (
                        <li key={spec} className="spec-chip">
                          {spec}
                        </li>
                      ))}
                  </ul>
                  {/* Where a 3D model made by someone else comes from (RobotModel.credits) */}
                  {visual?.model?.credits && (
                    <p className="model-credit">
                      3D model:{' '}
                      {visual.model.credits.map((credit, creditIndex) => (
                        <span key={credit.href}>
                          {creditIndex > 0 && ' · '}
                          <a href={credit.href} target="_blank" rel="noreferrer">
                            {credit.label}
                          </a>
                        </span>
                      ))}
                    </p>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
