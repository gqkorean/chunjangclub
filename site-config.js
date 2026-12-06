// Set to true when franchise information is ready to be displayed.
window.siteConfig = { franchiseVisible: false };
document.querySelectorAll('[data-franchise-visibility]').forEach(element => {
  element.hidden = !window.siteConfig.franchiseVisible;
});
