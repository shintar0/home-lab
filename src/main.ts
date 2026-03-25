import { createApp } from "vue";
import OpenLayersMap from "vue3-openlayers";
import App from "./App.vue";
import router from "./router";
import "./style.css";

// Vueアプリケーションの作成とマウント
const app = createApp(App);
app.use(router);
app.use(OpenLayersMap);
app.mount("#app");
