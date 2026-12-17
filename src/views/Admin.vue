<script setup>
import { ref } from 'vue'
import { db, USERS, ROLE_LABEL, CATEGORIES, mwk, resetDemo, log } from '../store.js'
const PERMS = [
  ['Register members and dependants', ['admin', 'hr']], ['Verify patients', ['admin', 'hr', 'provider']], ['Submit bills', ['provider']],
  ['Approve level 1 (medical)', ['hr']], ['Approve level 2 (accounts)', ['accounts']], ['Create and pay batches', ['accounts']],
  ['Reports', ['admin', 'hr', 'accounts']], ['View own usage', ['employee']], ['Settings, audit, backup', ['admin']],
]
const q = ref('')
function backup() {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }))
  a.download = `sunbird-mms-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click()
  log('Downloaded a full data backup')
}
function restore(e) {
  const file = e.target.files[0]; if (!file) return
  file.text().then(t => { const d = JSON.parse(t); if (!d.members) return alert('Not a valid backup file'); Object.assign(db, d); log('Restored data from backup ' + file.name) })
}
function reset() { if (confirm('Reset all demo data to the starting point?')) { resetDemo(); log('Demo data reset') } }
</script>

<template>
  <h1>Administration and security</h1>
  <div class="grid2">
    <div class="card">
      <h3>Business rules</h3>
      <label class="row">HR / Medical Officer approval limit (MWK)<input type="number" v-model.number="db.settings.hrApprovalLimit" /></label>
      <label class="row chk"><input type="checkbox" v-model="db.settings.requireVerification" /> Require point-of-care verification for every bill</label>
      <label class="row">Financial year starts<input type="date" v-model="db.settings.financialYearStart" /></label>
      <table class="compact"><thead><tr><th>Category</th><th class="r">Annual family limit</th><th class="r">Max dependants</th></tr></thead>
        <tr v-for="(c, k) in CATEGORIES" :key="k"><td>{{ k }}</td><td class="r">{{ mwk(c.annualLimit) }}</td><td class="r">{{ c.maxDependants }}</td></tr></table>
    </div>
    <div class="card">
      <h3>Role-based access</h3>
      <table class="compact perms"><thead><tr><th></th><th v-for="(l, r) in ROLE_LABEL" :key="r">{{ l }}</th></tr></thead>
        <tr v-for="[p, roles] in PERMS" :key="p"><td>{{ p }}</td><td v-for="(l, r) in ROLE_LABEL" :key="r" class="c">{{ roles.includes(r) ? '●' : '' }}</td></tr></table>
      <h4>Demo users</h4>
      <ul class="plain"><li v-for="u in USERS" :key="u.id">{{ u.name }} <span class="muted">({{ u.title }})</span></li></ul>
    </div>
  </div>
  <div class="card">
    <h3>Backup and recovery</h3>
    <button @click="backup">Download backup (JSON)</button>
    <label class="ghost filebtn">Restore from backup<input type="file" accept=".json" @change="restore" hidden /></label>
    <button class="badbtn" @click="reset">Reset demo data</button>
  </div>
  <div class="card">
    <div class="head"><h3>Audit trail</h3><input v-model="q" placeholder="Filter" /></div>
    <table class="compact"><thead><tr><th>When</th><th>User</th><th>Action</th></tr></thead>
      <tr v-for="(a, i) in db.audit.filter(a => !q || (a.user + a.action).toLowerCase().includes(q.toLowerCase())).slice(0, 200)" :key="i">
        <td>{{ new Date(a.at).toLocaleString() }}</td><td>{{ a.user }}</td><td>{{ a.action }}</td></tr></table>
  </div>
</template>
