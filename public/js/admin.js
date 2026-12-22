// admin.js
import { drawTitles } from './pixel.js';

const $ = s => document.querySelector(s);
let target = null;

async function api(method, url, body) {
    const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    if (r.status === 401) location.href = '/login';
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Something went wrong.');
    return j;
}

function say(text, ok = false) {
    $('#msg').textContent = text;
    $('#msg').classList.toggle('ok', ok);
}

function button(words, act) {
    const b = document.createElement('button');
    b.className = 'small';
    b.textContent = words;
    b.onclick = act;
    return b;
}

async function refresh() {
    const { users } = await api('GET', '/api/users');
    $('#list').replaceChildren(...users.map(u => {
        const tr = document.createElement('tr');
        [u.name, u.city ? `${u.city} of 10` : 'Not started', u.total.toLocaleString()].forEach(v => {
            tr.insertCell().textContent = v;
        });
        const row = document.createElement('div');
        row.className = 'row';
        row.append(button('New password', () => {
            target = u;
            $('#pwTitle').textContent = `New password for ${u.name}`;
            $('#pwForm').reset();
            $('#pwForm .msg').textContent = '';
            $('#pwForm').elements.password.minLength = u.admin ? 10 : 6;
            $('#pw').showModal();
        }));
        if (!u.admin) {
            row.append(button('Remove', () => {
                target = u;
                $('#delTitle').textContent = `Remove ${u.name}?`;
                $('#del').showModal();
            }));
        }
        tr.insertCell().append(row);
        return tr;
    }));
}

$('#add').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    try {
        const made = await api('POST', '/api/users', { name: f.elements.name.value, password: f.elements.password.value });
        f.reset();
        say(`${made.name} can log in now.`, true);
        await refresh();
    } catch (err) {
        say(err.message);
    }
});

$('#pwForm').addEventListener('submit', async e => {
    e.preventDefault();
    try {
        await api('PUT', `/api/users/${target.id}/password`, { password: e.target.elements.password.value });
        $('#pw').close();
        say(`${target.name} has a new password.`, true);
    } catch (err) {
        e.target.querySelector('.msg').textContent = err.message;
    }
});

$('#delForm').addEventListener('submit', async e => {
    e.preventDefault();
    $('#del').close();
    try {
        await api('DELETE', `/api/users/${target.id}`);
        say(`${target.name} was removed.`, true);
        await refresh();
    } catch (err) {
        say(err.message);
    }
});

document.querySelectorAll('dialog button[value=cancel]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });
drawTitles();
refresh().catch(err => say(err.message));
