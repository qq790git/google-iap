/**
 * Google IAP 配置面板
 * 运行在编辑器渲染进程中
 */
export declare const template = "\n<div style=\"padding: 12px; font-family: sans-serif;\">\n    <h2>Google IAP \u914D\u7F6E</h2>\n    <p style=\"color: #aaa; margin-bottom: 16px;\">Google Play Billing \u5E94\u7528\u5185\u8D2D\u4E70 SDK \u5FEB\u901F\u63A5\u5165</p>\n\n    <section style=\"margin-bottom: 16px;\">\n        <h3>1. \u590D\u5236\u811A\u672C\u5230\u9879\u76EE</h3>\n        <p style=\"color: #ccc; margin-bottom: 8px;\">\u5C06 GoogleIAPManager.ts \u590D\u5236\u5230 assets/Script/ \u76EE\u5F55</p>\n        <ui-button id=\"btn-copy-ts\" type=\"primary\">\u590D\u5236 GoogleIAPManager.ts \u5230\u9879\u76EE</ui-button>\n        <p id=\"copy-status\" style=\"color: #0f0; margin-top: 4px; display: none;\"></p>\n    </section>\n\n    <section style=\"margin-bottom: 16px;\">\n        <h3>2. \u6784\u5EFA Android</h3>\n        <p style=\"color: #ccc;\">\u6784\u5EFA Android \u65F6\uFF0C\u63D2\u4EF6\u4F1A\u6839\u636E\u6784\u5EFA\u9762\u677F\u4E2D\u7684\u9009\u9879\u81EA\u52A8\u6CE8\u5165 Java \u6587\u4EF6\u548C Gradle \u4F9D\u8D56\u3002</p>\n    </section>\n\n    <section style=\"margin-bottom: 16px;\">\n        <h3>Gradle \u4F9D\u8D56\uFF08\u81EA\u52A8\u6CE8\u5165\uFF09</h3>\n        <pre style=\"background: #1e1e1e; padding: 8px; border-radius: 4px; overflow-x: auto;\"><code>implementation 'com.android.billingclient:billing:6.0.1'</code></pre>\n    </section>\n</div>\n";
export declare const $: {
    btnCopyTs: string;
    copyStatus: string;
};
export declare const methods: {};
export declare function ready(this: any): void;
export declare function close(): void;
