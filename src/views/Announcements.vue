<script setup>
import { ref, reactive, computed } from 'vue'
import { db, session, announcementsFor, postAnnouncement, deleteAnnouncement, ANN_CATEGORIES, AUDIENCES, log } from '../store.js'
const cat = ref('')
const canPost = ['admin', 'hr', 'accounts'].includes(session.user.role)
const list = computed(() => announcementsFor(session.user).filter(a => !cat.value || a.category === cat.value))
const show = ref(false), err = ref('')
const f = reactive({ title: '', body: '', category: 'General', audience: ['all'], pinned: false, sms: true })
function post() {
  err.value = ''
  if (!f.title || !f.body) return (err.value = 'Title and message are required')
  if (!f.audience.length) return (err.value = 'Choose who should receive it')
  postAnnouncement({ title: f.title, body: f.body, category: f.category, audience: [...f.audience], pinned: f.pinned })
  if (f.sms) log(`SMS/email copy of "${f.title}" queued (demo: not sent)`)
  Object.assign(f, { title: '', body: '', pinned: false }); show.value = false
}
function togglePin(a) { a.pinned = !a.pinned; log(`${a.pinned ? 'Pinned' : 'Unpinned'} announcement "${a.title}"`) }
const ICON = { General: '📣', 'Health and wellness': '🩺', 'Scheme rules and policy': '📘', Payments: '💳', 'Provider notices': '🏥', 'System maintenance': '🛠', Training: '🎓', Emergency: '🚨' }
const counts = computed(() => Object.fromEntries(ANN_CATEGORIES.map(c => [c, announcementsFor(session.user).filter(a => a.category === c).length])))
</script>

<template>
  <div class="head"><h1>Announcements</h1><button v-if="canPost" @click="show = !show">{{ show ? 'Close' : '+ New announcement' }}</button></div>

  <div v-if="show" class="card form">
    <h3>Post an announcement</h3>
    <div class="fgrid">
      <label>Title<input v-model="f.title" /></label>
      <label>Category<select v-model="f.category"><option v-for="c in ANN_CATEGORIES">{{ c }}</option></select></label>
    </div>
    <label>Message<textarea v-model="f.body" rows="4"></textarea></label>
    <div class="aud"><span class="muted">Send to:</span>
      <label v-for="(l, k) in AUDIENCES" :key="k" class="chk"><input type="checkbox" :value="k" v-model="f.audience" /> {{ l }}</label></div>
    <div class="aud"><label class="chk"><input type="checkbox" v-model="f.pinned" /> Pin to the top</label>
      <label class="chk"><input type="checkbox" v-model="f.sms" /> Also send by SMS and email</label></div>
    <p v-if="err" class="error">{{ err }}</p>
    <button @click="post">Publish</button>
  </div>

  <div class="tabs">
    <button :class="{ on: !cat }" @click="cat = ''">All</button>
    <button v-for="c in ANN_CATEGORIES" :key="c" :class="{ on: cat === c }" @click="cat = c" v-show="counts[c] || cat === c">{{ ICON[c] }} {{ c }} <b>{{ counts[c] }}</b></button>
  </div>
  <div v-for="a in list" :key="a.id" class="card ann" :class="[{ pinned: a.pinned }, a.category === 'Emergency' ? 'emerg' : '']">
    <div class="ann-top"><span class="ann-cat">{{ ICON[a.category] }} {{ a.category }}</span><span v-if="a.pinned" class="pin">📌 Pinned</span>
      <small class="muted">{{ new Date(a.at).toLocaleDateString() }} · {{ a.by }} · to {{ a.audience.map(x => AUDIENCES[x]).join(', ') }}</small></div>
    <h3>{{ a.title }}</h3>
    <p>{{ a.body }}</p>
    <div v-if="session.user.role === 'admin' || a.by === session.user.name" class="ann-act">
      <button class="ghost sm" @click="togglePin(a)">{{ a.pinned ? 'Unpin' : 'Pin' }}</button>
      <button class="ghost sm" @click="deleteAnnouncement(a)">Remove</button>
    </div>
  </div>
  <p v-if="!list.length" class="muted">No announcements in this category.</p>
</template>
