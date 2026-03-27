import React from "react";

function TopBar({ titolo }) {
  const currentDate = new Date();
  const daysOfWeek = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"];
  const dayName = daysOfWeek[currentDate.getDay()];

  // Recupera i dati del responsabile da localStorage
  const nome = localStorage.getItem("responsabileNome") || "Nome";
  const cognome = localStorage.getItem("responsabileCognome") || "Cognome";

  return (
    <div style={styles.topBar}>
      <h1 style={styles.title}>{titolo}</h1>
      <p style={styles.date}>
        {dayName} {` `}
        {currentDate.toLocaleDateString()}
      </p>
      <div style={styles.userInfo}>
        <div style={styles.userBadge}>
          {nome.charAt(0)}
          {cognome.charAt(0)}
        </div>
        <div>
          <p style={styles.userName}>Responsabile</p>
          <p style={styles.userFullName}>
            {nome} {cognome}
          </p>
        </div>
      </div>
    </div>
  );
}

/** @type {Record<string, import('react').CSSProperties>} */
const styles = {
  topBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "16px 24px",
    backgroundColor: "white",
    boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
    top: 0,
    zIndex: 100,
  },
  title: {
    fontSize: "28px",
    fontWeight: "bold",
    color: "black",
    fontStyle: "italic",
  },
  date: {
    fontStyle: "italic",
    fontSize: "20px",
    color: "#666",
    flex: 1,
    textAlign: "center",
  },
  userInfo: {
    display: "flex",
    alignItems: "center",
    gap: "25px",
  },
  userBadge: {
    backgroundColor: "#e3b600",
    color: "white",
    borderRadius: "15%",
    width: "50px",
    height: "50px",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontSize: "18px",
  },
  userName: {
    fontWeight: "bold",
    textAlign: "left",
    margin: 0,
    fontSize: "16px",
    color: "#757575",
  },
  userFullName: {
    margin: 0,
    fontSize: "16px",
    color: "gray",
  },
};

export default TopBar;



