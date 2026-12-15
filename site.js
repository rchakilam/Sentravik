const nav = document.querySelector('#main-nav');
const toggle = document.querySelector('.menu-toggle');
document.documentElement.classList.add('js');
function closeMenu() {
  toggle.setAttribute('aria-expanded', 'false');
  nav.classList.remove('is-open');
  toggle.textContent = 'Menu';
}
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('is-open');
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Close' : 'Menu';
});
nav.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) {
    closeMenu();
    toggle.focus();
  }
});
window.matchMedia('(min-width: 961px)').addEventListener('change', closeMenu);

const company = window.sentravikCompany || {};
function showContact(id, value, href) {
  if (!value || !value.trim()) return;
  const location = document.getElementById(id);
  if (href) {
    const link = document.createElement('a');
    link.href = href;
    link.textContent = value;
    location.replaceChildren(link);
  } else {
    location.textContent = value;
  }
  location.classList.remove('editable');
}
showContact('company-email', company.email, 'mailto:' + (company.email || '').trim());
showContact('company-phone', company.phone, 'tel:' + (company.phone || '').replace(/[^+\d]/g, ''));
showContact('company-address', company.address);
showContact('careers-detail', company.careersEmail, 'mailto:' + (company.careersEmail || '').trim());

const clientStrip = document.querySelector('#client-strip');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const clientList = clientStrip.querySelector('.client-grid');
const duplicateClients = clientList.cloneNode(true);
duplicateClients.removeAttribute('aria-label');
duplicateClients.setAttribute('aria-hidden', 'true');
clientList.after(duplicateClients);

function setClientMotion(moving) {
  clientStrip.classList.toggle('is-moving', moving);
}

setClientMotion(!reducedMotion.matches);
reducedMotion.addEventListener('change', event => setClientMotion(!event.matches));
