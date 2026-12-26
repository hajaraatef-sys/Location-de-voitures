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
INSERT INTO categorie (nom) VALUES ('Économique'), ('Berline'), ('SUV'), ('Luxe');
