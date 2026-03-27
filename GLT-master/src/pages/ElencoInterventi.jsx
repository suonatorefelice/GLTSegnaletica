import React, { useEffect, useState } from "react";
import MenuLaterale from "../components/MenuLaterale";
import TopBar from "../components/TopBar";
import { Link } from "react-router-dom";
import BottoneNuovo from "../components/BottoneNuovo";
import CardIntervento from "../components/CardIntervento";
import FormCreaIntervento from "../components/FormCreaIntervento";
import MessaggioOperazione from "../components/MessaggioOperazione";
import { Select, MenuItem, FormControl, InputLabel } from "@mui/material";

function ElencoInterventi() {
  const [interventi, setInterventi] = useState([]);
  const [cantieri, setCantieri] = useState([]);
  const [operai, setOperai] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const [showUpdateSuccessMessage, setShowUpdateSuccessMessage] = useState(false);

  // Filtri
  const [filtroStato, setFiltroStato] = useState("tutti");
  const [filtroTipo, setFiltroTipo] = useState("tutti");
  const [filtroCantiere, setFiltroCantiere] = useState("tutti");

  const fetchInterventi = async () => {
    try {
      const response = await fetch("http://localhost:5001/api/interventi");
      if (!response.ok) throw new Error("Errore durante il recupero degli interventi");
      const data = await response.json();
      setInterventi(data);
    } catch (error) {
      console.error(error.message);
    }
  };

  const fetchCantieri = async () => {
    try {
      const response = await fetch("http://localhost:5001/api/cantieri");
      if (!response.ok) throw new Error("Errore durante il recupero dei cantieri");
      const data = await response.json();
      setCantieri(data);
    } catch (error) {
      console.error(error.message);
    }
  };

  const fetchOperai = async () => {
    try {
      const response = await fetch("http://localhost:5001/api/operai");
      if (!response.ok) throw new Error("Errore durante il recupero degli operai");
      const data = await response.json();
      setOperai(data);
    } catch (error) {
      console.error(error.message);
    }
  };

  useEffect(() => {
    fetchInterventi();
    fetchCantieri();
    fetchOperai();
  }, []);

  const handleDelete = async (id) => {
    try {
      const response = await fetch(`http://localhost:5001/api/interventi/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Errore durante l'eliminazione dell'intervento");
      fetchInterventi();
      setShowSuccessMessage(true);
    } catch (error) {
      console.error(error.message);
    }
  };

  const handleFormSubmit = async (data) => {
    try {
      const response = await fetch("http://localhost:5001/api/interventi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Errore durante la creazione dell'intervento");
      fetchInterventi();
      setIsModalOpen(false);
      setShowSuccessMessage(true);
    } catch (error) {
      console.error("Errore durante la creazione dell'intervento:", error);
    }
  };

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
      if (!response.ok) throw new Error("Errore durante l'aggiornamento dell'intervento");
      fetchInterventi();
      setShowUpdateSuccessMessage(true);
    } catch (error) {
      console.error("Errore durante l'aggiornamento dell'intervento:", error);
    }
  };

  const interventiFiltrati = interventi.filter((i) => {
    if (filtroStato !== "tutti" && i.stato !== filtroStato) return false;
    if (filtroTipo !== "tutti" && i.tipo_lavorazione !== filtroTipo) return false;
    if (filtroCantiere !== "tutti" && String(i.Cantiere) !== String(filtroCantiere)) return false;
    return true;
  });

  return (
    <div style={styles.container}>
      <MenuLaterale
        scelta1={<Link to="/MyHomepageRes" style={styles.link}>HOME</Link>}
        scelta2={<Link to="/ElencoInterventi" style={styles.link}>INTERVENTI</Link>}
        scelta3={<Link to="/ElencoCantieri" style={styles.link}>CANTIERI</Link>}
        scelta4={<Link to="/MessaggioSviluppo" style={styles.link}>OPERAI</Link>}
      />

      <div style={styles.main}>
        <TopBar titolo="Gestione Interventi" />

        <div style={styles.bottoneContainer}>
          <BottoneNuovo
            label="+ Nuovo Intervento"
            onCreate={() => setIsModalOpen(true)}
          />
        </div>

        {/* Filtri */}
        <div style={styles.filtriContainer}>
          <FormControl size="small" style={styles.filtro}>
            <InputLabel>Stato</InputLabel>
            <Select
              value={filtroStato}
              label="Stato"
              onChange={(e) => setFiltroStato(e.target.value)}
            >
              <MenuItem value="tutti">Tutti</MenuItem>
              <MenuItem value="aperto">Aperto</MenuItem>
              <MenuItem value="chiuso">Chiuso</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" style={styles.filtro}>
            <InputLabel>Tipo</InputLabel>
            <Select
              value={filtroTipo}
              label="Tipo"
              onChange={(e) => setFiltroTipo(e.target.value)}
            >
              <MenuItem value="tutti">Tutti</MenuItem>
              <MenuItem value="orizzontale">Orizzontale</MenuItem>
              <MenuItem value="verticale">Verticale</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" style={styles.filtro}>
            <InputLabel>Cantiere</InputLabel>
            <Select
              value={filtroCantiere}
              label="Cantiere"
              onChange={(e) => setFiltroCantiere(e.target.value)}
            >
              <MenuItem value="tutti">Tutti</MenuItem>
              {cantieri.map((c) => (
                <MenuItem key={c.ID} value={c.ID}>{c.nome}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <span style={styles.countLabel}>
            {interventiFiltrati.length} interventi trovati
          </span>
        </div>

        <FormCreaIntervento
          open={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleFormSubmit}
          cantieri={cantieri}
          operai={operai}
        />

        <div>
          {interventiFiltrati.map((intervento) => (
            <CardIntervento
              key={intervento.ID}
              intervento={intervento}
              onDelete={handleDelete}
              onUpdate={handleUpdate}
              cantieri={cantieri}
              operai={operai}
            />
          ))}
          {interventiFiltrati.length === 0 && (
            <p style={styles.emptyMessage}>Nessun intervento trovato.</p>
          )}
        </div>

        {showSuccessMessage && (
          <MessaggioOperazione
            onClose={() => setShowSuccessMessage(false)}
            testo="Operazione completata"
          />
        )}
        {showUpdateSuccessMessage && (
          <MessaggioOperazione
            onClose={() => setShowUpdateSuccessMessage(false)}
            testo="Intervento modificato"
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
  bottoneContainer: {
    marginTop: "16px",
  },
  filtriContainer: {
    display: "flex",
    gap: "16px",
    alignItems: "center",
    marginTop: "20px",
    marginBottom: "8px",
    flexWrap: "wrap",
  },
  filtro: {
    minWidth: "160px",
    backgroundColor: "white",
  },
  countLabel: {
    fontSize: "16px",
    color: "#757575",
    fontStyle: "italic",
    marginLeft: "8px",
  },
  emptyMessage: {
    textAlign: "center",
    fontSize: "18px",
    color: "#757575",
    marginTop: "40px",
  },
  link: {
    textDecoration: "none",
    color: "white",
    fontSize: "26px",
    cursor: "pointer",
  },
};

export default ElencoInterventi;
