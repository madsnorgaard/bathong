<script setup lang="ts">
/** The definition. The strongest brand object; lives on About in v2. */
withDefaults(
  defineProps<{
    headword?: string
    pos?: string
    senses?: string[]
    paper?: boolean
    /** the headword is the page's own title (About) */
    heading?: boolean
  }>(),
  {
    headword: 'ba·thong',
    pos: 'excl. / loc.',
    senses: () => [
      "what you say when you can't believe what you're seeing.",
      'among the people - where this work is made.',
    ],
    paper: false,
    heading: false,
  },
)
</script>

<template>
  <div class="b-dict" :class="{ 'b-dict--paper': paper }">
    <component :is="heading ? 'h1' : 'div'" class="entry">{{ headword }}</component>
    <p><span class="pos">{{ pos }}</span> - Sepedi / Setswana, from <em>batho</em>: people.</p>
    <ol class="senses">
      <li v-for="(sense, i) in senses" :key="i">{{ i + 1 }}. {{ sense }}</li>
    </ol>
  </div>
</template>

<style scoped>
.senses {
  list-style: none;
  margin-top: 8px;
}
</style>
