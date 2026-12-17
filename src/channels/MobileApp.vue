<script setup>
// Employee mobile app (installable PWA). Same data and rules as the web system;
// in production it calls the Laravel API and can be wrapped for Play Store / App
// Store with Capacitor.
import { ref, computed } from 'vue'
import { db, findPerson, usage, mwk, provider, STATUS, log } from '../store.js'
import MemberCard from '../components/MemberCard.vue'
import ChatBot from './ChatBot.vue'

const memberId = ref(sessionStorage.getItem('sunbird-app-member') || '')
const loginId = ref('SBT-0002'), pin = ref(''), err = ref('')
const tab = ref('home'), cardFor = ref(null), openClaim = ref(null), town = ref('')
const m = computed(() => db.members.find(x => x.id === memberId.value))
const u = computed(() => m.value && usage(m.value.id))
const claims = computed(() => m.value ? db.claims.filter(c => c.memberId === m.value.id).sort((a, b) => b.submitted.localeCompare(a.submitted)) : [])
const fam = computed(() => m.value ? [{ ...m.value, relationship: null }, ...m.value.dependants] : [])
const provs = computed(() => db.providers.filter(p => p.status === 'Active' && (!town.value || p.town === town.value)))
const towns = computed(() => [...new Set(db.providers.map(p => p.town))])
function login() {
  const hit = findPerson(loginId.value)
  if (!hit || hit.relationship !== 'Principal member') return (err.value = 'Enter the employee Member ID from your card')
  if (pin.value !== '1234') return (err.value = 'Wrong PIN (demo PIN is 1234)')
  memberId.value = hit.member.id; sessionStorage.setItem('sunbird-app-member', hit.member.id); err.value = ''
  log(`Mobile app sign-in: ${hit.member.id}`)
}
function logout() { memberId.value = ''; sessionStorage.removeItem('sunbird-app-member'); tab.value = 'home' }
const pct = computed(() => u.value ? Math.min(100, Math.round(u.value.used / u.value.limit * 100)) : 0)
const TABS = [['home', '🏠', 'Home'], ['bills', '🧾', 'Bills'], ['family', '👪', 'Family'], ['clinics', '🏥', 'Clinics'], ['help', '💬', 'Help']]
</script>

<template>
  <div class="chan-page app-page">
    <div class="chan-info">
      <h1>Sunbird Medical mobile app</h1>
      <p>Employees carry their medical card on their phone, check their family's balance, follow every bill from treatment to payment, find approved clinics and chat with the assistant.</p>
      <p>Sign in with Member ID <b class="mono">SBT-0002</b> and PIN <b class="mono">1234</b>.</p>
      <p>On a phone, open this page and choose <b>Add to Home Screen</b> to install it like an app.</p>
      <p class="muted tiny">Built as a Progressive Web App on the same code base as the web system; it can be packaged for Google Play and the App Store at go-live.</p>
      <router-link to="/login">← Back to the web system</router-link>
    </div>

    <div class="phone smart">
      <div class="app">
        <div v-if="!m" class="app-login">
          <span class="logo">✚</span>
          <h2>Sunbird Medical</h2>
          <p class="muted">Staff medical scheme</p>
          <input v-model="loginId" class="mono" placeholder="Member ID" />
          <input v-model="pin" type="password" inputmode="numeric" maxlength="4" placeholder="PIN" @keyup.enter="login" />
          <button @click="login">Sign in</button>
          <p v-if="err" class="error">{{ err }}</p>
          <small class="demo-hint">Demo: Member ID SBT-0002, PIN 1234</small>
        </div>

        <template v-else>
          <div class="app-top"><div><small>Muli bwanji,</small><b>{{ m.name.split(' ')[0] }}</b></div><button class="ghost sm" @click="logout">Sign out</button></div>
          <div class="app-body">
            <template v-if="tab === 'home'">
              <MemberCard :member="m" :person="m" />
              <div class="acard">
                <small>Family balance {{ new Date().getFullYear() }}</small>
                <b class="bigmoney">{{ mwk(u.balance) }}</b>
                <div class="meter"><span :style="{ width: pct + '%' }"></span></div>
                <small>{{ mwk(u.used) }} used of {{ mwk(u.limit) }} · {{ mwk(u.pending) }} pending</small>
              </div>
              <div class="acard">
                <div class="row-h"><b>Latest bills</b><a href="#" @click.prevent="tab = 'bills'">See all</a></div>
                <div v-for="c in claims.slice(0, 3)" :key="c.id" class="li"><div><b>{{ provider(c.providerId).name }}</b><small>{{ c.serviceDate }} · {{ c.service }}</small></div><div class="r"><b>{{ mwk(c.amount) }}</b><small :class="'st-' + c.status">{{ STATUS[c.status].split(' –')[0] }}</small></div></div>
                <p v-if="!claims.length" class="muted">No bills yet.</p>
              </div>
            </template>

            <template v-if="tab === 'bills'">
              <h3>My family's bills</h3>
              <div v-for="c in claims" :key="c.id" class="acard click" @click="openClaim = openClaim === c.id ? null : c.id">
                <div class="li"><div><b>{{ provider(c.providerId).name }}</b><small>{{ fam.find(p => p.id === c.patientId)?.name }} · {{ c.serviceDate }}</small></div><div class="r"><b>{{ mwk(c.amount) }}</b><small :class="'st-' + c.status">{{ STATUS[c.status].split(' –')[0] }}</small></div></div>
                <ol v-if="openClaim === c.id" class="timeline small"><li v-for="(h, i) in c.history" :key="i"><small>{{ h.at }}</small> {{ h.action }}</li></ol>
              </div>
              <p v-if="!claims.length" class="muted">No bills yet.</p>
            </template>

            <template v-if="tab === 'family'">
              <h3>Covered family</h3>
              <div v-for="p in fam" :key="p.id" class="acard click" @click="cardFor = cardFor === p.id ? null : p.id">
                <div class="li"><div><b>{{ p.name }}</b><small class="mono">{{ p.id }}</small></div><div class="r"><small>{{ p.relationship || 'Principal' }}</small><small :class="p.status === 'Active' ? 'ok' : 'bad'">{{ p.status }}</small></div></div>
                <div v-if="cardFor === p.id" class="mt"><MemberCard :member="m" :person="p" /></div>
              </div>
              <p class="muted tiny">Tap a person to show their card. Changes to dependants are made through HR.</p>
            </template>

            <template v-if="tab === 'clinics'">
              <h3>Approved hospitals and clinics</h3>
              <select v-model="town" class="full"><option value="">All towns</option><option v-for="t in towns">{{ t }}</option></select>
              <div v-for="p in provs" :key="p.id" class="acard"><div class="li"><div><b>{{ p.name }}</b><small>{{ p.type }} · {{ p.town }}</small></div><span>🏥</span></div></div>
            </template>

            <div v-if="tab === 'help'" class="app-chat"><ChatBot :member-id="m.id" compact /></div>
          </div>
          <nav class="app-tabs"><button v-for="[k, i, l] in TABS" :key="k" :class="{ on: tab === k }" @click="tab = k"><span>{{ i }}</span>{{ l }}</button></nav>
        </template>
      </div>
    </div>
  </div>
</template>
