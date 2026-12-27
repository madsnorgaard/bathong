<script setup lang="ts">
/**
 * A chapter head: display type ending in the brand's own punctuation, the
 * jacaranda full stop. The mark states; no archive index, no eyebrow.
 * A chapter is an h2; where the head names the page itself (an index with no
 * other title) it is the h1, and looks the same.
 */
withDefaults(defineProps<{ title: string; level?: 1 | 2 }>(), { level: 2 })
</script>

<template>
  <component :is="`h${level}`" class="b-display-1 chapter-head" :class="{ 'is-chapter': level === 2 }">{{ title }}<span class="stop">.</span></component>
</template>

<style scoped>
.chapter-head {
  margin-bottom: var(--space-5);
  text-wrap: balance;
}
/* the longest page title, PHOTOGRAPHERS, fits a 320px phone */
.chapter-head:not(.is-chapter) {
  font-size: clamp(1.7rem, 1.1rem + 3.9vw, 4.6rem);
}
.is-chapter {
  font-size: clamp(1.75rem, 3.4vw, 3.25rem);
  margin-bottom: var(--space-4);
}
/* the stop is a square of its own, clear of the letter before it */
.stop {
  color: var(--jacaranda);
  margin-left: 0.04em;
}
</style>
