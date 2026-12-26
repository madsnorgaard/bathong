<script setup lang="ts">
/**
 * Footer on ink: wordmark, the site links the header has no room for,
 * contact, social links as words (no icon set by design), the NPC line.
 * Data from the site-settings global.
 */
interface SiteSettings {
  contactEmail?: string | null
  instagram?: string | null
  facebook?: string | null
  linkedin?: string | null
}

const { data: settings } = await useCmsData<SiteSettings>('site-settings', '/api/globals/site-settings')

const socials = computed(() => {
  const s = settings.value
  if (!s) return []
  return [
    s.instagram && { label: 'Instagram', href: s.instagram },
    s.facebook && { label: 'Facebook', href: s.facebook },
    s.linkedin && { label: 'LinkedIn', href: s.linkedin },
  ].filter(Boolean) as { label: string; href: string }[]
})

// The header holds seven links; what does not fit there is reachable here.
const siteLinks = [
  { to: '/albums', label: 'Albums' },
  { to: '/exhibitions', label: 'Exhibitions' },
  { to: '/about', label: 'About' },
  { to: '/privacy', label: 'Privacy' },
]

const email = computed(() => settings.value?.contactEmail || null)
const year = new Date().getFullYear()
</script>

<template>
  <footer class="footer on-ink">
    <div class="footer-inner">
      <div class="who">
        <Wordmark />
        <p class="b-caption">Bathong. Collective NPC, Pretoria</p>
      </div>
      <nav class="col" aria-label="Site">
        <NuxtLink v-for="link in siteLinks" :key="link.to" :to="link.to">{{ link.label }}</NuxtLink>
      </nav>
      <div class="col">
        <a v-if="email" :href="`mailto:${email}`">{{ email }}</a>
        <a v-for="s in socials" :key="s.label" :href="s.href" rel="noopener">{{ s.label }}</a>
      </div>
      <p class="legal b-caption">© {{ year }} Bathong. Collective. Photographers keep their copyright. Always.</p>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  border-top: var(--hairline);
}
.footer-inner {
  padding: var(--space-5) var(--gutter);
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: var(--space-5) var(--space-4);
  align-items: start;
}
.who {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}
.who :deep(.b-mark) {
  font-size: clamp(2.2rem, 4.4vw, 4rem);
  color: var(--paper);
  align-self: flex-start;
}
.col {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}
.col a {
  color: var(--grey-fog);
}
.col a:hover {
  color: var(--paper);
  text-decoration: underline var(--jacaranda) 2px;
  text-underline-offset: 0.3em;
}
.legal {
  grid-column: 1 / -1;
}
@media (max-width: 840px) {
  .footer-inner {
    grid-template-columns: 1fr 1fr;
    gap: var(--space-4);
  }
  .who {
    grid-column: 1 / -1;
  }
}
/* under a thumb every link is a 44px target (W7) */
@media (max-width: 840px), (pointer: coarse) {
  .who :deep(.b-mark),
  .col a {
    min-height: 44px;
    display: flex;
    align-items: center;
  }
  .col {
    gap: 0;
  }
}
</style>
