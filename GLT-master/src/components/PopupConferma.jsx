import React from "react";

function PopupConferma({ onConfirm, onCancel, testo }) {
  return (
    <div style={styles.overlay}>
      <div style={styles.popup}>
        <p style={styles.text}>{testo}</p>
        <div style={styles.buttons}>
          <button style={styles.confirmButton} onClick={onConfirm}>
            Sì
          </button>
          <button style={styles.cancelButton} onClick={onCancel}>
            No
          </button>
        </div>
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
    backgroundColor: "white",
    borderRadius: "8px",
    padding: "35px",
    boxShadow: "0 2px 10px rgba(0, 0, 0, 0.1)",
    textAlign: "center",
  },
  text: {
    fontSize: "18px",
    fontWeight: "bold",
    color: "black",
    marginBottom: "20px",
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
};

export default PopupConferma;
