<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { session, notificationsFor, pendingTasks, markRead, isRead } from '../store.js'
const router = useRouter()
const open = ref(false)
const list = computed(() => notificationsFor(session.user))
const unread = computed(() => list.value.filter(n => !isRead(session.user, n)))
const tasks = computed(() => pendingTasks(session.user))
const urgent = computed(() => tasks.value.filter(t => t.level === 'urgent').length)
function go(link, n) { if (n) markRead(session.user, [n]); open.value = false; if (link) router.push(link) }
const ago = at => { const m = Math.round((Date.now() - new Date(at)) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago' }
</script>

<template>
  <div class="bellwrap">
    <button class="ghost bell" :class="{ ring: urgent }" @click="open = !open" title="Notifications and alerts">🔔<span v-if="unread.length + urgent" class="bcount">{{ unread.length + urgent }}</span></button>
    <div v-if="open" class="bellpanel" @click.stop>
      <div class="bp-sec" v-if="tasks.length">
        <h4>Needs your action</h4>
        <a v-for="t in tasks" :key="t.text" class="task" :class="t.level" @click="go(t.link)"><b v-if="t.count">{{ t.count }}</b> {{ t.text }}</a>
      </div>
      <div class="bp-sec">
        <div class="bp-head"><h4>Notifications</h4><a v-if="unread.length" @click="markRead(session.user, unread)">Mark all read</a></div>
        <a v-for="n in list.slice(0, 7)" :key="n.id" class="note" :class="[n.level, { unread: !isRead(session.user, n) }]" @click="go(n.link, n)">
          <b>{{ n.title }}</b><span>{{ n.body }}</span><small>{{ ago(n.at) }}</small>
        </a>
        <p v-if="!list.length" class="muted">Nothing yet.</p>
      </div>
      <div class="bp-foot"><a @click="go('/notifications')">All notifications</a> · <a @click="go('/announcements')">Announcements</a></div>
    </div>
    <div v-if="open" class="bp-backdrop" @click="open = false"></div>
  </div>
</template>
