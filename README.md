# Google IAP 插件 - Cocos Creator 3.8

Google Play 应用内购买 (In-App Purchase) SDK 快速接入插件，基于 Google Play Billing Library 6.x。

## 插件结构

```
extensions/google-iap/
├── package.json              # 扩展定义
├── tsconfig.json             # TypeScript 配置
├── i18n/                     # 多语言
├── src/
│   ├── main.ts               # 扩展主入口（编辑器主进程）
│   ├── builder.ts            # 构建扩展入口（注册 Android 构建钩子）
│   ├── hooks.ts              # 构建钩子（自动复制 Java + 注入 Gradle）
│   ├── panels/default/       # 配置面板（编辑器渲染进程）
│   └── types/                # 类型声明
├── android/
│   └── GooglePlayBilling.java  # Android 原生桥接
assets/Script/
└── GoogleIAPManager.ts       # 游戏侧 IAP 管理组件
```

## 快速接入

### 1. 启用扩展

```bash
cd extensions/google-iap
npm install
npm run build
```

在 Cocos Creator 编辑器中：**扩展 -> 扩展管理器** 启用 `google-iap`。

### 2. 构建 Android 项目（全自动）

在编辑器中选择 **项目 -> 构建** 并选择 Android 平台，点击构建。插件会在构建完成后自动执行：

1. **复制 Java 文件** - 将 `GooglePlayBilling.java` 复制到 Android 工程 `app/src/com/cocos/game/` 目录，并自动适配包名
2. **注入 Gradle 依赖** - 在 `app/build.gradle` 的 `dependencies` 块中添加 `com.android.billingclient:billing:6.0.1`
3. **注入初始化代码** - 在 `AppActivity.java` 的 `onCreate` 中添加 `GooglePlayBilling.init(this)`

> 以上步骤均为幂等操作，重复构建不会重复注入。

### 3. 游戏侧使用

#### 3.1 挂载组件

将 `GoogleIAPManager` 组件挂载到场景中的一个持久节点上，在属性面板中配置商品 ID。

#### 3.2 代码调用

```typescript
import { GoogleIAPManager } from './GoogleIAPManager';

const iap = GoogleIAPManager.instance;
if (!iap) return;

iap.setCallbacks({
    onConnected() {
        console.log('已连接 Google Play');
        iap.queryProducts();
    },
    onProductsLoaded(products) {
        console.log('商品列表:', products);
    },
    onPurchaseSuccess(purchase) {
        console.log('购买成功:', purchase.productId);
        // 消耗型商品需要调用 consume
        iap.consume(purchase.purchaseToken);
    },
    onPurchaseFailed(code, msg) {
        console.error('购买失败:', code, msg);
    },
    onConsumeSuccess(token) {
        console.log('消耗成功');
    },
    onRestored(purchases) {
        console.log('恢复购买:', purchases);
    },
});

// 初始化连接
iap.init();

// 发起购买（在 onConnected + onProductsLoaded 之后）
iap.purchase('com.example.product_100coins');

// 恢复购买
iap.restorePurchases();
```

## 通信协议

JS 与 Java 通过 `native.bridge` (JsbBridge) 通信，使用 `iap:` 前缀区分事件：

| 方向 | 事件 | 数据 |
|------|------|------|
| JS → Java | `iap:init` | 空 |
| JS → Java | `iap:queryProducts` | `{inapp:[], subs:[]}` JSON |
| JS → Java | `iap:purchase` | productId |
| JS → Java | `iap:consume` | purchaseToken |
| JS → Java | `iap:restore` | 空 |
| Java → JS | `iap:connected` | 空 |
| Java → JS | `iap:disconnected` | 空 |
| Java → JS | `iap:productsLoaded` | ProductInfo[] JSON |
| Java → JS | `iap:purchaseSuccess` | PurchaseResult JSON |
| Java → JS | `iap:purchaseFailed` | `{code, message}` JSON |
| Java → JS | `iap:consumeSuccess` | purchaseToken |
| Java → JS | `iap:consumeFailed` | `{code, message}` JSON |
| Java → JS | `iap:restored` | PurchaseResult[] JSON |

## 注意事项

1. 仅支持 Android 原生平台，Web/iOS 环境下调用会被忽略
2. `native.bridge.onNative` 同一时间只能注册一个回调，如果项目中有其他原生通信需求，建议在回调中通过事件前缀分发
3. 消耗型商品购买成功后必须调用 `consume()`，否则 Google Play 会在 3 天后自动退款
4. 测试时需使用 Google Play 测试账号或内部测试轨道
