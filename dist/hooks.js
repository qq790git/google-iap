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
exports.onAfterBuild = exports.throwError = void 0;
/**
 * Android 构建钩子
 * 在构建完成后自动：
 * 1. 复制 GooglePlayBilling.java 到 Android 工程
 * 2. 注入 Google Billing 依赖到 build.gradle
 * 3. 注入初始化代码到 AppActivity.java
 */
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const PACKAGE_NAME = 'google-iap';
const BILLING_DEP = "    implementation 'com.android.billingclient:billing:6.0.1'";
const BILLING_IMPORT = 'import com.cocos.game.GooglePlayBilling;';
const BILLING_INIT = '        GooglePlayBilling.init(this);';
exports.throwError = true;
const onAfterBuild = async function (options, result) {
    var _a;
    // 检查构建面板选项
    const pkgOptions = (_a = options.packages) === null || _a === void 0 ? void 0 : _a[PACKAGE_NAME];
    if (pkgOptions && pkgOptions.injectGoogleIAP === false) {
        console.log(`[${PACKAGE_NAME}] 用户未勾选注入选项，跳过`);
        return;
    }
    const buildPath = result.dest;
    if (!buildPath) {
        console.warn(`[${PACKAGE_NAME}] 无法获取构建输出路径`);
        return;
    }
    const projDir = path.join(buildPath, 'proj');
    if (!fs.existsSync(projDir)) {
        console.warn(`[${PACKAGE_NAME}] Android 工程目录不存在: ${projDir}`);
        return;
    }
    console.log(`[${PACKAGE_NAME}] 开始注入 Google IAP 文件...`);
    // 1. 复制 GooglePlayBilling.java
    copyJavaFile(projDir);
    // 2. 注入 Gradle 依赖
    injectGradleDependency(projDir);
    // 3. 注入 AppActivity 初始化代码
    injectAppActivityInit(projDir);
    console.log(`[${PACKAGE_NAME}] Google IAP 注入完成`);
};
exports.onAfterBuild = onAfterBuild;
function copyJavaFile(projDir) {
    const targetDir = path.join(projDir, 'app/src/com/cocos/game');
    const targetFile = path.join(targetDir, 'GooglePlayBilling.java');
    if (fs.existsSync(targetFile)) {
        console.log(`[${PACKAGE_NAME}] GooglePlayBilling.java 已存在，跳过复制`);
        return;
    }
    // 插件中的 Java 源文件路径
    const extensionDir = path.resolve(__dirname, '..');
    const srcFile = path.join(extensionDir, 'android/GooglePlayBilling.java');
    if (!fs.existsSync(srcFile)) {
        console.error(`[${PACKAGE_NAME}] 源文件不存在: ${srcFile}`);
        return;
    }
    fs.mkdirSync(targetDir, { recursive: true });
    // 读取源文件，检测目标包名并替换
    let content = fs.readFileSync(srcFile, 'utf-8');
    const packageName = detectPackageName(projDir);
    if (packageName && packageName !== 'com.cocos.game') {
        content = content.replace('package com.cocos.game;', `package ${packageName};`);
    }
    fs.writeFileSync(targetFile, content, 'utf-8');
    console.log(`[${PACKAGE_NAME}] 已复制 GooglePlayBilling.java -> ${targetFile}`);
}
function injectGradleDependency(projDir) {
    const gradleFile = path.join(projDir, 'app/build.gradle');
    if (!fs.existsSync(gradleFile)) {
        console.warn(`[${PACKAGE_NAME}] build.gradle 不存在: ${gradleFile}`);
        return;
    }
    let content = fs.readFileSync(gradleFile, 'utf-8');
    if (content.includes('com.android.billingclient:billing')) {
        console.log(`[${PACKAGE_NAME}] Gradle 依赖已存在，跳过注入`);
        return;
    }
    // 在 dependencies { 块中注入
    const depRegex = /dependencies\s*\{/;
    if (depRegex.test(content)) {
        content = content.replace(depRegex, `dependencies {\n${BILLING_DEP}`);
        fs.writeFileSync(gradleFile, content, 'utf-8');
        console.log(`[${PACKAGE_NAME}] 已注入 Gradle 依赖`);
    }
    else {
        console.warn(`[${PACKAGE_NAME}] 未找到 dependencies 块`);
    }
}
function injectAppActivityInit(projDir) {
    const activityFile = path.join(projDir, 'app/src/com/cocos/game/AppActivity.java');
    if (!fs.existsSync(activityFile)) {
        console.warn(`[${PACKAGE_NAME}] AppActivity.java 不存在: ${activityFile}`);
        return;
    }
    let content = fs.readFileSync(activityFile, 'utf-8');
    if (content.includes('GooglePlayBilling.init')) {
        console.log(`[${PACKAGE_NAME}] AppActivity 初始化代码已存在，跳过注入`);
        return;
    }
    // 注入 import
    if (!content.includes(BILLING_IMPORT)) {
        content = content.replace(/^(package\s+[^;]+;)/m, `$1\n\n${BILLING_IMPORT}`);
    }
    // 在 onCreate 的 super.onCreate 之后注入初始化
    const superOnCreateRegex = /(super\.onCreate\s*\([^)]*\)\s*;)/;
    if (superOnCreateRegex.test(content)) {
        content = content.replace(superOnCreateRegex, `$1\n${BILLING_INIT}`);
    }
    else {
        // 备选：在 onCreate 方法体开头注入
        const onCreateRegex = /(protected\s+void\s+onCreate\s*\([^)]*\)\s*\{)/;
        if (onCreateRegex.test(content)) {
            content = content.replace(onCreateRegex, `$1\n${BILLING_INIT}`);
        }
    }
    fs.writeFileSync(activityFile, content, 'utf-8');
    console.log(`[${PACKAGE_NAME}] 已注入 AppActivity 初始化代码`);
}
function detectPackageName(projDir) {
    const manifestFile = path.join(projDir, 'app/AndroidManifest.xml');
    if (!fs.existsSync(manifestFile))
        return null;
    const content = fs.readFileSync(manifestFile, 'utf-8');
    const match = content.match(/package\s*=\s*"([^"]+)"/);
    return match ? match[1] : null;
}
