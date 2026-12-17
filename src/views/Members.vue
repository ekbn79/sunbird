<script setup>
import { ref, computed, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { db, HOTELS, DEPARTMENTS, CATEGORIES, addMember, usage, mwk, toCSV } from '../store.js'
const router = useRouter()
const q = ref(''), hotel = ref(''), status = ref('Active'), showForm = ref(false)
const list = computed(() => db.members.filter(m =>
  (!hotel.value || m.hotel === hotel.value) && (!status.value || m.status === status.value) &&
  (!q.value || (m.name + m.id + m.employeeNo + m.dependants.map(d => d.name + d.id).join()).toLowerCase().includes(q.value.toLowerCase()))))
const f = reactive({ name: '', employeeNo: '', gender: 'F', hotel: HOTELS[1], department: DEPARTMENTS[0], category: 'General Staff', phone: '', joined: new Date().toISOString().slice(0, 10) })
function save() {
  if (!f.name || !f.employeeNo) return alert('Name and employee number are required')
  const id = addMember({ ...f })
  router.push('/members/' + id)
}
function exportCSV() {
  toCSV(list.value.map(m => ({ id: m.id, employeeNo: m.employeeNo, name: m.name, hotel: m.hotel, department: m.department, category: m.category, status: m.status, dependants: m.dependants.length, used: usage(m.id).used })), 'members.csv')
}
</script>

<template>
  <div class="head"><h1>Employees and beneficiaries</h1>
    <div><button class="ghost" @click="exportCSV">Export</button> <button @click="showForm = !showForm">{{ showForm ? 'Close' : '+ Register employee' }}</button></div></div>

  <div v-if="showForm" class="card form">
    <h3>Register a new employee (joiner)</h3>
    <div class="fgrid">
      <label>Full name<input v-model="f.name" /></label>
      <label>Employee number<input v-model="f.employeeNo" /></label>
      <label>Gender<select v-model="f.gender"><option>F</option><option>M</option></select></label>
      <label>Hotel / site<select v-model="f.hotel"><option v-for="h in HOTELS">{{ h }}</option></select></label>
      <label>Department<select v-model="f.department"><option v-for="d in DEPARTMENTS">{{ d }}</option></select></label>
      <label>Medical category<select v-model="f.category"><option v-for="(c, k) in CATEGORIES" :value="k">{{ k }} ({{ mwk(c.annualLimit) }}/yr, up to {{ c.maxDependants }} dependants)</option></select></label>
      <label>Phone<input v-model="f.phone" /></label>
      <label>Date joined<input type="date" v-model="f.joined" /></label>
    </div>
    <button @click="save">Save and issue member ID</button>
  </div>

  <div class="filters">
    <input v-model="q" placeholder="Search name, member ID or employee no." />
    <select v-model="hotel"><option value="">All hotels</option><option v-for="h in HOTELS">{{ h }}</option></select>
    <select v-model="status"><option value="">All statuses</option><option>Active</option><option>Suspended</option><option>Left</option></select>
  </div>
  <table>
    <thead><tr><th>Member ID</th><th>Name</th><th>Hotel</th><th>Department</th><th>Category</th><th>Dependants</th><th class="r">Used / limit</th><th>Status</th></tr></thead>
    <tr v-for="m in list" :key="m.id" class="click" @click="router.push('/members/' + m.id)">
      <td class="mono">{{ m.id }}</td><td><b>{{ m.name }}</b><br><small class="muted">{{ m.employeeNo }}</small></td>
      <td>{{ m.hotel }}</td><td>{{ m.department }}</td><td>{{ m.category }}</td><td>{{ m.dependants.filter(d => d.status === 'Active').length }}</td>
      <td class="r">{{ mwk(usage(m.id).used) }}<br><small class="muted">of {{ mwk(usage(m.id).limit) }}</small></td>
      <td><span class="tag" :class="m.status">{{ m.status }}</span></td>
    </tr>
  </table>
</template>
