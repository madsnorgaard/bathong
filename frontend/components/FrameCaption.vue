<script setup lang="ts">
/**
 * The wall label: who made it, then where and when. Below the photograph,
 * never over it. In the reader and the viewer it also carries the index.
 */
const props = defineProps<{
  credit: string
  index?: string
  place?: string
  time?: string
  /** kept for callers outside a .b-frame; the label looks the same */
  standalone?: boolean
}>()

const where = computed(() => [props.place, props.time].filter(Boolean).join(', '))
</script>

<template>
  <figcaption class="caption label" :class="{ standalone }">
    <span class="b-credit">{{ credit }}</span>
    <span v-if="where" class="where">{{ where }}</span>
    <span v-if="index" class="index">{{ index }}</span>
  </figcaption>
</template>

<style scoped>
.label.label {
  position: static;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  align-items: baseline;
  gap: 0 var(--space-3);
  padding: var(--space-2) 0 0;
  border: 0;
  background: none;
  color: inherit;
  font-size: var(--text-caption);
  line-height: 1.45;
}
.b-credit {
  font-weight: 500;
  white-space: normal;
}
.where,
.index {
  color: var(--grey-ghost);
}
.index {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
}
</style>
