<script setup>
import { computed } from 'vue'
import { db, session, mwk, STATUS, visibleClaims, usage, findPerson, provider, pendingTasks, announcementsFor } from '../store.js'
import StatusPill from '../components/StatusPill.vue'
import BarList from '../components/BarList.vue'
import MemberCard from '../components/MemberCard.vue'

const role = computed(() => session.user.role)
const claims = visibleClaims
const sum = arr => arr.reduce((s, c) => s + c.amount, 0)
const year = new Date().getFullYear()
const ytd = computed(() => claims.value.filter(c => ['approved', 'scheduled', 'paid', 'pending_accounts'].includes(c.status) && c.serviceDate.startsWith(year)))
const outstanding = computed(() => claims.value.filter(c => ['pending_hr', 'pending_accounts', 'approved', 'scheduled'].includes(c.status)))
const flagged = computed(() => claims.value.filter(c => c.flags.length && !['paid', 'rejected'].includes(c.status)))
const byHotel = computed(() => {
  const m = {}
  ytd.value.forEach(c => { const h = db.members.find(x => x.id === c.memberId)?.hotel || '?'; m[h] = (m[h] || 0) + c.amount })
  return Object.entries(m).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
})
const byStatus = computed(() => Object.keys(STATUS).map(k => ({ label: STATUS[k], value: claims.value.filter(c => c.status === k).length })))
const me = computed(() => role.value === 'employee' ? db.members.find(m => m.id === session.user.memberId) : null)
const myUsage = computed(() => me.value ? usage(me.value.id) : null)
const tasks = computed(() => pendingTasks(session.user))
const anns = computed(() => announcementsFor(session.user).slice(0, 3))
const recent = computed(() => claims.value.slice().sort((a, b) => b.submitted.localeCompare(a.submitted)).slice(0, 6))
</script>

<template>
  <h1>Welcome, {{ session.user.name.split(' ')[0] === 'Dr.' ? session.user.name : session.user.name.split(' ')[0] }}</h1>

  <div class="grid2">
    <div class="card">
      <h3>🔔 Needs your action</h3>
      <div class="tasks">
        <router-link v-for="t in tasks" :key="t.text" :to="t.link" class="task" :class="t.level"><b v-if="t.count">{{ t.count }}</b> {{ t.text }} →</router-link>
        <p v-if="!tasks.length" class="muted">You are up to date. Nothing is waiting on you.</p>
      </div>
    </div>
    <div class="card">
      <div class="head"><h3>📢 Announcements</h3><router-link to="/announcements">All →</router-link></div>
      <div v-for="a in anns" :key="a.id" class="ann-mini"><small>{{ a.pinned ? '📌 ' : '' }}{{ a.category }} · {{ new Date(a.at).toLocaleDateString() }}</small><b>{{ a.title }}</b></div>
    </div>
  </div>

  <template v-if="me">
    <div class="grid2">
      <MemberCard :member="me" :person="me" />
      <div class="card">
        <h3>My medical cover, {{ year }}</h3>
        <div class="kpis small">
          <div><small>Annual limit</small><b>{{ mwk(myUsage.limit) }}</b></div>
          <div><small>Used</small><b>{{ mwk(myUsage.used) }}</b></div>
          <div><small>Pending</small><b>{{ mwk(myUsage.pending) }}</b></div>
          <div><small>Balance</small><b class="ok">{{ mwk(myUsage.balance) }}</b></div>
        </div>
        <div class="meter"><span :style="{ width: Math.min(100, myUsage.used / myUsage.limit * 100) + '%' }"></span></div>
        <router-link :to="'/members/' + me.id">View my family and cards →</router-link>
      </div>
    </div>
  </template>

  <div v-else class="kpis">
    <div class="kpi"><small>Bills paid / approved {{ year }}</small><b>{{ mwk(sum(ytd)) }}</b><span>{{ ytd.length }} bills</span></div>
    <div class="kpi"><small>Outstanding</small><b>{{ mwk(sum(outstanding)) }}</b><span>{{ outstanding.length }} bills in workflow</span></div>
    <div class="kpi warn"><small>Flagged for review</small><b>{{ flagged.length }}</b><span>duplicates, limits, no verification</span></div>
    <div class="kpi" v-if="role !== 'provider'"><small>Members covered</small><b>{{ db.members.filter(m => m.status === 'Active').length }}</b><span>+ {{ db.members.reduce((s, m) => s + m.dependants.filter(d => d.status === 'Active').length, 0) }} dependants</span></div>
    <div class="kpi" v-else><small>Paid to you</small><b>{{ mwk(sum(claims.filter(c => c.status === 'paid'))) }}</b><span>{{ claims.filter(c => c.status === 'paid').length }} bills</span></div>
  </div>

  <div class="grid2">
    <div class="card" v-if="role !== 'employee' && role !== 'provider'">
      <h3>Spend by hotel, {{ year }}</h3>
      <BarList :items="byHotel" money />
    </div>
    <div class="card" v-else>
      <h3>Bills by status</h3>
      <BarList :items="byStatus.filter(s => s.value)" />
    </div>
    <div class="card">
      <h3>Recent bills</h3>
      <table class="compact">
        <tr v-for="c in recent" :key="c.id">
          <td><router-link :to="'/claims/' + c.id">{{ c.id }}</router-link><br><small class="muted">{{ findPerson(c.patientId)?.person.name }} · {{ provider(c.providerId).name }}</small></td>
          <td class="r">{{ mwk(c.amount) }}<br><StatusPill :status="c.status" /></td>
        </tr>
      </table>
      <router-link to="/claims">All bills →</router-link>
    </div>
  </div>
</template>
