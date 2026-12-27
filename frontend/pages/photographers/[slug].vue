<script setup lang="ts">
/**
 * The photographer page (W4): a photographer's front page, hosted by us.
 * The work first: the frames as a reel where every one opens, then the
 * words, the essays, the member's albums, the exhibitions that hang their frames, and the workshops
 * they facilitated on paper. The count row comes last, with real numbers only
 * or not at all. The copyright line is a jacaranda plate, on the
 * record.
 */
import type { Person, Essay, Frame, Album, Media, Workshop, Exhibition, SiteSetting } from '~/types/payload-types'

const route = useRoute()
const slug = route.params.slug as string

interface List<T> { docs: T[]; totalDocs: number }

const { data: personData } = await useCmsData<List<Person>>(
  `person-${slug}`,
  `/api/people?where[slug][equals]=${encodeURIComponent(slug)}&depth=1&limit=1`,
)
const person = computed(() => personData.value?.docs?.[0] ?? null)

if (!person.value) {
  throw createError({ statusCode: 404, statusMessage: 'Photographer not found', fatal: true })
}

const personId = person.value.id
const [
  { data: essaysData },
  { data: framesData },
  { data: albumsData },
  { data: workshopsData },
  { data: walksData },
  { data: exhibitionsData },
  { data: settings },
] = await Promise.all([
  useCmsData<List<Essay>>(
    `person-essays-${slug}`,
    `/api/essays?where[contributors][contains]=${personId}&sort=-publishedDate&limit=12&depth=2`,
  ),
  useCmsData<List<Frame>>(
    `person-frames-${slug}`,
    `/api/frames?where[photographer][equals]=${personId}&sort=-createdAt&limit=24&depth=1`,
  ),
  // depth 1 so the cover arrives as Media; anonymous readers get published albums only
  useCmsData<List<Album>>(
    `person-albums-${slug}`,
    `/api/albums?where[photographer][equals]=${personId}&sort=-date&limit=12&depth=1`,
  ),
  useCmsData<List<Workshop>>(
    `person-workshops-${slug}`,
    `/api/workshops?where[facilitators][contains]=${personId}&sort=-date&limit=24&depth=0&joins[albums]=false`,
  ),
  // only the total is read: one doc, no joins
  useCmsData<List<unknown>>(
    `person-walks-${slug}`,
    `/api/walks?where[leaders][contains]=${personId}&limit=1&depth=0&joins[essays]=false&joins[frames]=false&joins[albums]=false`,
  ),
  // the walls that hang this member's frames; published only for anonymous readers
  useCmsData<List<Exhibition>>(
    `person-exhibitions-${slug}`,
    photographerExhibitionsQuery(personId, 12),
  ),
  useCmsData<SiteSetting>('site-settings', '/api/globals/site-settings'),
])

const essays = computed(() => essaysData.value?.docs ?? [])
// Restricted media (a photocall entry still under judging) populates as an
// id for anonymous readers; a frame without a picture is not shown.
const frames = computed(() =>
  (framesData.value?.docs ?? [])
    .filter((f) => Boolean(mediaSrc(f.image as never)))
    // one photograph can stand in two essays as two frames; here it hangs once
    .filter((f, i, all) => all.findIndex((other) => frameMedia(other)?.id === frameMedia(f)?.id) === i)
    .slice(0, 12),
)
const framesTotal = computed(() => framesData.value?.totalDocs ?? 0)
const albums = computed(() => albumsData.value?.docs ?? [])
const workshops = computed(() => workshopsData.value?.docs ?? [])
// One clock for server and browser, so "on now" cannot change under hydration.
const wallNow = useState('exhibitions-now', () => Date.now())
const exhibitions = computed(() =>
  (exhibitionsData.value?.docs ?? []).map((doc) => ({
    doc,
    phase: exhibitionPhaseLabel(exhibitionPhase(doc, wallNow.value)),
    // how many of the frames on that wall are this member's
    frames: framesOnWall(doc, personId),
  })),
)
const archivePath = `/archive?photographer=${encodeURIComponent(slug)}`

