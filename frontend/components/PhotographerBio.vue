<script setup lang="ts">
/** The photographer in their own words, under the work and not before it. */
import type { Person } from '~/types/payload-types'

const props = defineProps<{ person: Person }>()
const paragraphs = computed(() => richTextParagraphs(props.person.bio as never))
</script>

<template>
  <div class="bio">
    <p v-for="(para, i) in paragraphs" :key="i">{{ para }}</p>
  </div>
</template>

<style scoped>
.bio {
  max-width: 62ch;
  display: grid;
  gap: var(--space-3);
  color: var(--grey-fog);
}
.bio p {
  margin: 0;
}
.bio p:first-child {
  font-size: var(--text-lede);
  line-height: 1.45;
  color: var(--paper);
}
</style>
