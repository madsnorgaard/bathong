<script setup lang="ts">
/**
 * Member sign-in (#13). One form, no marketing: members already know why
 * they are here. Anonymous visitors who hit a member page arrive with
 * ?next= and go back there afterwards (same-site paths only).
 */
import { safeNextPath } from '~/utils/auth'
import { isUnverifiedError } from '~/composables/useAuth'

useShareMeta({ title: 'Sign in', description: 'Member sign-in for the Bathong. collective.' })
useHead({ meta: [{ name: 'robots', content: 'noindex' }] })

const route = useRoute()
const { user, login } = useAuth()

const next = computed(() => safeNextPath(route.query.next))

// Already in: nothing to sign.
if (user.value) await navigateTo(next.value, { replace: true })

const email = ref('')
const password = ref('')
const pending = ref(false)
const errorMessage = ref('')
const unverified = ref(false)

async function submit() {
  if (pending.value) return
  pending.value = true
  errorMessage.value = ''
  unverified.value = false
  try {
    await login(email.value.trim(), password.value)
    await navigateTo(next.value, { replace: true })
  } catch (error) {
    errorMessage.value = (error as Error).message
    unverified.value = isUnverifiedError(error)
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <div class="chapter account-chapter">
    <ChapterHead title="Sign in" :level="1" />
    <form class="account-form" novalidate @submit.prevent="submit">
      <BField v-model="email" label="Email" name="email" type="email" required autocomplete="email" />
      <BField
        v-model="password"
        label="Password"
        name="password"
        type="password"
        required
        autocomplete="current-password"
      />
      <p v-if="errorMessage" class="b-caption error" role="alert">{{ errorMessage }}</p>
      <ResendVerification v-if="unverified" :email="email.trim()" />
      <BButton type="submit" variant="ghost" :disabled="pending || !email || !password">
        {{ pending ? 'Signing in...' : 'Sign in' }}
      </BButton>
      <p class="b-caption">
        <NuxtLink to="/account/forgot">Forgotten your password?</NuxtLink>
        <span class="sep">·</span>
        Not a member yet? <NuxtLink to="/account/sign-up">Make an account</NuxtLink>
      </p>
    </form>
  </div>
</template>

<style scoped>
.account-chapter {
  min-height: 60vh;
}
.account-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  max-width: 28rem;
}
.error {
  color: var(--link-on-dark);
}
.sep {
  margin: 0 var(--space-2);
  color: var(--grey-ghost);
}
.b-caption a {
  color: var(--grey-fog);
}
.b-caption a:hover {
  color: var(--link-on-dark);
}
</style>
