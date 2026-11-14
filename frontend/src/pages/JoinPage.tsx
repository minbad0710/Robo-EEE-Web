import ApplyCta from '../components/join/ApplyCta'
import Faq from '../components/join/Faq'
import PageHero from '../components/PageHero'

export default function JoinPage() {
  return (
    <>
      <PageHero
        eyebrow="Become an Autonomist"
        title="Join Team Robo"
        description="Passionate about robotics, autonomous software, mechanical design, embedded hardware, or team operations and sponsorships? Join Team Robo to build, scale, and deploy intelligent robots on the global stage."
        descriptionClassName="max-w-[680px]"
      >
        <ApplyCta />
      </PageHero>
      <Faq />
    </>
  )
}
