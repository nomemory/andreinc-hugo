"use strict";
// Match the page's asset version so a cached worker cannot play older rules.
const assetVersion = new URL(self.location.href).search;
importScripts("engine.js" + assetVersion, "ai.js" + assetVersion);
self.onmessage = function (event) {
    const { id, state, options } = event.data;
    try { self.postMessage({ id, result: self.XhaAI.search(state,options) }); }
    catch (error) { self.postMessage({ id, error: error.message || "Search failed." }); }
};
