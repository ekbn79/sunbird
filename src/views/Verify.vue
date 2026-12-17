<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { db, session, verify, mwk, provider } from '../store.js'
const router = useRouter()
const id = ref(''), result = ref(null)
const prov = ref(session.user.providerId || db.providers[0].id)
function check() { if (id.value.trim()) result.value = verify(id.value.trim(), prov.value) }
const recent = computed(() => db.verifications.filter(v => session.user.role !== 'provider' || v.providerId === session.user.providerId).slice(0, 10))
const samples = ['SBT-0002-02', 'SBT-0007', 'SBT-0005', 'SBT-0099']
</script>

<template>
  <h1>Patient identification</h1>
  <p class="muted">Check the member before treatment. Enter the ID on the card or scan its QR code. An eligible check returns a verification reference, which the hospital quotes on the bill.</p>
  <div class="card verify">
    <div class="vrow">
      <input v-model="id" class="big mono" placeholder="Member ID, e.g. SBT-0002-02" @keyup.enter="check" autofocus />
      <select v-if="session.user.role !== 'provider'" v-model="prov"><option v-for="p in db.providers" :value="p.id">{{ p.name }}</option></select>
      <button @click="check">Verify</button>
    </div>
    <small class="muted">Try: <a v-for="s in samples" :key="s" href="#" @click.prevent="id = s; check()" class="mono sample">{{ s }}</a></small>
  </div>

  <div v-if="result" class="card result" :class="result.ok ? 'good' : 'badbox'">
    <h2>{{ result.ok ? '✓ Eligible for treatment' : '✗ Not eligible' }}</h2>
    <template v-if="result.person">
      <dl>
        <dt>Patient</dt><dd><b>{{ result.person.name }}</b> <span class="mono">{{ result.person.id }}</span></dd>
        <dt>Relationship</dt><dd>{{ result.relationship }}{{ result.relationship !== 'Principal member' ? ' of ' + result.member.name : '' }}</dd>
        <dt>Workplace</dt><dd>{{ result.member.hotel }}</dd>
        <dt>Family balance</dt><dd>{{ mwk(result.usage.balance) }} of {{ mwk(result.usage.limit) }}</dd>
      </dl>
    </template>
    <ul v-if="result.reasons.length" class="reasons"><li v-for="r in result.reasons">{{ r }}</li></ul>
    <div v-if="result.ok" class="vref">Verification reference <b class="mono">{{ result.ref }}</b>
      <button v-if="session.user.role === 'provider'" @click="router.push({ path: '/submit', query: { id: result.person.id, ref: result.ref } })">Submit bill for this visit →</button>
    </div>
  </div>

  <div class="card">
    <h3>Recent checks</h3>
    <table class="compact">
      <thead><tr><th>Time</th><th>Member ID</th><th>Provider</th><th>Result</th><th>Reference</th></tr></thead>
      <tr v-for="v in recent" :key="v.at + v.id"><td>{{ new Date(v.at).toLocaleString() }}</td><td class="mono">{{ v.id }}</td><td>{{ provider(v.providerId).name }}</td>
        <td :class="v.ok ? 'ok' : 'bad'">{{ v.ok ? 'Eligible' : 'Refused: ' + v.reasons.join('; ') }}</td><td class="mono">{{ v.ref }}</td></tr>
      <tr v-if="!recent.length"><td colspan="5" class="muted">No checks yet.</td></tr>
    </table>
  </div>
</template>
