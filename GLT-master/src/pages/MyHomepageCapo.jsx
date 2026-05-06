import React, { useEffect, useState } from "react";
import TopBarCapo from "../components/TopBarCapo";
import DettaglioIntervento from "../components/DettaglioIntervento";
import MessaggioOperazione from "../components/MessaggioOperazione";
import ArticleIcon from "@mui/icons-material/Article";
import { IconButton } from "@mui/material";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";

dayjs.extend(utc);

function MyHomepageCapo() {
  const [interventi, setInterventi] = useState([]);
  const [cantieri, setCantieri] = useState([]);
  const [operai, setOperai] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIntervento, setSelectedIntervento] = useState(null);
  const [showUpdateMessage, setShowUpdateMessage] = useState(false);

  const caposquadraId = localStorage.getItem("utenteId");

  const fetchInterventi = async () => {
    try {
      const response = await fetch(
        `http://localhost:5001/api/interventi/caposquadra/${caposquadraId}`
      );
      if (!response.ok) throw new Error("Errore nel recupero degli interventi");
      const data = await response.json();
      setInterventi(data);
    } catch (error) {
      console.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchCantieri = async () => {
    try {
      const response = await fetch("http://localhost:5001/api/cantieri");
      if (!response.ok) throw new Error('Errore nel recupero dei cantieri');
      const data = await response.json();
      setCantieri(data);
    } catch (error) {
      console.error("Errore nel recupero dei cantieri:", error);
    }
  };

  const fetchOperai = async () => {
    try {
      const response = await fetch("http://localhost:5001/api/operai");
      if (!response.ok) throw new Error('Errore nel recupero degli operai');
      const data = await response.json();
      setOperai(data);
    } catch (error) {
      console.error("Errore nel recupero degli operai:", error);
    }
  };

  useEffect(() => {
    fetchInterventi();
    fetchCantieri();
    fetchOperai();
  }, []);

  const handleUpdate = async (updatedIntervento) => {
    try {
      const response = await fetch(
        `http://localhost:5001/api/interventi/${updatedIntervento.ID}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedIntervento),
        }
      );
      if (!response.ok) throw new Error("Errore durante l'aggiornamento");
      fetchInterventi();
      setSelectedIntervento(null);
      setShowUpdateMessage(true);
    } catch (error) {
      console.error(error.message);
    }
  };

  // Raggruppa interventi per cantiere
  const interventiPerCantiere = interventi.reduce((acc, intervento) => {
    const nomeCantiere = intervento.nomeCantiere || "Cantiere sconosciuto";
    if (!acc[nomeCantiere]) acc[nomeCantiere] = [];
    acc[nomeCantiere].push(intervento);
    return acc;
  }, {});

  return (
    <div style={styles.container}>
      <TopBarCapo titolo="Dashboard" />
      <div style={styles.main}>

          {loading && <p style={styles.loading}>Caricamento in corso...</p>}

          {!loading && Object.keys(interventiPerCantiere).length === 0 && (
            <p style={styles.emptyMessage}>Nessun intervento assegnato.</p>
          )}

          {!loading &&
            Object.entries(interventiPerCantiere).map(([nomeCantiere, lista]) => (
              <div key={nomeCantiere} style={styles.cantiereSection}>
                <h2 style={styles.cantiereTitle}>Cantiere: {nomeCantiere}</h2>
                <div style={styles.table}>
                  {lista.map((intervento) => (
                    <div key={intervento.ID} style={styles.tableRow}>
                      <span style={styles.idCell}>#{intervento.ID}</span>
                      <span style={styles.descCell}>{intervento.descrizione}</span>
                      <span style={styles.dataCell}>
                        {intervento.data
                          ? dayjs.utc(intervento.data).format("DD-MM-YYYY")
                          : "-"}
                      </span>
                      <span
                        style={{
                          ...styles.statoBadge,
                          backgroundColor:
                            intervento.stato === "aperto" ? "#2e7d32" : "#757575",
                        }}
                      >
                        {intervento.stato === "aperto" ? "Aperto" : "Chiuso"}
                      </span>
                      <IconButton
                        title="Compila intervento"
                        onClick={() => setSelectedIntervento(intervento)}
                        style={styles.compilaButton}
                      >
                        <ArticleIcon style={{ color: "#31206e", fontSize: "30px" }} />
                      </IconButton>
                    </div>
                  ))}
                </div>
              </div>
            ))}
      </div>

      {selectedIntervento && (
        <DettaglioIntervento
          open={true}
          onClose={() => setSelectedIntervento(null)}
          intervento={selectedIntervento}
          onModifica={handleUpdate}
          cantieri={cantieri}
          operai={operai}
          readOnlyAssignment={true}
        />
      )}

      {showUpdateMessage && (
        <MessaggioOperazione
          onClose={() => setShowUpdateMessage(false)}
          testo="Intervento aggiornato"
        />
      )}
    </div>
  );
}

/** @type {Record<string, import('react').CSSProperties>} */
const styles = {
  container: {
    display: "flex",
    flexDirection: "column",
    height: "100vh",
    width: "100%",
    minWidth: "1410px",
  },
  main: {
    flex: 1,
    backgroundColor: "#F5F5F5",
    padding: "24px",
    display: "flex",
    flexDirection: "column",
    overflowY: "auto",
  },
  cantiereSection: {
    marginTop: "24px",
    backgroundColor: "white",
    borderRadius: "8px",
    boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
    overflow: "hidden",
  },
  cantiereTitle: {
    fontSize: "22px",
    fontWeight: "bold",
    color: "white",
    backgroundColor: "#31206e",
    padding: "12px 20px",
    margin: 0,
  },
  table: {
    display: "flex",
    flexDirection: "column",
  },
  tableRow: {
    display: "flex",
    alignItems: "center",
    padding: "12px 20px",
    borderBottom: "1px solid #eee",
    gap: "16px",
  },
  idCell: {
    fontSize: "16px",
    fontWeight: "bold",
    color: "#31206e",
    minWidth: "50px",
  },
  descCell: {
    flex: 1,
    fontSize: "16px",
    color: "#333",
  },
  dataCell: {
    fontSize: "15px",
    color: "#757575",
    fontStyle: "italic",
    minWidth: "100px",
  },
  statoBadge: {
    color: "white",
    borderRadius: "4px",
    padding: "4px 10px",
    fontSize: "13px",
    fontWeight: "bold",
    minWidth: "65px",
    textAlign: "center",
  },
  compilaButton: {
    outline: "none",
    padding: "4px",
  },
  loading: {
    textAlign: "center",
    fontSize: "18px",
    color: "#757575",
    marginTop: "40px",
  },
  emptyMessage: {
    textAlign: "center",
    fontSize: "18px",
    color: "#757575",
    marginTop: "40px",
  },
};

export default MyHomepageCapo;
