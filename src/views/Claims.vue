<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { db, session, STATUS, visibleClaims, findPerson, provider, mwk, toCSV, HOTELS } from '../store.js'
import StatusPill from '../components/StatusPill.vue'
const router = useRouter()
const role = session.user.role
const defaultTab = role === 'hr' ? 'pending_hr' : role === 'accounts' ? 'pending_accounts' : ''
const status = ref(defaultTab), q = ref(''), prov = ref(''), hotel = ref(''), onlyFlagged = ref(false)
const hotelOf = c => db.members.find(m => m.id === c.memberId)?.hotel
const list = computed(() => visibleClaims.value.filter(c =>
  (!status.value || c.status === status.value) && (!prov.value || c.providerId === prov.value) && (!hotel.value || hotelOf(c) === hotel.value) &&
  (!onlyFlagged.value || c.flags.length) &&
  (!q.value || (c.id + c.invoiceNo + c.patientId + (findPerson(c.patientId)?.person.name || '')).toLowerCase().includes(q.value.toLowerCase())))
  .sort((a, b) => b.submitted.localeCompare(a.submitted)))
const count = s => visibleClaims.value.filter(c => !s || c.status === s).length
const total = computed(() => list.value.reduce((s, c) => s + c.amount, 0))
function exportCSV() {
  toCSV(list.value.map(c => ({ bill: c.id, submitted: c.submitted, serviceDate: c.serviceDate, memberId: c.memberId, patientId: c.patientId, patient: findPerson(c.patientId)?.person.name, hotel: hotelOf(c), provider: provider(c.providerId).name, invoice: c.invoiceNo, service: c.service, amount: c.amount, status: STATUS[c.status], flags: c.flags.join('; '), paymentRef: c.paymentRef })), 'medical-bills.csv')
}
</script>

<template>
  <div class="head"><h1>Medical bills</h1><button class="ghost" @click="exportCSV">Export to Excel (CSV)</button></div>
  <div class="tabs">
    <button :class="{ on: !status }" @click="status = ''">All <b>{{ count('') }}</b></button>
    <button v-for="(l, k) in STATUS" :key="k" :class="{ on: status === k }" @click="status = k">{{ l }} <b>{{ count(k) }}</b></button>
  </div>
  <div class="filters">
    <input v-model="q" placeholder="Search bill no., invoice, member ID or name" />
    <select v-if="role !== 'provider'" v-model="prov"><option value="">All providers</option><option v-for="p in db.providers" :value="p.id">{{ p.name }}</option></select>
    <select v-if="!['provider', 'employee'].includes(role)" v-model="hotel"><option value="">All hotels</option><option v-for="h in HOTELS">{{ h }}</option></select>
    <label class="chk"><input type="checkbox" v-model="onlyFlagged" /> Flagged only</label>
  </div>
  <table>
    <thead><tr><th>Bill</th><th>Patient</th><th>Provider</th><th>Service</th><th>Submitted</th><th class="r">Amount</th><th>Status</th></tr></thead>
    <tr v-for="c in list" :key="c.id" class="click" @click="router.push('/claims/' + c.id)">
      <td><b>{{ c.id }}</b><br><small class="muted">{{ c.invoiceNo }}</small></td>
      <td>{{ findPerson(c.patientId)?.person.name }}<br><small class="muted mono">{{ c.patientId }} · {{ hotelOf(c) }}</small></td>
      <td>{{ provider(c.providerId).name }}</td><td>{{ c.service }}</td><td>{{ c.submitted }}</td>
      <td class="r">{{ mwk(c.amount) }}</td>
      <td><StatusPill :status="c.status" /><span v-if="c.flags.length" class="flag" :title="c.flags.join('\n')">⚑ {{ c.flags.length }}</span></td>
    </tr>
    <tr v-if="!list.length"><td colspan="7" class="muted">Nothing here.</td></tr>
    <tfoot v-else><tr><td colspan="5">{{ list.length }} bills</td><td class="r"><b>{{ mwk(total) }}</b></td><td></td></tr></tfoot>
  </table>
</template>
