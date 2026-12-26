<script setup lang="ts">
/** The fee, said once: what it costs to join, then by the month or the year. */
import type { Membership } from '~/types/payload-types'

const props = defineProps<{ membership: Membership | null | undefined }>()

const firstYear = computed(() => {
  const { joiningFee, priceMonthly, priceAnnual } = props.membership ?? {}
  if (joiningFee == null || priceMonthly == null || priceAnnual == null) return null
  return { annual: joiningFee + priceAnnual, monthly: joiningFee + priceMonthly * 12 }
})
</script>

<template>
  <div class="fee">
    <p class="join-fee">
      <span class="amount">{{ formatPrice(membership?.joiningFee) }}</span> to join, once. Then choose:
    </p>
    <dl class="plans">
      <div>
        <dt>Monthly</dt>
        <dd><span class="amount">{{ formatPrice(membership?.priceMonthly) }}</span> a month</dd>
      </div>
      <div>
        <dt>Annual</dt>
        <dd><span class="amount">{{ formatPrice(membership?.priceAnnual) }}</span> a year</dd>
      </div>
    </dl>
    <p v-if="firstYear" class="first-year">
      With the joining fee, the first year comes to {{ formatPrice(firstYear.annual) }} paid annually,
      or {{ formatPrice(firstYear.monthly) }} paid monthly.
    </p>
    <p v-if="membership?.priceNote" class="note">{{ membership.priceNote }}</p>
  </div>
</template>

<style scoped>
.fee {
  max-width: 34rem;
}
.amount {
  font-family: var(--font-display);
  font-size: var(--text-display-2);
  line-height: 1;
  margin-right: var(--space-1);
}
.plans {
  display: grid;
  grid-template-columns: 1fr 1fr;
  margin: var(--space-4) 0;
  border-block: var(--border-frame);
}
.plans > div {
  padding: var(--space-3) var(--space-3) var(--space-3) 0;
}
.plans > div + div {
  padding-left: var(--space-3);
  border-left: 1px solid var(--ink);
}
.plans dt {
  color: var(--grey-ink);
  margin-bottom: var(--space-2);
}
.plans dd {
  margin: 0;
}
.first-year,
.note {
  max-width: 48ch;
}
.note {
  margin-top: var(--space-3);
  font-size: var(--text-caption);
  color: var(--grey-ink);
}
</style>
