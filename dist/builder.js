"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.configs = void 0;
/**
 * 构建扩展入口脚本
 * 配置 Android 平台的构建钩子和构建面板选项
 */
exports.configs = {
    'android': {
        hooks: './hooks',
        options: {
            injectGoogleIAP: {
                label: 'i18n:google-iap.builder.inject',
                description: 'i18n:google-iap.builder.injectDesc',
                default: true,
                render: {
                    ui: 'ui-checkbox',
                },
            },
        },
    },
};
