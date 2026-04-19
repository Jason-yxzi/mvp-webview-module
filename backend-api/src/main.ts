import { createApp } from "./app.js";
import { env } from "./shared/config/env.js";

// 进程入口：创建应用并监听配置端口。
const app = createApp();

app.listen(env.PORT, () => {
  console.log(`backend-api listening on ${env.PORT}`);
});
