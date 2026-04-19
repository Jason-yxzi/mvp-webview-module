// 让 TypeScript 能识别 .vue 单文件组件模块类型。
declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>;
  export default component;
}

declare global {
  // 宿主 App 注入的 JSBridge 类型声明。
  interface Window {
    AppBridge?: {
      call: (method: string, payload?: Record<string, unknown>) => Promise<unknown>;
      postMessage?: (message: string) => void;
    };
  }
}

export {};
