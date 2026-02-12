"use strict";
/**
 * Google IAP 配置面板
 * 运行在编辑器渲染进程中
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.close = exports.ready = exports.methods = exports.$ = exports.template = void 0;
const panelHTML = `
<div style="padding: 12px; font-family: sans-serif;">
    <h2>Google IAP 配置</h2>
    <p style="color: #aaa; margin-bottom: 16px;">Google Play Billing 应用内购买 SDK 快速接入</p>

    <section style="margin-bottom: 16px;">
        <h3>1. 复制脚本到项目</h3>
        <p style="color: #ccc; margin-bottom: 8px;">将 GoogleIAPManager.ts 复制到 assets/Script/ 目录</p>
        <ui-button id="btn-copy-ts" type="primary">复制 GoogleIAPManager.ts 到项目</ui-button>
        <p id="copy-status" style="color: #0f0; margin-top: 4px; display: none;"></p>
    </section>

    <section style="margin-bottom: 16px;">
        <h3>2. 构建 Android</h3>
        <p style="color: #ccc;">构建 Android 时，插件会根据构建面板中的选项自动注入 Java 文件和 Gradle 依赖。</p>
    </section>

    <section style="margin-bottom: 16px;">
        <h3>Gradle 依赖（自动注入）</h3>
        <pre style="background: #1e1e1e; padding: 8px; border-radius: 4px; overflow-x: auto;"><code>implementation 'com.android.billingclient:billing:6.0.1'</code></pre>
    </section>
</div>
`;
let panelRef = null;
exports.template = panelHTML;
exports.$ = {
    btnCopyTs: '#btn-copy-ts',
    copyStatus: '#copy-status',
};
exports.methods = {};
function ready() {
    panelRef = this;
    this.$.btnCopyTs.addEventListener('confirm', async () => {
        try {
            const result = await Editor.Message.request('google-iap', 'copy-ts-to-project');
            const statusEl = panelRef.$.copyStatus;
            statusEl.style.display = 'block';
            if (result) {
                statusEl.style.color = '#0f0';
                statusEl.innerText = '✓ 复制成功！';
            }
            else {
                statusEl.style.color = '#f00';
                statusEl.innerText = '✗ 复制失败，请查看控制台';
            }
        }
        catch (e) {
            console.error('复制失败:', e);
        }
    });
}
exports.ready = ready;
function close() {
    panelRef = null;
}
exports.close = close;
