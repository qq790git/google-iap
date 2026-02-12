/**
 * Google IAP 扩展主入口
 * 运行在编辑器主进程中
 */
import * as fs from 'fs';
import * as path from 'path';

export const methods = {
    openPanel() {
        Editor.Panel.open('google-iap.default');
    },

    /** 复制 GoogleIAPManager.ts 到项目 assets/Script/ */
    'copy-ts-to-project'() {
        try {
            const projectPath = Editor.Project.path;
            const targetDir = path.join(projectPath, 'assets/Script');
            const targetFile = path.join(targetDir, 'GoogleIAPManager.ts');

            const extensionDir = path.resolve(__dirname, '..');
            // 源文件在插件的 assets/Script/ 目录中（与项目同名路径）
            // 但实际我们把源文件放在项目根目录的 assets/Script/ 中
            // 插件应该自带一份模板文件
            const srcFile = path.join(extensionDir, 'template/GoogleIAPManager.ts');

            if (!fs.existsSync(srcFile)) {
                console.error('[google-iap] 模板文件不存在:', srcFile);
                return false;
            }

            fs.mkdirSync(targetDir, { recursive: true });
            fs.copyFileSync(srcFile, targetFile);
            console.log('[google-iap] 已复制 GoogleIAPManager.ts ->', targetFile);

            // 刷新资源数据库
            Editor.Message.send('asset-db', 'refresh-asset', 'db://assets/Script/GoogleIAPManager.ts');
            return true;
        } catch (e) {
            console.error('[google-iap] 复制失败:', e);
            return false;
        }
    },
};

export function load() {
    console.log('Google IAP extension loaded');
}

export function unload() {
    console.log('Google IAP extension unloaded');
}
