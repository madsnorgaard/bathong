<script setup lang="ts">
/**
 * Join: the offer before the form. What a member does, gets and pays, how it
 * goes from an account to a card, and whose work theirs would hang beside.
 * The photographs are the collective's own, from the latest walk on record.
 */
import type { Album, Frame, Media, Membership, Person } from '~/types/payload-types'
import { effectiveStatus } from '~/utils/membership'

interface List<T> { docs: T[] }

const [{ data: membership }, { data: albumsData }, { data: peopleData }] =
  await Promise.all([
    useCmsData<Membership>('membership', '/api/globals/membership'),
    useCmsData<List<Album>>(
      'join-walk-album',
      '/api/albums?where[walks][exists]=true&where[date][exists]=true&sort=-date&limit=1&depth=1',
    ),
    useCmsData<List<Person>>(
      'people-roster',
      '/api/people?where[onRoster][equals]=true&sort=order&limit=48&depth=1',
    ),
  ])

const benefits = computed(() => membership.value?.benefits ?? [])

const album = computed(() => albumsData.value?.docs?.[0] ?? null)
const walkPhotographs = computed(() =>
  (album.value?.images ?? []).filter((m): m is Media => Boolean(m && typeof m === 'object' && mediaSrc(m as never))),
)
const lead = computed(() => walkPhotographs.value[0] ?? null)
const reel = computed(() => walkPhotographs.value.slice(1, 8))
const credit = (image: Media) => albumImageCredit(image, album.value ? albumCredit(album.value) : 'Bathong. Collective')

// One photograph each, so the wall shows makers and not a feed.
const makers = (peopleData.value?.docs ?? []).slice(0, 4)
const newest = await Promise.all(
  makers.map((person) =>
    useCmsData<List<Frame>>(
      `join-frame-${person.id}`,
      `/api/frames?where[photographer][equals]=${person.id}&sort=-createdAt&limit=1&depth=1`,
    ),
  ),
)
const beside = computed(() =>
  makers
    .map((person, i) => ({ person, frame: newest[i]?.data.value?.docs?.[0] }))
    .filter((entry): entry is { person: Person; frame: Frame } => Boolean(entry.frame && mediaSrc(entry.frame.image as never))),
)
const besideWidths = computed(() => hangWidths(beside.value.map((b) => mediaAspect(b.frame.image))))

const { user, isSignedIn } = useAuth()
const isMember = computed(() => isSignedIn.value && effectiveStatus(user.value) === 'active')
const external = computed(() => membership.value?.joinUrl || null)
const door = computed(() => {
  if (isMember.value) return { to: '/account', label: 'Go to your desk' }
  if (isSignedIn.value) return { to: '/account/join', label: 'Choose a plan' }
  return { to: '/account/sign-up', label: 'Make a free account' }
})

useShareMeta({
  title: 'Join',
  description: 'Walk with the Bathong. collective, bring your frames to the edit, and keep your copyright. Anyone can join.',
})
</script>

