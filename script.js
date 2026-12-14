// Recuperation des elements necessaires aux filtres
const categoryFilter = document.getElementById("category-filter");
const priceSort = document.getElementById("price-sort");
const vehicleContainer = document.querySelector(".vehicle-container");
const vehicleCards = Array.from(document.querySelectorAll(".vehicle-card"));

// Filtre les vehicules par categorie et trie ceux restant visibles
function updateVehicles() {
    const selectedCategory = categoryFilter.value;

    vehicleCards.forEach((card) => {
        const matchesCategory =
            selectedCategory === "" ||
            card.dataset.category === selectedCategory;

        card.hidden = !matchesCategory;
    });

    if (priceSort.value !== "") {
        const visibleCards = vehicleCards.filter((card) => !card.hidden);
        const direction = priceSort.value === "asc" ? 1 : -1;

        visibleCards
            .sort((firstCard, secondCard) =>
                direction *
                (Number(firstCard.dataset.price) -
                    Number(secondCard.dataset.price))
            )
            .forEach((card) => vehicleContainer.appendChild(card));
    }
}

categoryFilter.addEventListener("change", updateVehicles);
priceSort.addEventListener("change", updateVehicles);

// Recuperation des elements du formulaire de reservation
const reservationForm = document.getElementById("reservation-form");
const reservationVehicle = document.getElementById("reservation-vehicle");
const departureDate = document.getElementById("departure-date");
const returnDate = document.getElementById("return-date");
const reservationRows = document.getElementById("reservation-rows");
const reservationMessage = document.getElementById("reservation-message");

// Les boutons "Reserver" selectionnent automatiquement le vehicule
document.querySelectorAll(".reserve-button").forEach((button) => {
    button.addEventListener("click", () => {
        reservationVehicle.value = button.dataset.vehicle;
    });
});

// Date du jour au format accepte par les champs HTML de type date
const today = new Date();
const todayValue = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

departureDate.min = todayValue;
returnDate.min = todayValue;

// Met a jour la date minimale de retour apres le choix du depart
departureDate.addEventListener("change", () => {
    returnDate.min = departureDate.value || todayValue;

    if (returnDate.value && returnDate.value < returnDate.min) {
        returnDate.value = "";
    }
});

// Convertit une date AAAA-MM-JJ en objet JavaScript Date
function parseDate(dateValue) {
    const [year, month, day] = dateValue.split("-").map(Number);
    return new Date(year, month - 1, day);
}

// Convertit une date AAAA-MM-JJ en affichage JJ/MM/AAAA
function formatDate(dateValue) {
    if (dateValue.includes("/")) {
        return dateValue;
    }

    return dateValue.split("-").reverse().join("/");
}

// Cree une nouvelle ligne dans le tableau d'administration
function addReservationRow(reservation) {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");
    nameCell.textContent = reservation.name;

    const vehicleCell = document.createElement("td");
    vehicleCell.textContent = reservation.vehicle;

    const departureCell = document.createElement("td");
    departureCell.textContent = formatDate(reservation.departure);

    const returnCell = document.createElement("td");
    returnCell.textContent = formatDate(reservation.returnDate);

    const statusCell = document.createElement("td");
    const status = document.createElement("span");
    status.className = "pending";
    status.textContent = "En attente";
    statusCell.appendChild(status);

    row.append(
        nameCell,
        vehicleCell,
        departureCell,
        returnCell,
        statusCell
    );

    reservationRows.appendChild(row);
}

// Charge les reservations deja sauvegrees dans le navigateur
let savedReservations = [];

try {
    savedReservations =
        JSON.parse(localStorage.getItem("reservations")) || [];
} catch {
    savedReservations = [];
}

savedReservations.forEach(addReservationRow);

// Traite l'envoi du formulaire
reservationForm.addEventListener("submit", (event) => {
    event.preventDefault();

    if (!departureDate.value || !returnDate.value) {
        reservationMessage.style.color = "#b00020";
        reservationMessage.textContent =
            "Sélectionnez les deux dates dans le calendrier.";

        if (!departureDate.value) {
            departureDate.focus();
        } else {
            returnDate.focus();
        }
        return;
    }

    const departure = parseDate(departureDate.value);
    const returnValue = parseDate(returnDate.value);

    if (returnValue < departure) {
        reservationMessage.style.color = "#b00020";
        reservationMessage.textContent =
            "La date de retour doit être après la date de départ.";
        returnDate.focus();
        return;
    }

    const formData = new FormData(reservationForm);

    const reservation = {
        name: formData.get("name").trim(),
        email: formData.get("email").trim(),
        phone: formData.get("phone").trim(),
        vehicle: formData.get("vehicle"),
        departure: formData.get("departure"),
        returnDate: formData.get("return")
    };

    savedReservations.push(reservation);
    localStorage.setItem(
        "reservations",
        JSON.stringify(savedReservations)
    );
    addReservationRow(reservation);

    reservationMessage.style.color = "#008000";
    reservationMessage.textContent =
        "Votre demande a été enregistrée et est visible dans l'administration.";

    reservationForm.reset();
    departureDate.min = todayValue;
    returnDate.min = todayValue;
});
