<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { session, ROLE_LABEL, db } from './store.js'
import NotificationBell from './components/NotificationBell.vue'

const router = useRouter()
const NAV = [
  { to: '/', label: 'Dashboard', icon: '◧' },
  { to: '/members', label: 'Members & Beneficiaries', icon: '👥', roles: ['admin', 'hr'] },
  { to: '/verify', label: 'Patient Identification', icon: '✓', roles: ['admin', 'hr', 'provider'] },
  { to: '/submit', label: 'Submit a Bill', icon: '＋', roles: ['provider'] },
  { to: '/claims', label: 'Medical Bills', icon: '🧾', badge: true },
  { to: '/payments', label: 'Payments', icon: '₭', roles: ['accounts', 'admin'] },
  { to: '/providers', label: 'Hospitals & Clinics', icon: '🏥', roles: ['admin', 'hr', 'accounts'] },
  { to: '/announcements', label: 'Announcements', icon: '📢' },
  { to: '/reports', label: 'Reports', icon: '📊', roles: ['admin', 'hr', 'accounts'] },
  { to: '/admin', label: 'Administration', icon: '⚙', roles: ['admin'] },
]
const nav = computed(() => session.user ? NAV.filter(n => !n.roles || n.roles.includes(session.user.role)) : [])
const queue = computed(() => {
  const r = session.user?.role
  if (r === 'hr') return db.claims.filter(c => c.status === 'pending_hr').length
  if (r === 'accounts') return db.claims.filter(c => ['pending_accounts', 'approved'].includes(c.status)).length
  return 0
})
async function logout() { await router.push('/login'); session.user = null }
</script>

<template>
  <div v-if="!session.user || $route.meta.bare" class="public"><router-view /></div>
  <div v-else class="shell">
    <aside>
      <div class="brand"><span class="logo">✚</span><div><b>Sunbird MMS</b><small>Medical Management System</small></div></div>
      <nav>
        <router-link v-for="n in nav" :key="n.to" :to="n.to" :class="{ exact: n.to === '/' }">
          <span class="ic">{{ n.icon }}</span>{{ n.label }}
          <span v-if="n.badge && queue" class="badge">{{ queue }}</span>
        </router-link>
        <div class="sect">Other channels</div>
        <router-link to="/app"><span class="ic">📱</span>Mobile app</router-link>
        <router-link to="/ussd"><span class="ic">☎</span>USSD *384*77#</router-link>
        <router-link to="/chat"><span class="ic">💬</span>Chatbot</router-link>
      </nav>
      <div class="proto">Prototype for Workshop 3 demo. Fictional data, stored in this browser only.</div>
    </aside>
    <main>
      <header>
        <div></div>
        <div class="who">
          <NotificationBell />
          <div><b>{{ session.user.name }}</b><small>{{ ROLE_LABEL[session.user.role] }}</small></div>
          <button class="ghost" @click="logout">Switch user</button>
        </div>
      </header>
      <section class="content"><router-view :key="$route.fullPath" /></section>
    </main>
  </div>
</template>
