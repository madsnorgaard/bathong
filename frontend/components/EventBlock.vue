<script setup lang="ts">
/**
 * The walk chapter: a full-bleed jacaranda plate where the date is the
 * headline, set enormous (the C4 share-card language). Everything a person
 * needs to decide in eight seconds, then exactly one CTA (the default slot,
 * a bookingUrl link, or the walks page).
 */
interface WalkLike {
  title?: string
  number?: number | null
  date?: string | null
  endTime?: string | null
  meetingPoint?: string | null
  capacity?: number | null
  spotsTaken?: number | null
  priceMember?: number | null
  priceNonMember?: number | null
  price?: number | null
  priceIncludes?: string | null
  bookingUrl?: string | null
  bookingStatus?: 'open' | 'full' | 'closed' | null
  route?: unknown
}

const props = withDefaults(
  defineProps<{
    walk: WalkLike
    // The plate serves walks and workshops; the prop stays structural, the
    // kind only changes the words around it.
    kind?: 'walk' | 'workshop'
  }>(),
  { kind: 'walk' },
)

const nounCap = computed(() => (props.kind === 'workshop' ? 'Workshop' : 'Walk'))

const spotsLine = computed(() => {
  const { capacity, spotsTaken, bookingStatus } = props.walk
  if (bookingStatus === 'closed') return 'Bookings closed'
  if (bookingStatus === 'full') return `${nounCap.value} is full`
  if (capacity == null) return null
  const left = Math.max(0, capacity - (spotsTaken ?? 0))
  if (left === 0) return `${nounCap.value} is full`
  return `${left} of ${capacity} places left`
})

// Only prices that are actually set appear; 0 is a real price ("free").
// A walk prices members and guests apart; a workshop is one price for all.
const priceLine = computed(() => {
  const flat = props.walk.price
  if (flat != null) {
    const base = flat === 0 ? 'free' : `${formatPrice(flat)} per person`
    const includes = props.walk.priceIncludes
    return includes ? `${base}, ${includes.charAt(0).toLowerCase()}${includes.slice(1)}` : base
  }
  const parts: string[] = []
  const member = props.walk.priceMember
  if (member != null) {
    parts.push(member === 0 ? 'free for members' : `${formatPrice(member)} for members`)
  }
  const guest = props.walk.priceNonMember
  if (guest != null) {
    parts.push(guest === 0 ? 'free for guests' : `${formatPrice(guest)} for guests`)
  }
  return parts.join(', ') || null
})

const metaLine = computed(() =>
  [spotsLine.value, priceLine.value].filter(Boolean).join(', '),
)

const routeBlocks = computed(() => richTextBlocks(props.walk.route as never))

// Between start and wrap the kicker says so; needs a real endTime, we never
// invent a duration.
const inProgress = computed(() => {
  const { date, endTime } = props.walk
  if (!date || !endTime) return false
  const now = Date.now()
  return new Date(date).getTime() <= now && now <= new Date(endTime).getTime()
})
</script>

<template>
  <section class="event on-jacaranda" :aria-label="`${nounCap} ${walk.number ?? 1}`">
    <p class="b-kicker">
      {{ inProgress ? (kind === 'workshop' ? 'Happening now' : 'Walking now') : `Next ${kind}` }} {{ walkNo(walk) }}
    </p>
    <!-- a walk's headline is the date; a workshop is about its subject,
         so the title carries the plate before the date -->
    <h2 v-if="kind === 'workshop' && walk.title" class="event-title b-display-2">
      {{ walk.title }}
    </h2>
    <p class="when b-display-1">
      {{ formatWalkDate(walk.date) }}<br>{{ formatWalkTime(walk.date) }}
    </p>
    <p v-if="walk.meetingPoint" class="b-caption meet">{{ walk.meetingPoint }}</p>
    <!-- the description reads as a print stacked on the plate: ink on paper -->
    <div v-if="routeBlocks.length" class="route-card">
      <template v-for="(block, i) in routeBlocks" :key="i">
        <component
          :is="block.type === 'list' && block.ordered ? 'ol' : 'ul'"
          v-if="block.type === 'list'"
          class="route route-list"
        >
          <li v-for="(item, j) in block.items" :key="j">{{ item }}</li>
        </component>
        <p v-else-if="block.type === 'p'" class="route">{{ block.text }}</p>
      </template>
    </div>
    <p v-if="metaLine" class="b-caption meta-line">{{ metaLine }}</p>
    <div class="cta">
      <slot>
        <BButton v-if="walk.bookingUrl" :href="walk.bookingUrl" variant="ghost">
          Reserve a place
        </BButton>
        <BButton v-else :to="kind === 'workshop' ? '/workshops' : '/walks'" variant="ghost">Reserve a place</BButton>
      </slot>
    </div>
  </section>
</template>

<style scoped>
/* the deep plate: date, place and price are small type, and paper on it is
   above 7:1 where the bright one gives 4.18:1 */
.event {
  background: var(--jacaranda-deep);
  padding: var(--space-6) var(--gutter);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}
.event .b-kicker {
  color: var(--paper);
}
.event-title {
  color: var(--paper);
  max-width: 24ch;
}
.event .b-caption {
  color: var(--paper);
}
.when {
  color: var(--paper);
  max-width: 14ch;
}
/* Ink on paper (16:1) for the long copy; the jacaranda plate carries the
   date, furniture and CTA. Hard print shadow per the structure rules. */
.route-card {
  background: var(--paper);
  color: var(--ink);
  border: var(--border-frame);
  box-shadow: var(--shadow-print);
  padding: var(--space-4);
  max-width: 62ch;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  /* keep the 10px offset shadow clear of the meta line below */
  margin: 0 10px 10px 0;
}
.route {
  max-width: 62ch;
}
.route-list {
  margin: 0;
  padding-left: 1.2em;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.cta {
  margin-top: var(--space-3);
}
/* ghost button reads paper on jacaranda; .on-ink's signal link color is too
   loud against the identity plate */
.cta :deep(.b-btn--ghost) {
  color: var(--paper);
  border-color: var(--paper);
}
.cta :deep(.b-btn--ghost:hover) {
  background: var(--ink);
  color: var(--paper);
}
</style>
