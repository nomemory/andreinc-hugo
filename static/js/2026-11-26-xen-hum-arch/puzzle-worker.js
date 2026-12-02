"use strict";
const version = new URL(self.location.href).search;
importScripts("engine.js" + version, "puzzle.js" + version);
self.onmessage = ({ data }) => {
    try {
        self.postMessage({ result: self.XhaPuzzle.grade(data) });
    } catch (error) {
        self.postMessage({ error: error.message });
    }
};
