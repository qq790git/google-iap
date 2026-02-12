declare namespace Editor {
    namespace Panel {
        function open(name: string): void;
    }
    namespace Message {
        function request(pkg: string, message: string, ...args: unknown[]): Promise<any>;
        function send(pkg: string, message: string, ...args: unknown[]): void;
    }
    namespace Project {
        const path: string;
    }
    function log(...args: unknown[]): void;
    function warn(...args: unknown[]): void;
    function error(...args: unknown[]): void;
}
