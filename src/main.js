import { createApp } from 'vue'
import App from './App.vue'
import router from './router.js'
import './style.css'

// Inside the Android app (Capacitor) open straight on the employee mobile app
if (window.Capacitor?.isNativePlatform?.() && !location.hash.startsWith('#/app')) location.hash = '#/app'

createApp(App).use(router).mount('#app')
