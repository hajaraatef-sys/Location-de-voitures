const form = document.querySelector('form');
const message = document.querySelector('#message');

form.addEventListener('submit', async (e) => {
    e.preventDefault();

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
            message.textContent = data.erreur || 'Une erreur est survenue';
            return;
        }

        message.textContent = data.message || `Bienvenue ${data.nom || ''}`;

        form.reset();

    } catch (error) {
        message.textContent = 'Serveur injoignable';
        console.error(error);
    }
});