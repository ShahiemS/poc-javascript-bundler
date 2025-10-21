
(function(modules) {
  const cache = {};
  function require(id) {
    if (cache[id]) return cache[id].exports;
    const [fn, mapping] = modules[id];
    const module = { exports: {} };
    function localRequire(name) { return require(mapping[name]); }
    fn(localRequire, module, module.exports);
    cache[id] = module;
    return module.exports;
  }
  require(0);
})(({1: [
        function(require, module, exports) {
            console.log("This is the child");

        },
        undefined
    ],0: [
        function(require, module, exports) {
            require('src/child.js');

console.log("This is the entry point - parent");

        },
        {"src/child.js":1}
    ],}));
