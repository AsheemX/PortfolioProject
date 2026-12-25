// Delegated handlers extracted from HTML attributes.
document.addEventListener("load", function(event) {
  if (event.target && event.target.matches('[data-inline-event-load="portfolio-event-1"]')) {
    (function(event) { this.onload=null;this.rel='stylesheet' }).call(event.target, event);
  }
}, true);
document.addEventListener("load", function(event) {
  if (event.target && event.target.matches('[data-inline-event-load="portfolio-event-2"]')) {
    (function(event) { this.onload=null;this.rel='stylesheet' }).call(event.target, event);
  }
}, true);
