import { _decorator, Component, native, sys } from 'cc';

const { ccclass, property } = _decorator;

/** 商品类型 */
export enum ProductType {
    /** 一次性消耗品 */
    INAPP = 'inapp',
    /** 订阅 */
    SUBS = 'subs',
}

/** 商品信息 */
export interface ProductInfo {
    productId: string;
    title: string;
    description: string;
    price: string;
    priceCurrencyCode: string;
    priceAmountMicros: number;
    type: ProductType;
}

/** 购买结果 */
export interface PurchaseResult {
    productId: string;
    orderId: string;
    purchaseToken: string;
    purchaseState: number;
}

/** IAP 回调接口 */
export interface IAPCallbacks {
    onConnected?: () => void;
    onDisconnected?: () => void;
    onProductsLoaded?: (products: ProductInfo[]) => void;
    onPurchaseSuccess?: (purchase: PurchaseResult) => void;
    onPurchaseFailed?: (errorCode: number, message: string) => void;
    onConsumeSuccess?: (purchaseToken: string) => void;
    onConsumeFailed?: (errorCode: number, message: string) => void;
    onRestored?: (purchases: PurchaseResult[]) => void;
}

/**
 * Google IAP 管理器
 * 通过 JsbBridge 与 Android 原生层通信，实现 Google Play Billing 购买功能
 *
 * 使用方式：
 * 1. 将此脚本挂载到场景中的节点上
 * 2. 配置 productIds（商品ID列表）
 * 3. 调用 purchase() 发起购买
 */
@ccclass('GoogleIAPManager')
export class GoogleIAPManager extends Component {

    @property({ type: [String], tooltip: '消耗型商品 ID 列表' })
    public inappProductIds: string[] = [];

    @property({ type: [String], tooltip: '订阅型商品 ID 列表' })
    public subsProductIds: string[] = [];

    private static _instance: GoogleIAPManager | null = null;
    private _callbacks: IAPCallbacks = {};
    private _products: Map<string, ProductInfo> = new Map();
    private _isConnected = false;

    public static get instance(): GoogleIAPManager | null {
        return GoogleIAPManager._instance;
    }

    /** 注册回调 */
    public setCallbacks(callbacks: IAPCallbacks): void {
        this._callbacks = callbacks;
    }

    /** 是否已连接 */
    public get isConnected(): boolean {
        return this._isConnected;
    }

    /** 获取已加载的商品信息 */
    public getProduct(productId: string): ProductInfo | undefined {
        return this._products.get(productId);
    }

    onLoad(): void {
        if (GoogleIAPManager._instance) {
            this.destroy();
            return;
        }
        GoogleIAPManager._instance = this;

        if (!this._isAndroidNative()) return;
        this._registerNativeCallback();
    }

    onDestroy(): void {
        if (GoogleIAPManager._instance === this) {
            GoogleIAPManager._instance = null;
        }
    }

    /** 初始化连接 Google Play Billing */
    public init(): void {
        if (!this._isAndroidNative()) {
            console.warn('GoogleIAPManager: 仅支持 Android 原生平台');
            return;
        }
        this._sendToNative('init', '');
    }

    /** 查询商品信息 */
    public queryProducts(): void {
        const data = JSON.stringify({
            inapp: this.inappProductIds,
            subs: this.subsProductIds,
        });
        this._sendToNative('queryProducts', data);
    }

    /** 发起购买 */
    public purchase(productId: string): void {
        this._sendToNative('purchase', productId);
    }

    /** 消耗购买（消耗型商品需要调用） */
    public consume(purchaseToken: string): void {
        this._sendToNative('consume', purchaseToken);
    }

    /** 恢复购买 */
    public restorePurchases(): void {
        this._sendToNative('restore', '');
    }

    // ---- 私有方法 ----

    private _isAndroidNative(): boolean {
        return sys.isNative && sys.platform === sys.Platform.ANDROID;
    }

    private _sendToNative(action: string, data: string): void {
        try {
            native.bridge.sendToNative('iap:' + action, data);
        } catch (e) {
            console.error('GoogleIAPManager sendToNative error:', e);
        }
    }

    private _registerNativeCallback(): void {
        native.bridge.onNative = (event: string, data: string) => {
            if (!event.startsWith('iap:')) return;
            const action = event.substring(4);

            switch (action) {
                case 'connected':
                    this._isConnected = true;
                    this._callbacks.onConnected?.();
                    break;

                case 'disconnected':
                    this._isConnected = false;
                    this._callbacks.onDisconnected?.();
                    break;

                case 'productsLoaded': {
                    const products: ProductInfo[] = JSON.parse(data);
                    products.forEach(p => this._products.set(p.productId, p));
                    this._callbacks.onProductsLoaded?.(products);
                    break;
                }

                case 'purchaseSuccess': {
                    const purchase: PurchaseResult = JSON.parse(data);
                    this._callbacks.onPurchaseSuccess?.(purchase);
                    break;
                }

                case 'purchaseFailed': {
                    const err = JSON.parse(data);
                    this._callbacks.onPurchaseFailed?.(err.code, err.message);
                    break;
                }

                case 'consumeSuccess':
                    this._callbacks.onConsumeSuccess?.(data);
                    break;

                case 'consumeFailed': {
                    const err = JSON.parse(data);
                    this._callbacks.onConsumeFailed?.(err.code, err.message);
                    break;
                }

                case 'restored': {
                    const purchases: PurchaseResult[] = JSON.parse(data);
                    this._callbacks.onRestored?.(purchases);
                    break;
                }

                default:
                    console.warn('GoogleIAPManager: unknown event', action);
            }
        };
    }
}
