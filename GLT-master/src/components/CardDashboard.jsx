import React from "react";

function CardDashboard({ id, titolo, progresso, colore, interventi, cantiere, onViewDetail}) {
  return (
    <div style={styles.card}>
      {/* Sezione Testo */}
      <div style={styles.testoContainer}>
        <h3 style={styles.titolo}>{titolo}</h3>
        <ol style={styles.elencoInterventi}>
          {interventi.map((intervento, index) => (
            <li key={index} style={styles.listItem}>
              <a 
                href={`#${intervento.replace(/\s+/g, "-").toLowerCase()}`} 
                style={styles.link}
              >
                {intervento}
              </a>
            </li>
          ))}
        </ol>
        <button style={styles.button} onClick={() => onViewDetail(cantiere)}>Vedi Cantiere</button>
      </div>

      {/* Sezione Progresso */}
      <div style={styles.progressoContainer}>
        <div
          style={{
            ...styles.progresso,
            background: `conic-gradient(${colore} ${progresso}%, #31206e ${progresso}%)`,
          }}
        >
          <div style={styles.progressoVuoto}></div>
          <span style={styles.progressoTesto}>{progresso}%</span>
        </div>
      </div>
    </div>
  );
}

/** @type {Record<string, import('react').CSSProperties>} */
const styles = {
  card: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: "8px",
    padding: "16px",
    boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
    marginBottom: "16px",
    width: "1182px",
  },
  testoContainer: {
    width: "800px",
    marginRight: "16px",
  },
  titolo: {
    fontSize: "32px",
    fontWeight: "bold",
    color: "black",
    marginTop: "auto",
    marginBottom: "20px",
    marginLeft: "15px",
    textAlign: "left",
  },
  elencoInterventi: {
    paddingLeft: "20px",
    textAlign: "left",
  },
  listItem: {
    marginBottom: "8px", // Distanza tra gli elementi
    fontSize: "18px",
  },
  link: {
    textDecoration: "none",
    fontStyle: "italic",
    color: "#757575",
    lineHeight: "1.8",
    cursor: "default",
  },
  button: {
    backgroundColor: "#31206e",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "8px 16px",
    fontSize: "18px",
    height: "45px",
    cursor: "pointer",
    marginLeft: "-635px",
  },
  progressoContainer: {
    marginRight: "30px",
    width: "100px",
    height: "100px",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },
  progresso: {
    width: "100px",
    height: "100px",
    borderRadius: "50%",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
    background: "#31206e", 
  },
  progressoVuoto: {
    width: "60px", // Dimensioni del centro vuoto
    height: "60px",
    borderRadius: "50%",
    backgroundColor: "white", // Colore dell'interno vuoto
    position: "absolute",
  },
  progressoTesto: {
    fontSize: "18px",
    fontWeight: "bold",
    color: "black",
    position: "absolute",
  },
};

export default CardDashboard;