// A count row, not a badge system: real numbers or the entry does not render.
const counts = computed(() =>
  [
    { label: 'Essays', n: essaysData.value?.totalDocs ?? 0 },
    { label: 'Frames in archive', n: framesTotal.value, to: archivePath },
    { label: 'Albums', n: albumsData.value?.totalDocs ?? 0 },
    { label: 'Exhibitions', n: exhibitionsData.value?.totalDocs ?? 0 },
    { label: 'Workshops facilitated', n: workshopsData.value?.totalDocs ?? 0 },
    { label: 'Walks led', n: walksData.value?.totalDocs ?? 0 },
  ].filter((c) => c.n > 0) as { label: string; n: number; to?: string }[],
)

// og:image is the generated C3 share card (server route).
const shareImage = computed(() => {
  const p = person.value
  if (!p?.slug) return undefined
  return `/share/photographer/${p.slug}.jpg?v=${p.updatedAt ? new Date(p.updatedAt).getTime() : 0}`
})
const portraitAlt = computed(() => {
  const p = person.value?.portrait
  return p && typeof p === 'object' ? (p.alt ?? undefined) : undefined
})

useShareMeta({
  title: person.value?.name ?? 'Photographer',
  description: `${person.value?.name} is a photographer with the Bathong. collective${person.value?.basedIn ? `, based in ${person.value.basedIn}` : ''}.`,
  image: shareImage.value,
  imageAlt:
    portraitAlt.value ??
    `Share card for ${person.value?.name ?? 'a photographer'} of the Bathong. collective.`,
  type: 'website',
})

function essayLeadSrc(essay: Essay): string | null {
  const lead = essay.leadFrame
  return lead && typeof lead === 'object' ? mediaSrc(lead.image as never) : null
}
// The card's link is named by the title under the frame. The frame adds its
// own description when the file has one, and stays silent otherwise: the
// title as alt text would only say the name twice.
function essayLeadAlt(essay: Essay): string {
  const lead = essay.leadFrame
  return lead && typeof lead === 'object' ? (frameMedia(lead)?.alt ?? '') : ''
}
function essayAspect(essay: Essay): number {
  const lead = essay.leadFrame
  return mediaAspect(lead && typeof lead === 'object' ? lead.image : null)
}
const licensingLine = computed(() =>
  person.value?.showContact && person.value?.contactEmail
    ? 'Licensing enquiries go directly to the photographer.'
    : 'Licensing enquiries through the collective.',
)

function frameMedia(frame: Frame): Media | null {
  return frame.image && typeof frame.image === 'object' ? frame.image : null
}
function frameAlt(frame: Frame): string {
  return frameMedia(frame)?.alt || frame.caption || ''
}
// Without JS (or with a modifier key) a frame opens its larger rendition in
// its own tab, through ipx like the workshop invite: the raw /api/media path
// does not exist on this origin. 1920 is the widest screen step.
const img = useImage()
function frameFullSrc(frame: Frame): string {
  return img(mediaSrc(frame.image as never)!, { width: 1920, quality: 85 })
}

// ---- the viewer: one frame, whole, on ink, the credit still under it ----
const viewer = ref<HTMLDialogElement | null>(null)
const openIndex = ref<number | null>(null)
const openFrame = computed(() =>
  openIndex.value === null ? null : (frames.value[openIndex.value] ?? null),
)
// The figure is sized from the file's own ratio so the frame is seen whole
// and the capsule sits exactly under it; 3/2 until the file says otherwise.
const openRatio = computed(() => {
  const m = openFrame.value ? frameMedia(openFrame.value) : null
  return m?.width && m?.height ? m.width / m.height : 1.5
})

// What a screen reader hears after a step: the counter, then the frame's own
// description. Empty until the first step, so opening is not said twice.
const viewerStatus = ref('')
function announce() {
  const frame = openFrame.value
  if (!frame || openIndex.value === null) return
  const alt = frameAlt(frame)
  viewerStatus.value = `Frame ${openIndex.value + 1} of ${frames.value.length}${alt ? `: ${alt}` : ''}`
}

function openViewer(i: number) {
  openIndex.value = i
  if (!viewer.value?.open) viewer.value?.showModal()
}
function step(direction: 1 | -1) {
  if (openIndex.value === null) return
  const next = openIndex.value + direction
  if (next < 0 || next >= frames.value.length) return
  openIndex.value = next
  announce()
}
function onViewerClose() {
  openIndex.value = null
  viewerStatus.value = ''
}
function onViewerKey(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') {
    e.preventDefault()
    step(1)
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault()
    step(-1)
  }
}
</script>

