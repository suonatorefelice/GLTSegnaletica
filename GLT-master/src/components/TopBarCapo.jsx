import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import PopupConferma from "./PopupConferma";
import logo from "../assets/glt.png";

function TopBarCapo({ titolo }) {
  const [showPopup, setShowPopup] = useState(false);
  const navigate = useNavigate();

  const currentDate = new Date();
  const daysOfWeek = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"];
  const dayName = daysOfWeek[currentDate.getDay()];

  const nome = localStorage.getItem("utenteNome") || "Nome";
  const cognome = localStorage.getItem("utenteCognome") || "Cognome";

  const handleEsci = () => setShowPopup(true);

  const handleConfirmEsci = () => {
    localStorage.clear();
    navigate("/");
  };

  return (
    <>
      <div style={styles.topBar}>
        <img
          src={logo}
          alt="Logo"
          style={styles.logo}
        />
        <h1 style={styles.title}>{titolo}</h1>
        <p style={styles.date}>
          {dayName} {currentDate.toLocaleDateString()}
        </p>
        <div style={styles.userInfo}>
          <div style={styles.userBadge}>
            {nome.charAt(0)}
            {cognome.charAt(0)}
          </div>
          <div>
            <p style={styles.userName}>Caposquadra</p>
            <p style={styles.userFullName}>{nome} {cognome}</p>
          </div>
        </div>
        <button style={styles.exitButton} onClick={handleEsci}>ESCI</button>
      </div>

      {showPopup && (
        <PopupConferma
          onConfirm={handleConfirmEsci}
          onCancel={() => setShowPopup(false)}
          testo="Sei sicuro di voler uscire?"
        />
      )}
    </>
  );
}

/** @type {Record<string, import('react').CSSProperties>} */
const styles = {
  topBar: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "12px 32px",
    backgroundColor: "white",
    boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
    gap: "32px",
    zIndex: 100,
  },
  logo: {
    height: "48px",
    width: "auto",
  },
  title: {
    fontSize: "26px",
    fontWeight: "bold",
    color: "black",
    fontStyle: "italic",
    margin: 0,
  },
  date: {
    fontStyle: "italic",
    fontSize: "18px",
    color: "#666",
    margin: 0,
    flex: 1,
    textAlign: "center",
  },
  userInfo: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  userBadge: {
    backgroundColor: "#31206e",
    color: "white",
    borderRadius: "15%",
    width: "46px",
    height: "46px",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    fontSize: "17px",
  },
  userName: {
    fontWeight: "bold",
    textAlign: "left",
    margin: 0,
    fontSize: "15px",
    color: "#757575",
  },
  userFullName: {
    margin: 0,
    fontSize: "15px",
    color: "gray",
  },
  exitButton: {
    backgroundColor: "red",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "10px 24px",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer",
  },
};

export default TopBarCapo;
