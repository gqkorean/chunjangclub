(() => {
  const visit = document.querySelector('#visit');
  if (!visit) return;
  const showGlow = () => visit.classList.add('is-glowing');
  if (!('IntersectionObserver' in window)) {
    showGlow();
    return;
  }
  const observer = new IntersectionObserver(entries => {
    const visible = entries.some(entry => entry.isIntersecting && entry.intersectionRatio >= 0.55);
    visit.classList.toggle('is-glowing', visible);
  }, { threshold: [0.55] });
  observer.observe(visit);
})();
