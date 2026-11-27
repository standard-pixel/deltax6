const form = document.querySelector('#contactForm');
const status = document.querySelector('#contactStatus');

form?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const details = new FormData(form);
  const name = String(details.get('name') ?? '').trim();
  const email = String(details.get('email') ?? '').trim();
  const message = String(details.get('message') ?? '').trim();
  const subject = `DELTAX6 project enquiry — ${name}`;
  const body = `Name: ${name}\nEmail: ${email}\n\nProject details:\n${message}`;
  const query = new URLSearchParams({ subject, body });

  status.textContent = 'Your email draft is ready.';
  window.location.href = `mailto:tellahian@gmail.com?${query.toString()}`;
});
