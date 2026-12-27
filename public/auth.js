const form = document.querySelector('form');
const message = document.querySelector('#message');
const submit = form.querySelector('[type="submit"]');

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submit.disabled = true;
    message.className = 'form-message';
    message.textContent = '';

    try {
        const reponse = await fetch(form.dataset.route, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(Object.fromEntries(new FormData(form))),
            credentials: 'same-origin'
        });

        const data = await reponse.json();

        if (!reponse.ok) {
            message.classList.add('error');
            message.textContent = data.erreur || 'Une erreur est survenue';
            return;
        }

        if (form.dataset.route === '/inscription') {
            message.classList.add('success');
            message.textContent = 'Compte créé. Vous pouvez maintenant vous connecter.';
            form.reset();
            setTimeout(() => { window.location.href = '/connexion.html'; }, 900);
            return;
        }

        sessionStorage.setItem('autorent_user', data.nom || 'Utilisateur');
        sessionStorage.setItem('autorent_role', data.role || 'client');
        message.classList.add('success');
        message.textContent = `Bienvenue ${data.nom || ''}`;
        setTimeout(() => { window.location.href = '/app.html'; }, 450);
    } catch (error) {
        message.classList.add('error');
        message.textContent = 'Serveur injoignable';
        console.error(error);
    } finally {
        submit.disabled = false;
    }
});