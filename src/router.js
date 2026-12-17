import { createRouter, createWebHashHistory } from 'vue-router'
import { session } from './store.js'

const routes = [
  { path: '/login', component: () => import('./views/Login.vue'), meta: { public: true } },
  { path: '/', component: () => import('./views/Dashboard.vue') },
  { path: '/members', component: () => import('./views/Members.vue'), meta: { roles: ['admin', 'hr'] } },
  { path: '/members/:id', component: () => import('./views/MemberDetail.vue'), meta: { roles: ['admin', 'hr', 'accounts', 'employee'] } },
  { path: '/verify', component: () => import('./views/Verify.vue'), meta: { roles: ['admin', 'hr', 'provider'] } },
  { path: '/submit', component: () => import('./views/SubmitClaim.vue'), meta: { roles: ['provider'] } },
  { path: '/claims', component: () => import('./views/Claims.vue') },
  { path: '/claims/:id', component: () => import('./views/ClaimDetail.vue') },
  { path: '/payments', component: () => import('./views/Payments.vue'), meta: { roles: ['accounts', 'admin'] } },
  { path: '/providers', component: () => import('./views/Providers.vue'), meta: { roles: ['admin', 'hr', 'accounts'] } },
  { path: '/reports', component: () => import('./views/Reports.vue'), meta: { roles: ['admin', 'hr', 'accounts'] } },
  { path: '/notifications', component: () => import('./views/Notifications.vue') },
  { path: '/announcements', component: () => import('./views/Announcements.vue') },
  { path: '/admin', component: () => import('./views/Admin.vue'), meta: { roles: ['admin'] } },
  { path: '/app', component: () => import('./channels/MobileApp.vue'), meta: { public: true, bare: true } },
  { path: '/ussd', component: () => import('./channels/Ussd.vue'), meta: { public: true, bare: true } },
  { path: '/chat', component: () => import('./channels/Chat.vue'), meta: { public: true, bare: true } },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({ history: createWebHashHistory(), routes })

router.beforeEach(to => {
  if (to.meta.public) return true
  if (to.path === '/login') return true
  if (!session.user) return '/login'
  if (to.meta.roles && !to.meta.roles.includes(session.user.role)) return '/'
  return true
})

export default router