<template>
  <div v-if="person">
    <section class="chapter who">
      <PhotographerHeader :person="person" :fallback-email="settings?.contactEmail" />
    </section>

    <!-- the newest frames, not a selection: the member's own edit comes later -->
    <section v-if="frames.length" class="chapter work">
      <h2 class="reel-head">Newest frames</h2>
      <div class="run reel">
        <figure
          v-for="(frame, i) in frames"
          :key="frame.id"
          class="cell"
          :style="{ '--r': mediaAspect(frame.image) }"
        >
          <a
            :href="frameFullSrc(frame)"
            target="_blank"
            rel="noopener"
            class="open"
            aria-haspopup="dialog"
            :aria-label="frameAlt(frame) ? `Open the frame: ${frameAlt(frame)}` : 'Open the frame'"
            @click.exact.prevent="openViewer(i)"
          >
            <NuxtPicture
              :src="mediaSrc(frame.image as never)!"
              :alt="frameAlt(frame)"
              :width="frameMedia(frame)?.width ?? undefined"
              :height="frameMedia(frame)?.height ?? undefined"
              :sizes="reelSizes(mediaAspect(frame.image))"
              format="avif,webp"
              :loading="i < 2 ? 'eager' : 'lazy'"
              :img-attrs="{ class: 'run-img' }"
            />
          </a>
          <FrameCaption
            :credit="frameCredit(frame)"
            :place="frame.location ?? undefined"
            :time="frame.year ? String(frame.year) : undefined"
          />
        </figure>
      </div>
      <NuxtLink v-if="framesTotal > frames.length" :to="archivePath" class="b-kicker more">
        All {{ framesTotal }} frames in the archive
      </NuxtLink>
    </section>

    <section v-if="richTextParagraphs(person.bio as never).length" class="chapter words">
      <PhotographerBio :person="person" />
    </section>

    <section v-if="essays.length" class="chapter">
      <ChapterHead title="Essays" />
      <div class="essay-grid">
        <NuxtLink v-for="essay in essays" :key="essay.id" :to="`/stories/${essay.slug}`" class="card">
          <BFrame
            :src="essayLeadSrc(essay)"
            :alt="essayLeadAlt(essay)"
            :aspect="essayAspect(essay)"
            sizes="xs:100vw md:50vw lg:50vw xl:50vw"
            class="card-frame"
          />
          <h3 class="b-display-2">{{ essay.title }}</h3>
        </NuxtLink>
      </div>
    </section>

    <!-- the member's galleries: the cover as shot, the words beside it, sides alternating -->
    <section v-if="albums.length" class="chapter">
      <ChapterHead title="Albums" />
      <div class="albums">
        <NuxtLink v-for="album in albums" :key="album.id" :to="`/albums/${album.slug}`" class="album">
          <figure v-if="mediaSrc(albumCover(album) as never)" class="album-cover">
            <NuxtPicture
              :src="mediaSrc(albumCover(album) as never)!"
              :alt="albumCover(album)?.alt ?? ''"
              :width="albumCover(album)?.width ?? undefined"
              :height="albumCover(album)?.height ?? undefined"
              sizes="390:100vw xs:100vw md:60vw lg:60vw xl:60vw"
              format="avif,webp"
              loading="lazy"
              :img-attrs="{ class: 'run-img' }"
            />
            <FrameCaption :credit="albumImageCredit(albumCover(album) ?? {}, albumCredit(album))" />
          </figure>
          <div class="album-words">
            <h3 class="b-display-2">{{ album.title }}</h3>
            <p class="b-caption">
              {{ album.images?.length ?? 0 }} photograph{{ (album.images?.length ?? 0) === 1 ? '' : 's' }}<template v-if="album.date">, {{ formatWalkDate(album.date) }}</template>
            </p>
            <span class="b-kicker door">Open the album</span>
          </div>
        </NuxtLink>
      </div>
    </section>

    <!-- where the frames hang: each row a door to the exhibition -->
    <section v-if="exhibitions.length" class="chapter">
      <ChapterHead title="Exhibitions" />
      <ul class="b-ruled">
        <li v-for="exhibition in exhibitions" :key="exhibition.doc.id">
          <span class="num wall-phase">{{ exhibition.phase }}</span>
          <NuxtLink :to="exhibitionPath(exhibition.doc)" class="wall-link">
            {{ exhibition.doc.title }}
            <small>
              <template v-if="exhibition.frames">{{ exhibition.frames }} frame{{ exhibition.frames === 1 ? '' : 's' }}, </template>{{ exhibition.doc.venue ?? 'Venue TBC' }}, {{ exhibitionDates(exhibition.doc) }}
            </small>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <!-- the taught side, on paper: each row a door to the workshop's own page -->
    <section v-if="workshops.length" class="chapter chapter--paper">
      <ChapterHead title="Workshops facilitated" />
      <ul class="b-ruled">
        <li v-for="workshop in workshops" :key="workshop.id">
          <span class="num">{{ workshopNo(workshop) }}</span>
          <NuxtLink :to="workshopPath(workshop)" class="row-link">
            {{ workshop.title }}
            <small>{{ formatWalkDate(workshop.date) }}, {{ workshop.venueName ?? 'Venue TBC' }}</small>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <section v-if="counts.length" class="counts b-caption" aria-label="Body of work">
      <span v-for="c in counts" :key="c.label">
        <NuxtLink v-if="c.to" :to="c.to">{{ c.label }} <b>{{ c.n }}</b></NuxtLink>
        <template v-else>{{ c.label }} <b>{{ c.n }}</b></template>
      </span>
    </section>

    <section class="share">
      <ShareRow :title="person.name" />
    </section>

    <p class="chapter door b-lede">Your work could be here too. <NuxtLink to="/join">How membership works</NuxtLink></p>

    <!-- the copyright plate, on the record -->
    <section class="plate on-jacaranda">
      <p class="b-lede">All work © {{ person.name }}. {{ licensingLine }}</p>
    </section>

    <!-- the viewer: a native dialog, so Escape closes it and focus returns to the frame -->
    <dialog
      ref="viewer"
      class="viewer"
      aria-label="Frame, full view"
      @close="onViewerClose"
      @click.self="viewer?.close()"
      @keydown="onViewerKey"
    >
      <figure v-if="openFrame && openIndex !== null" class="viewer-frame" :style="{ '--ratio': openRatio }">
        <NuxtPicture
          :key="openFrame.id"
          :src="mediaSrc(openFrame.image as never)!"
          :alt="frameAlt(openFrame)"
          :width="frameMedia(openFrame)?.width ?? undefined"
          :height="frameMedia(openFrame)?.height ?? undefined"
          sizes="390:100vw xs:100vw md:100vw lg:100vw xl:1920px"
          format="avif,webp"
          :img-attrs="{ class: 'viewer-img' }"
        />
        <FrameCaption
          :credit="frameCredit(openFrame)"
          :index="frameIndex(openIndex + 1, frames.length)"
          :place="openFrame.location ?? undefined"
          :time="openFrame.year ? String(openFrame.year) : undefined"
        />
        <p v-if="openFrame.caption" class="b-caption note">{{ openFrame.caption }}</p>
      </figure>
      <!-- stepping keeps focus on its button, so the new frame is said here: heard, not seen -->
      <p class="viewer-status" role="status">{{ viewerStatus }}</p>
      <nav class="viewer-nav b-kicker" aria-label="Frames">
        <!-- aria-disabled, not disabled: a disabled button drops focus and the arrow keys with it -->
        <button type="button" :aria-disabled="openIndex === 0" @click="step(-1)">
          <span aria-hidden="true">←</span> Previous
        </button>
        <!-- focus opens here: on the first frame Previous is off, and Close is never the wrong answer -->
        <button type="button" autofocus @click="viewer?.close()">Close</button>
        <button type="button" :aria-disabled="openIndex === frames.length - 1" @click="step(1)">
          Next <span aria-hidden="true">→</span>
        </button>
      </nav>
    </dialog>
  </div>
