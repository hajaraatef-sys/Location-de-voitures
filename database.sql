-- AutoRent : base de données (MySQL 8.0.16+, compatible MariaDB)
-- MySQL Workbench : File > Open SQL Script, puis exécuter tout le script.

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS location_voiture
  CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE location_voiture;

CREATE TABLE utilisateur (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  motDePasse VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE client (
  id INT PRIMARY KEY,
  telephone VARCHAR(20) NOT NULL,
  FOREIGN KEY (id) REFERENCES utilisateur(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE administrateur (
  id INT PRIMARY KEY,
  FOREIGN KEY (id) REFERENCES utilisateur(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE categorie (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nom VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB;

CREATE TABLE vehicule (
  id INT AUTO_INCREMENT PRIMARY KEY,
  marque VARCHAR(50) NOT NULL,
  modele VARCHAR(50) NOT NULL,
  prixParJour DECIMAL(10,2) NOT NULL CHECK (prixParJour > 0),
  carburant VARCHAR(30) NOT NULL,
  transmission VARCHAR(30) NOT NULL,
  nbPlaces INT NOT NULL CHECK (nbPlaces > 0),
  image VARCHAR(255) DEFAULT NULL,
  statut ENUM('DISPONIBLE','EN_MAINTENANCE','INDISPONIBLE') NOT NULL DEFAULT 'DISPONIBLE',
  categorie_id INT NOT NULL,
  FOREIGN KEY (categorie_id) REFERENCES categorie(id)
) ENGINE=InnoDB;

CREATE TABLE reservation (
  id INT AUTO_INCREMENT PRIMARY KEY,
  dateDepart DATE NOT NULL,
  dateRetour DATE NOT NULL,
  dateCreation DATE NOT NULL DEFAULT (CURDATE()),
  prixTotal DECIMAL(10,2) NOT NULL CHECK (prixTotal >= 0),
  statut ENUM('EN_ATTENTE','ACCEPTEE','REFUSEE','ANNULEE') NOT NULL DEFAULT 'EN_ATTENTE',
  client_id INT NOT NULL,
  vehicule_id INT NOT NULL,
  CONSTRAINT chk_reservation_dates CHECK (dateRetour > dateDepart),
  FOREIGN KEY (client_id) REFERENCES client(id),
  FOREIGN KEY (vehicule_id) REFERENCES vehicule(id)
) ENGINE=InnoDB;

-- Données de départ
INSERT IGNORE INTO categorie (nom) VALUES ('Économique'), ('Berline'), ('SUV'), ('Luxe');

INSERT INTO vehicule
  (marque, modele, prixParJour, carburant, transmission, nbPlaces, image, statut, categorie_id)
SELECT 'Renault', 'Clio', 250, 'Essence', 'Manuelle', 5,
       'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=80',
       'DISPONIBLE', id
FROM categorie WHERE nom = 'Économique'
AND NOT EXISTS (SELECT 1 FROM vehicule WHERE marque = 'Renault' AND modele = 'Clio');

INSERT INTO vehicule
  (marque, modele, prixParJour, carburant, transmission, nbPlaces, image, statut, categorie_id)
SELECT 'Peugeot', '208', 280, 'Essence', 'Manuelle', 5,
       'https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=900&q=80',
       'DISPONIBLE', id
FROM categorie WHERE nom = 'Économique'
AND NOT EXISTS (SELECT 1 FROM vehicule WHERE marque = 'Peugeot' AND modele = '208');

INSERT INTO vehicule
  (marque, modele, prixParJour, carburant, transmission, nbPlaces, image, statut, categorie_id)
SELECT 'Toyota', 'Corolla', 420, 'Hybride', 'Automatique', 5,
       'https://images.unsplash.com/photo-1623869675785-0c3d2ec5ea0e?auto=format&fit=crop&w=900&q=80',
       'DISPONIBLE', id
FROM categorie WHERE nom = 'Berline'
AND NOT EXISTS (SELECT 1 FROM vehicule WHERE marque = 'Toyota' AND modele = 'Corolla');

INSERT INTO vehicule
  (marque, modele, prixParJour, carburant, transmission, nbPlaces, image, statut, categorie_id)
SELECT 'Range', 'Rover Evoque', 850, 'Diesel', 'Automatique', 5,
       'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=900&q=80',
       'DISPONIBLE', id
FROM categorie WHERE nom = 'SUV'
AND NOT EXISTS (SELECT 1 FROM vehicule WHERE marque = 'Range' AND modele = 'Rover Evoque');

INSERT INTO vehicule
  (marque, modele, prixParJour, carburant, transmission, nbPlaces, image, statut, categorie_id)
SELECT 'Mercedes-Benz', 'Classe S', 1450, 'Essence', 'Automatique', 5,
       'https://images.unsplash.com/photo-1563720223185-11003d516935?auto=format&fit=crop&w=900&q=80',
       'DISPONIBLE', id
FROM categorie WHERE nom = 'Luxe'
AND NOT EXISTS (SELECT 1 FROM vehicule WHERE marque = 'Mercedes-Benz' AND modele = 'Classe S');

-- Compte administrateur de démonstration : admin@autorent.local / Admin123!
INSERT INTO utilisateur (nom, email, motDePasse)
SELECT 'Administrateur', 'admin@autorent.local',
       '$2y$10$pqXHU.RtNkJJHI3mwdn6QO8aAQc4VSzpR3zrEQFcGirittSTLONbS'
WHERE NOT EXISTS (
  SELECT 1 FROM utilisateur WHERE email = 'admin@autorent.local'
);

INSERT IGNORE INTO administrateur (id)
SELECT id FROM utilisateur WHERE email = 'admin@autorent.local';
