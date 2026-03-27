import React, { useEffect, useState } from "react";
import MenuLaterale from "../components/MenuLaterale";
import TopBar from "../components/TopBar";
import { Link } from "react-router-dom";
import BottoneNuovo from "../components/BottoneNuovo";
import CardCantiere from "../components/CardCantiere";
import FormCreaCantiere from "../components/FormCreaCantiere";
import MessaggioOperazione from "../components/MessaggioOperazione";
import dayjs from 'dayjs'; // Importa dayjs per formattare le date
import utc from 'dayjs/plugin/utc'; // Importa il plugin UTC

// Estendi dayjs con il plugin UTC
dayjs.extend(utc);

function ElencoCantieri() {
  const [cantieri, setCantieri] = useState([]); // Stato per i cantieri
  const [isModalOpen, setIsModalOpen] = useState(false); // Stato per il modal "Nuovo Cantiere"
  const [showSuccessMessage, setShowSuccessMessage] = useState(false); // Stato per mostrare il messaggio di successo eliminazione
  const [showUpdateSuccessMessage, setShowUpdateSuccessMessage] = useState(false); // Stato per mostrare il messaggio di successo aggiornamento

  // Funzione per recuperare i cantieri dal backend
  const fetchCantieri = async () => {
    try {
      const response = await fetch(`http://localhost:5001/api/cantieri`);
      if (!response.ok) throw new Error("Errore durante il recupero dei cantieri");
      const data = await response.json();
      // Mantieni le date come stringhe senza formattarle qui
      const formattedData = data.map(cantiere => ({
        ...cantiere,
        data_inizio: cantiere.data_inizio || null,
        data_prevista_fine: cantiere.data_prevista_fine || null,
      }));
      setCantieri(formattedData); // Imposta i cantieri nello stato
    } catch (error) {
      console.error(error.message);
    }
  };

  // Carica i cantieri al caricamento del componente
  useEffect(() => {
    fetchCantieri();
  }, []);

  // Funzione per eliminare un cantiere dal database
  const handleDelete = async (id) => {
    try {
      const response = await fetch(`http://localhost:5001/api/cantieri/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Errore durante l'eliminazione del cantiere");
      fetchCantieri(); // Aggiorna la lista dei cantieri dopo l'eliminazione
      setShowSuccessMessage(true); // Mostra il messaggio di successo
    } catch (error) {
      console.error(error.message);
    }
  };

  // Funzione per aggiungere un nuovo cantiere (dal modal "Nuovo Cantiere")
  const handleFormSubmit = async (data) => {
    try {
      const response = await fetch(`http://localhost:5001/api/cantieri`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Errore durante la creazione del cantiere");
      fetchCantieri(); // Aggiorna la lista dei cantieri
      setIsModalOpen(false); // Chiudi il modal
    } catch (error) {
      console.error("Errore durante la creazione del cantiere:", error);
    }
  };

  // Funzione per aggiornare un cantiere
  const handleUpdate = async (updatedCantiere) => {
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
      if (!response.ok) throw new Error("Errore durante l'aggiornamento del cantiere");
      fetchCantieri(); // Aggiorna la lista dei cantieri dopo l'aggiornamento
      setShowUpdateSuccessMessage(true); // Mostra il messaggio di successo aggiornamento
    } catch (error) {
      console.error("Errore durante l'aggiornamento del cantiere:", error);
    }
  };

  return (
    <div style={styles.container}>
      <MenuLaterale
        scelta1={<Link to="/MyHomepageRes" style={styles.link}>HOME</Link>}
        scelta2={<Link to="/ElencoInterventi" style={styles.link}>INTERVENTI</Link>}
        scelta3={<Link to="/ElencoCantieri" style={styles.link}>CANTIERI</Link>}
        scelta4={<Link to="/MessaggioSviluppo" style={styles.link}>OPERAI</Link>}
      />

      <div style={styles.main}>
        <TopBar titolo="Gestione Cantieri" nome="Michele" cognome="Coordinati" n="M" c="C" />

        {/* Bottone Nuovo Cantiere */}
        <div style={styles.bottoneContainer}>
          <BottoneNuovo
            label="+ Nuovo Cantiere"
            onCreate={() => setIsModalOpen(true)}
          />
        </div>

        {/* Modal per creare un nuovo cantiere */}
        <FormCreaCantiere
          open={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleFormSubmit}
        />

        {/* Lista dei cantieri */}
        <div>
          {cantieri.map((cantiere) => (
            <CardCantiere
              key={cantiere.ID}
              id={cantiere.ID}
              nome={cantiere.nome}
              dataInizio={cantiere.data_inizio || ''}
              dataFine={cantiere.data_prevista_fine || ''}
              cliente={cantiere.cliente}
              luogo={cantiere.luogo}
              responsabile={`${cantiere.responsabileNome} ${cantiere.responsabileCognome}`} // Nome completo del responsabile
              onDelete={handleDelete}
              onUpdate={handleUpdate}
              cantiereId={cantiere.ID}
            />
          ))}
        </div>

        {/* Messaggi di successo */}
        {showSuccessMessage && (
          <MessaggioOperazione
            onClose={() => setShowSuccessMessage(false)}
            testo="Cantiere eliminato"
          />
        )}
        {showUpdateSuccessMessage && (
          <MessaggioOperazione
            onClose={() => setShowUpdateSuccessMessage(false)}
            testo="Cantiere modificato"
          />
        )}
      </div>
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
    flexDirection: "column", // Le card dei cantieri saranno disposte verticalmente
    gap: "16px", // Distanza tra le card
    flexGrow: 1, // Fa in modo che il contenitore cresca in altezza quando necessario
  },
  link: {
    textDecoration: "none",
    color: "white", // Cambia il colore del link in bianco
    fontSize: "26px",
    cursor: "pointer",
  },
 };
 
 
 export default ElencoCantieri;
 