import React, { useState } from "react";
import DeleteIcon from "@mui/icons-material/Delete";
import { IconButton, Button, Modal, Box, Typography } from "@mui/material";
import PopupConferma from "./PopupConferma";
import DettaglioCantiere from "./DettaglioCantiere"; 
import dayjs from 'dayjs'; // Importa dayjs per formattare le date
import utc from 'dayjs/plugin/utc'; // Importa il plugin UTC

// Estendi dayjs con il plugin UTC
dayjs.extend(utc);

function CardCantiere({ id, nome, dataInizio, dataFine, cliente, luogo, responsabile, onDelete, onUpdate, cantiereId}) {
  const [showPopup, setShowPopup] = useState(false); // Stato per il popup di conferma eliminazione
  const [showDetail, setShowDetail] = useState(false); // Stato per visualizzare i dettagli

  // Gestisci l'apertura del popup per eliminare
  const handleDeleteClick = () => {
    setShowPopup(true);
  };

  // Conferma eliminazione e chiama la funzione onDelete
  const handleConfirmDelete = async () => {
    setShowPopup(false);
    try {
      await onDelete(id); // Passa l'ID corretto
    } catch (error) {
      console.error("Errore durante l'eliminazione:", error);
    }
  };

  // Chiudi il popup di eliminazione
  const handleCancelDelete = () => {
    setShowPopup(false);
  };

  // Mostra i dettagli del cantiere
  const handleDetailClick = () => {
    setShowDetail(true);
  };

  // Chiude il popup dei dettagli
  const handleCloseDetail = () => {
    setShowDetail(false);
  };

  // Gestisci l'aggiornamento del cantiere
  const handleUpdate = (updatedData) => {
    onUpdate({ ID: id, ...updatedData });
    setShowDetail(false);
  };

  // Formatta le date usando dayjs con UTC
  const formattedDataInizio = dataInizio ? dayjs.utc(dataInizio, 'YYYY-MM-DD').format('DD-MM-YYYY') : '';
  const formattedDataFine = dataFine ? dayjs.utc(dataFine, 'YYYY-MM-DD').format('DD-MM-YYYY') : '';

  return (
    <div style={styles.card}>
      <div style={styles.cardContent}>
        <div style={styles.row}>
          <h3 style={styles.title}>Cantiere: {nome}</h3>
          <p style={styles.creator}>Creato da: {responsabile}</p>
        </div>
        <div style={styles.row}>
          <div style={styles.cell}>
          <span style={styles.detail}>Data inizio: {formattedDataInizio}</span>
          </div>
          <div style={styles.cell}>
          <span style={styles.detail}>Data prevista fine: {formattedDataFine}</span>
          </div>
        </div>
        <div style={styles.row}>
          <div style={styles.cell}>
            <span style={styles.detail}>Cliente: {cliente}</span>
            
          </div>
          <div style={styles.cell}>
            <span style={styles.detail}>Luogo: {luogo}</span>
          </div>
        </div>
      </div>
      <div style={styles.actions}>
        {/* Bottone per mostrare i dettagli */}
        <button style={styles.detailButton} onClick={handleDetailClick}>
          Dettaglio
        </button>

        {/* Bottone per eliminare */}
        <IconButton
          aria-label="delete"
          size="large"
          onClick={handleDeleteClick}
          style={styles.deleteIcon}
        >
          <DeleteIcon fontSize="inherit" />
        </IconButton>

        {/* Popup di conferma eliminazione */}
        {showPopup && (
          <PopupConferma
            onConfirm={handleConfirmDelete}
            onCancel={handleCancelDelete}
            testo="Sei sicuro di voler eliminare il cantiere?"
          />
        )}

        {/* Popup per i dettagli */}
        {showDetail && (
          <DettaglioCantiere
            open={showDetail}
            onClose={handleCloseDetail}
            cantiereId={cantiereId}
            nomeCantiere={nome}
            cliente={cliente}
            luogo={luogo}
            dataInizio={dataInizio}
            dataFine={dataFine}
            onModifica={handleUpdate}
          />
        )}
      </div>
    </div>
  );
}
/** @type {Record<string, import('react').CSSProperties>} */
const styles = {
  card: {
    border: "1px solid #ddd",
    borderRadius: "8px",
    padding: "16px",
    marginBottom: "16px",
    marginTop: "30px",
    boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    backgroundColor: "white",
  },
  cardContent: {
    marginBottom: "8px",
    marginLeft: "15px",
  },
  row: {
    display: "flex",
    justifyContent: "start",
  },
  cell: {
    display: "flex",
    flexDirection: "row",
    width: "48%",
  },
  title: {
    fontSize: "32px",
    fontWeight: "bold",
    color: "black",
    textAlign: "left",
    margin: "0 0 10px 0",
  },
  detail: {
    margin: "4px 0",
    fontSize: "18px",
    fontStyle: "italic",
    color: "#757575",
    textAlign: "left",
    marginRight: "200px",
  },
  detailLuogo: {
    margin: "4px 0",
    fontSize: "18px",
    fontStyle: "italic",
    color: "#757575",
    textAlign: "left",
  },
  creator: {
    flex: "2",
    fontSize: "18px",
    fontStyle: "italic",
    color: "#757575",
    textAlign: "right",
    marginTop: "-5px",
  },
  actions: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    textAlign: "left",
  },
  detailButton: {
    marginTop: "10px",
    marginLeft: "13px",
    outline: "none",
    backgroundColor: "#31206e",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "8px 16px",
    fontSize: "18px",
    height: "45px",
    cursor: "pointer",
  },
  deleteIcon: {
    color: "red",
    fontSize: "40px",
    outline: "none",
  },
};

export default CardCantiere;
