<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { db, session, CATEGORIES, RELATIONSHIPS, addDependant, setMemberStatus, usage, mwk, age, provider, log } from '../store.js'
import MemberCard from '../components/MemberCard.vue'
import StatusPill from '../components/StatusPill.vue'
const route = useRoute()
const m = computed(() => db.members.find(x => x.id === route.params.id))
const canEdit = computed(() => ['admin', 'hr'].includes(session.user.role))
const allowed = computed(() => session.user.role !== 'employee' || session.user.memberId === route.params.id)
const u = computed(() => usage(m.value.id))
const claims = computed(() => db.claims.filter(c => c.memberId === m.value.id))
const cardFor = ref(null)
const d = reactive({ name: '', relationship: 'Child', dob: '', gender: 'F' })
const err = ref('')
function add() {
  err.value = ''
  try { if (!d.name || !d.dob) throw new Error('Name and date of birth are required'); addDependant(m.value, { ...d }); d.name = ''; d.dob = '' }
  catch (e) { err.value = e.message }
}
function depStatus(dep, s) { dep.status = s; log(`Changed status of ${dep.id} to ${s}`) }
const people = computed(() => [{ ...m.value, relationship: null }, ...m.value.dependants])
const usedBy = id => claims.value.filter(c => c.patientId === id && !['rejected', 'pending_hr'].includes(c.status)).reduce((s, c) => s + c.amount, 0)
</script>

<template>
  <div v-if="!m || !allowed"><h1>Member not found</h1></div>
  <template v-else>
    <div class="head"><h1>{{ m.name }} <small class="mono muted">{{ m.id }}</small></h1>
      <div v-if="canEdit">
        <select :value="m.status" @change="setMemberStatus(m, $event.target.value)"><option>Active</option><option>Suspended</option><option>Left</option></select>
      </div>
    </div>
    <div class="grid2">
      <div class="card">
        <h3>Employee</h3>
        <dl><dt>Employee no.</dt><dd>{{ m.employeeNo }}</dd><dt>Hotel</dt><dd>{{ m.hotel }}</dd><dt>Department</dt><dd>{{ m.department }}</dd>
          <dt>Category</dt><dd>{{ m.category }}</dd><dt>Phone</dt><dd>{{ m.phone }}</dd><dt>Joined</dt><dd>{{ m.joined }}</dd><dt>Status</dt><dd><span class="tag" :class="m.status">{{ m.status }}</span></dd></dl>
      </div>
      <div class="card">
        <h3>Cover this year</h3>
        <div class="kpis small">
          <div><small>Annual family limit</small><b>{{ mwk(u.limit) }}</b></div>
          <div><small>Used</small><b>{{ mwk(u.used) }}</b></div>
          <div><small>Pending approval</small><b>{{ mwk(u.pending) }}</b></div>
          <div><small>Balance</small><b :class="u.balance > 0 ? 'ok' : 'bad'">{{ mwk(u.balance) }}</b></div>
        </div>
        <div class="meter"><span :style="{ width: Math.min(100, u.used / u.limit * 100) + '%' }"></span></div>
        <small class="muted">Up to {{ CATEGORIES[m.category].maxDependants }} dependants: spouse and children under 21.</small>
      </div>
    </div>

    <div class="card">
      <h3>Family and member cards</h3>
      <table>
        <thead><tr><th>Member ID</th><th>Name</th><th>Relationship</th><th>Age</th><th class="r">Used this year</th><th>Status</th><th></th></tr></thead>
        <tr v-for="p in people" :key="p.id">
          <td class="mono">{{ p.id }}</td><td>{{ p.name }}</td><td>{{ p.relationship || 'Principal' }}</td><td>{{ p.dob ? age(p.dob) : '' }}</td>
          <td class="r">{{ mwk(usedBy(p.id)) }}</td>
          <td><span class="tag" :class="p.status">{{ p.status }}</span></td>
          <td class="r"><button class="ghost sm" @click="cardFor = cardFor === p.id ? null : p.id">Card</button>
            <button v-if="canEdit && p.relationship" class="ghost sm" @click="depStatus(m.dependants.find(x => x.id === p.id), p.status === 'Active' ? 'Removed' : 'Active')">{{ p.status === 'Active' ? 'Remove' : 'Restore' }}</button></td>
        </tr>
      </table>
      <div v-if="cardFor" class="cardwrap"><MemberCard :member="m" :person="people.find(p => p.id === cardFor)" /><button class="ghost" onclick="window.print()">Print card</button></div>
      <div v-if="canEdit" class="inline-form">
        <h4>Add a dependant</h4>
        <input v-model="d.name" placeholder="Full name" />
        <select v-model="d.relationship"><option v-for="r in RELATIONSHIPS">{{ r }}</option></select>
        <select v-model="d.gender"><option>F</option><option>M</option></select>
        <input type="date" v-model="d.dob" />
        <button @click="add">Add</button>
        <p v-if="err" class="error">{{ err }}</p>
      </div>
    </div>

    <div class="card">
      <h3>Claim history</h3>
      <table>
        <thead><tr><th>Bill</th><th>Patient</th><th>Provider</th><th>Service</th><th>Date</th><th class="r">Amount</th><th>Status</th></tr></thead>
        <tr v-for="c in claims" :key="c.id">
          <td><router-link :to="'/claims/' + c.id">{{ c.id }}</router-link></td><td>{{ people.find(p => p.id === c.patientId)?.name }}</td>
          <td>{{ provider(c.providerId).name }}</td><td>{{ c.service }}</td><td>{{ c.serviceDate }}</td><td class="r">{{ mwk(c.amount) }}</td><td><StatusPill :status="c.status" /></td>
        </tr>
        <tr v-if="!claims.length"><td colspan="7" class="muted">No bills yet.</td></tr>
      </table>
    </div>
  </template>
</template>
