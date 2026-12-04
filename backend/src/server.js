import { createApp } from "./app.js";
import { env } from "./config/env.js";

createApp().listen(env.PORT, () => console.log(`JusticeLaw API listening on :${env.PORT}`));
