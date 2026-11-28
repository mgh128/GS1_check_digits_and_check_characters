import { createApp } from 'vue';
import App from './App.vue';
// Order matters: the layered fallback, then the shared page shell, then the calculator's own rules.
import '../../styles/gs1-base-fallback.css';
import '../../styles/gs1-tool.css';
import './styles.css';

createApp(App).mount('#app');
