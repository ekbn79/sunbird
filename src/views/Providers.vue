<script setup>
import { reactive, ref } from 'vue'
import { db, session, mwk, log } from '../store.js'
const show = ref(false)
const f = reactive({ name: '', town: '', type: 'Clinic', bank: '' })
const canEdit = ['admin', 'hr'].includes(session.user.role)
const stats = p => { const cs = db.claims.filter(c => c.providerId === p.id); return { n: cs.length, paid: cs.filter(c => c.status === 'paid').reduce((s, c) => s + c.amount, 0), open: cs.filter(c => !['paid', 'rejected'].includes(c.status)).reduce((s, c) => s + c.amount, 0) } }
function add() { if (!f.name) return; const id = 'P' + (db.providers.length + 1); db.providers.push({ ...f, id, status: 'Pending approval' }); log(`Registered provider ${f.name}`); Object.assign(f, { name: '', town: '', bank: '' }); show.value = false }
function setStatus(p, s) { p.status = s; log(`Provider ${p.name} set to ${s}`) }
</script>

<template>
  <div class="head"><h1>Hospitals and clinics</h1><button v-if="canEdit" @click="show = !show">+ Register provider</button></div>
  <div v-if="show" class="card form"><div class="fgrid">
    <label>Name<input v-model="f.name" /></label><label>Town<input v-model="f.town" /></label>
    <label>Type<select v-model="f.type"><option>Hospital</option><option>Clinic</option><option>Pharmacy</option><option>Laboratory</option></select></label>
    <label>Bank account<input v-model="f.bank" /></label></div><button @click="add">Save</button></div>
  <table>
    <thead><tr><th>Provider</th><th>Type</th><th>Town</th><th>Bank</th><th>Bills</th><th class="r">Paid</th><th class="r">Outstanding</th><th>Status</th></tr></thead>
    <tr v-for="p in db.providers" :key="p.id">
      <td><b>{{ p.name }}</b></td><td>{{ p.type }}</td><td>{{ p.town }}</td><td class="mono">{{ p.bank }}</td><td>{{ stats(p).n }}</td>
      <td class="r">{{ mwk(stats(p).paid) }}</td><td class="r">{{ mwk(stats(p).open) }}</td>
      <td><span class="tag" :class="p.status.replace(' ', '')">{{ p.status }}</span>
        <button v-if="canEdit && p.status !== 'Active'" class="sm" @click="setStatus(p, 'Active')">Approve</button>
        <button v-if="canEdit && p.status === 'Active'" class="ghost sm" @click="setStatus(p, 'Suspended')">Suspend</button></td>
    </tr>
  </table>
</template>
