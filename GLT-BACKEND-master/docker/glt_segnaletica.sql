-- GLT Segnaletica — Schema e dati di test
-- Database: glt_segnaletica
-- Credenziali test:
--   Responsabile : mcoordinati / Password1!
--   Caposquadra  : csquadra    / Password1!

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS `glt_segnaletica`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;
USE `glt_segnaletica`;

-- --------------------------------------------------------
-- Struttura tabelle
-- --------------------------------------------------------

CREATE TABLE `responsabile` (
  `ID`           int(4)        NOT NULL AUTO_INCREMENT,
  `Nome`         varchar(30)   NOT NULL,
  `Cognome`      varchar(30)   NOT NULL,
  `nome_utente`  varchar(30)   NOT NULL,
  `password`     varchar(100)  NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `cantiere` (
  `ID`                  int(4)       NOT NULL AUTO_INCREMENT,
  `nome`                varchar(50)  DEFAULT NULL,
  `data_inizio`         date         DEFAULT NULL,
  `data_prevista_fine`  date         DEFAULT NULL,
  `cliente`             varchar(50)  DEFAULT NULL,
  `luogo`               varchar(50)  DEFAULT NULL,
  `Responsabile`        int(4)       DEFAULT NULL,
  PRIMARY KEY (`ID`),
  KEY `Responsabile` (`Responsabile`),
  CONSTRAINT `cantiere_ibfk_1` FOREIGN KEY (`Responsabile`) REFERENCES `responsabile` (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `operaio` (
  `ID`           int(4)        NOT NULL AUTO_INCREMENT,
  `Nome`         varchar(30)   NOT NULL,
  `Cognome`      varchar(30)   NOT NULL,
  `nome_utente`  varchar(30)   NOT NULL,
  `password`     varchar(100)  NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `intervento` (
  `ID`              int(4)                        NOT NULL AUTO_INCREMENT,
  `descrizione`     text                          DEFAULT NULL,
  `carburante`      decimal(7,2)                  DEFAULT NULL,
  `data`            date                          DEFAULT NULL,
  `tipo_lavorazione` enum('orizzontale','verticale') NOT NULL,
  `inizio_lavoro`   time                          DEFAULT NULL,
  `fine_lavoro`     time                          DEFAULT NULL,
  `automezzo`       varchar(7)                    DEFAULT NULL,
  `Cantiere`        int(4)                        DEFAULT NULL,
  `Caposquadra`     int(4)                        DEFAULT NULL,
  `disco_60`        int(4)                        DEFAULT NULL,
  `disco_90`        int(4)                        DEFAULT NULL,
  `triangolo_60`    int(4)                        DEFAULT NULL,
  `triangolo_90`    int(4)                        DEFAULT NULL,
  `triangolo_120`   int(4)                        DEFAULT NULL,
  `pannello`        int(4)                        DEFAULT NULL,
  `barriera`        int(4)                        DEFAULT NULL,
  `sostegno`        int(4)                        DEFAULT NULL,
  `bidone`          int(4)                        DEFAULT NULL,
  `sacco_perline`   int(4)                        DEFAULT NULL,
  `diluente`        int(4)                        DEFAULT NULL,
  `traccialinea`    int(4)                        DEFAULT NULL,
  `stato`           enum('chiuso','aperto')        DEFAULT 'aperto',
  PRIMARY KEY (`ID`),
  KEY `Cantiere` (`Cantiere`),
  KEY `Caposquadra` (`Caposquadra`),
  CONSTRAINT `intervento_ibfk_1` FOREIGN KEY (`Cantiere`)     REFERENCES `cantiere`  (`ID`) ON DELETE CASCADE,
  CONSTRAINT `intervento_ibfk_2` FOREIGN KEY (`Caposquadra`)  REFERENCES `operaio`   (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `operaio_intervento` (
  `ID_Operaio`    int(4) DEFAULT NULL,
  `ID_Intervento` int(4) DEFAULT NULL,
  KEY `ID_Intervento` (`ID_Intervento`),
  KEY `ID_Operaio`    (`ID_Operaio`),
  CONSTRAINT `operaio_intervento_ibfk_1` FOREIGN KEY (`ID_Intervento`) REFERENCES `intervento` (`ID`) ON DELETE CASCADE,
  CONSTRAINT `operaio_intervento_ibfk_2` FOREIGN KEY (`ID_Operaio`)    REFERENCES `operaio`    (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `foto` (
  `ID`        int(4)        NOT NULL AUTO_INCREMENT,
  `data`      date          DEFAULT NULL,
  `ora`       time          DEFAULT NULL,
  `luogo`     varchar(100)  DEFAULT NULL,
  `immagine`  mediumblob    DEFAULT NULL,
  `mime_type` varchar(50)   DEFAULT 'image/jpeg',
  `Intervento` int(4)       DEFAULT NULL,
  PRIMARY KEY (`ID`),
  KEY `Intervento` (`Intervento`),
  CONSTRAINT `foto_ibfk_1` FOREIGN KEY (`Intervento`) REFERENCES `intervento` (`ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Dati
-- --------------------------------------------------------

-- Responsabile (password: Password1!)
INSERT INTO `responsabile` (`ID`, `Nome`, `Cognome`, `nome_utente`, `password`) VALUES
(1, 'Michele', 'Coordinati', 'mcoordinati', '$2a$10$JGo8UBWqmXN03jWnTTF.LeL09HolLeCTlB.rz.Pf79ufgyuxru8oW'); -- NOSONAR: test seed data, not production credentials

-- Operai
-- ID 1: caposquadra (può fare login)
-- ID 2: operaio regolare assegnato agli interventi
INSERT INTO `operaio` (`ID`, `Nome`, `Cognome`, `nome_utente`, `password`) VALUES
(1,  'Carlo', 'Squadra', 'csquadra', '$2a$10$JGo8UBWqmXN03jWnTTF.LeL09HolLeCTlB.rz.Pf79ufgyuxru8oW'), -- NOSONAR: test seed data
(12, 'Mario', 'Rossi',   'mrossi',   '$2a$10$kOdQ315F8cLq9cVgx8QRO.TdyXvE7ZF8sU9/O4AtJ1Tuq0qV0xSoS'); -- NOSONAR: test seed data

-- Cantieri
INSERT INTO `cantiere` (`ID`, `nome`, `data_inizio`, `data_prevista_fine`, `cliente`, `luogo`, `Responsabile`) VALUES
(1, 'Segnaletica Via Roma Bari',         '2025-03-01', '2025-08-31', 'Comune di Bari',  'Via Roma, Bari',                  1),
(2, 'Rifacimento Piazza Vittorio Lecce', '2025-04-01', '2025-10-31', 'Comune di Lecce', 'Piazza Vittorio Emanuele, Lecce', 1);

-- Interventi
-- Cantiere 1 — segnaletica orizzontale
INSERT INTO `intervento` (`ID`, `descrizione`, `carburante`, `data`, `tipo_lavorazione`, `inizio_lavoro`, `fine_lavoro`, `automezzo`, `Cantiere`, `Caposquadra`, `bidone`, `sacco_perline`, `diluente`, `traccialinea`, `stato`) VALUES
(1, 'Tracciatura strisce pedonali',      25.50, '2025-03-15', 'orizzontale', '08:00:00', '13:00:00', 'BA123AA', 1, 1, 3, 2, 1, 1, 'chiuso'),
(2, 'Verniciatura segnaletica stradale', 18.00, '2025-04-10', 'orizzontale', '09:00:00', '14:00:00', 'BA123AA', 1, 1, 2, 1, 1, 1, 'aperto');

-- Cantiere 2 — segnaletica verticale
INSERT INTO `intervento` (`ID`, `descrizione`, `carburante`, `data`, `tipo_lavorazione`, `inizio_lavoro`, `fine_lavoro`, `automezzo`, `Cantiere`, `Caposquadra`, `disco_60`, `disco_90`, `pannello`, `sostegno`, `stato`) VALUES
(3, 'Installazione segnali di precedenza', 30.00, '2025-04-20', 'verticale', '07:30:00', '12:30:00', 'LE456BB', 2, 1, 5, 3, 4, 8, 'aperto'),
(4, 'Sostituzione segnali stradali',       22.00, '2025-05-05', 'verticale', '08:00:00', '12:00:00', 'LE456BB', 2, 1, 4, 2, 3, 6, 'aperto');

-- Mario Rossi assegnato a tutti gli interventi
INSERT INTO `operaio_intervento` (`ID_Operaio`, `ID_Intervento`) VALUES
(12, 1), (12, 2), (12, 3), (12, 4);

COMMIT;
