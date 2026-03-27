import React from "react";
import ClearIcon from "@mui/icons-material/Clear";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import { IconButton } from "@mui/material";

function MessaggioOperazione({ onClose, testo }) {
  return (
    <div style={styles.overlay}>
      <div style={styles.popup}>
        <p style={styles.text}>{testo}</p>
        <div style={styles.buttons}>
        <IconButton
          aria-label="delete"
          size="large"
          onClick={onClose}
          style={styles.clearIcon}
        >
          <ClearIcon fontSize="inherit" />
        </IconButton>
        </div>
        <CheckCircleOutlineIcon size = "large"
        style={styles.checkIcon}/>
      </div>
    </div>
  );
}

/** @type {Record<string, import('react').CSSProperties>} */
const styles = {
  overlay: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  popup: {
    position: "relative",
    backgroundColor: "white",
    borderRadius: "8px",
    padding: "20px 40px",
    boxShadow: "0 2px 10px rgba(0, 0, 0, 0.1)",
    textAlign: "center",
    maxWidth: "200px",
  },
  text: {
    fontSize: "30px",
    fontWeight: "bold",
    color: "black",
    marginBottom: "20px",
    wordWrap: "break-word",
    whiteSpace: "normal",
  },
  buttons: {
    display: "flex",
    justifyContent: "space-around",
  },
  confirmButton: {
    backgroundColor: "red",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "10px 20px",
    fontSize: "16px",
    cursor: "pointer",
  },
  cancelButton: {
    backgroundColor: "#272a30",
    color: "white",
    border: "none",
    borderRadius: "8px",
    padding: "10px 20px",
    fontSize: "16px",
    cursor: "pointer",
  },
  clearIcon: {
    position: "absolute", // Posiziona la "X" in alto a destra
    top: "10px",
    right: "10px",
    color: "red",
    fontSize: "40px",
    outline:"none",
  },
  checkIcon: {
    fontSize: "70px",
    color: "#00d948",
    marginTop: "0px",
  },
};

export default MessaggioOperazione;
