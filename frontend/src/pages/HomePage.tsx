import Benchmarks from '../components/home/Benchmarks'
import Hero from '../components/home/Hero'
// import Platforms from '../components/home/Platforms'

export default function HomePage() {
  return (
    <>
      {/* The announcement is part of the hero */}
      <Hero />
      <Benchmarks />
      {/* Robot Platforms hidden for now. To show it again, uncomment this line and the import at the top. */}
      {/* <Platforms /> */}
    </>
  )
}
