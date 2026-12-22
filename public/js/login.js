// login.js
import { drawTitles } from './pixel.js';

drawTitles();
const form = document.querySelector('#login');
const msg = form.querySelector('.msg');

form.addEventListener('submit', async e => {
    e.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    msg.textContent = '';
    try {
        const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: form.elements.name.value, password: form.elements.password.value }) });
        if (r.ok) {
            location.href = '/';
            return;
        }
        msg.textContent = (await r.json()).error;
    } catch {
        msg.textContent = "Can't reach the game. Check your internet and try again.";
    }
    button.disabled = false;
});
