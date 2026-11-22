// Nature photos for the Today banner and the focus-break screen.
//
// Why nature: attention restoration research found that even viewing nature
// pictures restored directed attention (Berman, Jonides & Kaplan 2008), and a
// 40-second look at greenery improved sustained attention (Lee et al. 2015).
//
// All are free-licence Unsplash photos (Unsplash+ excluded, checked via each
// photo's record: premium=false, plus=false). They are hot-linked from
// images.unsplash.com as the licence allows, never copied into the repo, and
// must always be shown with the photographer credit.
// Build a sized URL with photoUrl(); the CDN serves WebP/AVIF via auto=format.

export const PHOTO_BUCKETS = ["dawn", "day", "dusk", "night"] as const
export type PhotoBucket = (typeof PHOTO_BUCKETS)[number]

export type Photo = {
  /** Unsplash photo id */
  id: string
  bucket: PhotoBucket
  /** images.unsplash.com base URL, without query parameters */
  src: string
  page: string
  photographer: string
  profile: string
  alt: string
  /** Overall brightness; text always sits on a scrim, this only tunes it. */
  tone: "dark" | "light"
  /** Dominant colour, used as the placeholder while the image loads. */
  color: string
  width: number
  height: number
}

export const PHOTOS: readonly Photo[] = [
  // Dawn
  { id: "A1IoRfRQHuk", bucket: "dawn", src: "https://images.unsplash.com/photo-1772733694354-3b4a33568ef4", page: "https://unsplash.com/photos/A1IoRfRQHuk", photographer: "Marek Piwnicki", profile: "https://unsplash.com/@marekpiwnicki", alt: "Misty mountain peaks at sunrise under a soft pastel sky", tone: "dark", color: "#0c2640", width: 5423, height: 3050 },
  { id: "MJ5WfnujRec", bucket: "dawn", src: "https://images.unsplash.com/photo-1708285861027-19d38d2c1d58", page: "https://unsplash.com/photos/MJ5WfnujRec", photographer: "Johannes Plenio", profile: "https://unsplash.com/@jplenio", alt: "Rolling green valley with fog in the distance at sunrise", tone: "dark", color: "#260c0c", width: 5879, height: 3307 },
  { id: "upR8raSXvwg", bucket: "dawn", src: "https://images.unsplash.com/photo-1732130318657-c8740c0f5215", page: "https://unsplash.com/photos/upR8raSXvwg", photographer: "Philipp", profile: "https://unsplash.com/@picture_scape", alt: "Foggy forest glowing in warm orange dawn light", tone: "dark", color: "#264026", width: 8352, height: 5568 },
  { id: "g_t8OBkFo_8", bucket: "dawn", src: "https://images.unsplash.com/photo-1701114510045-f4150fe1dbb0", page: "https://unsplash.com/photos/g_t8OBkFo_8", photographer: "Katie Moum", profile: "https://unsplash.com/@katiemoum", alt: "Fog over a still mountain lake ringed by golden larch forest", tone: "light", color: "#f3f3f3", width: 5760, height: 3840 },
  { id: "n7a2OJDSZns", bucket: "dawn", src: "https://images.unsplash.com/photo-1474540412665-1cdae210ae6b", page: "https://unsplash.com/photos/n7a2OJDSZns", photographer: "Harli Marten", profile: "https://unsplash.com/@harlimarten", alt: "Calm sea under a pastel pink and blue sky", tone: "light", color: "#a6c0c0", width: 5000, height: 3285 },

  // Day
  { id: "cjy5rncpz5A", bucket: "day", src: "https://images.unsplash.com/photo-1609887955069-9492cd1f47a1", page: "https://unsplash.com/photos/cjy5rncpz5A", photographer: "Greg Jenkins", profile: "https://unsplash.com/@monkeypod", alt: "Deep blue crater lake below green slopes under a blue sky with white clouds", tone: "light", color: "#40598c", width: 4032, height: 3024 },
  { id: "aL7SA1ASVdQ", bucket: "day", src: "https://images.unsplash.com/photo-1488330890490-c291ecf62571", page: "https://unsplash.com/photos/aL7SA1ASVdQ", photographer: "Andrew Coelho", profile: "https://unsplash.com/@andrewcoelho", alt: "Lush green pine forest with mist among the trees", tone: "dark", color: "#0c260c", width: 7360, height: 4912 },
  { id: "q3YZ4g7j9yc", bucket: "day", src: "https://images.unsplash.com/photo-1600298882525-1ac025c98b68", page: "https://unsplash.com/photos/q3YZ4g7j9yc", photographer: "Nathan Dumlao", profile: "https://unsplash.com/@nate_dumlao", alt: "Green pine trees by a lake below a snow-covered mountain", tone: "dark", color: "#8cc0d9", width: 8192, height: 5464 },
  { id: "ZIlP3SGjd8U", bucket: "day", src: "https://images.unsplash.com/photo-1489644484856-f3ddc0adc923", page: "https://unsplash.com/photos/ZIlP3SGjd8U", photographer: "D. Jameson RAGE", profile: "https://unsplash.com/@rage_devil_jameson", alt: "Sunlight shining through bright green tree leaves", tone: "light", color: "#738c0c", width: 5760, height: 3840 },
  { id: "h_EHvGqt9dQ", bucket: "day", src: "https://images.unsplash.com/photo-1610393144490-a930182ad2f1", page: "https://unsplash.com/photos/h_EHvGqt9dQ", photographer: "Fabio Fistarol", profile: "https://unsplash.com/@fabiofistarol", alt: "Blue sea meeting a bright blue sky with white clouds", tone: "light", color: "#c0d9f3", width: 6000, height: 4000 },

  // Dusk
  { id: "XiHEHsl4fog", bucket: "dusk", src: "https://images.unsplash.com/photo-1755718796004-aad244cafc86", page: "https://unsplash.com/photos/XiHEHsl4fog", photographer: "Pau Gomez", profile: "https://unsplash.com/@pauggg", alt: "Golden sunset over silhouetted mountains reflected in a calm lake", tone: "dark", color: "#d98c40", width: 6240, height: 4160 },
  { id: "T_YG9paUo5I", bucket: "dusk", src: "https://images.unsplash.com/photo-1784871258261-700fb802a69e", page: "https://unsplash.com/photos/T_YG9paUo5I", photographer: "Fabio Sasso", profile: "https://unsplash.com/@abduzeedo", alt: "Sunset over a mountain lake seen through silhouetted pine trees", tone: "dark", color: "#0c260c", width: 6000, height: 4000 },
  { id: "DTMhL0OpXjQ", bucket: "dusk", src: "https://images.unsplash.com/photo-1600672196900-c98c011a0977", page: "https://unsplash.com/photos/DTMhL0OpXjQ", photographer: "Chris Stenger", profile: "https://unsplash.com/@chrisstenger", alt: "Sun setting over a mountain lake in Jasper National Park", tone: "dark", color: "#262640", width: 4000, height: 2500 },
  { id: "LbmMGfa6hHE", bucket: "dusk", src: "https://images.unsplash.com/photo-1567301887590-2aa8f9e248ed", page: "https://unsplash.com/photos/LbmMGfa6hHE", photographer: "Jack Ward", profile: "https://unsplash.com/@jackward", alt: "Calm lake under a red-orange sky at golden hour", tone: "dark", color: "#262640", width: 5902, height: 3534 },
  { id: "mHOoOjoAAJ0", bucket: "dusk", src: "https://images.unsplash.com/photo-1660076548915-8f355c3246cb", page: "https://unsplash.com/photos/mHOoOjoAAJ0", photographer: "Master Unknown", profile: "https://unsplash.com/@exp00", alt: "Wide panorama of a sunset over a lake and distant hills", tone: "dark", color: "#262626", width: 6960, height: 2400 },

  // Night
  { id: "aCusqffy5sY", bucket: "night", src: "https://images.unsplash.com/photo-1743653537429-a94889a6fd47", page: "https://unsplash.com/photos/aCusqffy5sY", photographer: "Zetong Li", profile: "https://unsplash.com/@zetong", alt: "Milky Way over mountains and dark forest, reflected in a still lake", tone: "dark", color: "#262626", width: 8000, height: 5323 },
  { id: "c9wNU5dFCYk", bucket: "night", src: "https://images.unsplash.com/photo-1729948847971-78360fa5a2f3", page: "https://unsplash.com/photos/c9wNU5dFCYk", photographer: "Anthony Maw", profile: "https://unsplash.com/@anthonymaw", alt: "Full moon over a lake with mountains in Banff National Park", tone: "dark", color: "#0c2626", width: 6016, height: 4016 },
  { id: "1uSpahZY434", bucket: "night", src: "https://images.unsplash.com/photo-1415860407914-fe42e09b4f77", page: "https://unsplash.com/photos/1uSpahZY434", photographer: "Ales Krivec", profile: "https://unsplash.com/@aleskrivec", alt: "Misty mountains and forest beside a calm blue lake in low light", tone: "dark", color: "#262640", width: 7360, height: 4912 },
  { id: "uj-w-v7OFT4", bucket: "night", src: "https://images.unsplash.com/photo-1528353518104-dbd48bee7bc4", page: "https://unsplash.com/photos/uj-w-v7OFT4", photographer: "Chan Hoi", profile: "https://unsplash.com/@jokerhoi", alt: "Milky Way above dark mountain silhouettes and low clouds", tone: "dark", color: "#262659", width: 5184, height: 2916 },
  { id: "ou-j280Bc5o", bucket: "night", src: "https://images.unsplash.com/photo-1635488273673-2bf1cda310a5", page: "https://unsplash.com/photos/ou-j280Bc5o", photographer: "Rishabh Dharmani", profile: "https://unsplash.com/@rishabhdharmani", alt: "Half moon above Himalayan peaks in a blue evening sky", tone: "dark", color: "#2673a6", width: 6016, height: 4016 },
]

/** Dawn 5–9, day 9–17, dusk 17–20, night otherwise (local minutes since midnight). */
export function bucketForMinutes(minutes: number): PhotoBucket {
  if (minutes >= 5 * 60 && minutes < 9 * 60) return "dawn"
  if (minutes >= 9 * 60 && minutes < 17 * 60) return "day"
  if (minutes >= 17 * 60 && minutes < 20 * 60) return "dusk"
  return "night"
}

/**
 * The photo for a moment: the time-of-day bucket picks the set, the calendar
 * date picks the photo, so it is stable all day and the same on server and client.
 */
export function photoForMoment(date: string, minutes: number): Photo {
  const set = PHOTOS.filter((p) => p.bucket === bucketForMinutes(minutes))
  const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000)
  return set[((day % set.length) + set.length) % set.length]
}

/** A sized, compressed URL for a photo (the CDN picks WebP/AVIF). */
export function photoUrl(photo: Photo, width: number): string {
  return `${photo.src}?w=${width}&q=75&auto=format&fit=crop`
}
