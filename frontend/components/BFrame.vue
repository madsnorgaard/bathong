<script setup lang="ts">
/**
 * A photograph and its wall label. The label hangs below the print and never
 * covers it; nothing is filtered or tinted. `aspect` is the file's own
 * width / height and shows the frame whole; without it the print is held to a
 * ratio: 3/2 default, 21/9 wide, 4/5 portrait, 1/1 social only.
 */
const props = withDefaults(
  defineProps<{
    src?: string | null
    alt?: string
    ratio?: 'default' | 'wide' | 'tall' | 'square'
    aspect?: number | null
    credit?: string
    captionIndex?: string
    place?: string
    time?: string
    /** Lead frames load eagerly; everything else is lazy. */
    eager?: boolean
    /**
     * Nuxt Image screen-keyed sizes ("xs:100vw md:33vw"): each key adds its
     * width at 1x and 2x to the srcset, and the value holds from that screen
     * up to the next key. Screens are 480/840/1440/1920 in nuxt.config. The
     * grids are fluid at every width, so the xl value is a fraction of the
     * viewport, never a pixel width: 'xl:60vw' offers 1152w and 2304w, which
     * covers a 3440px display at 1x (#171).
     */
    sizes?: string
  }>(),
  { alt: '', ratio: 'default', eager: false, sizes: 'xs:100vw md:100vw lg:100vw xl:100vw' },
)

/**
 * A 390px phone at 2x asks for 780px. The xs screen is 480, so a sizes spec
 * without a 390 key offers that phone nothing between the xs value at 1x and
 * at 2x (480w and 960w for 100vw), and the browser takes the larger one for
 * a 344px box (#185, #187). Every frame gets the 390 key for its xs value
 * unless the caller set one; the keys add candidates, they take none away.
 */
const phoneSizes = computed(() => {
  const spec = props.sizes
  if (/(^|\s)390:/.test(spec)) return spec
  const xs = /(^|\s)xs:(\S+)/.exec(spec)
  return xs ? `390:${xs[2]} ${spec}` : spec
})

const ratioClass = computed(() => ({
  'b-frame--wide': props.ratio === 'wide',
  'b-frame--tall': props.ratio === 'tall',
  'b-frame--square': props.ratio === 'square',
}))
</script>

<template>
  <figure class="b-frame hung" :class="ratioClass">
    <div class="print" :style="aspect ? { aspectRatio: String(aspect) } : undefined">
      <NuxtPicture
        v-if="src"
        :src="src"
        :alt="alt"
        :sizes="phoneSizes"
        format="avif,webp"
        :loading="eager ? 'eager' : 'lazy'"
        :preload="eager"
        :img-attrs="{ class: 'frame-img' }"
      />
      <div v-else class="photo-slot b-caption">Photo slot</div>
    </div>
    <slot />
    <FrameCaption v-if="credit" :credit="credit" :index="captionIndex" :place="place" :time="time" />
  </figure>
</template>

<style scoped>
/* the figure is print plus label, so the ratio and the edge move to the print */
.hung {
  aspect-ratio: auto;
  overflow: visible;
  border: 0;
  filter: none;
  margin: 0;
}
.print {
  position: relative;
  aspect-ratio: 3 / 2;
  overflow: hidden;
  background: var(--ink-lift);
}
.b-frame--wide .print {
  aspect-ratio: 21 / 9;
}
.b-frame--tall .print {
  aspect-ratio: 4 / 5;
}
.b-frame--square .print {
  aspect-ratio: 1;
}
.print :deep(picture),
.print :deep(.frame-img) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.photo-slot {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: var(--grey-ghost);
}
</style>
