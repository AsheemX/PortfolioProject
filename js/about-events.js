// Delegated handlers extracted from HTML attributes.
document.addEventListener("load", function(event) {
  if (event.target && event.target.matches('[data-inline-event-load="about-event-1"]')) {
    (function(event) { this.onload=null;this.rel='stylesheet' }).call(event.target, event);
  }
}, true);
document.addEventListener("load", function(event) {
  if (event.target && event.target.matches('[data-inline-event-load="about-event-2"]')) {
    (function(event) { this.onload=null;this.rel='stylesheet' }).call(event.target, event);
  }
}, true);
document.addEventListener("load", function(event) {
  if (event.target && event.target.matches('[data-inline-event-load="about-event-3"]')) {
    (function(event) { this.onload=null;this.rel='stylesheet' }).call(event.target, event);
  }
}, true);
document.addEventListener("error", function(event) {
  if (event.target && event.target.matches('[data-inline-event-error="about-event-4"]')) {
    (function(event) { this.src='https://via.placeholder.com/600x400/2c3e50/ffffff?text=صورة+قصة+الشركة' }).call(event.target, event);
  }
}, true);
document.addEventListener("error", function(event) {
  if (event.target && event.target.matches('[data-inline-event-error="about-event-5"]')) {
    (function(event) { this.src='https://via.placeholder.com/200x200/2c3e50/ffffff?text=المدير+العام' }).call(event.target, event);
  }
}, true);
document.addEventListener("error", function(event) {
  if (event.target && event.target.matches('[data-inline-event-error="about-event-6"]')) {
    (function(event) { this.src='https://via.placeholder.com/200x200/3498db/ffffff?text=مدير+التقنية' }).call(event.target, event);
  }
}, true);
document.addEventListener("error", function(event) {
  if (event.target && event.target.matches('[data-inline-event-error="about-event-7"]')) {
    (function(event) { this.src='https://via.placeholder.com/200x200/e74c3c/ffffff?text=مدير+العمليات' }).call(event.target, event);
  }
}, true);
