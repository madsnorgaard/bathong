<script setup lang="ts">
/**
 * An album's photographs, hung in rows: each keeps the shape it was shot in
 * and a row shares one height. Every one carries a credit: the file's own
 * when it has one, else the album's. The file's alt text is its caption.
 */
interface MediaLike {
  id: string | number
  url?: string | null
  alt?: string | null
  credit?: string | null
  width?: number | null
  height?: number | null
}

defineProps<{
  images: MediaLike[]
  credit: string
}>()
</script>

<template>
  <div class="run hang">
    <figure
      v-for="(image, i) in images"
      :key="image.id"
      class="cell"
      :style="{ '--r': mediaAspect(image) }"
    >
      <NuxtPicture
        v-if="mediaSrc(image as never)"
        :src="mediaSrc(image as never)!"
        :alt="image.alt ?? ''"
        :width="image.width ?? undefined"
        :height="image.height ?? undefined"
        sizes="390:100vw xs:100vw md:60vw lg:60vw xl:60vw"
        format="avif,webp"
        :loading="i === 0 ? 'eager' : 'lazy'"
        :img-attrs="{ class: 'run-img' }"
      />
      <FrameCaption standalone :credit="albumImageCredit(image, credit)" :index="frameIndex(i + 1, images.length)" />
      <!-- the same words are the photograph's alt text: shown here, said once there -->
      <p v-if="image.alt" class="b-caption note" aria-hidden="true">{{ image.alt }}</p>
    </figure>
  </div>
</template>

<style scoped>
.cell :deep(picture) {
  display: block;
}
.cell :deep(.run-img) {
  display: block;
  width: 100%;
  height: auto;
}
.note {
  margin-top: var(--space-1);
  max-width: 62ch;
  color: var(--grey-ghost);
}
</style>
