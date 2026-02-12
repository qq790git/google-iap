"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.unload = exports.load = exports.methods = void 0;
/**
 * Google IAP 扩展主入口
 * 运行在编辑器主进程中
 */
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
exports.methods = {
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
        }
        catch (e) {
            console.error('[google-iap] 复制失败:', e);
            return false;
        }
    },
};
function load() {
    console.log('Google IAP extension loaded');
}
exports.load = load;
function unload() {
    console.log('Google IAP extension unloaded');
}
exports.unload = unload;
