<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { session, notificationsFor, pendingTasks, markRead, isRead } from '../store.js'
const router = useRouter()
const onlyUnread = ref(false)
const all = computed(() => notificationsFor(session.user))
const list = computed(() => all.value.filter(n => !onlyUnread.value || !isRead(session.user, n)))
const tasks = computed(() => pendingTasks(session.user))
function open(n) { markRead(session.user, [n]); if (n.link) router.push(n.link) }
</script>

<template>
  <div class="head"><h1>Notifications and alerts</h1>
    <div><label class="chk"><input type="checkbox" v-model="onlyUnread" /> Unread only</label></div></div>
  <div class="card">
    <h3>Needs your action</h3>
    <div class="tasks">
      <router-link v-for="t in tasks" :key="t.text" :to="t.link" class="task" :class="t.level"><b v-if="t.count">{{ t.count }}</b> {{ t.text }} →</router-link>
      <p v-if="!tasks.length" class="muted">You are up to date. Nothing is waiting on you.</p>
    </div>
  </div>
  <div class="card">
    <div class="head"><h3>Notifications</h3><button class="ghost sm" @click="markRead(session.user, all)">Mark all read</button></div>
    <div v-for="n in list" :key="n.id" class="note big" :class="[n.level, { unread: !isRead(session.user, n) }]" @click="open(n)">
      <b>{{ n.title }}</b><span>{{ n.body }}</span><small>{{ new Date(n.at).toLocaleString() }}</small>
    </div>
    <p v-if="!list.length" class="muted">No notifications.</p>
    <p class="muted tiny">In the live system each notification is also sent by SMS and email, and as a push message to the mobile app.</p>
  </div>
</template>
