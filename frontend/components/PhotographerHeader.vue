<script setup lang="ts">
/**
 * W4: a small portrait beside the name, so the work comes straight after.
 * Built to be sent to a curator on its own. Contact is the photographer's
 * choice; enquiries otherwise route to the collective address.
 */
import type { Person } from '~/types/payload-types'

const props = defineProps<{ person: Person; fallbackEmail?: string | null }>()

const instagram = computed(() => safeHref(props.person.instagram))
const website = computed(() => safeHref(props.person.website))
const email = computed(() =>
  props.person.showContact && props.person.contactEmail
    ? props.person.contactEmail
    : props.fallbackEmail ?? null,
)
</script>

<template>
  <header class="ph-head">
    <BFrame
      :src="mediaSrc(person.portrait as never)"
      :alt="typeof person.portrait === 'object' && person.portrait?.alt ? person.portrait.alt : `Portrait of ${person.name}`"
      ratio="tall"
      sizes="xs:96px md:128px lg:128px xl:128px"
      class="portrait"
      eager
    />
    <div class="meta">
      <!-- the member number, and the city only when the photographer names one -->
      <p v-if="person.memberNumber || person.basedIn" class="b-kicker line">
        <template v-if="person.memberNumber">Member № {{ String(person.memberNumber).padStart(4, '0') }}</template><template v-if="person.memberNumber && person.basedIn">, </template>
        <template v-if="person.basedIn">{{ person.basedIn }}</template>
      </p>
      <h1 class="b-display-1">{{ person.name }}</h1>
      <p v-if="person.roleTitle" class="b-caption">{{ person.roleTitle }}</p>
      <div class="links b-kicker">
        <a v-if="email" :href="`mailto:${email}`">Contact</a>
        <a v-if="instagram" :href="instagram" rel="noopener">Instagram</a>
        <a v-if="website" :href="website" rel="noopener">Website</a>
      </div>
    </div>
  </header>
</template>

<style scoped>
.ph-head {
  display: grid;
  grid-template-columns: clamp(84px, 9vw, 128px) minmax(0, 1fr);
  gap: var(--space-4);
  align-items: end;
}
.meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-1) var(--space-4);
}
.meta .line,
.meta h1 {
  flex-basis: 100%;
}
.meta h1 {
  font-size: clamp(1.6rem, 1rem + 3.4vw, 4rem);
}
.line {
  color: var(--grey-ghost);
}
.links {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space-4);
}
.links a {
  color: var(--link-on-dark);
  min-height: 44px;
  display: inline-flex;
  align-items: center;
}
</style>
