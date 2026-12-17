<script setup>
import { ref, computed } from 'vue'
import { db, session, createBatch, payBatch, provider, findPerson, mwk, toCSV } from '../store.js'
const ready = computed(() => db.claims.filter(c => c.status === 'approved'))
const sel = ref([])
const selTotal = computed(() => ready.value.filter(c => sel.value.includes(c.id)).reduce((s, c) => s + c.amount, 0))
const canPay = session.user.role === 'accounts'
function make() { if (sel.value.length) { createBatch(sel.value); sel.value = [] } }
const refs = ref({})
function pay(b) { const r = (refs.value[b.id] || '').trim(); if (!r) return alert('Enter the bank / EFT reference first'); payBatch(b, r) }
const claimsOf = b => b.claimIds.map(id => db.claims.find(c => c.id === id)).filter(Boolean)
const totalOf = b => claimsOf(b).reduce((s, c) => s + c.amount, 0)
function byProvider(b) {
  const m = {}
  claimsOf(b).forEach(c => { m[c.providerId] = (m[c.providerId] || 0) + c.amount })
  return Object.entries(m).map(([p, v]) => ({ provider: provider(p).name, bank: provider(p).bank, amount: v }))
}
function exportBatch(b) {
  toCSV(claimsOf(b).map(c => ({ batch: b.id, bill: c.id, provider: provider(c.providerId).name, bankAccount: provider(c.providerId).bank, invoice: c.invoiceNo, patient: findPerson(c.patientId)?.person.name, amount: c.amount, glAccount: '6120-Staff Medical', costCentre: db.members.find(m => m.id === c.memberId)?.hotel, paymentRef: c.paymentRef })), `${b.id}-accounting-export.csv`)
}
const open = ref(null)
</script>

<template>
  <h1>Payment processing</h1>
  <div class="card">
    <h3>Approved bills ready for payment</h3>
    <table>
      <thead><tr><th v-if="canPay"><input type="checkbox" :checked="sel.length === ready.length && ready.length" @change="sel = $event.target.checked ? ready.map(c => c.id) : []" /></th><th>Bill</th><th>Provider</th><th>Patient</th><th>Approved</th><th class="r">Amount</th></tr></thead>
      <tr v-for="c in ready" :key="c.id">
        <td v-if="canPay"><input type="checkbox" :value="c.id" v-model="sel" /></td>
        <td><router-link :to="'/claims/' + c.id">{{ c.id }}</router-link></td><td>{{ provider(c.providerId).name }}</td><td>{{ findPerson(c.patientId)?.person.name }}</td>
        <td>{{ c.history[c.history.length - 1].at }}</td><td class="r">{{ mwk(c.amount) }}</td>
      </tr>
      <tr v-if="!ready.length"><td colspan="6" class="muted">No approved bills waiting.</td></tr>
    </table>
    <button v-if="canPay" :disabled="!sel.length" @click="make">Create payment batch ({{ sel.length }} bills, {{ mwk(selTotal) }})</button>
  </div>

  <div class="card">
    <h3>Payment batches</h3>
    <table>
      <thead><tr><th>Batch</th><th>Created</th><th>Bills</th><th class="r">Total</th><th>Status</th><th></th></tr></thead>
      <template v-for="b in db.batches" :key="b.id">
        <tr class="click" @click="open = open === b.id ? null : b.id">
          <td><b>{{ b.id }}</b></td><td>{{ b.created }}</td><td>{{ b.claimIds.length }}</td><td class="r">{{ mwk(totalOf(b)) }}</td>
          <td><span class="tag" :class="b.status">{{ b.status }}</span> <small v-if="b.ref" class="mono muted">{{ b.ref }}</small></td>
          <td class="r" @click.stop><button class="ghost sm" @click="exportBatch(b)">Export to accounting</button>
            <template v-if="canPay && b.status === 'Scheduled'"><input v-model="refs[b.id]" class="refin" placeholder="EFT ref." /><button class="sm" @click="pay(b)">Mark as paid</button></template></td>
        </tr>
        <tr v-if="open === b.id" class="sub"><td colspan="6">
          <b>Remittance by provider</b>
          <table class="compact"><tr v-for="r in byProvider(b)"><td>{{ r.provider }}</td><td class="mono">{{ r.bank }}</td><td class="r">{{ mwk(r.amount) }}</td></tr></table>
        </td></tr>
      </template>
    </table>
    <p class="muted tiny">Export file layout and the link to Sunbird's accounting system will be confirmed at requirements gathering.</p>
  </div>
</template>
