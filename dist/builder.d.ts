/**
 * 构建扩展入口脚本
 * 配置 Android 平台的构建钩子和构建面板选项
 */
export declare const configs: {
    android: {
        hooks: string;
        options: {
            injectGoogleIAP: {
                label: string;
                description: string;
                default: boolean;
                render: {
                    ui: string;
                };
            };
        };
    };
};
