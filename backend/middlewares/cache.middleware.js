// For public GET responses that rarely change (the team roster):
//   - max-age=60: the browser reuses the response for a minute, so the copy the website prefetches on other pages
//     is used when the Team page opens
//   - s-maxage=300: Vercel's CDN serves its stored copy for 5 minutes without running the function or MongoDB
//   - stale-while-revalidate: after that, the CDN still answers at once with the stored copy and refreshes it in
//     the background
// So changes made through the admin API show up on the site within about 5 minutes. Vercel keeps a separate copy
// per website (CORS sets `Vary: Origin`). Error responses are never cached (see error.middleware.js).
const cachePublic = (req, res, next) => {
  res.set('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=86400');
  next();
};

module.exports = cachePublic;
