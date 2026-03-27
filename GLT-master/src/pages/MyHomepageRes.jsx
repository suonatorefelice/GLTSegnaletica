import React, { useEffect, useState } from "react";
import MenuLaterale from "../components/MenuLaterale";
import TopBar from "../components/TopBar";
import { Link } from "react-router-dom";
import CardDashboard from "../components/CardDashboard";
import DettaglioCantiere from "../components/DettaglioCantiere";
import MessaggioOperazione from "../components/MessaggioOperazione";

function MyHomepageRes() {
  const [cantieri, setCantieri] = useState([]); // Stato per i dati dei cantieri
  const [loading, setLoading] = useState(true); // Stato per il caricamento
  const [error, setError] = useState(""); // Stato per eventuali errori
  const [selectedCantiere, setSelectedCantiere] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [showUpdateSuccessMessage, setShowUpdateSuccessMessage] = useState(false); // Stato per mostrare il messaggio di successo aggiornamento

  const [dettagliCantiere, setDettagliCantiere] = useState(null); // Stato per i dettagli del cantiere
  const [loadingDettagli, setLoadingDettagli] = useState(false); // Stato per il caricamento dei dettagli
  const [errorDettagli, setErrorDettagli] = useState(""); // Stato per errori nei dettagli

  // Recupera i dati dei cantieri dal backend
    const fetchCantieri = async () => {
      try {
        const response = await fetch(`http://localhost:5001/api/cantieriDash`);
        if (!response.ok) {
          throw new Error("Errore durante il recupero dei dati dei cantieri.");
        }

        const data = await response.json();
        setCantieri(data); 
        setLoading(false);
      } catch (err) {
        console.error("Errore:", err);
        setError("Impossibile caricare i dati dei cantieri.");
        setLoading(false);
      }
    };

   useEffect(() => {
     fetchCantieri();
   }, []);

   const getProgressColor = (progresso) => {
    if (progresso <= 25) return "red"; 
    if (progresso <= 50) return "orange"; 
    if (progresso <= 75) return "#8fce00"; 
    return "green"; 
  };


  const handleViewDetail = async (cantiere) => {
    console.log("Apertura Dettaglio Cantiere:", cantiere);
    setSelectedCantiere(cantiere);
    setIsDetailOpen(true);
    setLoadingDettagli(true);
    setErrorDettagli("");
    try {
      const response = await fetch(`http://localhost:5001/api/cantieri/${cantiere.ID}`);
      if (!response.ok) throw new Error("Errore durante il recupero dei dettagli del cantiere.");
      const data = await response.json();
      console.log("Dettagli Cantiere:", data);
      setDettagliCantiere(data);
    } catch (error) {
      console.error("Errore:", error);
      setErrorDettagli("Impossibile caricare i dettagli del cantiere.");
    } finally {
      setLoadingDettagli(false);
    }
  };

  const handleUpdate = async (updatedCantiere) => {
    console.log("handleUpdate called with:", updatedCantiere);
    try {
      const response = await fetch(`http://localhost:5001/api/cantieri/${updatedCantiere.ID}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nomeCantiere: updatedCantiere.nomeCantiere,
          dataInizio: updatedCantiere.dataInizio, // 'YYYY-MM-DD'
          dataFine: updatedCantiere.dataFine, // 'YYYY-MM-DD'
          cliente: updatedCantiere.cliente,
          luogo: updatedCantiere.luogo,
          responsabileId: updatedCantiere.responsabileId || 1,
        }),
      });
      console.log("PUT response status:", response.status);
      if (!response.ok) throw new Error("Errore durante l'aggiornamento del cantiere");
      fetchCantieri(); // Aggiorna la lista dei cantieri dopo l'aggiornamento
      setShowUpdateSuccessMessage(true); // Mostra il messaggio di successo aggiornamento
    } catch (error) {
      console.error("Errore durante l'aggiornamento del cantiere:", error);
    }
  };

  

  return (
    <div style={styles.container}>
      {/* Menu Laterale */}
      <MenuLaterale
        scelta1={
          <Link to="/ElencoCantieri" style={styles.link}>
            CANTIERI
          </Link>
        }
        scelta2={
          <Link to="/ElencoInterventi" style={styles.link}>
            INTERVENTI
          </Link>
        }
        scelta3={
          <Link to="/ElencoCantieri" style={styles.link}>
            CANTIERI
          </Link>
        }
        scelta4={
          <Link to="/MessaggioSviluppo" style={styles.link}>
            OPERAI
          </Link>
        }
      />
     
      <div style={styles.main}>
        {/* Barra Superiore */}
        <TopBar titolo="Dashboard" />
       
        {/* Card dei Cantieri */}
        <div style={styles.cardsContainer}>
          {cantieri.map((cantiere) => (
            <CardDashboard
              key={cantiere.ID}
              id={cantiere.id}
              titolo={cantiere.titolo}
              progresso={cantiere.progresso}
              colore={getProgressColor(cantiere.progresso)} // Colore basato sul progresso
              interventi={cantiere.interventi}
              cantiere={cantiere} 
              onViewDetail={handleViewDetail} 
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
          onModifica={handleUpdate}
        />
      )}
     
      {showUpdateSuccessMessage && (
        <MessaggioOperazione
          onClose={() => setShowUpdateSuccessMessage(false)}
          testo="Cantiere modificato"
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
