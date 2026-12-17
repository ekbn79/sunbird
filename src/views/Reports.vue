<script setup>
import { ref, computed } from 'vue'
import { db, mwk, provider, findPerson, STATUS, toCSV, HOTELS } from '../store.js'
import BarList from '../components/BarList.vue'
const y = new Date().getFullYear()
const from = ref(`${y}-01-01`), to = ref(`${y}-12-31`), hotel = ref('')
const COUNTED = ['pending_accounts', 'approved', 'scheduled', 'paid']
const mem = id => db.members.find(m => m.id === id)
const inRange = computed(() => db.claims.filter(c => c.serviceDate >= from.value && c.serviceDate <= to.value && (!hotel.value || mem(c.memberId)?.hotel === hotel.value)))
const spend = computed(() => inRange.value.filter(c => COUNTED.includes(c.status)))
function group(fn) {
  const m = {}
  spend.value.forEach(c => { const k = fn(c); m[k] = (m[k] || 0) + c.amount })
  return Object.entries(m).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
}
const byHotel = computed(() => group(c => mem(c.memberId)?.hotel))
const byDept = computed(() => group(c => mem(c.memberId)?.department))
const byProv = computed(() => group(c => provider(c.providerId).name))
const byService = computed(() => group(c => c.service))
const byMonth = computed(() => group(c => c.serviceDate.slice(0, 7)).sort((a, b) => a.label.localeCompare(b.label)))
const outstanding = computed(() => inRange.value.filter(c => ['pending_hr', 'pending_accounts', 'approved', 'scheduled'].includes(c.status)))
const exceptions = computed(() => inRange.value.filter(c => c.flags.length || c.status === 'rejected'))
const ageDays = c => Math.floor((Date.now() - new Date(c.submitted)) / 86400000)
const total = computed(() => spend.value.reduce((s, c) => s + c.amount, 0))
const tab = ref('spend')
function exp(name, rows) { toCSV(rows, `${name}-${from.value}-to-${to.value}.csv`) }
</script>

<template>
  <div class="head"><h1>Reports and dashboards</h1><button class="ghost" onclick="window.print()">Print / save as PDF</button></div>
  <div class="filters">
    <label>From <input type="date" v-model="from" /></label><label>To <input type="date" v-model="to" /></label>
    <select v-model="hotel"><option value="">All hotels</option><option v-for="h in HOTELS">{{ h }}</option></select>
  </div>
  <div class="tabs">
    <button :class="{ on: tab === 'spend' }" @click="tab = 'spend'">Expenditure</button>
    <button :class="{ on: tab === 'out' }" @click="tab = 'out'">Outstanding bills <b>{{ outstanding.length }}</b></button>
    <button :class="{ on: tab === 'exc' }" @click="tab = 'exc'">Exceptions <b>{{ exceptions.length }}</b></button>
  </div>

  <template v-if="tab === 'spend'">
    <div class="kpis">
      <div class="kpi"><small>Approved spend</small><b>{{ mwk(total) }}</b><span>{{ spend.length }} bills</span></div>
      <div class="kpi"><small>Average bill</small><b>{{ mwk(spend.length ? Math.round(total / spend.length) : 0) }}</b></div>
      <div class="kpi"><small>Rejected</small><b>{{ mwk(inRange.filter(c => c.status === 'rejected').reduce((s, c) => s + c.amount, 0)) }}</b><span>savings from controls</span></div>
    </div>
    <div class="grid2">
      <div class="card"><div class="head"><h3>By hotel</h3><button class="ghost sm" @click="exp('spend-by-hotel', byHotel)">CSV</button></div><BarList :items="byHotel" money /></div>
      <div class="card"><div class="head"><h3>By department</h3><button class="ghost sm" @click="exp('spend-by-department', byDept)">CSV</button></div><BarList :items="byDept" money /></div>
      <div class="card"><div class="head"><h3>By provider</h3><button class="ghost sm" @click="exp('spend-by-provider', byProv)">CSV</button></div><BarList :items="byProv" money /></div>
      <div class="card"><div class="head"><h3>By month (trend)</h3><button class="ghost sm" @click="exp('spend-by-month', byMonth)">CSV</button></div><BarList :items="byMonth" money /></div>
      <div class="card"><div class="head"><h3>By type of service</h3></div><BarList :items="byService" money /></div>
    </div>
  </template>

  <div v-if="tab === 'out'" class="card">
    <div class="head"><h3>Outstanding bills (ageing)</h3><button class="ghost sm" @click="exp('outstanding', outstanding.map(c => ({ bill: c.id, provider: provider(c.providerId).name, submitted: c.submitted, days: ageDays(c), amount: c.amount, status: STATUS[c.status] })))">CSV</button></div>
    <table><thead><tr><th>Bill</th><th>Provider</th><th>Submitted</th><th>Days open</th><th>Stage</th><th class="r">Amount</th></tr></thead>
      <tr v-for="c in outstanding" :key="c.id"><td><router-link :to="'/claims/' + c.id">{{ c.id }}</router-link></td><td>{{ provider(c.providerId).name }}</td><td>{{ c.submitted }}</td>
        <td :class="{ bad: ageDays(c) > 30 }">{{ ageDays(c) }}</td><td>{{ STATUS[c.status] }}</td><td class="r">{{ mwk(c.amount) }}</td></tr></table>
  </div>

  <div v-if="tab === 'exc'" class="card">
    <div class="head"><h3>Exception report</h3><button class="ghost sm" @click="exp('exceptions', exceptions.map(c => ({ bill: c.id, patient: findPerson(c.patientId)?.person.name, provider: provider(c.providerId).name, amount: c.amount, status: STATUS[c.status], issue: c.flags.join('; ') || c.rejectionReason })))">CSV</button></div>
    <table><thead><tr><th>Bill</th><th>Patient</th><th>Provider</th><th class="r">Amount</th><th>Issue</th></tr></thead>
      <tr v-for="c in exceptions" :key="c.id"><td><router-link :to="'/claims/' + c.id">{{ c.id }}</router-link></td><td>{{ findPerson(c.patientId)?.person.name }}</td>
        <td>{{ provider(c.providerId).name }}</td><td class="r">{{ mwk(c.amount) }}</td><td>{{ c.flags.join('; ') || 'Rejected: ' + c.rejectionReason }}</td></tr></table>
  </div>
</template>
