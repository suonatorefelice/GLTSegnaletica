import React from "react";
import { useState } from "react";
import logo from "../assets/glt.png";
import { useNavigate } from "react-router-dom";
import PopupConferma from "./PopupConferma";


function MenuLaterale({ scelta1, scelta2, scelta3, scelta4 }) {
  const [showPopup, setShowPopup] = useState(false);

  const handleExitClick = () => {
    setShowPopup(true); // Mostra il popup
  };

  const navigate = useNavigate();
  const handleConfirmExit = (event) => {
      event.preventDefault();
      setShowPopup(false); // Nascondi il popup
      navigate("/");
  };

  const handleCancelExit = () => {
    setShowPopup(false); // Nascondi il popup senza fare nulla
  };

  return (
    <div style={styles.menu}>
      <div style={styles.logoContainer}>
        <img src={logo} alt="Logo" style={styles.logo} />
      </div>
      <ul style={styles.menuList}>
        <li style={styles.menuItem}>{scelta1}</li>
        <li style={styles.menuItem}>{scelta2}</li>
        <li style={styles.menuItem}>{scelta3}</li>
        <li style={styles.menuItem}>{scelta4}</li>
      </ul>
      <button style={styles.exitButton} onClick={handleExitClick}>
        ESCI
      </button>

      {/* Usa il componente Popup */}
      {showPopup && (
        <PopupConferma
          onConfirm={handleConfirmExit}
          onCancel={handleCancelExit}
          testo="Sei sicuro di voler uscire?"
        />
      )}
    </div>
  );
}
/** @type {Record<string, import('react').CSSProperties>} */
const styles = {
  menu: {
    backgroundColor: "#31206e",
    color: "white",
    width: "250px",
    minWidth: "250px",
    height: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    padding: "16px",
    boxSizing: "border-box",
  },
  logoContainer: {
    marginBottom: "32px",
  },
  logo: {
    width: "100%",
    maxWidth: "150px",
  },
  menuList: {
    listStyleType: "none",
    padding: 0,
    width: "100%",
    textAlign: "center",
  },
  menuItem: {
    padding: "16px 0",
    fontSize: "26px",
    fontWeight: "bold",
    borderBottom: "1px solid rgba(255, 255, 255, 0.3)",
    cursor: "pointer",
  },
  exitButton: {
    marginTop: "auto",
    backgroundColor: "red",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "12px 40px",
    fontSize: "20px",
    cursor: "pointer",
    fontWeight: "bold",
  },
};

export default MenuLaterale;

