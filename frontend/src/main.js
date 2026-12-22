import { createApp } from "vue";
import App from "./base/App.vue";
import router from "./router/index.js";
import PrimeVue from "primevue/config";
import { activable } from "./utils/activable.js";
import { obra, prepararViajes } from "./utils/viajeObra.js";
import { prepararSalas } from './utils/cambioSala.js';
import { cuelga } from "./utils/colgar.js";
import { subrayado } from "./utils/subrayado.js";
import { iniciarApertura } from "./apertura/apertura.js";
import { pluginIdioma } from "./i18n/index.js";

import 'primeicons/primeicons.css';
import "./style.css";
import "@fontsource/gloock/400.css";
import "@fontsource-variable/hanken-grotesk";
import "./styles/glifos.css";
import "./styles/card-world.css";
import "./styles/tema.css";
import "./styles/viaje.css";
import "./styles/colgar.css";
import "./styles/pared.css";
import "./styles/tactil.css";


const app = createApp(App);

app.use(router);
app.use(PrimeVue);
app.use(pluginIdioma);
app.directive("activable", activable);
app.directive("obra", obra);
app.directive("cuelga", cuelga);
app.directive("subrayado", subrayado);
prepararViajes(router);
prepararSalas(router);

iniciarApertura(router);
app.mount("#app");
