<script setup lang="ts">
/**
 * The feed: two frames hung large, then a strip of four. Every photograph
 * keeps its own shape and a row shares one height. The label names the maker,
 * and the essay the frame comes from when there is one.
 */
interface FrameDoc {
  id: string | number
  image?: { url?: string | null; alt?: string | null; width?: number | null; height?: number | null } | string | number | null
  photographer?: { name?: string | null } | string | number | null
  creditOverride?: string | null
  caption?: string | null
  location?: string | null
}
type EssayRef = { title: string; slug: string }

const props = defineProps<{ frames: FrameDoc[]; essays?: Map<string | number, EssayRef> }>()

const rows = computed(() =>
  [
    { strip: false, frames: props.frames.slice(0, 2), sizes: 'xs:100vw md:50vw lg:50vw xl:50vw' },
    { strip: true, frames: props.frames.slice(2, 6), sizes: stripSizes(props.frames.slice(2, 6).length) },
  ].filter((row) => row.frames.length),
)
// a short strip hangs its frames wider; under 390px they stand one to a row
function stripSizes(count: number): string {
  const share = Math.ceil(100 / Math.max(count, 1))
  return `320:100vw 390:50vw xs:50vw md:${share}vw lg:${share}vw xl:${share}vw`
}
</script>

<template>
  <div class="feed">
    <div v-for="(row, r) in rows" :key="r" class="hang" :class="{ 'hang--strip': row.strip }">
      <div v-for="frame in row.frames" :key="frame.id" :style="{ '--r': mediaAspect(frame.image) }">
        <BFrame
          :src="mediaSrc(frame.image as never)"
          :alt="typeof frame.image === 'object' && frame.image?.alt ? frame.image.alt : (frame.caption ?? '')"
          :aspect="mediaAspect(frame.image)"
          :credit="frameCredit(frame)"
          :place="frame.location ?? undefined"
          :sizes="row.sizes"
        />
        <p v-if="essays?.get(frame.id)" class="b-caption from">
          <NuxtLink :to="`/stories/${essays.get(frame.id)!.slug}`">{{ essays.get(frame.id)!.title }}</NuxtLink>
        </p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.feed {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}
.from {
  margin-top: var(--space-1);
}
@media (max-width: 840px), (pointer: coarse) {
  .from a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
  }
}
</style>
