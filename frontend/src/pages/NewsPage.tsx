import InstagramFeed from '../components/news/InstagramFeed'
// import NewsGrid from '../components/news/NewsGrid'
import PageHero from '../components/PageHero'

export default function NewsPage() {
  return (
    <>
      <PageHero
        eyebrow="The Dispatch"
        title="Blog & Technical Archives"
        description="Follow our updates from simulated environment benchmarks to international competition physical finals and local technical workshops."
        titleClassName="max-w-[1000px]"
        descriptionClassName="max-w-[640px]"
      />

      {/* Our Instagram posts (Elfsight widget). The site's own blog posts are hidden until they're ready: to bring
          them back, uncomment NewsGrid (and its import above). The posts themselves are still in newsPosts in site.ts. */}
      {/* <NewsGrid /> */}
      <InstagramFeed />
    </>
  )
}
