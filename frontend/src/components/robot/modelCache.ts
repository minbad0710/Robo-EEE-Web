// Downloads a 3D model file once and shares it. RobotViewer starts the download as soon as the page opens, in
// parallel with the three.js chunk, and RobotViewerCanvas picks up the same download (often already finished).

const downloads = new Map<string, Promise<ArrayBuffer>>()

export function fetchModel(url: string): Promise<ArrayBuffer> {
  let download = downloads.get(url)
  if (!download) {
    download = fetch(url).then((response) => {
      if (!response.ok) throw new Error(`Could not load ${url} (${response.status})`)
      return response.arrayBuffer()
    })
    // A failed download isn't kept, so a later visit can try again
    download.catch(() => downloads.delete(url))
    downloads.set(url, download)
  }
  return download
}
