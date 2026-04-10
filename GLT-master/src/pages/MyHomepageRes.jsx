import React, { useEffect, useState } from "react";
import MenuLaterale from "../components/MenuLaterale";
import TopBar from "../components/TopBar";
import { Link } from "react-router-dom";
import CardDashboard from "../components/CardDashboard";
import DettaglioCantiere from "../components/DettaglioCantiere";
import DettaglioIntervento from "../components/DettaglioIntervento";
import MessaggioOperazione from "../components/MessaggioOperazione";

function MyHomepageRes() {
  const [cantieri, setCantieri] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Stato DettaglioCantiere
  const [selectedCantiere, setSelectedCantiere] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [dettagliCantiere, setDettagliCantiere] = useState(null);
  const [loadingDettagli, setLoadingDettagli] = useState(false);
  const [errorDettagli, setErrorDettagli] = useState("");
  const [showUpdateSuccessMessage, setShowUpdateSuccessMessage] = useState(false);

  // Stato DettaglioIntervento
  const [selectedIntervento, setSelectedIntervento] = useState(null);
  const [cantieriList, setCantieriList] = useState([]);
  const [operaiList, setOperaiList] = useState([]);
  const [showUpdateInterventoMessage, setShowUpdateInterventoMessage] = useState(false);

  const fetchCantieri = async () => {
    try {
      const response = await fetch(`http://localhost:5001/api/cantieriDash`);
      if (!response.ok) throw new Error("Errore durante il recupero dei dati dei cantieri.");
      const data = await response.json();
      setCantieri(data);
      setLoading(false);
    } catch (err) {
      console.error("Errore:", err);
      setError("Impossibile caricare i dati dei cantieri.");
      setLoading(false);
    }
  };

  const fetchCantieriList = async () => {
    try {
      const response = await fetch(`http://localhost:5001/api/cantieri`);
      if (!response.ok) throw new Error();
      const data = await response.json();
      setCantieriList(data);
    } catch (err) {
      console.error("Errore recupero cantieri:", err);
    }
  };

  const fetchOperaiList = async () => {
    try {
      const response = await fetch(`http://localhost:5001/api/operai`);
      if (!response.ok) throw new Error();
      const data = await response.json();
      setOperaiList(data);
    } catch (err) {
      console.error("Errore recupero operai:", err);
    }
  };

  useEffect(() => {
    fetchCantieri();
    fetchCantieriList();
    fetchOperaiList();
  }, []);

  const getProgressColor = (progresso) => {
    if (progresso <= 25) return "red";
    if (progresso <= 50) return "orange";
    if (progresso <= 75) return "#8fce00";
    return "green";
  };

  const handleViewDetail = async (cantiere) => {
    setSelectedCantiere(cantiere);
    setIsDetailOpen(true);
    setLoadingDettagli(true);
    setErrorDettagli("");
    try {
      const response = await fetch(`http://localhost:5001/api/cantieri/${cantiere.ID}`);
      if (!response.ok) throw new Error("Errore durante il recupero dei dettagli del cantiere.");
      const data = await response.json();
      setDettagliCantiere(data);
    } catch (error) {
      console.error("Errore:", error);
      setErrorDettagli("Impossibile caricare i dettagli del cantiere.");
    } finally {
      setLoadingDettagli(false);
    }
  };

  const handleViewIntervento = async (interventoId) => {
    try {
      const response = await fetch(`http://localhost:5001/api/interventi/${interventoId}`);
      if (!response.ok) throw new Error("Errore nel recupero dell'intervento.");
      const data = await response.json();
      setSelectedIntervento(data);
    } catch (err) {
      console.error("Errore:", err);
    }
  };

  const handleUpdateCantiere = async (updatedCantiere) => {
    try {
      const response = await fetch(`http://localhost:5001/api/cantieri/${updatedCantiere.ID}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nomeCantiere: updatedCantiere.nomeCantiere,
          dataInizio: updatedCantiere.dataInizio,
          dataFine: updatedCantiere.dataFine,
          cliente: updatedCantiere.cliente,
          luogo: updatedCantiere.luogo,
          responsabileId: updatedCantiere.responsabileId || 1,
        }),
      });
      if (!response.ok) throw new Error("Errore durante l'aggiornamento del cantiere");
      fetchCantieri();
      setShowUpdateSuccessMessage(true);
    } catch (error) {
      console.error("Errore durante l'aggiornamento del cantiere:", error);
    }
  };

  const handleUpdateIntervento = async (updatedIntervento) => {
    try {
      const response = await fetch(`http://localhost:5001/api/interventi/${updatedIntervento.ID}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedIntervento),
      });
      if (!response.ok) throw new Error("Errore durante l'aggiornamento dell'intervento");
      fetchCantieri();
      setSelectedIntervento(null);
      setShowUpdateInterventoMessage(true);
    } catch (error) {
      console.error("Errore durante l'aggiornamento dell'intervento:", error);
    }
  };

  return (
    <div style={styles.container}>
      <MenuLaterale
        scelta1={<Link to="/ElencoCantieri" style={styles.link}>CANTIERI</Link>}
        scelta2={<Link to="/ElencoInterventi" style={styles.link}>INTERVENTI</Link>}
        scelta3={<Link to="/ElencoCantieri" style={styles.link}>CANTIERI</Link>}
        scelta4={<Link to="/MessaggioSviluppo" style={styles.link}>OPERAI</Link>}
      />

      <div style={styles.main}>
        <TopBar titolo="Dashboard" />

        <div style={styles.cardsContainer}>
          {cantieri.map((cantiere) => (
            <CardDashboard
              key={cantiere.ID}
              titolo={cantiere.titolo}
              progresso={cantiere.progresso}
              colore={getProgressColor(cantiere.progresso)}
              interventi={cantiere.interventi}
              cantiere={cantiere}
              onViewDetail={handleViewDetail}
              onViewIntervento={handleViewIntervento}
            />
          ))}
        </div>
      </div>

      {selectedCantiere && (
        <DettaglioCantiere
          open={isDetailOpen}
          onClose={() => setIsDetailOpen(false)}
          cantiereId={dettagliCantiere ? dettagliCantiere.ID : selectedCantiere.ID}
          nomeCantiere={dettagliCantiere ? dettagliCantiere.nome : selectedCantiere.titolo}
          cliente={dettagliCantiere ? dettagliCantiere.cliente : selectedCantiere.cliente}
          luogo={dettagliCantiere ? dettagliCantiere.luogo : selectedCantiere.luogo}
          dataInizio={dettagliCantiere ? dettagliCantiere.data_inizio : selectedCantiere.data_inizio}
          dataFine={dettagliCantiere ? dettagliCantiere.data_prevista_fine : selectedCantiere.data_prevista_fine}
          interventi={dettagliCantiere ? dettagliCantiere.interventi : selectedCantiere.interventi}
          onModifica={handleUpdateCantiere}
        />
      )}

      {selectedIntervento && (
        <DettaglioIntervento
          open={true}
          onClose={() => setSelectedIntervento(null)}
          intervento={selectedIntervento}
          onModifica={handleUpdateIntervento}
          cantieri={cantieriList}
          operai={operaiList}
          canDownload={true}
        />
      )}

      {showUpdateSuccessMessage && (
        <MessaggioOperazione
          onClose={() => setShowUpdateSuccessMessage(false)}
          testo="Cantiere modificato"
        />
      )}
      {showUpdateInterventoMessage && (
        <MessaggioOperazione
          onClose={() => setShowUpdateInterventoMessage(false)}
          testo="Intervento modificato"
        />
      )}
    </div>
  );
}

/** @type {Record<string, import('react').CSSProperties>} */
const styles = {
  container: {
    display: "flex",
    flexDirection: "row",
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
  cardsContainer: {
    marginTop: "16px",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    flexGrow: 1,
  },
  link: {
    textDecoration: "none",
    color: "white",
    fontSize: "26px",
    cursor: "pointer",
  },
};

export default MyHomepageRes;
