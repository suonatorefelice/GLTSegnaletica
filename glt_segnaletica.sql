-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Creato il: Gen 22, 2025 alle 18:51
-- Versione del server: 10.4.32-MariaDB
-- Versione PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `glt_segnaletica`
--

-- --------------------------------------------------------

--
-- Struttura della tabella `cantiere`
--

CREATE TABLE `cantiere` (
  `ID` int(4) NOT NULL,
  `nome` varchar(50) DEFAULT NULL,
  `data_inizio` date DEFAULT NULL,
  `data_prevista_fine` date DEFAULT NULL,
  `cliente` varchar(50) DEFAULT NULL,
  `luogo` varchar(50) DEFAULT NULL,
  `Responsabile` int(4) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `cantiere`
--

INSERT INTO `cantiere` (`ID`, `nome`, `data_inizio`, `data_prevista_fine`, `cliente`, `luogo`, `Responsabile`) VALUES
(1, 'Segnaletica Via Sparano Bari', '2024-11-10', '2025-01-30', 'Comune di Bari', 'Via Sparano, Bari', 1),
(2, 'Piazza Sant’Oronzo Lecce', '2024-02-01', '2024-03-10', 'Comune di Lecce', 'Piazza Sant’Oronzo, Lecce', 1),
(3, 'Lungomare Vittorio Emanuele Taranto', '2024-03-20', '2024-04-05', 'Comune di Taranto', 'Lungomare Vittorio Emanuele III, Taranto', 1),
(4, 'Via Tor Pisana Brindisi', '2024-01-10', '2024-04-15', 'Provincia di Brindisi', 'Via Tor Pisana, Brindisi', 1),
(5, 'Corso Vittorio Emanuele Foggia', '2024-04-01', '2024-10-22', 'Comune di Foggia', 'Corso Vittorio Emanuele II, Foggia', 1),
(6, 'Piazza Catuma Andria', '2024-01-02', '2024-05-10', 'Comune di Andria', 'Piazza Catuma, Andria', 1),
(7, 'Corso Vittorio Emanuele Barletta', '2024-05-01', '2024-12-03', 'Comune di Barletta', 'Corso Vittorio Emanuele, Barletta', 1),
(8, 'Piazza Quercia Trani', '2024-05-15', '2024-09-17', 'Comune di Trani', 'Piazza Quercia, Trani', 1),
(9, 'Piazza Vittorio Emanuele Monopoli', '2024-09-27', '2024-11-01', 'Comune di Monopoli', 'Piazza Vittorio Emanuele II, Monopoli', 1),
(10, 'Piazza Sedile Modugno', '2023-12-28', '2024-05-16', 'Comune di Modugno', 'Piazza Sedile, Modugno', 1);

-- --------------------------------------------------------

--
-- Struttura della tabella `foto`
--

CREATE TABLE `foto` (
  `ID` int(4) NOT NULL,
  `data` date DEFAULT NULL,
  `ora` time DEFAULT NULL,
  `luogo` varchar(100) DEFAULT NULL,
  `immagine` blob DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Struttura della tabella `intervento`
--

CREATE TABLE `intervento` (
  `ID` int(4) NOT NULL,
  `descrizione` text DEFAULT NULL,
  `carburante` decimal(7,2) DEFAULT NULL,
  `data` date DEFAULT NULL,
  `tipo_lavorazione` enum('orizzontale','verticale') NOT NULL,
  `inizio_lavoro` time DEFAULT NULL,
  `fine_lavoro` time DEFAULT NULL,
  `automezzo` varchar(7) DEFAULT NULL,
  `Cantiere` int(4) DEFAULT NULL,
  `Caposquadra` int(4) DEFAULT NULL,
  `disco_60` int(4) DEFAULT NULL,
  `disco_90` int(4) DEFAULT NULL,
  `triangolo_60` int(4) DEFAULT NULL,
  `triangolo_90` int(4) DEFAULT NULL,
  `triangolo_120` int(4) DEFAULT NULL,
  `pannello` int(4) DEFAULT NULL,
  `barriera` int(4) DEFAULT NULL,
  `sostegno` int(4) DEFAULT NULL,
  `bidone` int(4) DEFAULT NULL,
  `sacco_perline` int(4) DEFAULT NULL,
  `diluente` int(4) DEFAULT NULL,
  `traccialinea` int(4) DEFAULT NULL,
  `stato` enum('chiuso','aperto') DEFAULT 'aperto'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `intervento`
--

INSERT INTO `intervento` (`ID`, `descrizione`, `carburante`, `data`, `tipo_lavorazione`, `inizio_lavoro`, `fine_lavoro`, `automezzo`, `Cantiere`, `Caposquadra`, `disco_60`, `disco_90`, `triangolo_60`, `triangolo_90`, `triangolo_120`, `pannello`, `barriera`, `sostegno`, `bidone`, `sacco_perline`, `diluente`, `traccialinea`, `stato`) VALUES
(1, 'Installazione nuovi segnali', 10.50, '2024-01-12', 'orizzontale', '08:00:00', '12:00:00', 'AB123CD', 1, 1, 10, 5, 3, 2, 1, 4, 2, 3, 1, 1, 2, 1, 'chiuso'),
(2, 'Manutenzione ordinaria segnaletica', 12.00, '2024-01-14', 'verticale', '09:00:00', '13:00:00', 'CD456EF', 1, 2, 5, 3, 2, 1, 0, 2, 1, 1, 0, 0, 1, 0, 'chiuso'),
(3, 'Rinnovo segnaletica autostradale', 8.00, '2024-01-16', 'orizzontale', '07:30:00', '11:30:00', 'EF789GH', 2, 3, 8, 4, 3, 2, 1, 3, 2, 2, 1, 0, 1, 1, 'aperto'),
(4, 'Ispezione e pulizia segnaletica', 12.50, '2024-01-15', 'verticale', '08:00:00', '12:00:00', 'AB123CD', 1, 1, 15, 7, 5, 3, 2, 6, 4, 3, 2, 1, 3, 2, 'chiuso'),
(5, 'Riparazione segnaletica orizzontale', 8.00, '2024-01-20', 'verticale', '09:00:00', '13:00:00', 'CD456EF', 1, 2, 10, 5, 4, 3, 1, 3, 2, 2, 1, 1, 2, 1, 'chiuso'),
(6, 'Aggiornamento segnaletica', 10.00, '2024-02-10', 'orizzontale', '08:30:00', '12:30:00', 'EF789GH', 2, 3, 12, 6, 4, 3, 2, 5, 3, 2, 1, 0, 1, 0, 'aperto'),
(7, 'Installazione nuove barriere', 9.50, '2024-02-15', 'orizzontale', '08:00:00', '11:00:00', 'GH123IJ', 2, 4, 9, 4, 3, 2, 1, 4, 3, 2, 1, 1, 2, 1, 'chiuso'),
(8, 'Installazione nuovi segnali', 7.50, '2024-03-10', 'orizzontale', '09:00:00', '13:00:00', 'IJ456KL', 3, 5, 8, 4, 3, 2, 1, 3, 2, 1, 0, 1, 0, 0, 'aperto'),
(9, 'Manutenzione ordinaria segnali', 6.00, '2024-03-15', 'verticale', '08:00:00', '12:00:00', 'KL789MN', 3, 6, 10, 5, 4, 3, 2, 4, 3, 2, 1, 1, 1, 1, 'aperto'),
(10, 'Aggiornamento segnaletica', 11.00, '2024-03-20', 'verticale', '08:30:00', '12:30:00', 'MN123OP', 4, 7, 18, 8, 7, 6, 5, 9, 7, 5, 4, 3, 2, 1, 'chiuso'),
(11, 'Installazione nuove barriere', 10.50, '2024-03-25', 'orizzontale', '09:00:00', '13:00:00', 'OP456QR', 4, 8, 14, 6, 5, 4, 3, 6, 5, 4, 3, 2, 2, 2, 'aperto'),
(12, 'Manutenzione ordinaria segnali', 9.00, '2024-04-10', 'orizzontale', '08:00:00', '12:00:00', 'QR789ST', 5, 9, 16, 8, 6, 5, 4, 7, 6, 5, 4, 3, 1, 1, 'chiuso'),
(13, 'Installazione segnaletica corso', 13.00, '2024-04-15', 'orizzontale', '09:30:00', '13:30:00', 'ST123UV', 5, 10, 20, 10, 8, 6, 5, 9, 8, 7, 6, 5, 2, 3, 'aperto'),
(14, 'Manutenzione ordinaria segnali', 7.50, '2024-04-20', 'verticale', '08:00:00', '12:00:00', 'UV456WX', 6, 1, 11, 6, 4, 3, 2, 5, 3, 2, 1, 1, 1, 0, 'aperto'),
(15, 'Installazione segnaletica piazza', 12.50, '2024-04-25', 'orizzontale', '09:00:00', '13:00:00', 'WX789YZ', 6, 2, 17, 9, 7, 6, 5, 8, 7, 6, 5, 4, 2, 1, 'chiuso'),
(16, 'Riparazione segnaletica orizzontale', 15.00, '2024-05-01', 'orizzontale', '08:30:00', '12:30:00', 'YZ123AB', 7, 3, 12, 7, 5, 3, 2, 6, 4, 3, 2, 1, 3, 2, 'chiuso'),
(17, 'Verniciatura segnaletica verticale', 9.00, '2024-05-05', 'orizzontale', '08:00:00', '11:00:00', 'AB456BC', 7, 4, 9, 4, 3, 2, 1, 4, 3, 2, 1, 1, 2, 1, 'chiuso'),
(18, 'Manutenzione ordinaria segnali piazza', 10.00, '2024-05-10', 'orizzontale', '09:00:00', '13:00:00', 'BC789CD', 8, 5, 18, 8, 7, 6, 5, 9, 7, 5, 4, 3, 2, 1, 'chiuso'),
(19, 'Installazione nuova segnaletica piazza', 8.00, '2024-05-15', 'verticale', '08:30:00', '12:30:00', 'CD123DE', 8, 6, 14, 6, 5, 4, 3, 6, 5, 4, 3, 2, 2, 2, 'aperto'),
(20, 'Riparazione segnaletica piazza', 13.50, '2024-05-20', 'verticale', '09:00:00', '13:00:00', 'DE456EF', 9, 7, 11, 6, 4, 3, 2, 5, 3, 2, 1, 0, 1, 0, 'aperto'),
(21, 'Manutenzione ordinaria segnali piazza', 9.00, '2024-05-25', 'orizzontale', '08:00:00', '12:00:00', 'EF789FG', 9, 8, 17, 9, 7, 6, 5, 8, 7, 6, 5, 4, 2, 1, 'chiuso'),
(22, 'Installazione nuova segnaletica piazza', 11.50, '2024-06-01', 'orizzontale', '08:00:00', '12:00:00', 'FG123GH', 10, 9, 10, 5, 4, 3, 2, 4, 3, 2, 1, 1, 1, 1, 'aperto'),
(23, 'Pulizia ordinaria segnaletica piazza', 12.00, '2024-06-05', 'verticale', '09:30:00', '13:30:00', 'GH456HI', 10, 10, 15, 7, 5, 3, 2, 6, 4, 3, 2, 1, 3, 2, 'aperto'),
(24, 'Riparazione segnaletica', 12.50, '2024-01-15', 'orizzontale', '08:00:00', '12:00:00', 'AB123CD', 1, 1, 15, 7, 5, 3, 2, 6, 4, 3, 2, 1, 3, 2, 'chiuso'),
(25, 'Installazione nuovi segnali stradali', 8.00, '2024-01-20', 'orizzontale', '09:00:00', '13:00:00', 'CD456EF', 1, 2, 10, 5, 4, 3, 1, 3, 2, 2, 1, 1, 2, 1, 'aperto'),
(26, 'Manutenzione ordinaria segnali', 7.00, '2024-01-25', 'orizzontale', '10:00:00', '14:00:00', 'EF789GH', 1, 3, 8, 4, 2, 2, 1, 4, 3, 2, 1, 0, 2, 0, 'aperto'),
(28, 'Verifica e sostituzione barriere', 11.50, '2024-02-05', 'orizzontale', '08:00:00', '12:00:00', 'IJ456KL', 2, 5, 14, 7, 5, 3, 3, 7, 5, 4, 2, 1, 4, 2, 'aperto'),
(29, 'Ispezione segnaletica', 6.50, '2024-02-10', 'orizzontale', '08:30:00', '12:30:00', 'KL789MN', 2, 6, 12, 6, 4, 3, 2, 6, 4, 3, 1, 0, 3, 2, 'aperto'),
(30, 'Installazione segnali luminosi', 9.00, '2024-02-15', 'orizzontale', '09:00:00', '13:00:00', 'MN123OP', 2, 7, 10, 4, 3, 2, 1, 5, 4, 3, 2, 1, 2, 1, 'chiuso'),
(31, 'Riparazione segnali danneggiati', 7.50, '2024-02-20', 'verticale', '10:00:00', '14:00:00', 'OP456QR', 2, 8, 9, 4, 2, 2, 1, 4, 3, 2, 1, 0, 1, 1, 'aperto'),
(32, 'Manutenzione segnaletica stradale', 8.50, '2024-03-05', 'orizzontale', '08:00:00', '12:00:00', 'QR789ST', 3, 9, 16, 8, 6, 4, 3, 8, 6, 5, 4, 3, 2, 1, 'aperto'),
(33, 'Controllo barriere di sicurezza', 10.00, '2024-03-10', 'orizzontale', '09:00:00', '13:00:00', 'ST123UV', 3, 10, 18, 9, 7, 6, 5, 9, 8, 7, 6, 5, 3, 2, 'chiuso'),
(34, 'Pulizia e manutenzione segnali', 7.00, '2024-03-15', 'orizzontale', '07:30:00', '11:30:00', 'UV456WX', 3, 1, 15, 7, 5, 4, 3, 6, 5, 4, 3, 2, 2, 1, 'aperto'),
(35, 'Installazione nuove barriere', 12.50, '2024-03-20', 'verticale', '08:30:00', '12:30:00', 'WX789YZ', 3, 2, 14, 6, 5, 4, 3, 5, 4, 3, 2, 1, 3, 1, 'aperto'),
(36, 'Rifacimento segnaletica', 13.00, '2024-04-01', 'orizzontale', '09:00:00', '13:00:00', 'YZ123AB', 4, 3, 20, 10, 8, 7, 6, 10, 8, 7, 5, 4, 4, 3, 'chiuso'),
(37, 'Ispezione barriere stradali', 6.00, '2024-04-05', 'orizzontale', '08:30:00', '12:30:00', 'AB456BC', 4, 4, 12, 6, 4, 3, 2, 6, 4, 3, 2, 1, 2, 1, 'aperto'),
(38, 'Pulizia e manutenzione segnali', 9.50, '2024-04-10', 'verticale', '08:00:00', '12:00:00', 'BC789CD', 4, 5, 14, 6, 5, 4, 3, 7, 5, 4, 3, 2, 3, 2, 'aperto'),
(39, 'Riparazione segnali luminosi', 11.50, '2024-04-15', 'orizzontale', '09:00:00', '13:00:00', 'CD123DE', 4, 6, 10, 5, 4, 3, 2, 5, 4, 3, 2, 1, 2, 1, 'chiuso'),
(40, 'Verifica segnaletica', 7.50, '2024-05-01', 'orizzontale', '09:00:00', '13:00:00', 'DE456EF', 5, 7, 16, 8, 6, 5, 4, 8, 6, 5, 4, 3, 3, 2, 'aperto'),
(41, 'Riparazione segnaletica', 12.50, '2024-05-05', 'verticale', '10:00:00', '14:00:00', 'EF789FG', 5, 8, 20, 10, 8, 7, 6, 10, 8, 7, 5, 4, 4, 3, 'aperto'),
(42, 'Installazione nuovi segnali stradali', 10.00, '2024-05-10', 'orizzontale', '08:00:00', '12:00:00', 'FG123GH', 5, 9, 15, 7, 5, 4, 3, 7, 6, 5, 4, 3, 3, 2, 'chiuso'),
(43, 'Pulizia segnali stradali', 8.50, '2024-05-15', 'orizzontale', '09:30:00', '13:30:00', 'GH456HI', 5, 10, 12, 6, 4, 3, 2, 5, 4, 3, 2, 1, 2, 1, 'chiuso'),
(44, 'Installazione nuovi segnali', 10.00, '2025-01-01', 'verticale', '08:00:00', '12:00:00', 'AB123CD', 1, 1, 5, 2, 1, 1, 0, 2, 1, 1, 0, 1, 1, 0, 'aperto'),
(45, 'Manutenzione ordinaria segnaletica', 12.00, '2025-01-05', 'orizzontale', '09:00:00', '13:00:00', 'CD456EF', 1, 2, 6, 3, 2, 1, 1, 3, 2, 1, 0, 2, 1, 1, 'chiuso'),
(46, 'Riparazione segnaletica', 11.00, '2025-01-10', 'orizzontale', '08:30:00', '12:30:00', 'EF789GH', 2, 3, 7, 4, 3, 2, 1, 4, 3, 2, 1, 0, 2, 1, 'aperto'),
(47, 'Installazione nuovi segnali', 9.00, '2025-01-15', 'orizzontale', '07:00:00', '11:00:00', 'GH123IJ', 3, 4, 5, 2, 1, 1, 0, 2, 1, 1, 0, 1, 1, 0, 'chiuso'),
(48, 'Manutenzione ordinaria segnaletica', 10.50, '2025-01-20', 'orizzontale', '09:00:00', '13:00:00', 'IJ456KL', 4, 5, 6, 3, 2, 1, 1, 3, 2, 1, 0, 2, 1, 1, 'aperto'),
(49, 'Installazione segnaletica corso', 8.50, '2025-01-25', 'orizzontale', '08:00:00', '12:00:00', 'KL789MN', 5, 6, 5, 2, 1, 1, 0, 2, 1, 1, 0, 1, 1, 0, 'chiuso'),
(50, 'Manutenzione ordinaria segnaletica', 11.00, '2025-02-01', 'orizzontale', '07:30:00', '11:30:00', 'MN123OP', 6, 7, 6, 3, 2, 1, 1, 4, 2, 1, 0, 2, 1, 1, 'aperto'),
(51, 'Riparazione segnaletica', 13.00, '2025-02-05', 'orizzontale', '09:00:00', '13:00:00', 'OP456QR', 6, 8, 7, 4, 3, 2, 1, 5, 3, 2, 1, 0, 2, 1, 'chiuso'),
(52, 'Verniciatura segnaletica', 12.00, '2025-02-10', 'verticale', '08:00:00', '12:00:00', 'QR789ST', 6, 9, 8, 5, 4, 3, 2, 6, 4, 3, 2, 1, 2, 1, 'aperto'),
(53, 'Manutenzione ordinaria segnaletica', 14.00, '2025-02-15', 'orizzontale', '10:00:00', '14:00:00', 'ST123UV', 6, 10, 9, 6, 5, 4, 3, 7, 5, 4, 3, 2, 3, 2, 'chiuso'),
(55, 'Installazione nuovi segnali', 10.00, '2025-01-01', 'verticale', '08:00:00', '12:00:00', 'AB123CD', 1, 1, 5, 2, 1, 1, 0, 2, 1, 1, 0, 1, 1, 0, 'aperto'),
(56, 'Manutenzione ordinaria segnaletica', 12.00, '2025-01-05', 'orizzontale', '09:00:00', '13:00:00', 'CD456EF', 1, 2, 6, 3, 2, 1, 1, 3, 2, 1, 0, 2, 1, 1, 'chiuso'),
(57, 'Riparazione segnaletica', 11.00, '2025-01-10', 'verticale', '08:30:00', '12:30:00', 'EF789GH', 2, 3, 7, 4, 3, 2, 1, 4, 3, 2, 1, 0, 2, 1, 'aperto'),
(58, 'Installazione nuovi segnali', 9.00, '2025-01-15', 'verticale', '07:00:00', '11:00:00', 'GH123IJ', 3, 4, 5, 2, 1, 1, 0, 2, 1, 1, 0, 1, 1, 0, 'chiuso'),
(59, 'Manutenzione ordinaria segnaletica', 10.50, '2025-01-20', 'orizzontale', '09:00:00', '13:00:00', 'IJ456KL', 4, 5, 6, 3, 2, 1, 1, 3, 2, 1, 0, 2, 1, 1, 'aperto'),
(60, 'Installazione segnaletica corso', 8.50, '2025-01-25', 'orizzontale', '08:00:00', '12:00:00', 'KL789MN', 5, 6, 5, 2, 1, 1, 0, 2, 1, 1, 0, 1, 1, 0, 'chiuso'),
(61, 'Installazione nuovi segnali', 11.00, '2025-02-01', 'orizzontale', '07:30:00', '11:30:00', 'MN123OP', 6, 7, 6, 3, 2, 1, 1, 4, 2, 1, 0, 2, 1, 1, 'aperto'),
(62, 'Riparazione segnaletica', 13.00, '2025-02-05', 'orizzontale', '09:00:00', '13:00:00', 'OP456QR', 6, 8, 7, 4, 3, 2, 1, 5, 3, 2, 1, 0, 2, 1, 'chiuso'),
(63, 'Verniciatura segnaletica', 12.00, '2025-02-10', 'orizzontale', '08:00:00', '12:00:00', 'QR789ST', 6, 9, 8, 5, 4, 3, 2, 6, 4, 3, 2, 1, 2, 1, 'aperto'),
(64, 'Manutenzione ordinaria segnaletica', 14.00, '2025-02-15', 'orizzontale', '10:00:00', '14:00:00', 'ST123UV', 6, 10, 9, 6, 5, 4, 3, 7, 5, 4, 3, 2, 3, 2, 'chiuso');

-- --------------------------------------------------------

--
-- Struttura della tabella `operaio`
--

CREATE TABLE `operaio` (
  `ID` int(4) NOT NULL,
  `Nome` varchar(30) NOT NULL,
  `Cognome` varchar(30) NOT NULL,
  `nome_utente` varchar(30) NOT NULL,
  `password` varchar(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `operaio`
--

INSERT INTO `operaio` (`ID`, `Nome`, `Cognome`, `nome_utente`, `password`) VALUES
(1, 'Carlo', 'Squadra', 'csquadra', '$2b$10$amTY9NjYQ/AmVHFiroiQH.xXGlhp2OR5p6r2A3s5SP8Y.NUjE4pYa'),
(2, 'Marco', 'Tecnico', 'mtecnico', '$2b$10$hKu/PsZGv9aP54vKonb.neKH0PCTunSeRtNdYg/xbMpmxoQqeoO4i'),
(3, 'Giulia', 'Manutenzione', 'gmanutenzione', '$2b$10$O7sBW2MWcBsk5RfNHI3DjuBxx3fyk.bBMT8GdyWz.533tTYDfGMLO'),
(4, 'Luca', 'Segnaletica', 'lsegnaletica', '$2b$10$ssYeEltM.fXfAKlrhD5S7u03GD4FVmDhrMmzxw5/Zv0WTU04EPvgi'),
(5, 'Elena', 'Sicurezza', 'esicurezza', '$2b$10$0uzmf.ZKLBXeEGEmqJ1cQOMi.3jYn7Bgezgr.zdCqWpWdT3S4eoMO'),
(6, 'Alessandro', 'Verde', 'averde', '$2b$10$trTdsV3j1wMyB1qRPzaarux9H63mQetq305Pz9A6mFEFV.qA52Eyq'),
(7, 'Francesco', 'Segnaletica', 'fsegnaletica', '$2b$10$lrWxaulbL8LqJNrkz8N3yuq6jw/glWHcHv1fkU6T.ev4Ytc6sumN.'),
(8, 'Simona', 'Manutenzione', 'smanutenzione', '$2b$10$.qhQB5yGIfSdEFch4vGkluSGd9uHA7NujCm2ssmjmhiX2VWXTyfDu'),
(9, 'Daniele', 'Tecnico', 'dtecnico', '$2b$10$W0jnlHByU8BFi/F/Maa.wuLqS9MMEFV2Ug4jYp89Qt0uvfZ5lw4WC'),
(10, 'Antonio', 'Sicurezza', 'asicurezza', '$2b$10$iOWOJQolHSAXkzI7a/bM8ex3GD7f0EFrjlhBLBH9d5FGDZtDMxuYC');

-- --------------------------------------------------------

--
-- Struttura della tabella `operaio_intervento`
--

CREATE TABLE `operaio_intervento` (
  `ID_Operaio` int(4) DEFAULT NULL,
  `ID_Intervento` int(4) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `operaio_intervento`
--

INSERT INTO `operaio_intervento` (`ID_Operaio`, `ID_Intervento`) VALUES
(1, 1),
(2, 1),
(3, 2),
(4, 2),
(5, 3),
(6, 3),
(7, 1),
(8, 2),
(9, 3);

-- --------------------------------------------------------

--
-- Struttura della tabella `responsabile`
--

CREATE TABLE `responsabile` (
  `ID` int(4) NOT NULL,
  `Nome` varchar(30) NOT NULL,
  `Cognome` varchar(30) NOT NULL,
  `nome_utente` varchar(30) NOT NULL,
  `password` varchar(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dump dei dati per la tabella `responsabile`
--

INSERT INTO `responsabile` (`ID`, `Nome`, `Cognome`, `nome_utente`, `password`) VALUES
(1, 'Michele', 'Coordinati', 'mcoordinati', '$2b$10$.hWjtCC6XrygIxba6nhJCeRtFfK6Fqp4X8.xfLfjkYMJYlmbiJ606');

--
-- Indici per le tabelle scaricate
--

--
-- Indici per le tabelle `cantiere`
--
ALTER TABLE `cantiere`
  ADD PRIMARY KEY (`ID`),
  ADD KEY `Responsabile` (`Responsabile`);

--
-- Indici per le tabelle `foto`
--
ALTER TABLE `foto`
  ADD PRIMARY KEY (`ID`);

--
-- Indici per le tabelle `intervento`
--
ALTER TABLE `intervento`
  ADD PRIMARY KEY (`ID`),
  ADD KEY `Cantiere` (`Cantiere`),
  ADD KEY `Caposquadra` (`Caposquadra`);

--
-- Indici per le tabelle `operaio`
--
ALTER TABLE `operaio`
  ADD PRIMARY KEY (`ID`);

--
-- Indici per le tabelle `operaio_intervento`
--
ALTER TABLE `operaio_intervento`
  ADD KEY `ID_Intervento` (`ID_Intervento`),
  ADD KEY `ID_Operaio` (`ID_Operaio`);

--
-- Indici per le tabelle `responsabile`
--
ALTER TABLE `responsabile`
  ADD PRIMARY KEY (`ID`);

--
-- AUTO_INCREMENT per le tabelle scaricate
--

--
-- AUTO_INCREMENT per la tabella `cantiere`
--
ALTER TABLE `cantiere`
  MODIFY `ID` int(4) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=38;

--
-- AUTO_INCREMENT per la tabella `foto`
--
ALTER TABLE `foto`
  MODIFY `ID` int(4) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT per la tabella `intervento`
--
ALTER TABLE `intervento`
  MODIFY `ID` int(4) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=66;

--
-- AUTO_INCREMENT per la tabella `operaio`
--
ALTER TABLE `operaio`
  MODIFY `ID` int(4) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT per la tabella `responsabile`
--
ALTER TABLE `responsabile`
  MODIFY `ID` int(4) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- Limiti per le tabelle scaricate
--

--
-- Limiti per la tabella `cantiere`
--
ALTER TABLE `cantiere`
  ADD CONSTRAINT `cantiere_ibfk_1` FOREIGN KEY (`Responsabile`) REFERENCES `responsabile` (`ID`);

--
-- Limiti per la tabella `intervento`
--
ALTER TABLE `intervento`
  ADD CONSTRAINT `intervento_ibfk_1` FOREIGN KEY (`Cantiere`) REFERENCES `cantiere` (`ID`),
  ADD CONSTRAINT `intervento_ibfk_2` FOREIGN KEY (`Caposquadra`) REFERENCES `operaio` (`ID`);

--
-- Limiti per la tabella `operaio_intervento`
--
ALTER TABLE `operaio_intervento`
  ADD CONSTRAINT `operaio_intervento_ibfk_1` FOREIGN KEY (`ID_Intervento`) REFERENCES `intervento` (`ID`),
  ADD CONSTRAINT `operaio_intervento_ibfk_2` FOREIGN KEY (`ID_Operaio`) REFERENCES `operaio` (`ID`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
