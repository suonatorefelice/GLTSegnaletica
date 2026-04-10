import React, { useState } from "react";
import DeleteIcon from "@mui/icons-material/Delete";
import { IconButton } from "@mui/material";
import PopupConferma from "./PopupConferma";
import DettaglioIntervento from "./DettaglioIntervento";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";

dayjs.extend(utc);

function CardIntervento({ intervento, onDelete, onUpdate, cantieri, operai }) {
  const [showPopup, setShowPopup] = useState(false);
  const [showDetail, setShowDetail] = useState(false);

  const handleDeleteClick = () => setShowPopup(true);

  const handleConfirmDelete = async () => {
    setShowPopup(false);
    try {
      await onDelete(intervento.ID);
    } catch (error) {
      console.error("Errore durante l'eliminazione:", error);
    }
  };

  const formattedData = intervento.data
    ? dayjs.utc(intervento.data, "YYYY-MM-DD").format("DD-MM-YYYY")
    : "";

  const statoColor = intervento.stato === "aperto" ? "#2e7d32" : "#757575";
  const statoLabel = intervento.stato === "aperto" ? "Aperto" : "Chiuso";
  const tipoLabel =
    intervento.tipo_lavorazione === "orizzontale" ? "Orizzontale" : "Verticale";
  const tipoColor =
    intervento.tipo_lavorazione === "orizzontale" ? "#1565c0" : "#6a1b9a";

  return (
    <div style={styles.card}>
      <div style={styles.cardContent}>
        <div style={styles.headerRow}>
          <h3 style={styles.title}>{intervento.descrizione}</h3>
          <div style={styles.badges}>
            <span style={{ ...styles.badge, backgroundColor: tipoColor }}>
              {tipoLabel}
            </span>
            <span style={{ ...styles.badge, backgroundColor: statoColor }}>
              {statoLabel}
            </span>
          </div>
        </div>
        <div style={styles.row}>
          <div style={styles.cell}>
            <span style={styles.detail}>Data: {formattedData}</span>
          </div>
          <div style={styles.cell}>
            <span style={styles.detail}>
              Cantiere: {intervento.nomeCantiere || "-"}
            </span>
          </div>
        </div>
        <div style={styles.row}>
          <div style={styles.cell}>
            <span style={styles.detail}>
              Caposquadra:{" "}
              {intervento.nomeCaposquadra
                ? `${intervento.nomeCaposquadra} ${intervento.cognomeCaposquadra}`
                : "-"}
            </span>
          </div>
          <div style={styles.cell}>
            <span style={styles.detail}>
              Automezzo: {intervento.automezzo || "-"}
            </span>
          </div>
        </div>
        <div style={styles.row}>
          <div style={styles.cell}>
            <span style={styles.detail}>
              Orario: {intervento.inizio_lavoro
                ? `${intervento.inizio_lavoro.substring(0, 5)} - ${intervento.fine_lavoro ? intervento.fine_lavoro.substring(0, 5) : "?"}`
                : "-"}
            </span>
          </div>
          <div style={styles.cell}>
            <span style={styles.detail}>
              Carburante: {intervento.carburante != null ? `${intervento.carburante} €` : "-"}
            </span>
          </div>
        </div>
      </div>
      <div style={styles.actions}>
        <button style={styles.detailButton} onClick={() => setShowDetail(true)}>
          Dettaglio
        </button>
        <IconButton
          aria-label="delete"
          size="large"
          onClick={handleDeleteClick}
          style={styles.deleteIcon}
        >
          <DeleteIcon fontSize="inherit" />
        </IconButton>
      </div>

      {showPopup && (
        <PopupConferma
          onConfirm={handleConfirmDelete}
          onCancel={() => setShowPopup(false)}
          testo="Sei sicuro di voler eliminare l'intervento?"
        />
      )}

      {showDetail && (
        <DettaglioIntervento
          open={showDetail}
          onClose={() => setShowDetail(false)}
          intervento={intervento}
          onModifica={(updated) => {
            onUpdate(updated);
            setShowDetail(false);
          }}
          cantieri={cantieri}
          operai={operai}
          canDownload={true}
        />
      )}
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
    marginTop: "10px",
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
  headerRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "8px",
  },
  title: {
    fontSize: "24px",
    fontWeight: "bold",
    color: "black",
    margin: "0 0 8px 0",
    flex: 1,
  },
  badges: {
    display: "flex",
    gap: "8px",
    alignItems: "center",
    marginTop: "4px",
  },
  badge: {
    color: "white",
    borderRadius: "4px",
    padding: "4px 10px",
    fontSize: "14px",
    fontWeight: "bold",
  },
  row: {
    display: "flex",
    justifyContent: "start",
    marginBottom: "4px",
  },
  cell: {
    display: "flex",
    flexDirection: "row",
    width: "48%",
  },
  detail: {
    margin: "4px 0",
    fontSize: "16px",
    fontStyle: "italic",
    color: "#757575",
    textAlign: "left",
    marginRight: "20px",
  },
  actions: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: "8px",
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

export default CardIntervento;