</template>

<style scoped>
/* a 44px target without moving the row: block padding on an inline link
   widens what a thumb can hit and leaves the line box alone */
.counts a {
  color: inherit;
  padding-block: var(--space-3);
}
.counts b {
  font-weight: 500;
  color: var(--paper);
  margin-left: var(--space-1);
}
.counts a:hover {
  color: var(--hover-on-dark);
}
.counts {
  border-top: 1px solid var(--grey-line);
  border-bottom: 1px solid var(--grey-line);
  margin: 0 var(--gutter);
  padding: var(--space-3) 0;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-5);
  color: var(--grey-ghost);
}
.share {
  padding: var(--space-4) var(--gutter) 0;
  color: var(--grey-ghost);
}
.who {
  padding-block: var(--space-5) var(--space-4);
}
.work {
  padding-top: 0;
}
.reel-head {
  font: 500 1.125rem / 1.3 var(--font-body);
  margin: 0 0 var(--space-3);
}
.words {
  padding-top: 0;
}
.essay-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-5) var(--space-4);
  align-items: start;
}
.card {
  color: inherit;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.card:hover .b-display-2 {
  color: var(--hover-on-dark);
}
.cell {
  margin: 0;
  display: flex;
  flex-direction: column;
}
.open {
  display: block;
  cursor: zoom-in;
}
.run :deep(picture),
.album-cover :deep(picture) {
  display: block;
}
/* the 2px ink frame is invisible on ink; hairline instead, and no crop */
.run :deep(.run-img),
.album-cover :deep(.run-img) {
  display: block;
  width: 100%;
  height: auto;
}
.open:hover :deep(.run-img),
.open:focus-visible :deep(.run-img) {
  border-color: var(--paper);
}
.note {
  margin-top: var(--space-2);
  color: var(--grey-ghost);
}
/* 44px to the thumb, the same line to the eye: the padding is taken back in margin */
.more {
  display: inline-block;
  padding-block: var(--space-3);
  margin-bottom: calc(-1 * var(--space-3));
  color: var(--link-on-dark);
}
.albums {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}
.album {
  display: flex;
  align-items: flex-end;
  gap: var(--space-4);
  color: inherit;
}
.album:nth-child(even) {
  flex-direction: row-reverse;
}
.album-cover {
  flex: 7;
  min-width: 0;
  margin: 0;
}
.album-words {
  flex: 5;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.album:hover .b-display-2 {
  color: var(--hover-on-dark);
}
.door {
  margin-top: var(--space-2);
  color: var(--link-on-dark);
}
.wall-link {
  color: inherit;
  display: block;
}
.wall-link:hover {
  color: var(--hover-on-dark);
}
/* the phase is a word, wider than a number: keep the titles on one edge */
.b-ruled .wall-phase {
  min-width: 7.4em;
  text-transform: uppercase;
}
.row-link {
  color: inherit;
  display: block;
}
.row-link:hover {
  color: var(--jacaranda-deep);
}
.plate {
  padding: var(--space-5) var(--gutter);
}
/* paper on jacaranda is 4.18:1: enough for large type only, so it stays large */
.plate .b-lede {
  font-size: 1.5rem;
  color: var(--paper);
}
/* the viewer fills the screen with ink; the frame is seen whole or not at all */
.viewer {
  width: 100vw;
  height: 100dvh;
  max-width: none;
  max-height: none;
  border: 0;
  padding: var(--space-4);
  background: var(--ink);
  color: var(--paper);
  overflow: auto;
}
.viewer[open] {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
}
.viewer-frame {
  margin: 0;
  width: min(100%, calc(72vh * var(--ratio)));
  flex: none;
}
.viewer-frame :deep(picture) {
  display: block;
}
.viewer-frame :deep(.viewer-img) {
  display: block;
  width: 100%;
  height: auto;
}
.viewer-status {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
.viewer-nav {
  display: flex;
  gap: var(--space-4);
  flex: none;
}
.viewer-nav button {
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  background: none;
  border: 0;
  color: var(--link-on-dark);
  cursor: pointer;
  min-height: 44px;
}
.viewer-nav button:hover {
  color: var(--paper);
}
.viewer-nav button[aria-disabled='true'] {
  color: var(--grey-line);
  cursor: default;
}
/* the page behind does not scroll while a frame is open */
:global(html:has(dialog.viewer[open])) {
  overflow: hidden;
}
@media (max-width: 840px) {
  .essay-grid {
    grid-template-columns: 1fr;
  }
  .albums {
    gap: var(--space-5);
  }
  .album,
  .album:nth-child(even) {
    flex-direction: column;
    align-items: stretch;
    gap: var(--space-3);
  }
}
</style>
