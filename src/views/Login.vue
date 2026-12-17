<script setup>
import { useRouter } from 'vue-router'
import { USERS, session, ROLE_LABEL, log } from '../store.js'
const router = useRouter()
const desc = {
  admin: 'Users, roles, settings, audit trail, backup and restore',
  hr: 'Registers members, verifies eligibility, first-level bill approval',
  accounts: 'Second-level approval, payment batches, reconciliation',
  provider: 'Verifies patients, submits bills, tracks claim status',
  employee: 'Self-service: own and dependants\' usage, balance and history',
}
function enter(u) { session.user = { ...u }; log(`Signed in as ${ROLE_LABEL[u.role]}`); router.push('/') }
</script>

<template>
  <div class="login">
    <div class="login-card">
      <div class="brand big"><span class="logo">✚</span><div><b>Sunbird Tourism Plc</b><small>Medical Management System · Prototype</small></div></div>
      <p class="muted">Choose a demo user to see the system from that role. In the live system each user signs in with their own account and password.</p>
      <div class="roles">
        <button v-for="u in USERS" :key="u.id" class="role" @click="enter(u)">
          <b>{{ ROLE_LABEL[u.role] }}</b>
          <span>{{ u.name }}</span>
          <small>{{ desc[u.role] }}</small>
        </button>
      </div>
      <p class="muted">Or try the self-service channels for employees and hospitals:</p>
      <div class="channels">
        <router-link to="/app" custom v-slot="{ navigate }"><button class="ghost" @click="navigate">📱 Mobile app</button></router-link>
        <router-link to="/ussd" custom v-slot="{ navigate }"><button class="ghost" @click="navigate">☎ USSD *384*77#</button></router-link>
        <router-link to="/chat" custom v-slot="{ navigate }"><button class="ghost" @click="navigate">💬 WhatsApp chatbot</button></router-link>
      </div>
      <p class="tiny">Developed by Dividend Group. All names and figures are fictional demo data.</p>
    </div>
  </div>
</template>