<template>
  <div>
    <section class="chapter chapter--paper offer">
      <div class="offer-head">
        <ChapterHead title="Join" :level="1" />
        <p class="b-lede">
          Walk with us, put your frames on the table, keep your copyright. Anyone can join.
        </p>
      </div>
      <figure v-if="lead" class="offer-photo">
        <NuxtPicture
          :src="mediaSrc(lead as never)!"
          :alt="lead.alt ?? ''"
          :width="lead.width ?? undefined"
          :height="lead.height ?? undefined"
          sizes="390:100vw xs:100vw md:60vw lg:60vw xl:60vw"
          format="avif,webp"
          preload
          :img-attrs="{ class: 'photo' }"
        />
        <FrameCaption :credit="credit(lead)" :place="album?.title" />
      </figure>
      <div class="offer-door">
        <p>
          {{ formatPrice(membership?.joiningFee) }} to join, then {{ formatPrice(membership?.priceMonthly) }} a month
          or {{ formatPrice(membership?.priceAnnual) }} a year.
        </p>
        <BButton v-if="external" :href="external" variant="signal">Join</BButton>
        <BButton v-else :to="door.to" variant="signal">{{ door.label }}</BButton>
      </div>
    </section>

    <section v-if="reel.length && album" class="chapter">
      <h2 class="reel-head">On the walk</h2>
      <div class="reel" tabindex="0" role="region" aria-label="Photographs from the walk">
        <figure v-for="image in reel" :key="image.id" :style="{ '--r': mediaAspect(image) }">
          <NuxtPicture
            :src="mediaSrc(image as never)!"
            :alt="image.alt ?? ''"
            :width="image.width ?? undefined"
            :height="image.height ?? undefined"
            :sizes="reelSizes(mediaAspect(image))"
            format="avif,webp"
            loading="lazy"
            :img-attrs="{ class: 'photo' }"
          />
          <FrameCaption :credit="credit(image)" />
        </figure>
      </div>
      <p class="after"><NuxtLink :to="`/albums/${album.slug}`">See the whole album, {{ album.title }}</NuxtLink></p>
    </section>

    <section class="chapter chapter--paper terms">
      <div>
        <h2 class="part">What you get</h2>
        <ul class="b-ruled">
          <li v-for="(benefit, i) in benefits" :key="i">
            <div>
              {{ benefit.title }}
              <small v-if="benefit.description">{{ benefit.description }}</small>
            </div>
          </li>
        </ul>
      </div>
      <div>
        <h2 class="part">What it costs</h2>
        <MembershipTerms :membership="membership" />
        <p v-if="membership?.openDoorNote" class="open-door">{{ membership.openDoorNote }}</p>
      </div>
    </section>

    <section class="chapter chapter--paper steps">
      <h2 class="part">How it goes</h2>
      <ol>
        <li>
          <h3>Make a free account</h3>
          <p>Your name, an email and a password. We send a link to confirm the address.</p>
        </li>
        <li>
          <h3>Choose a plan</h3>
          <p>Monthly or annual. We give you the bank details and a reference of your own.</p>
        </li>
        <li>
          <h3>Pay by EFT</h3>
          <p>We confirm payments by hand, usually within two working days.</p>
        </li>
        <li>
          <h3>Your card and your page</h3>
          <p>You get a member number, a card, and a page under your name to fill in.</p>
        </li>
      </ol>
      <BButton v-if="external" :href="external" variant="signal">Join</BButton>
      <BButton v-else :to="door.to" variant="signal">{{ door.label }}</BButton>
    </section>

    <section v-if="beside.length" class="chapter">
      <h2 class="reel-head">Who you would hang beside</h2>
      <div class="hang">
        <figure v-for="(entry, i) in beside" :key="entry.person.id" :style="{ '--r': mediaAspect(entry.frame.image) }">
          <NuxtLink :to="`/photographers/${entry.person.slug}`" class="maker">
            <NuxtPicture
              :src="mediaSrc(entry.frame.image as never)!"
              :alt="(typeof entry.frame.image === 'object' && entry.frame.image?.alt) || entry.frame.caption || ''"
              :sizes="hangSizes(besideWidths[i] ?? 50)"
              format="avif,webp"
              loading="lazy"
              :img-attrs="{ class: 'photo', style: `aspect-ratio: ${mediaAspect(entry.frame.image)}` }"
            />
            <span class="b-credit">{{ frameCredit(entry.frame) }}</span>
          </NuxtLink>
        </figure>
      </div>
    </section>
  </div>
</template>

<style scoped>
.offer {
  display: grid;
  grid-template-columns: minmax(0, 4fr) minmax(0, 7fr);
  grid-template-rows: auto 1fr;
  gap: var(--space-4) var(--space-5);
}
.offer-photo {
  grid-area: 1 / 2 / span 2;
  margin: 0;
}
.offer-door {
  align-self: end;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}
:deep(picture),
:deep(.photo) {
  display: block;
  width: 100%;
  height: auto;
}
.part,
.reel-head {
  font: 500 clamp(1.5rem, 2.1vw, 2.25rem) / 1.15 var(--font-body);
  letter-spacing: -0.015em;
  margin: 0 0 var(--space-4);
}
.after {
  margin-top: var(--space-4);
}
.after a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
}
.terms {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-5) var(--space-6);
  align-items: start;
}
.open-door {
  margin-top: var(--space-5);
  max-width: 34ch;
  font-size: var(--text-lede);
  line-height: 1.4;
}
.steps {
  padding-top: 0;
}
.steps ol {
  list-style: none;
  counter-reset: step;
  margin: 0 0 var(--space-5);
  padding: 0;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-4) var(--space-5);
}
.steps li {
  counter-increment: step;
}
.steps li::before {
  content: counter(step);
  display: block;
  font: 400 2rem / 1 var(--font-display);
  margin-bottom: var(--space-3);
}
.steps h3 {
  font: 600 1.125rem / 1.3 var(--font-body);
  margin: 0 0 var(--space-1);
}
.steps li p {
  margin: 0;
  max-width: 34ch;
}
.maker {
  display: block;
  color: inherit;
}
.maker .b-credit {
  display: inline-block;
  padding: var(--space-2) 0;
  font-weight: 500;
}
.maker:hover .b-credit {
  text-decoration: underline var(--jacaranda) 2px;
  text-underline-offset: 0.3em;
}
@media (max-width: 840px) {
  .offer {
    display: flex;
    flex-direction: column;
  }
  .offer-head :deep(.chapter-head) {
    margin-bottom: var(--space-3);
  }
  .offer-door {
    align-self: stretch;
  }
  .terms {
    grid-template-columns: minmax(0, 1fr);
  }
  .steps ol {
    grid-template-columns: 1fr;
  }
  .steps li {
    display: grid;
    grid-template-columns: 2.5rem 1fr;
  }
  .steps li::before {
    grid-row: span 2;
    margin: 0;
  }
}
</style>
