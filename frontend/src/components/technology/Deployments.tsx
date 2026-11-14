import deployment1 from '../../assets/technology/deployment-1.webp'
import deployment2 from '../../assets/technology/deployment-2.webp'
import deployment3 from '../../assets/technology/deployment-3.webp'
import { galaxeaR1, type RobotModel } from '../../data/robots'
import { platforms } from '../../data/site'
import RobotViewer from '../robot/RobotViewer'

type Visual = { src: string; alt: string; model?: RobotModel }

// Picture for each entry in `platforms`, in the same order (deployment-1 = first robot, …). `null` = no picture yet
// (the text then takes the full width). `model` shows an interactive 3D model instead, with the photo as its poster
// and fallback.
const visuals: (Visual | null)[] = [
  { src: deployment1, alt: 'Clearpath Jackal robot on a gravel quarry floor' },
  { src: deployment2, alt: 'Galaxea R1 dual-arm mobile humanoid robot', model: galaxeaR1 },
  { src: deployment3, alt: 'In-house robot arm picking up a cup in a home living room' },
]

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
            const visual = visuals[index]
            const flipped = index % 2 === 1
            return (
              <article key={platform.name} className="showcase-row grid items-center gap-[32px] lg:grid-cols-2 lg:gap-[72px]">
                {visual && (
                  <div className={flipped ? 'order-2 lg:order-first' : 'order-2'} data-aos={flipped ? 'fade-right' : 'fade-left'}>
                    {visual.model ? (
                      <div className="showcase-model">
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
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
