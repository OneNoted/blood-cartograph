const load = () => WebAssembly.instantiateStreaming(fetch("cartograph.wasm"))
