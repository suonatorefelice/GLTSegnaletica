import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import glt from "../assets/glt.png";
import { IconButton } from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";

function CardLogin() {
  const [username, setUsername] = useState(""); // Stato per l'username
  const [password, setPassword] = useState(""); // Stato per la password
  const [passwordVisible, setPasswordVisible] = useState(false); // Stato per visibilità password
  const [message, setMessage] = useState(""); // Stato per il messaggio di errore o successo
  const [messageType, setMessageType] = useState(""); // Stato per il tipo di messaggio ("success" o "error")
  const navigate = useNavigate();

  // Funzione per gestire il login
  const handleLogin = async (event) => {
    event.preventDefault(); 

    // Controlla che username e password non siano vuoti
    if (!username || !password) {
      setMessage("Inserisci username e password");
      setMessageType("error");
      return;
    }

    try {
      // Effettua la richiesta al backend
      const response = await fetch("http://localhost:5001/api/login/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ username, password }),
      });

      // Ottieni la risposta JSON
      const data = await response.json();

      if (response.ok) {
        // Salva i dati utente in localStorage
        localStorage.setItem("utenteId", data.user.id);
        localStorage.setItem("utenteNome", data.user.nome);
        localStorage.setItem("utenteCognome", data.user.cognome);
        localStorage.setItem("utenteRuolo", data.user.ruolo);
        // Compatibilità con componenti esistenti
        localStorage.setItem("responsabileNome", data.user.nome);
        localStorage.setItem("responsabileCognome", data.user.cognome);

        // Aggiorna il messaggio e reindirizza
        setMessage("Login effettuato con successo!");
        setMessageType("success");

        // Reindirizza alla dashboard in base al ruolo
        setTimeout(() => {
          if (data.user.ruolo === "caposquadra") {
            navigate("/MyHomepageCapo");
          } else {
            navigate("/MyHomepageRes");
          }
        }, 1000);
      } else {
        // Gestisci il messaggio di errore restituito dal backend
        setMessage(data.message || "Credenziali errate. Riprova");
        setMessageType("error");
      }
    } catch (error) {
      console.error("Errore durante la richiesta di login:", error);
      setMessage("Errore di connessione al server. Riprova più tardi");
      setMessageType("error");
    }
  };

  // Funzione per alternare la visibilità della password
  const togglePasswordVisibility = () => {
    setPasswordVisible(!passwordVisible);
  };

  return (
    <div style={styles.container}>
      {/* Immagine accanto al form */}
      <div style={styles.imageContainer}>
        <img
          src={glt}
          alt="Logo"
          style={styles.image}
        />
      </div>

      {/* Form di login */}
      <div style={styles.formContainer}>
        <h2 style={styles.title}>Accedi alla Piattaforma</h2>
        <form style={styles.form} onSubmit={handleLogin}>
          {/* Campo Username */}
          <div style={styles.inputGroup}>
            <label style={styles.label}>Username</label>
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)} // Aggiorna lo stato dell'username
              style={styles.input}
            />
          </div>

          {/* Campo Password */}
          <div style={styles.inputGroup}>
            <label style={styles.label}>Password</label>
            <div style={styles.passwordContainer}>
              <input
                type={passwordVisible ? "text" : "password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)} // Aggiorna lo stato della password
                style={styles.input}
              />
              <IconButton
                onClick={togglePasswordVisibility}
                style={styles.eyeIcon}
              >
                {passwordVisible ? <VisibilityOff /> : <Visibility />}
              </IconButton>
            </div>
          </div>

          {/* Bottone Accedi */}
          <button
            type="submit"
            style={styles.button}
          >
            Accedi
          </button>
        </form>

        {/* Messaggio di errore o successo */}
        {message && (
          <p
            style={{
              ...styles.message,
              color: messageType === "success" ? "green" : "red",
            }}
            dangerouslySetInnerHTML={{ __html: message }}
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
    justifyContent: "center",
    alignItems: "center",
    gap: "24px",
    padding: "24px",
    maxWidth: "1500px",
    marginTop: "110px",
    overflow: "hidden",
  },
  imageContainer: {
    padding: "0px 100px 0 0",
    flex: "1",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    maxWidth: "650px",
  },
  image: {
    maxWidth: "500px",
    height: "auto",
    borderRadius: "8px",
  },
  formContainer: {
    flex: "1 1 500px",
    backgroundColor: "white",
    borderRadius: "8px",
    padding: "25px 75px 25px 75px",
    boxShadow: "0 4px 8px rgba(0, 0, 0, 0.1)",
  },
  title: {
    fontSize: "24px",
    fontWeight: "bold",
    marginBottom: "24px",
    color: "#1E1E1E",
    textAlign: "center",
  },
  form: {
    maxWidth: "600px",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  label: {
    textAlign: "left",
    fontSize: "16px",
    fontWeight: "bold",
    color: "#1E1E1E",
  },
  input: {
    height: "40px",
    width: "400px",
    padding: "8px 16px",
    border: "1px solid #D9D9D9",
    borderRadius: "8px",
    fontSize: "16px",
    color: "#1E1E1E",
    backgroundColor: "white",
  },
  button: {
    margin: "auto",
    marginTop: "20px",
    marginBottom: "15px",
    textAlign: "center",
    width: "325px",
    height: "50px",
    backgroundColor: "#31206E",
    color: "white",
    border: "none",
    borderRadius: "8px",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer",
  },
  passwordContainer: {
    position: "relative",
  },
  eyeIcon: {
    position: "absolute",
    top: "50%",
    right: "10px",
    transform: "translateY(-50%)",
  },
  message: {
    fontSize: "16px",
    fontWeight: "bold",
  },
 };
 
 

export default CardLogin;


