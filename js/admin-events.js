// Delegated handlers extracted from HTML attributes.
document.addEventListener("load", function(event) {
  if (event.target && event.target.matches('[data-inline-event-load="admin-event-1"]')) {
    (function(event) { this.onload=null;this.rel='stylesheet' }).call(event.target, event);
  }
}, true);
document.addEventListener("load", function(event) {
  if (event.target && event.target.matches('[data-inline-event-load="admin-event-2"]')) {
    (function(event) { this.onload=null;this.rel='stylesheet' }).call(event.target, event);
  }
}, true);
document.addEventListener("click", function(event) {
  if (event.target && event.target.matches('[data-inline-event-click="admin-event-4"]')) {
    (function(event) { removeImage() }).call(event.target, event);
  }
}, true);
document.addEventListener("click", function(event) {
  if (event.target && event.target.matches('[data-inline-event-click="admin-event-5"]')) {
    (function(event) { projectManager.showTab('projects') }).call(event.target, event);
  }
}, true);
document.addEventListener("click", function(event) {
  if (event.target && event.target.matches('[data-inline-event-click="admin-event-6"]')) {
    (function(event) { projectManager.exportData() }).call(event.target, event);
  }
}, true);
document.addEventListener("click", function(event) {
  if (event.target && event.target.matches('[data-inline-event-click="admin-event-7"]')) {
    (function(event) { projectManager.clearAllData() }).call(event.target, event);
  }
}, true);
