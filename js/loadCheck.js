// Classic (non-module) script. If the app's modules never start, for example
// because three.js could not be downloaded or the page was opened as a file
// instead of through a local server, show why instead of a blank stage.
setTimeout(function () {
  if (window.__memoTrainerLoaded) return;
  var message = document.getElementById('stage-message');
  message.textContent = location.protocol === 'file:'
    ? 'This page must be served by a local web server (browsers block modules from file://). See README.md.'
    : 'Could not load three.js from the CDN. Check your internet connection and reload.';
  message.hidden = false;
}, location.protocol === 'file:' ? 1500 : 12000);
